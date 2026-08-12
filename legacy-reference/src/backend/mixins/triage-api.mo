// Triage API mixin — AI triage agent session lifecycle.
//
// Exposes the public triage endpoints. State (triage sessions map, id counter,
// AI config, platform access-control state, and the patient principal index
// for owner resolution) is injected from main.mo.
//
// Single-turn triage: the patient submits one symptom description; the AI
// produces a preliminary diagnosis directly. There is no follow-up question
// loop.
//
// Authorization model (session-owner-or-admin):
//   - getTriageDisclaimer: public (legal text, no PHI).
//   - startTriageSession: caller must be the patient identified by
//     input.patientId (matched via patientsByPrincipal) or an admin.
//   - acknowledgeTriageDisclaimer / submitTriageStep / completeTriageSession
//     / generateDiagnosis: caller must be the session owner (the patient who
//     started the session) or an admin.
//   - getTriageSession / getTriageConversation / getDiagnosis: session owner
//     or admin.
//   - listTriageSessionsForPatient: patient-self or admin.
//   - triageHttpTransform: public query transform required by the IC for
//     HTTP outcalls (sanitization only, no PHI).

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import TriageTypes "../types/triage";
import TriageLib "../lib/triage";

mixin (
  triageSessions : Map.Map<Common.TriageSessionId, TriageTypes.TriageSession>,
  nextTriageSessionId : { var next : Nat },
  aiConfig : { var value : TriageTypes.AiConfig },
  accessControlState : AccessControl.AccessControlState,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
) {
  // Explicit compare for Common.TriageSessionId (a cross-module Nat alias)
  // — moc cannot infer the implicit compare across module boundaries.
  func compareSessionId(
    a : Common.TriageSessionId,
    b : Common.TriageSessionId,
  ) : { #less; #equal; #greater } {
    Nat.compare(a, b);
  };

  /// Get the mandatory legal disclaimer for a language.
  public query func getTriageDisclaimer(
    language : Common.Language,
  ) : async TriageTypes.Disclaimer {
    TriageLib.getDisclaimer(language);
  };

  /// Start a new triage session. The caller must be the patient identified by
  /// `input.patientId` (matched via patientsByPrincipal) or an admin.
  public shared ({ caller }) func startTriageSession(
    input : TriageTypes.TriageStartInput,
  ) : async TriageTypes.Result<TriageTypes.TriageSession> {
    if (not triageIsPatientOrAdmin(caller, input.patientId)) {
      return #err(#forbidden);
    };
    TriageLib.startSession(triageSessions, nextTriageSessionId, input);
  };

  /// Acknowledge the legal disclaimer. Caller must be the session owner or
  /// an admin.
  public shared ({ caller }) func acknowledgeTriageDisclaimer(
    sessionId : Common.TriageSessionId,
  ) : async TriageTypes.Result<TriageTypes.TriageSession> {
    if (not triageIsSessionOwnerOrAdmin(caller, sessionId)) {
      return #err(#forbidden);
    };
    TriageLib.acknowledgeDisclaimer(triageSessions, sessionId);
  };

  /// Submit a triage step answer. Caller must be the session owner or an
  /// admin.
  public shared ({ caller }) func submitTriageStep(
    input : TriageTypes.TriageStepInput,
  ) : async TriageTypes.Result<TriageTypes.TriageSession> {
    if (not triageIsSessionOwnerOrAdmin(caller, input.sessionId)) {
      return #err(#forbidden);
    };
    TriageLib.submitStep(triageSessions, input);
  };

  /// Classify severity and complete the session. Caller must be the session
  /// owner or an admin.
  public shared ({ caller }) func completeTriageSession(
    sessionId : Common.TriageSessionId,
  ) : async TriageTypes.Result<TriageTypes.TriageSession> {
    if (not triageIsSessionOwnerOrAdmin(caller, sessionId)) {
      return #err(#forbidden);
    };
    TriageLib.classifyAndComplete(triageSessions, sessionId);
  };

  /// Get a triage session by id. Caller must be the session owner or an
  /// admin.
  public query ({ caller }) func getTriageSession(
    sessionId : Common.TriageSessionId,
  ) : async ?TriageTypes.TriageSession {
    if (not triageIsSessionOwnerOrAdmin(caller, sessionId)) {
      null;
    } else {
      TriageLib.getSession(triageSessions, sessionId);
    };
  };

  /// List triage history for a patient. Caller must be the patient or an
  /// admin.
  public query ({ caller }) func listTriageSessionsForPatient(
    patientId : Common.PatientId,
  ) : async [TriageTypes.TriageSession] {
    if (not triageIsPatientOrAdmin(caller, patientId)) {
      [];
    } else {
      TriageLib.listSessionsForPatient(triageSessions, patientId);
    };
  };

  /// Transform callback required by the IC for HTTP outcalls. Delegates to the
  /// caffeineai-http-outcalls helper to sanitize the response (strip headers,
  /// etc.) so the AI follow-up outcall can be safely replicated.
  public query func triageHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  /// Get the full conversation transcript (the patient's initial symptom
  /// description and the AI's diagnosis — no question/answer pairs) for a
  /// triage session. Caller must be the session owner or an admin.
  public query ({ caller }) func getTriageConversation(
    sessionId : Common.TriageSessionId,
  ) : async TriageTypes.Result<TriageTypes.TriageConversation> {
    if (not triageIsSessionOwnerOrAdmin(caller, sessionId)) {
      return #err(#forbidden);
    };
    TriageLib.getTriageConversation(triageSessions, sessionId);
  };

  /// Generate a preliminary AI diagnosis for a completed triage conversation.
  /// Caller must be the session owner or an admin.
  public shared ({ caller }) func generateDiagnosis(
    input : TriageTypes.DiagnosisGenerationInput,
  ) : async TriageTypes.Result<TriageTypes.DiagnosisResult> {
    if (not triageIsSessionOwnerOrAdmin(caller, input.sessionId)) {
      return #err(#forbidden);
    };
    switch (triageSessions.get(compareSessionId, input.sessionId)) {
      case null #err(#notFound);
      case (?s) {
        let result = await TriageLib.generateDiagnosis(triageSessions, input, aiConfig, triageHttpTransform, caller, accessControlState);
        switch (result) {
          case (#err e) #err(e);
          case (#ok diagnosis) {
            let updated : TriageTypes.TriageSession = { s with diagnosis = ?diagnosis };
            triageSessions.add(compareSessionId, input.sessionId, updated);
            let conversationResult = TriageLib.getTriageConversation(triageSessions, input.sessionId);
            switch (conversationResult) {
              case (#ok conversation) #ok({ diagnosis; conversation });
              case (#err e) #err(e);
            };
          };
        };
      };
    };
  };

  /// Retrieve the persisted preliminary diagnosis for a triage session, if
  /// any. Caller must be the session owner or an admin.
  public query ({ caller }) func getDiagnosis(
    sessionId : Common.TriageSessionId,
  ) : async ?TriageTypes.PreliminaryDiagnosis {
    if (not triageIsSessionOwnerOrAdmin(caller, sessionId)) {
      null;
    } else {
      switch (triageSessions.get(compareSessionId, sessionId)) {
        case null null;
        case (?s) s.diagnosis;
      };
    };
  };

  /// Public query: returns `true` when an OpenAI API key has been loaded by
  /// the admin (the triage AI path will attempt real OpenAI calls), `false`
  /// when no key is configured (the triage engine surfaces an actionable
  /// `aiError` on the follow-up and diagnosis results and produces no
  /// follow-up or diagnosis). Callable by any caller — the boolean is the
  /// only thing surfaced; the key itself is never returned. The frontend
  /// settings page uses this to render the AI configuration status.
  public query func isAiConfigured() : async Bool {
    aiConfig.value.apiKey != "";
  };

  /// Admin-only: set the shared OpenAI API key used by the triage AI path.
  /// An empty `key` clears the stored key (the triage engine surfaces an
  /// actionable `aiError` on the follow-up and diagnosis results and
  /// produces no follow-up or diagnosis). The key persists across canister
  /// upgrades via the stable `aiConfig` record. Members cannot call this
  /// endpoint. The key is NEVER returned by any endpoint — use
  /// `isAiConfigured` to check configuration status.
  ///
  /// This write path also keeps the stored `model` field consistent with the
  /// other admin write path (`setAiConfig` in mixins/ai-config-api.mo, which
  /// rejects an empty model). When the stored model is empty we default it to
  /// `gpt-4o-mini` (matching the fallback in lib/triage.mo tryAiDiagnosis)
  /// so an admin cannot leave the stored model empty after setting a key.
  public shared ({ caller }) func setAiApiKey(key : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setAiApiKey: admin only");
    };
    let cfg = aiConfig.value;
    let resolvedModel = if (cfg.model == "") "gpt-4o-mini" else cfg.model;
    aiConfig.value := {
      provider = cfg.provider;
      apiKey = key;
      model = resolvedModel;
    };
  };

  // --- Authorization helpers ---

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin.
  func triageIsPatientOrAdmin(
    caller : Principal,
    patientId : Common.PatientId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (patientsByPrincipal.get(caller)) {
      case (?pid) pid == patientId;
      case null false;
    };
  };

  /// True if the caller is the owner of the triage session identified by
  /// `sessionId` (matched via the session's patientId against
  /// patientsByPrincipal) or an admin.
  func triageIsSessionOwnerOrAdmin(
    caller : Principal,
    sessionId : Common.TriageSessionId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (triageSessions.get(compareSessionId, sessionId)) {
      case null false;
      case (?s) triageIsPatientOrAdmin(caller, s.patientId);
    };
  };
};
