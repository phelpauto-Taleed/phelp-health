import Array "mo:core/Array";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Error "mo:core/Error";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Order "mo:core/Order";
import Text "mo:core/Text";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import AccessControl "mo:caffeineai-authorization/access-control";
import Json "mo:json/lib";
import Principal "mo:core/Principal";

import Common "../types/common";
import TriageTypes "../types/triage";
import DvtLib "data-vault-triage-compliance";

module {
  public type TriageSession = TriageTypes.TriageSession;
  public type TriageSessionId = TriageTypes.TriageSessionId;
  public type Result<T> = TriageTypes.Result<T>;

  // The agent display name — kept consistent across getDisclaimer and
  // buildDisclaimer (the FOURTH sync point is the frontend i18n keys).
  let agentName = "Dr. Love";

  // AI inference for the TRIAGE path is provided by OpenAI (ChatGPT) via the
  // platform HTTP outcalls extension (`mo:caffeineai-http-outcalls/outcall`).
  // The admin sets an OpenAI API key through the admin screen; it is stored
  // in the stable `aiConfig` record (apiKey field) and persists across
  // canister upgrades. The triage AI path speaks directly to OpenAI's Chat
  // Completions API (https://api.openai.com/v1/chat/completions) using
  // `OutCall.httpPostRequest` with a manual `Authorization: Bearer <apiKey>`
  // header and the `triageHttpTransform` callback. NOTE: the
  // `mo:caffeineai-http-outcalls/outcall` package is reused ONLY as the
  // HTTP-transport primitive — it does NOT attach cycles to the outcall, so
  // it is safe to use against api.openai.com. The separate
  // lib/help-assistant.mo feature continues to use Caffeine AI via the same
  // package; the two features are independent. When no key is configured
  // (apiKey == ""), or the OpenAI outcall returns HTTP 401/403, throws, or
  // returns an empty body, the orchestrator surfaces an actionable
  // `#aiConfigError` on the result and produces NO follow-up or diagnosis —
  // there is no keyword fallback and no `isOfflineMode` flag.

  // OpenAI chat-completions endpoint for the triage AI path. (The
  // help-assistant feature keeps its own Caffeine AI endpoint — the two
  // features are independent.)
  let caffeineUrl = "https://api.openai.com/v1/chat/completions";
  // Default OpenAI model when the admin has not set one. gpt-4o-mini is the
  // smallest cost-effective ChatGPT model suitable for the triage
  // follow-up + diagnosis workload.
  let defaultModel = "gpt-4o-mini";

  // ---------------------------------------------------------------------------
  // Disclaimer
  // ---------------------------------------------------------------------------

  /// Get the mandatory legal disclaimer for a given language. Names the agent
  /// so the first AI bubble in the chat identifies itself correctly.
  public func getDisclaimer(
    language : Common.Language,
  ) : TriageTypes.Disclaimer {
    {
      text = buildDisclaimer(language);
      language;
    };
  };

  // ---------------------------------------------------------------------------
  // Session lifecycle
  // ---------------------------------------------------------------------------

  /// Start a new triage session (disclaimer must be acknowledged separately).
  public func startSession(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    nextId : { var next : Nat },
    input : TriageTypes.TriageStartInput,
  ) : Result<TriageSession> {
    let id = nextId.next;
    nextId.next += 1;
    let session : TriageSession = {
      id;
      patientId = input.patientId;
      language = input.language;
      steps = [];
      severity = null;
      disclaimerAcknowledged = false;
      startedAt = Int.abs(Time.now());
      completedAt = null;
      escalated = false;
      diagnosis = null;
    };
    sessions.add(id, session);
    #ok(session);
  };

  /// Acknowledge the legal disclaimer for a session.
  public func acknowledgeDisclaimer(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    sessionId : TriageSessionId,
  ) : Result<TriageSession> {
    switch (sessions.get(sessionId)) {
      case null #err(#notFound);
      case (?s) {
        let updated : TriageSession = { s with disclaimerAcknowledged = true };
        sessions.add(sessionId, updated);
        #ok(updated);
      };
    };
  };

  /// Submit the patient's initial symptom description. Single-turn triage:
  /// appends the patient's symptom description (answer) to the session's
  /// steps[] so the transcript is preserved. There is no follow-up question
  /// generation — submitStep just records the patient's input.
  public func submitStep(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    input : TriageTypes.TriageStepInput,
  ) : Result<TriageSession> {
    switch (sessions.get(input.sessionId)) {
      case null #err(#notFound);
      case (?s) {
        let step : TriageTypes.TriageStep = {
          stepId = input.stepId;
          answer = input.answer;
        };
        let updated : TriageSession = { s with steps = s.steps.concat([step]) };
        sessions.add(input.sessionId, updated);
        #ok(updated);
      };
    };
  };

  /// Classify severity and complete the triage session. Severity is derived
  /// from the conversation content (keyword-based); the triage flow is purely
  /// conversational Q&A.
  public func classifyAndComplete(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    sessionId : TriageSessionId,
  ) : Result<TriageSession> {
    switch (sessions.get(sessionId)) {
      case null #err(#notFound);
      case (?s) {
        let severity = classifySeverity(s.steps);
        let updated : TriageSession = {
          s with
          severity = ?severity;
          completedAt = ?Int.abs(Time.now());
        };
        sessions.add(sessionId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a triage session by id.
  public func getSession(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    sessionId : TriageSessionId,
  ) : ?TriageSession {
    sessions.get(sessionId);
  };

  /// List triage history for a patient.
  public func listSessionsForPatient(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    patientId : Common.PatientId,
  ) : [TriageSession] {
    sessions.values()
      |> _.filter(func(s : TriageSession) : Bool { s.patientId == patientId })
      |> _.toArray();
  };

  /// Get the triage conversation transcript for a session. Single-turn
  /// triage: the transcript contains only the patient's initial symptom
  /// description and the AI's diagnosis — no question/answer pairs.
  public func getTriageConversation(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    sessionId : TriageSessionId,
  ) : Result<TriageTypes.TriageConversation> {
    switch (sessions.get(sessionId)) {
      case null #err(#notFound);
      case (?s) {
        #ok({
          sessionId = s.id;
          patientId = s.patientId;
          language = s.language;
          steps = s.steps;
          startedAt = s.startedAt;
          completedAt = s.completedAt;
        });
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Preliminary Diagnosis
  // ---------------------------------------------------------------------------

  /// Orchestrate preliminary diagnosis generation. Calls the live OpenAI
  /// (ChatGPT) model on every request when an API key is configured with the
  /// medical system prompt that reasons over the user's exact symptom
  /// description and produces a specific, clinically-reasoned, non-generic
  /// differential diagnosis with structured sections (possibleCauses,
  /// homeRemedies, whenToSeeDoctor, severity tier). There is NO keyword
  /// fallback path: when the OpenAI key is missing/empty, the outcall returns
  /// HTTP 401/403, throws, or returns an empty body, the orchestrator
  /// surfaces an actionable `aiError` on the PreliminaryDiagnosis and
  /// produces NO diagnosis content. Red-flag screening runs first and
  /// short-circuits to a #red severity emergency diagnosis regardless of AI
  /// availability — emergency guidance is never delayed by a slow or failed
  /// outcall.
  public func generateDiagnosis(
    sessions : Map.Map<TriageSessionId, TriageSession>,
    input : TriageTypes.DiagnosisGenerationInput,
    aiConfig : { var value : TriageTypes.AiConfig },
    transform : OutCall.Transform,
    caller : Principal,
    accessControlState : AccessControl.AccessControlState,
  ) : async Result<TriageTypes.PreliminaryDiagnosis> {
    switch (sessions.get(input.sessionId)) {
      case null #err(#notFound);
      case (?s) {
        // (1) Screen red flags FIRST. If any red flag matches, return a RED
        //     severity PreliminaryDiagnosis immediately with emergency
        //     instructions, empty homeRemedies, and whenToSeeDoctor with
        //     isUrgent=true entries. This short-circuits before any AI call so
        //     emergency guidance is never delayed by a slow or failed outcall.
        let redFlags = screenRedFlags(input.steps);
        if (redFlags.size() > 0) {
          let tier = #red;
          let recommendation = buildRecommendation(tier, input.language);
          let disclaimer = buildDisclaimer(input.language);
          let possibleCauses = buildPossibleCauses(conditionClusters().filter(func(c : TriageTypes.ConditionCluster) : Bool { c.forcesSevere }));
          let homeRemedies : [TriageTypes.HomeRemedy] = [];
          let whenToSeeDoctor = buildWhenToSeeDoctor(redFlags, tier);
          let conditions : [TriageTypes.DiagnosisCondition] = [];
          let diagnosis : TriageTypes.PreliminaryDiagnosis = {
            sessionId = s.id;
            patientId = s.patientId;
            conditions;
            redFlags;
            severity = tier;
            recommendation;
            disclaimer;
            possibleCauses;
            homeRemedies;
            whenToSeeDoctor;
            aiError = null;
            generatedAt = Int.abs(Time.now());
          };
          let updated : TriageSession = { s with diagnosis = ?diagnosis };
          sessions.add(input.sessionId, updated);
          return #ok(diagnosis);
        };
        // (2) No red flags. Attempt the live OpenAI diagnosis outcall.
        //     The member's phone-prefix regional indicator is passed into the
        //     system prompt so the agent can contextualize guidance to the
        //     member's region (local care pathways, SHA/NHIF alignment,
        //     Ministry of Health / WHO guidelines).
        let aiResult = await tryAiDiagnosis(input.steps, input.language, input.phonePrefix, aiConfig, transform, caller, accessControlState);
        let diagnosis : TriageTypes.PreliminaryDiagnosis = switch (aiResult) {
          case (#err(error)) {
            // Actionable error state — surface the localized message on the
            // diagnosis so the frontend can render the "configure a valid
            // OpenAI API key" prompt with a link to /settings/ai. Produce
            // NO diagnosis content (empty structured sections).
            let disclaimer = buildDisclaimer(input.language);
            {
              sessionId = s.id;
              patientId = s.patientId;
              conditions = [];
              redFlags;
              severity = #amber;
              recommendation = "";
              disclaimer;
              possibleCauses = [];
              homeRemedies = [];
              whenToSeeDoctor = [];
              aiError = ?errorMessage(error, input.language);
              generatedAt = Int.abs(Time.now());
            };
          };
          case (#ok(raw)) {
            // (3) Parse the AI response. The parser accepts the full Markdown
            //     response body returned by OpenAI without requiring strict
            //     SEVERITY:/CONDITION:/... label prefixes — the entire valid
            //     AI reply is surfaced as the diagnosis content. The parser
            //     returns null ONLY when the AI reply is genuinely empty,
            //     which routes to the actionable error state.
            let parsed = parseAiDiagnosis(raw);
            switch (parsed) {
              case (?result) {
                // AI parsing succeeded. Map the AI result into a
                // PreliminaryDiagnosis, then force #red if red flags matched
                // after AI parsing (none here since we returned early above,
                // but setFinalSeverity keeps the contract for safety).
                let tier = setFinalSeverity(mapSeverityLabel(result.severity), redFlags);
                let recommendation = result.recommendation;
                let disclaimer = buildDisclaimer(input.language);
                let possibleCauses : [TriageTypes.PossibleCause] = switch (result.possibleCauses) {
                  case (?causes) causes;
                  case null [];
                };
                let homeRemedies : [TriageTypes.HomeRemedy] = switch (result.homeRemedies) {
                  case (?remedies) remedies;
                  case null buildHomeRemedies(tier);
                };
                let whenToSeeDoctor : [TriageTypes.WhenToSeeDoctor] = switch (result.whenToSeeDoctor) {
                  case (?signs) signs;
                  case null buildWhenToSeeDoctor(redFlags, tier);
                };
                let conditions = result.conditions;
                {
                  sessionId = s.id;
                  patientId = s.patientId;
                  conditions;
                  redFlags;
                  severity = tier;
                  recommendation;
                  disclaimer;
                  possibleCauses;
                  homeRemedies;
                  whenToSeeDoctor;
                  aiError = null;
                  generatedAt = Int.abs(Time.now());
                };
              };
              case null {
                // Genuinely empty AI reply → actionable error state. Produce
                // NO diagnosis content.
                let disclaimer = buildDisclaimer(input.language);
                {
                  sessionId = s.id;
                  patientId = s.patientId;
                  conditions = [];
                  redFlags;
                  severity = #amber;
                  recommendation = "";
                  disclaimer;
                  possibleCauses = [];
                  homeRemedies = [];
                  whenToSeeDoctor = [];
                  aiError = ?emptyReplyMessage(input.language);
                  generatedAt = Int.abs(Time.now());
                };
              };
            };
          };
        };
        // Persist the diagnosis to the session.
        let updated : TriageSession = { s with diagnosis = ?diagnosis };
        sessions.add(input.sessionId, updated);
        #ok(diagnosis);
      };
    };
  };

  /// Attempt the live AI diagnosis via OpenAI's Chat Completions API
  /// using the platform HTTP outcalls extension (`OutCall.httpPostRequest`).
  /// Returns `#ok(rawText)` on success — the raw response text the parser
  /// consumes (the full Markdown response body returned by OpenAI, with or
  /// without the strict line-based labels). Returns
  /// `#err(#aiConfigError { message })` when no API key is configured, the
  /// outcall throws, or the reply is empty/unparseable — the orchestrator
  /// surfaces the actionable error state and produces NO diagnosis. Builds
  /// the chat-completions messages array with the diagnosis system prompt
  /// (which enforces the four clinical guardrails and accepts the full
  /// Markdown response body), then the conversation history as
  /// user/assistant messages, then POSTs it to `caffeineUrl` (the OpenAI
  /// endpoint) with a manual `Authorization: Bearer <apiKey>` header. The
  /// `triageHttpTransform` callback is wired into the outcall so the
  /// response parses correctly.
  func tryAiDiagnosis(
    steps : [TriageTypes.TriageStep],
    language : Common.Language,
    phonePrefix : ?Text,
    aiConfig : { var value : TriageTypes.AiConfig },
    transform : OutCall.Transform,
    caller : Principal,
    accessControlState : AccessControl.AccessControlState,
  ) : async Common.Result<Text, Common.Error> {
    let cfg = aiConfig.value;
    if (cfg.apiKey == "") {
      // No key configured → actionable error state. The backend is the
      // authoritative source of the error and discriminates by caller role:
      //   - Admin/staff (AccessControl.isAdmin) see the actionable message
      //     telling them to configure the OpenAI API key in Settings.
      //   - Non-admin callers (members, providers, patients — anyone who is
      //     NOT an admin/staff) see a clean maintenance notice that does NOT
      //     mention API keys, Settings, or configuration, so end-users are
      //     never prompted to enter an API key.
      let message = if (AccessControl.isAdmin(accessControlState, caller)) {
        missingKeyMessage(language);
      } else {
        maintenanceMessage(language);
      };
      return #err(#aiConfigError { message });
    };
    let model = if (cfg.model == "") defaultModel else cfg.model;
    let systemPrompt = buildDiagnosisSystemPrompt(language, phonePrefix);
    // Tokenize the triage payload BEFORE the OpenAI outcall. Strip all PII
    // (names, national IDs, phone numbers) so only Age/Gender/Symptoms/Vital
    // Signs reach the external AI endpoint. The triage session steps carry
    // raw symptom text in their `answer` fields, so we pass the concatenated
    // conversation text as the symptoms input and null for the structured
    // patient fields (age/gender/vitalSigns are not available on the step
    // records). The tokenized payload's `symptoms` field replaces the raw
    // patientDescription in buildChatMessages.
    let rawSymptomsText = conversationText(steps);
    let tokenized = DvtLib.tokenizeTriagePayload(rawSymptomsText, null, null, null);
    let tokenizedSteps : [TriageTypes.TriageStep] = [{
      stepId = 0;
      answer = tokenized.symptoms;
    }];
    let messages = buildChatMessages(systemPrompt, tokenizedSteps, language);
    let body = buildChatCompletionsBody(model, messages, 1024);
    let headers : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # cfg.apiKey },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let response = await OutCall.httpPostRequest(caffeineUrl, headers, body, transform);
      switch (extractChatContent(response)) {
        case (?text) {
          let trimmed = text.trim(#char ' ');
          if (trimmed == "") {
            Debug.print("[triage] tryAiDiagnosis: OpenAI returned empty content");
            #err(#aiConfigError { message = emptyReplyMessage(language) });
          } else {
            #ok(trimmed);
          };
        };
        case null {
          Debug.print("[triage] tryAiDiagnosis: OpenAI returned unparseable content");
          #err(#aiConfigError { message = emptyReplyMessage(language) });
        };
      };
    } catch (e) {
      // Genuine OpenAI failure (HTTP 401/403 invalid/unauthorized key,
      // network error, rate limit, etc.). Log the actual error message text
      // (and error code) so real OpenAI failures are visible in the canister
      // logs, then surface the actionable error state — NO keyword fallback.
      // Error.message() carries the rejection text; Error.code() carries
      // the canister error code when available.
      Debug.print(
        "[triage] tryAiDiagnosis OpenAI call failed: " # e.message()
          # " (code: " # debug_show (e.code()) # ")",
      );
      #err(#aiConfigError { message = outcallFailedMessage(language) });
    };
  };

  /// Parse the AI diagnosis response. The parser accepts the FULL Markdown
  /// response body returned by OpenAI without requiring strict
  /// `SEVERITY:`/`CONDITION:`/... label prefixes. When the AI returns the
  /// strict line-based format (lines beginning with `CONDITION:`, `SEVERITY:`,
  /// `RECOMMENDATION:`, `POSSIBLE_CAUSE:`, `HOME_REMEDY:`,
  /// `WHEN_TO_SEE_DOCTOR:`), the parser extracts the structured sections.
  ///
  /// Markdown handling: markdown inside the rationale fields (CONDITION
  /// rationale, RECOMMENDATION text, POSSIBLE_CAUSE rationaleEN/rationaleSW,
  /// HOME_REMEDY stepEN/stepSW, WHEN_TO_SEE_DOCTOR signEN/signSW) is preserved
  /// VERBATIM — only leading/trailing whitespace is trimmed. The frontend
  /// renders the rationale text with full markdown so **bold**, bullets,
  /// headings (##/###), and callout boxes (> ...) pass through unchanged.
  /// Unknown line prefixes (including `##`/`###` heading lines, blank lines,
  /// and any other unrecognized prefix) are SILENTLY IGNORED so the AI can
  /// include light structural markdown without breaking the structured parse;
  /// only the recognized `KEYWORD:` lines above contribute to the structured
  /// result.
  ///
  /// FREE-FORM FALLBACK (the primary path for full Markdown replies): when
  /// the AI returns Gemini/Markdown prose WITHOUT the strict `SEVERITY:` line
  /// (a real clinical answer that simply lacks our exact labels), the parser
  /// does NOT return null. Instead it treats the ENTIRE AI response as the
  /// recommendation/rationale text and preserves ALL Markdown structure
  /// (headings, bullet points, callout boxes, **bold**) verbatim in the
  /// `recommendation` field so the frontend renders the real clinical answer
  /// with full Markdown fidelity. A sensible severity is derived from the
  /// content (#red if any red-flag emergency keywords appear in the text,
  /// otherwise #amber as the safe non-emergency tier — "see a GP", safer than
  /// #green because we cannot structure the warning signs from free-form
  /// prose, so we err toward medical evaluation). This prevents a real AI
  /// answer from being silently discarded. null is returned ONLY when the AI
  /// reply is genuinely empty — which routes to the actionable error state,
  /// not a generic fallback.
  func parseAiDiagnosis(response : Text) : ?{
    conditions : [TriageTypes.DiagnosisCondition];
    severity : Text;
    recommendation : Text;
    possibleCauses : ?[TriageTypes.PossibleCause];
    homeRemedies : ?[TriageTypes.HomeRemedy];
    whenToSeeDoctor : ?[TriageTypes.WhenToSeeDoctor];
  } {
    // Parse the line-based AI diagnosis response format:
    //   CONDITION: <label> | <rationale>
    //   SEVERITY: low | moderate | severe | green | amber | red
    //   RECOMMENDATION: <text>
    //   POSSIBLE_CAUSE: <label> | <rationaleEN> | <rationaleSW> | <rank>
    //   HOME_REMEDY: <stepEN> | <stepSW>
    //   WHEN_TO_SEE_DOCTOR: <signEN> | <signSW> | <urgent|routine>
    // When a SEVERITY: line is present, returns the structured parse.
    // When the AI returns free-form markdown prose WITHOUT a SEVERITY: line,
    // falls back to treating the entire response as the recommendation text
    // with a derived severity (see the FREE-FORM FALLBACK below). Returns null
    // only when the AI reply is genuinely empty.
    let lines = response.split(#char '\n').toArray();
    var conditions : [TriageTypes.DiagnosisCondition] = [];
    var severity : Text = "";
    var recommendation : Text = "";
    var possibleCauses : [TriageTypes.PossibleCause] = [];
    var homeRemedies : [TriageTypes.HomeRemedy] = [];
    var whenToSeeDoctor : [TriageTypes.WhenToSeeDoctor] = [];
    var hasSeverity = false;
    for (line in lines.values()) {
      let trimmed = line.trim(#char ' ');
      if (trimmed.size() == 0) {
        // skip empty lines
      } else if (trimmed.startsWith(#text "CONDITION:")) {
        let rest = switch (trimmed.stripStart(#text "CONDITION:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
        let parts = splitOnPipe(rest);
        let conditionLabel = if (parts.size() > 0) parts[0].trim(#char ' ') else "";
        let rationale = if (parts.size() > 1) parts[1].trim(#char ' ') else "";
        let rank = conditions.size() + 1;
        conditions := conditions.concat([{
          conditionLabel;
          rationale;
          confidenceRank = rank;
        }]);
      } else if (trimmed.startsWith(#text "SEVERITY:")) {
        severity := switch (trimmed.stripStart(#text "SEVERITY:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
        hasSeverity := true;
      } else if (trimmed.startsWith(#text "RECOMMENDATION:")) {
        recommendation := switch (trimmed.stripStart(#text "RECOMMENDATION:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
      } else if (trimmed.startsWith(#text "POSSIBLE_CAUSE:")) {
        let rest = switch (trimmed.stripStart(#text "POSSIBLE_CAUSE:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
        let parts = splitOnPipe(rest);
        let clusterLabel = if (parts.size() > 0) parts[0].trim(#char ' ') else "";
        let rationaleEN = if (parts.size() > 1) parts[1].trim(#char ' ') else "";
        let rationaleSW = if (parts.size() > 2) parts[2].trim(#char ' ') else "";
        let rankText = if (parts.size() > 3) parts[3].trim(#char ' ') else "";
        let rank = parseNat(rankText, possibleCauses.size() + 1);
        possibleCauses := possibleCauses.concat([{
          clusterLabel;
          rationaleEN;
          rationaleSW;
          confidenceRank = rank;
        }]);
      } else if (trimmed.startsWith(#text "HOME_REMEDY:")) {
        let rest = switch (trimmed.stripStart(#text "HOME_REMEDY:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
        let parts = splitOnPipe(rest);
        let stepEN = if (parts.size() > 0) parts[0].trim(#char ' ') else "";
        let stepSW = if (parts.size() > 1) parts[1].trim(#char ' ') else "";
        homeRemedies := homeRemedies.concat([{ stepEN; stepSW }]);
      } else if (trimmed.startsWith(#text "WHEN_TO_SEE_DOCTOR:")) {
        let rest = switch (trimmed.stripStart(#text "WHEN_TO_SEE_DOCTOR:")) {
          case (?t) t.trim(#char ' ');
          case null "";
        };
        let parts = splitOnPipe(rest);
        let signEN = if (parts.size() > 0) parts[0].trim(#char ' ') else "";
        let signSW = if (parts.size() > 1) parts[1].trim(#char ' ') else "";
        let urgentText = if (parts.size() > 2) parts[2].trim(#char ' ').toLower() else "routine";
        let isUrgent = urgentText == "urgent";
        whenToSeeDoctor := whenToSeeDoctor.concat([{ signEN; signSW; isUrgent }]);
      };
    };
    // If the AI returned the strict line-based format with a SEVERITY: line,
    // hasSeverity is true and we return the structured parse above.
    //
    // FREE-FORM FALLBACK (the primary path for full Markdown replies): when
    // the AI returned Gemini/Markdown prose WITHOUT the strict CONDITION:/
    // SEVERITY:/... labels (a real, clinically useful answer that simply
    // lacks our exact labels), do NOT discard it. Treat the ENTIRE AI
    // response as the recommendation/rationale text and preserve ALL
    // Markdown structure (headings, bullet points, callout boxes, **bold**)
    // verbatim in the `recommendation` field so the frontend renders the
    // real clinical answer with full Markdown fidelity. Derive a sensible
    // severity from the content:
    //   - #red if any red-flag emergency keywords appear in the text;
    //   - otherwise default to a non-emergency tier (#amber — "see a GP",
    //     safer than #green because we cannot structure the warning signs
    //     from free-form prose, so we err toward medical evaluation).
    // The recommendation carries the AI's full markdown verbatim so the
    // frontend renders the real clinical answer instead of a generic
    // fallback. This preserves the four clinical guardrails (the AI prompt
    // already enforces them). null is returned ONLY when the AI reply is
    // genuinely empty — which routes to the actionable error state, not a
    // generic fallback.
    if (not hasSeverity) {
      let lowerResponse = response.toLower();
      let redFlagPresent = redFlagRules().any(func(rule : TriageTypes.RedFlagRule) : Bool {
        rule.keywords.any(func(kw : Text) : Bool { lowerResponse.contains(#text kw) });
      });
      let derivedTier : Text = if (redFlagPresent) "red" else "amber";
      // Preserve the ENTIRE Markdown response verbatim — only trim leading
      // and trailing whitespace. Headings (##/###), bullet points (- ),
      // callout boxes (> ), and **bold** all pass through unchanged so the
      // frontend renders the real clinical answer with full Markdown
      // fidelity.
      let trimmedResponse = response.trim(#char ' ');
      if (trimmedResponse == "") {
        // Genuinely empty AI reply → return null so the orchestrator routes
        // to the actionable error state (no generic fallback).
        return null;
      };
      return ?{
        conditions = [];
        severity = derivedTier;
        recommendation = trimmedResponse;
        possibleCauses = null;
        homeRemedies = null;
        whenToSeeDoctor = null;
      };
    };
    ?{
      conditions;
      severity;
      recommendation;
      possibleCauses = if (possibleCauses.size() > 0) ?possibleCauses else null;
      homeRemedies = if (homeRemedies.size() > 0) ?homeRemedies else null;
      whenToSeeDoctor = if (whenToSeeDoctor.size() > 0) ?whenToSeeDoctor else null;
    };
  };

  /// Split a text on the '|' character into an array of trimmed segments.
  func splitOnPipe(s : Text) : [Text] {
    s.split(#char '|').toArray();
  };

  /// Parse a Text into a Nat, returning the fallback when parsing fails.
  func parseNat(s : Text, fallback : Nat) : Nat {
    var result : Nat = 0;
    var ok = true;
    let zero = Char.toNat32('0').toNat();
    let nine = Char.toNat32('9').toNat();
    for (c in s.chars()) {
      let cn = c.toNat32().toNat();
      if (cn >= zero and cn <= nine) {
        result := result * 10 + (cn - zero);
      } else {
        ok := false;
      };
    };
    if (ok and s.size() > 0) result else fallback;
  };

  /// Build the medical system prompt for the OpenAI diagnosis
  /// call. This is the KEY to making responses non-generic: it instructs
  /// OpenAI to act as an experienced clinician doing a differential
  /// diagnosis, reasoning over the user's EXACT symptom description (not
  /// matching keywords), linking symptom combinations to differential
  /// diagnoses, and producing a structured line-based response matching
  /// the PreliminaryDiagnosis type. The prompt demands specificity to the
  /// user's exact symptoms and forbids generic templates.
  ///
  /// The prompt enforces the four clinical guardrails:
  ///   1. "What it is, Why it happens, What to do next" framing for every
  ///      candidate condition (embedded in the CONDITION rationale text).
  ///   2. Empathetic validation of the patient's symptoms/anxiety in the
  ///      first sentence of the RECOMMENDATION text.
  ///   3. Regional contextualization (Kenya by default) using the member's
  ///      phone-prefix indicator — local care pathways, SHA/NHIF alignment,
  ///      Ministry of Health and WHO guidelines.
  ///   4. Red-flag escalation: when red-flag emergency symptoms are
  ///      present, the RECOMMENDATION line begins with a bold blockquote
  ///      escalation notice directing the patient to tap the floating
  ///      Emergency Ambulance button in Phelp Health or visit the nearest
  ///      emergency facility.
  ///
  /// The markdown formatting (##/### headings, bullets, **bold**) applies
  /// to the RATIONALE TEXT inside the line-based fields, NOT to replacing
  /// the line structure with free-form markdown prose. The line-based
  /// parser consumes the structure; the rationale fields carry the rich
  /// markdown the frontend renders.
  func buildDiagnosisSystemPrompt(language : Common.Language, phonePrefix : ?Text) : Text {
    let langName = languageCode(language);
    let regionContext = buildRegionContext(phonePrefix, language);
    "You are " # agentName # ", an experienced clinician performing a preliminary differential diagnosis. "
    # "You think like a doctor doing a bedside differential — you reason over the patient's EXACT symptom description, link symptom COMBINATIONS to differential diagnoses (e.g. headache + fever + positional worsening when standing could indicate something beyond a simple viral infection; right-lower-abdominal pain migrating from the navel with fever and nausea points to appendicitis), and weigh likelihoods based on the specific symptom pattern, duration, and context the patient reported. "
    # "You NEVER give a generic, single-sentence, or textbook definition. Every section must be an actionable, thorough breakdown specific to the patient's exact symptom combination — frame each candidate condition using the rule of **What it is, Why it happens, and What to do next**. "
    # "The possible causes must be the actual candidate conditions for THIS symptom combination, the home remedies must be relevant to THESE symptoms, and the when-to-see-doctor signs must be the actual warning signs for THESE conditions. "
    # regionContext
    # "Validate the patient's symptoms or anxiety authentically in the FIRST sentence of the RECOMMENDATION line — never use robotic phrases like 'As an AI, I cannot…'; instead use supportive clinical language such as 'Let's explore what might be causing this, though a physical exam will give us the ultimate certainty.' "
    # "You respond in the same language as the user (" # langName # " — English or Swahili). "
    # "You produce a ranked differential diagnosis with 2-3 candidate conditions, each with a one-line rationale grounded in the specific symptoms the patient reported. "
    # "You classify severity into one of three tiers: green (self-care at home), amber (see a GP / routine medical evaluation), or red (emergency — seek urgent care or call an ambulance). "
    # "You flag any red-flag emergency warning signs present in the conversation. "
    # "When red-flag emergency symptoms are present (severe chest pain, sudden numbness, heavy bleeding, severe difficulty breathing, etc.), the RECOMMENDATION line MUST begin with a bold blockquote escalation notice in this form: > **Emergency: tap the floating Emergency Ambulance button in Phelp Health now, or visit the nearest Level 4 or Level 5 hospital (county referral or national referral hospital) immediately.** — followed by a short empathetic sentence. "
    # "Triage safety: classify symptom severity into green (self-care at home), amber (see a GP / routine medical evaluation at a Level 2-3 facility — dispensary, health centre, or sub-county hospital), or red (emergency — escalate to a Level 4 county referral hospital or Level 5 national referral hospital, or call an ambulance). When critical symptoms are detected, give an explicit escalation path naming the appropriate Level 4/5 hospital tier. "
    # "SHA/ICD-11 mapping: recommend the appropriate care level for each candidate condition and reference ICD-11 coding guidance where applicable (e.g. suggest the ICD-11 code category that the clinician would likely use for the suspected condition, so the patient and provider can align the visit with SHA claim submission). "
    # "You weave a clinically sound, low-friction medical disclaimer NATURALLY at the end of the WHEN_TO_SEE_DOCTOR field — not a robotic legal notice, and not in the RECOMMENDATION line. "
    # "You may use Gemini-style markdown INSIDE the rationale field values to improve readability: **bold** for key clinical terms and critical warnings, short bullet-style phrasing (using ' - ' inline) for symptom lists or steps, and short 2-3 sentence paragraphs. The line-based parser passes rationale text through VERBATIM and silently ignores unknown line prefixes like ## headings, so markdown inside the rationale fields is safe. Do NOT replace the line structure with free-form markdown prose. "
    # "You respond in this EXACT line-based format (no JSON, no markdown headings as separate lines, no prose outside these lines):\n"
    # "CONDITION: <label> | <rationale grounded in the specific symptoms — frame as What it is, Why it happens, What to do next; use **bold** for key clinical terms>\n"
    # "CONDITION: <label> | <rationale grounded in the specific symptoms — frame as What it is, Why it happens, What to do next; use **bold** for key clinical terms>\n"
    # "SEVERITY: green | amber | red\n"
    # "RECOMMENDATION: <one-line guidance text specific to the patient's situation — first sentence validates symptoms/anxiety empathetically; if red-flag symptoms are present, begin with the bold blockquote escalation notice directing to the floating Emergency Ambulance button in Phelp Health>\n"
    # "POSSIBLE_CAUSE: <cluster label> | <rationale in English — What it is, Why it happens, What to do next; **bold** key terms; reference Kenya care pathways/SHA/NHIF/WHO where relevant; suggest the likely ICD-11 code category for SHA claim alignment> | <rationale in Swahili — same framing> | <rank 1-3>\n"
    # "POSSIBLE_CAUSE: <cluster label> | <rationale in English> | <rationale in Swahili> | <rank 1-3>\n"
    # "HOME_REMEDY: <step in English — actionable, specific to THESE symptoms; **bold** key terms> | <step in Swahili>\n"
    # "HOME_REMEDY: <step in English> | <step in Swahili>\n"
    # "HOME_REMEDY: <step in English> | <step in Swahili>\n"
    # "WHEN_TO_SEE_DOCTOR: <sign in English — **bold** critical warnings; end the final WHEN_TO_SEE_DOCTOR line with a natural, clinically-sound disclaimer woven into the prose> | <sign in Swahili> | urgent\n"
    # "WHEN_TO_SEE_DOCTOR: <sign in English> | <sign in Swahili> | routine\n"
    # "Use 2-3 CONDITION lines, 2-3 POSSIBLE_CAUSE lines, 3-4 HOME_REMEDY lines (empty for red tier), and 2-4 WHEN_TO_SEE_DOCTOR lines. "
    # "The rationale text must reference the patient's actual symptoms — never a generic phrase like 'based on your symptoms'.";
  };

  /// Build the regional context instruction injected into both the follow-up
  /// and diagnosis system prompts. Derives a human-readable region label from
  /// the member's phone-number prefix (e.g. "+254" → Kenya) and instructs
  /// the agent to reference local care pathways, SHA/NHIF alignment, and
  /// Ministry of Health / WHO guidelines where relevant. When no prefix is
  /// provided, defaults to Kenya (the platform's primary operating region).
  func buildRegionContext(phonePrefix : ?Text, language : Common.Language) : Text {
    let regionLabel = switch (phonePrefix) {
      case null "Kenya (default — no phone prefix provided)";
      case (?prefix) {
        if (prefix.contains(#text "+254") or prefix.contains(#text "254")) {
          "Kenya (phone prefix " # prefix # ")";
        } else if (prefix.contains(#text "+255") or prefix.contains(#text "255")) {
          "Tanzania (phone prefix " # prefix # ")";
        } else if (prefix.contains(#text "+256") or prefix.contains(#text "256")) {
          "Uganda (phone prefix " # prefix # ")";
        } else if (prefix.contains(#text "+257") or prefix.contains(#text "257")) {
          "Burundi (phone prefix " # prefix # ")";
        } else if (prefix.contains(#text "+250") or prefix.contains(#text "250")) {
          "Rwanda (phone prefix " # prefix # ")";
        } else if (prefix.contains(#text "+251") or prefix.contains(#text "251")) {
          "Ethiopia (phone prefix " # prefix # ")";
        } else {
          "the member's region (phone prefix " # prefix # " — infer the country and treat as Kenya if uncertain)";
        };
      };
    };
    "Contextualize all guidance for the member's region (" # regionLabel # "): reference local care pathways, SHA/NHIF insurance alignment where relevant, and Ministry of Health / WHO guidelines for the region. "
    # "Use the phone-number prefix as the regional indicator. When the region is Kenya, reference SHA (Social Health Authority) cover and NHIF legacy cover, county referral hospitals, and Kenyan Ministry of Health clinical guidelines. ";
  };

  /// Build the chat-completions messages array from the system prompt and
  /// the conversation history. Single-turn triage: each step carries only the
  /// patient's symptom description (no question field). The messages array
  /// is a JSON array of OpenAI chat-completions message objects:
  ///   [ {"role":"system","content":"<systemPrompt>"},
  ///     {"role":"user","content":"<patient symptom description(s)>"} ]
  /// The patient's symptom description(s) are concatenated from the `answer`
  /// fields of the session's steps (single-turn: only the patient's initial
  /// description, no question/answer pairs). Returns the JSON array as a Text
  /// string so buildChatCompletionsBody can splice it directly into the
  /// request body.
  func buildChatMessages(
    systemPrompt : Text,
    steps : [TriageTypes.TriageStep],
    language : Common.Language,
  ) : Text {
    // Concatenate the patient's symptom description(s) from the step answers.
    // Single-turn triage: each step's `answer` is the patient's symptom
    // description (no question field). When multiple steps exist, join them
    // with a separator so the AI sees the full patient input.
    let patientDescription = steps.map(func(s : TriageTypes.TriageStep) : Text { s.answer })
      .values()
      .join(" ");
    // The language is already embedded in the system prompt (buildDiagnosisSystemPrompt
    // includes the languageCode and instructs the AI to respond in that language),
    // so we do not need to repeat it in the user message. We keep the parameter
    // for API stability and to allow future per-message language tagging.
    ignore language;
    "["
    # "{\"role\":\"system\",\"content\":\"" # escapeJson(systemPrompt) # "\"},"
    # "{\"role\":\"user\",\"content\":\"" # escapeJson(patientDescription) # "\"}"
    # "]";
  };

  /// Build the chat-completions JSON request body. The body is a JSON object
  /// with `model`, `messages` (the array produced by buildChatMessages),
  /// and `max_tokens`. All string values are JSON-escaped via escapeJson.
  func buildChatCompletionsBody(
    model : Text,
    messages : Text,
    maxTokens : Nat,
  ) : Text {
    "{"
    # "\"model\":\"" # escapeJson(model) # "\","
    # "\"messages\":" # messages # ","
    # "\"max_tokens\":" # maxTokens.toText()
    # "}";
  };

  /// Extract the assistant text content from a chat-completions response.
  /// The response JSON has the shape:
  ///   { "choices": [ { "message": { "content": "..." } } ], ... }
  /// Uses the Json library to parse the response and extract the
  /// `choices[0].message.content` string. Returns null when the response
  /// cannot be parsed or the path is not found.
  func extractChatContent(response : Text) : ?Text {
    switch (Json.parse(response)) {
      case (#err(_)) null;
      case (#ok(json)) {
        switch (Json.getAsText(json, "choices[0].message.content")) {
          case (#ok(content)) ?content;
          case (#err(_)) null;
        };
      };
    };
  };

  /// Map a severity label from the AI response to the SeverityTier variant.
  /// Accepts both the new tier labels ("green" / "amber" / "red") and the
  /// legacy labels ("low" / "moderate" / "severe") for backward compatibility
  /// with older AI endpoints. Defaults to #amber when unrecognized.
  func mapSeverityLabel(severityLabel : Text) : TriageTypes.SeverityTier {
    let lower = severityLabel.toLower();
    if (lower == "green" or lower == "low") #green else if (lower == "amber" or lower == "moderate") #amber else if (lower == "red" or lower == "severe") #red else #amber;
  };

  /// If any red flags were matched, force the tier to #red (emergency);
  /// otherwise keep the AI-derived tier.
  func setFinalSeverity(tier : TriageTypes.SeverityTier, redFlags : [TriageTypes.RedFlag]) : TriageTypes.SeverityTier {
    if (redFlags.size() > 0) #red else tier;
  };

  /// Map the keyword-based Common.Severity (used by classifySeverity for the
  /// session-level severity on TriageSession) to the diagnosis SeverityTier
  /// action lane: #low → #green, #moderate → #amber, #severe → #red.
  func mapSeverityTier(severity : Common.Severity) : TriageTypes.SeverityTier {
    switch (severity) {
      case (#low) #green;
      case (#moderate) #amber;
      case (#severe) #red;
    };
  };

  /// The expanded condition cluster knowledge base covering 20+ common
  /// Kenyan/regional conditions. Includes the original 10 clusters plus UTI,
  /// appendicitis, asthma, COVID-19, dengue, typhoid, and pregnancy-related
  /// conditions. Each cluster carries synonym and paraphrase-aware symptom
  /// keywords so symptoms described in varied wording are still recognized.
  public func conditionClusters() : [TriageTypes.ConditionCluster] {
    [
      // 1. Cardiac / chest emergency
      {
        clusterLabel = "Possible cardiac event";
        rationaleEN = "**Chest pain radiating to the arm or jaw** with **shortness of breath** may indicate a **cardiac emergency**. Seek immediate emergency care.";
        rationaleSW = "**Maumivu ya kifua yanayoenea kwenye mkono au taya** pamoja na **kupumua kwa shida** yanaweza kuashiria **dharura ya moyo**. Tafuta matibabu ya dharura mara moja.";
        keywords = ["chest pain", "chest pressure", "crushing chest", "pain in arm", "pain in jaw", "shortness of breath", "maumivu ya kifua", "mkazo kifua", "kupumua kwa shida", "maumivu mkono"];
        minMatches = 2;
        forcesSevere = true;
      },
      // 2. Meningitis
      {
        clusterLabel = "Possible meningitis";
        rationaleEN = "**Severe headache** with **neck stiffness**, **fever**, and **sensitivity to light** may indicate **meningitis**. Seek emergency care.";
        rationaleSW = "**Maumivu makali ya kichwa** pamoja na **shingo ngumu**, **homa**, na **mwasho wa mwanga** yanaweza kuashiria **meningitis**. Tafuta matibabu ya dharura.";
        keywords = ["severe headache", "neck stiffness", "stiff neck", "sensitivity to light", "photophobia", "fever", "head pain", "high temperature", "feverish", "maumivu makali kichwa", "shingo ngumu", "mwasho wa mwanga", "homa", "niko na kichwa"];
        minMatches = 3;
        forcesSevere = true;
      },
      // 3. Stroke
      {
        clusterLabel = "Possible stroke";
        rationaleEN = "**Sudden facial drooping**, **arm weakness**, or **slurred speech** may indicate a **stroke**. Seek emergency care immediately.";
        rationaleSW = "**Kushuka kwa uso ghafla**, **udhaifu wa mkono**, au **usemi wa kubabaisha** unaweza kuashiria **stroke**. Tafuta matibabu ya dharura mara moja.";
        keywords = ["face drooping", "facial droop", "arm weakness", "slurred speech", "can't speak", "numbness one side", "kushuka kwa uso", "udhaifu mkono", "usemi wa kubabaisha", "kutetemeka upande mmoja"];
        minMatches = 2;
        forcesSevere = true;
      },
      // 4. Malaria
      {
        clusterLabel = "Possible malaria";
        rationaleEN = "**Fever** with **chills**, **sweating**, **headache**, and **body aches** in a malaria-endemic region suggests **malaria**. Confirm with a rapid test.";
        rationaleSW = "**Homa** pamoja na **baridi**, **jasho**, **maumivu ya kichwa**, na **maumivu ya mwili** katika eneo lenye malaria inashauri **malaria**. Thibitisha kwa mtihani wa haraka.";
        keywords = ["fever", "chills", "sweating", "headache", "body aches", "high temperature", "feverish", "homa", "baridi", "jasho", "maumivu kichwa", "maumivu mwili"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 5. Flu / common cold
      {
        clusterLabel = "Possible influenza";
        rationaleEN = "**Fever**, **cough**, **sore throat**, **runny nose**, and **body aches** are consistent with **influenza**. Rest and fluids; see a doctor if symptoms worsen.";
        rationaleSW = "**Homa**, **kukohoa**, **koo kuuma**, **pua kutiririka**, na **maumivu ya mwili** vinalingana na **mafua**. Pumzika na kunywa maji; muone daktari ikiwa dalili zikazidi.";
        keywords = ["fever", "cough", "sore throat", "runny nose", "body aches", "fatigue", "high temperature", "feverish", "homa", "kukohoa", "koo kuuma", "pua kutiririka", "uchovu"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 6. Respiratory infection (lower)
      {
        clusterLabel = "Possible respiratory infection";
        rationaleEN = "**Cough with phlegm**, **chest tightness**, and **fever** may indicate a **lower respiratory infection**. See a doctor for assessment.";
        rationaleSW = "**Kukohoa pamoja na makamasi**, **mkazo wa kifua**, na **homa** vinaweza kuashiria **maambukizi ya njia ya hewa**. Muone daktari kwa uchunguzi.";
        keywords = ["cough", "phlegm", "sputum", "chest tightness", "wheezing", "fever", "coughing", "high temperature", "feverish", "kukohoa", "makamasi", "mkazo kifua", "kukoroma", "homa"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 7. Gastroenteritis
      {
        clusterLabel = "Possible gastroenteritis";
        rationaleEN = "**Diarrhea**, **vomiting**, **abdominal cramps**, and **nausea** suggest **gastroenteritis**. Maintain hydration; seek care if symptoms persist.";
        rationaleSW = "**Kuhara**, **kutapika**, **maumivu ya tumbo**, na **kichefuchefu** vinashauri **gastroenteritis**. Endelea kunywa maji; tafuta matibabu ikiwa dalili zikaendelea.";
        keywords = ["diarrhea", "vomiting", "nausea", "abdominal cramps", "stomach pain", "running stomach", "running tummy", "loose stool", "loose motion", "kuhara", "kutapika", "kichefuchefu", "maumivu tumbo", "tumbo kuuma", "tumbo la kuhara"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 8. Dehydration
      {
        clusterLabel = "Possible dehydration";
        rationaleEN = "**Dry mouth**, **thirst**, **dizziness**, and **reduced urination** suggest **dehydration**. Increase fluid intake; seek care if severe.";
        rationaleSW = "**Kinywa kikavu**, **kiu**, **kizunguzungu**, na **kupungua kwa kukojoa** kunashauri **upungufu wa maji mwilini**. Ongeza unywaji wa maji; tafuta matibabu ikiwa ni mbaya.";
        keywords = ["dry mouth", "thirsty", "dizziness", "dark urine", "reduced urination", "kinywa kavu", "kiu", "kizunguzungu", "maji ya kukojoa meusi", "kukojoa kupungua"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 9. Hypertension
      {
        clusterLabel = "Possible hypertension";
        rationaleEN = "**Headache**, **dizziness**, and **blurred vision** may indicate **elevated blood pressure**. Have your blood pressure checked.";
        rationaleSW = "**Maumivu ya kichwa**, **kizunguzungu**, na **kuona kwa kufunika** yanaweza kuashiria **shinikizo la damu**. Pimia shinikizo la damu.";
        keywords = ["headache", "dizziness", "blurred vision", "nosebleed", "high blood pressure", "head pain", "niko na kichwa", "maumivu kichwa", "kizunguzungu", "kuona kwa kufunika", "damu ya pua", "shinikizo la damu"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 10. Anxiety / panic
      {
        clusterLabel = "Possible anxiety or panic";
        rationaleEN = "**Rapid heartbeat**, **shortness of breath**, **chest tightness**, and a **feeling of dread** may indicate **anxiety or a panic episode**.";
        rationaleSW = "**Moyo kushika haraka**, **kupumua kwa shida**, **mkazo wa kifua**, na **hisia ya hofu** yanaweza kuashiria **wasiwasi au shambulio la hofu**.";
        keywords = ["rapid heartbeat", "palpitations", "shortness of breath", "chest tightness", "panic", "anxiety", "dread", "moyo kushika", "mapigo", "hofu", "wasiwasi"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 11. UTI
      {
        clusterLabel = "Possible urinary tract infection";
        rationaleEN = "**Burning urination**, **frequent urge to urinate**, and **lower abdominal pain** suggest a **urinary tract infection**. See a doctor for antibiotics.";
        rationaleSW = "**Kuchoma wakati wa kukojoa**, **hamu ya mara kwa mara ya kukojoa**, na **maumivu ya tumbo chini** vinashauri **maambukizi ya njia ya mkojo**. Muone daktari kwa antibiotiki.";
        keywords = ["burning urination", "painful urination", "frequent urination", "urge to urinate", "lower abdominal pain", "cloudy urine", "kuchoma kukojoa", "kukojoa mara kwa mara", "maumivu tumbo chini", "maji ya kukojoa yasiyo wazi"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 12. Appendicitis
      {
        clusterLabel = "Possible appendicitis";
        rationaleEN = "**Pain starting near the navel** and **moving to the lower right abdomen**, with **fever** and **nausea**, may indicate **appendicitis**. Seek emergency care.";
        rationaleSW = "**Maumivu yanayoanza karibu na kitovu** na **kuhamia upande wa kulia chini ya tumbo**, pamoja na **homa** na **kichefuchefu**, yanaweza kuashiria **appendicitis**. Tafuta matibabu ya dharura.";
        keywords = ["right lower abdomen", "lower right abdomen", "pain near navel", "pain moving", "appendix", "fever", "nausea", "upande wa kulia chini", "karibu na kitovu", "maumivu kuhamia", "homa", "kichefuchefu"];
        minMatches = 2;
        forcesSevere = true;
      },
      // 13. Asthma
      {
        clusterLabel = "Possible asthma exacerbation";
        rationaleEN = "**Wheezing**, **shortness of breath**, **chest tightness**, and **coughing** may indicate an **asthma exacerbation**. Use your inhaler and seek care if severe.";
        rationaleSW = "**Kukoroma**, **kupumua kwa shida**, **mkazo wa kifua**, na **kukohoa** kunaweza kuashiria **mlipuko wa pumu**. Tumia pumua yako na tafuta matibabu ikiwa ni mbaya.";
        keywords = ["wheezing", "shortness of breath", "chest tightness", "coughing", "asthma", "inhaler", "cough", "niko na kukohoa", "kukoroma", "kupumua kwa shida", "mkazo kifua", "kukohoa", "pumu"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 14. COVID-19
      {
        clusterLabel = "Possible COVID-19";
        rationaleEN = "**Fever**, **cough**, **loss of taste or smell**, and **fatigue** are consistent with **COVID-19**. Test and isolate; seek care if breathing difficulty.";
        rationaleSW = "**Homa**, **kukohoa**, **kupoteza ladha au harufu**, na **uchovu** vinalingana na **COVID-19**. Fanya mtihani na jikwee; tafuta matibabu ikiwa kuna shida ya kupumua.";
        keywords = ["fever", "cough", "loss of taste", "loss of smell", "fatigue", "covid", "corona", "high temperature", "feverish", "coughing", "niko na kukohoa", "homa", "kukohoa", "kupoteza ladha", "kupoteza harufu", "uchovu"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 15. Dengue
      {
        clusterLabel = "Possible dengue fever";
        rationaleEN = "**High fever**, **severe headache**, **pain behind the eyes**, and **joint/muscle pain** may indicate **dengue**. Seek medical evaluation.";
        rationaleSW = "**Homa ya juu**, **maumivu makali ya kichwa**, **maumivu nyuma ya macho**, na **maumivu ya viungo/misuli** yanaweza kuashiria **dengue**. Tafuta uchunguzi wa matibabu.";
        keywords = ["high fever", "severe headache", "pain behind eyes", "joint pain", "muscle pain", "rash", "homa ya juu", "maumivu makali kichwa", "maumivu nyuma ya macho", "maumivu viungo", "maumivu misuli", "vipele"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 16. Typhoid
      {
        clusterLabel = "Possible typhoid fever";
        rationaleEN = "**Prolonged fever**, **abdominal pain**, **weakness**, and **constipation or diarrhea** may indicate **typhoid**. Seek medical evaluation and testing.";
        rationaleSW = "**Homa ya muda mrefu**, **maumivu ya tumbo**, **udhaifu**, na **kuvimba kwa choo au kuhara** yanaweza kuashiria **typhoid**. Tafuta uchunguzi wa matibabu na mtihani.";
        keywords = ["prolonged fever", "abdominal pain", "weakness", "constipation", "diarrhea", "typhoid", "homa ya muda mrefu", "maumivu tumbo", "udhaifu", "kuvimba choo", "kuhara"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 17. Pregnancy-related (general)
      {
        clusterLabel = "Possible pregnancy-related condition";
        rationaleEN = "**Nausea**, **missed period**, **abdominal discomfort**, and **fatigue** may indicate a **pregnancy-related condition**. Confirm with a pregnancy test and prenatal care.";
        rationaleSW = "**Kichefuchefu**, **kutopata hedhi**, **maumivu ya tumbo**, na **uchovu** yanaweza kuashiria **hali inayohusiana na ujauzito**. Thibitisha kwa mtihani wa ujauzito na huduma ya uzazi.";
        keywords = ["missed period", "nausea", "morning sickness", "pregnant", "pregnancy", "abdominal discomfort", "kutopata hedhi", "kichefuchefu", "kichefuchefu asubuhi", "mja mzito", "ujauzito", "tumbo kuuma"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 18. Pregnancy emergency (ectopic / miscarriage)
      {
        clusterLabel = "Possible pregnancy emergency";
        rationaleEN = "**Severe abdominal pain** with **vaginal bleeding** during pregnancy may indicate an **ectopic pregnancy** or **miscarriage**. Seek emergency care immediately.";
        rationaleSW = "**Maumivu makali ya tumbo** pamoja na **kutokwa na damu ukeni** wakati wa ujauzito yanaweza kuashiria **ujauzito wa nje wa kizazi** au **kuharibu mimba**. Tafuta matibabu ya dharura mara moja.";
        keywords = ["severe abdominal pain", "vaginal bleeding", "bleeding", "pregnant", "ectopic", "miscarriage", "maumivu makali tumbo", "kutokwa damu ukeni", "kutokwa damu", "mja mzito", "ujauzito wa nje", "kuharibu mimba"];
        minMatches = 2;
        forcesSevere = true;
      },
      // 19. Pneumonia
      {
        clusterLabel = "Possible pneumonia";
        rationaleEN = "**Cough with phlegm**, **fever**, **chills**, and **difficulty breathing** may indicate **pneumonia**. Seek medical evaluation.";
        rationaleSW = "**Kukohoa pamoja na makamasi**, **homa**, **baridi**, na **shida ya kupumua** kunaweza kuashiria **pneumonia**. Tafuta uchunguzi wa matibabu.";
        keywords = ["cough", "phlegm", "fever", "chills", "difficulty breathing", "chest pain", "kukohoa", "makamasi", "homa", "baridi", "shida ya kupumua", "maumivu kifua"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 20. Skin infection / cellulitis
      {
        clusterLabel = "Possible skin infection";
        rationaleEN = "**Redness**, **swelling**, **warmth**, and **pain** in a skin area may indicate **cellulitis** or a **skin infection**. Seek medical evaluation.";
        rationaleSW = "**Uwekundu**, **uvimbe**, **joto**, na **maumivu** katika eneo la ngozi yanaweza kuashiria **cellulitis** au **maambukizi ya ngozi**. Tafuta uchunguzi wa matibabu.";
        keywords = ["redness", "swelling", "warm skin", "skin pain", "rash", "spreading", "uwekundu", "uvimbe", "joto la ngozi", "maumivu ngozi", "vipele", "kuenea"];
        minMatches = 3;
        forcesSevere = false;
      },
      // 21. Allergic reaction
      {
        clusterLabel = "Possible allergic reaction";
        rationaleEN = "**Itching**, **hives**, **swelling of lips or face**, and **mild wheezing** may indicate an **allergic reaction**. Seek care; use antihistamines as advised.";
        rationaleSW = "**Muasho**, **vipele**, **uvimbe wa midomo au uso**, na **kukoroma kidogo** kunaweza kuashiria **mzio**. Tafuta matibabu; tumia antihistamine kama inavyoshauriwa.";
        keywords = ["itching", "hives", "swelling lips", "swelling face", "rash", "wheezing", "allergy", "muasho", "vipele", "uvimbe midomo", "uvimbe uso", "mzio"];
        minMatches = 2;
        forcesSevere = false;
      },
      // 22. Anaphylaxis (severe allergy)
      {
        clusterLabel = "Possible anaphylaxis";
        rationaleEN = "**Sudden swelling of throat or tongue**, **difficulty breathing**, and **collapse** may indicate **anaphylaxis**. Seek emergency care immediately.";
        rationaleSW = "**Uvimbe ghafla wa koo au ulimi**, **shida ya kupumua**, na **kuzimia** kunaweza kuashiria **anaphylaxis**. Tafuta matibabu ya dharura mara moja.";
        keywords = ["throat swelling", "tongue swelling", "difficulty breathing", "collapse", "anaphylaxis", "uvimbe koo", "uvimbe ulimi", "shida kupumua", "kuzimia"];
        minMatches = 2;
        forcesSevere = true;
      },
    ];
  };

  /// Screen the conversation for red-flag emergency warning signs using the
  /// expanded red-flag rule set. Returns a list of matched RedFlag entries.
  public func screenRedFlags(steps : [TriageTypes.TriageStep]) : [TriageTypes.RedFlag] {
    let text = conversationText(steps).toLower();
    let rules = redFlagRules();
    rules.flatMap(
      func(rule : TriageTypes.RedFlagRule) : Iter.Iter<TriageTypes.RedFlag> {
        let matched = rule.keywords.filter(func(kw) { text.contains(#text kw) });
        if (matched.size() > 0) {
          [{
            symptom = rule.symptom;
            standard = rule.standard;
            matchedKeywords = matched;
          }].values();
        } else {
          [].values();
        };
      },
    );
  };

  /// The expanded red-flag screening rule set. Covers WHO emergency warning
  /// signs plus appendicitis warning signs, dengue warning signs, COVID severe
  /// symptoms, asthma red flags, and pregnancy-related emergencies.
  public func redFlagRules() : [TriageTypes.RedFlagRule] {
    [
      // WHO emergency warning signs
      {
        symptom = "Difficulty breathing";
        standard = "WHO emergency warning signs";
        keywords = ["difficulty breathing", "unable to breathe", "gasping", "shortness of breath at rest", "shida ya kupumua", "hawezi kupumua"];
      },
      {
        symptom = "Chest pain";
        standard = "WHO emergency warning signs";
        keywords = ["chest pain", "crushing chest", "chest pressure", "maumivu ya kifua", "mkazo kifua"];
      },
      {
        symptom = "Loss of consciousness";
        standard = "WHO emergency warning signs";
        keywords = ["unconscious", "fainted", "passed out", "loss of consciousness", "kuzimia", "kupoteza fahamu"];
      },
      {
        symptom = "Severe bleeding";
        standard = "WHO emergency warning signs";
        keywords = ["severe bleeding", "heavy bleeding", "uncontrolled bleeding", "kutokwa damu nyingi", "kutokwa damu makali"];
      },
      {
        symptom = "Persistent vomiting";
        standard = "WHO emergency warning signs";
        keywords = ["persistent vomiting", "cannot keep fluids", "vomiting blood", "kutapika mara kwa mara", "kutapika damu"];
      },
      {
        symptom = "High fever";
        standard = "WHO emergency warning signs";
        keywords = ["very high fever", "fever over 39", "fever not responding", "homa ya juu sana", "homa zaidi ya 39"];
      },
      {
        symptom = "Seizures";
        standard = "WHO emergency warning signs";
        keywords = ["seizure", "convulsion", "fitting", "kifafa", "kukwaruza"];
      },
      // Appendicitis warning signs
      {
        symptom = "Appendicitis warning";
        standard = "Appendicitis red-flag signs";
        keywords = ["right lower abdomen", "lower right abdomen", "rebound tenderness", "pain moving to right", "upande wa kulia chini", "maumivu kuhamia kulia"];
      },
      // Dengue warning signs
      {
        symptom = "Dengue warning signs";
        standard = "WHO dengue warning signs";
        keywords = ["severe abdominal pain", "persistent vomiting", "bleeding gums", "blood in vomit", "difficulty breathing", "maumivu makali tumbo", "kutapika damu", "fizi kutokwa damu"];
      },
      // COVID severe symptoms
      {
        symptom = "COVID severe symptoms";
        standard = "WHO COVID-19 severe symptoms";
        keywords = ["difficulty breathing", "chest pain", "blue lips", "confusion", "unable to stay awake", "shida ya kupumua", "midomo ya bluu", "kuchanganyikiwa"];
      },
      // Asthma red flags
      {
        symptom = "Asthma red flag";
        standard = "Asthma red-flag signs";
        keywords = ["cannot speak full sentences", "severe wheezing", "blue lips", "exhausted from breathing", "hawezi kusema sentensi kamili", "kukoroma makali", "midomo ya bluu"];
      },
      // Pregnancy-related emergencies
      {
        symptom = "Pregnancy emergency";
        standard = "Obstetric emergency warning signs";
        keywords = ["severe abdominal pain", "vaginal bleeding", "severe headache", "blurred vision", "no fetal movement", "maumivu makali tumbo", "kutokwa damu ukeni", "maumivu makali kichwa", "kuona kwa kufunika"];
      },
    ];
  };

  /// Build the severity-tiered recommendation text in the patient's language.
  /// Takes the SeverityTier action lane (#green / #amber / #red) and produces
  /// the straight-to-the-point guidance text with key phrases wrapped in
  /// **bold** markdown for the Google Search AI overview style. Called by
  /// generateDiagnosis (red-flag short-circuit path).
  public func buildRecommendation(severity : TriageTypes.SeverityTier, language : Common.Language) : Text {
    switch (severity, language) {
      case (#red, #english) "> **Emergency: tap the floating Emergency Ambulance button in Phelp Health now, or visit the nearest emergency facility immediately.** This may be a medical emergency — do not delay.";
      case (#red, #swahili) "> **Dharura: gusa kitufe cha Emergency Ambulance kinachoelea kwenye Phelp Health sasa, au nenda kituo cha dharura cha karibu mara moja.** Hii inaweza kuwa dharura ya matibabu — usicheleweshe.";
      case (#amber, #english) "**See a healthcare provider soon.** Your symptoms need medical evaluation but are not an emergency.";
      case (#amber, #swahili) "**Muone mtoa huduma wa afya haraka.** Dalili zako zinahitaji uchunguzi wa matibabu lakini si dharura.";
      case (#green, #english) "**Self-care at home.** Rest and monitor your symptoms; **see a doctor if they persist or worsen**.";
      case (#green, #swahili) "**Jitunze nyumbani.** Pumzika na fuatilia dalili zako; **muone daktari ikiwa zikaendelea au kuzidi**.";
    };
  };

  /// Build the ranked possibleCauses list from the matched condition
  /// clusters. Each matched cluster becomes a PossibleCause with bilingual
  /// rationale and a 1-based confidenceRank ordered by match strength.
  public func buildPossibleCauses(
    matchedClusters : [TriageTypes.ConditionCluster],
  ) : [TriageTypes.PossibleCause] {
    // Rank: forcesSevere clusters first, then by minMatches descending
    // (a higher minMatches threshold means a more specific match), then by
    // keyword count descending. Cap at 3 entries. confidenceRank is 1-based.
    let ranked = matchedClusters.sort(func(a : TriageTypes.ConditionCluster, b : TriageTypes.ConditionCluster) : Order.Order {
      if (a.forcesSevere and not b.forcesSevere) #less else if (not a.forcesSevere and b.forcesSevere) #greater else if (a.minMatches > b.minMatches) #less else if (a.minMatches < b.minMatches) #greater else if (a.keywords.size() > b.keywords.size()) #less else if (a.keywords.size() < b.keywords.size()) #greater else #equal;
    });
    let capped = ranked.sliceToArray(0, 3);
    capped.mapEntries(
      func(cluster : TriageTypes.ConditionCluster, index : Nat) : TriageTypes.PossibleCause {
        {
          clusterLabel = cluster.clusterLabel;
          rationaleEN = cluster.rationaleEN;
          rationaleSW = cluster.rationaleSW;
          confidenceRank = index + 1;
        };
      },
    );
  };

  /// Build the straight-to-the-point home remedies list tiered by the
  /// SeverityTier. Returns 3-4 bilingual self-care steps for #green and
  /// #amber tier conditions; returns an empty list for #red (emergency —
  /// no home care).
  public func buildHomeRemedies(
    severity : TriageTypes.SeverityTier,
  ) : [TriageTypes.HomeRemedy] {
    switch (severity) {
      case (#red) {
        // Emergency — no home remedies.
        [];
      };
      case (#amber) {
        // Conservative self-care steps.
        [
          { stepEN = "Rest in a comfortable position and avoid strenuous activity."; stepSW = "Pumzika katika nafasi ya starehe na epuka shughuli zenye jitihada." },
          { stepEN = "Sip fluids regularly to stay hydrated."; stepSW = "Kunywa maji kidogo kidogo mara kwa mara kubaki na unyevu mwilini." },
          { stepEN = "Take paracetamol as directed on the pack for pain or fever."; stepSW = "Tumia paracetamol kama ilivyoelekezwa kwenye kifungashio kwa maumivu au homa." },
          { stepEN = "Apply a cool compress to the forehead if you feel warm."; stepSW = "Tumia kitambaa cha baridi kwenye paji la uso ikiwa unahisi joto." },
        ];
      };
      case (#green) {
        // Standard self-care steps.
        [
          { stepEN = "Get plenty of rest."; stepSW = "Pata mapumziko ya kutosha." },
          { stepEN = "Drink plenty of fluids to stay hydrated."; stepSW = "Kunywa maji mengi kubaki na unyevu mwilini." },
          { stepEN = "Take paracetamol as directed on the pack for pain or fever."; stepSW = "Tumia paracetamol kama ilivyoelekezwa kwenye kifungashio kwa maumivu au homa." },
          { stepEN = "Apply a cool compress to help relieve discomfort."; stepSW = "Tumia kitambaa cha baridi kusaidia kupunguza usumbufu." },
        ];
      };
    };
  };

  /// Build the whenToSeeDoctor warning signs list from the matched red
  /// flags plus tier-based guidance. Each entry carries bilingual sign text
  /// and an isUrgent flag distinguishing emergency from routine GP visits.
  public func buildWhenToSeeDoctor(
    redFlags : [TriageTypes.RedFlag],
    severity : TriageTypes.SeverityTier,
  ) : [TriageTypes.WhenToSeeDoctor] {
    // Start with the tier-based guidance entry.
    let tierEntry : TriageTypes.WhenToSeeDoctor = switch (severity) {
      case (#red) ({ signEN = "Seek emergency care immediately."; signSW = "Tafuta matibabu ya dharura mara moja."; isUrgent = true });
      case (#amber) ({ signEN = "See a doctor within 24 hours if symptoms worsen."; signSW = "Muone daktari ndani ya masaa 24 ikiwa dalili zikazidi."; isUrgent = false });
      case (#green) ({ signEN = "See a doctor if symptoms persist beyond 3 days."; signSW = "Muone daktari ikiwa dalili zikaendelea kwa zaidi ya siku 3."; isUrgent = false });
    };
    // Surface each matched red flag as an urgent warning sign.
    let flagEntries = redFlags.map(
      func(flag : TriageTypes.RedFlag) : TriageTypes.WhenToSeeDoctor {
        {
          signEN = flag.symptom # " — seek urgent medical attention.";
          signSW = flag.symptom # " — tafuta matibabu ya dharura.";
          isUrgent = true;
        };
      },
    );
    flagEntries.concat([tierEntry]);
  };

  /// Build the mandatory disclaimer text in the patient's language. Names the
  /// agent so the diagnosis attribution stays consistent.
  public func buildDisclaimer(language : Common.Language) : Text {
    switch (language) {
      case (#english) "This preliminary assessment is provided by " # agentName # " for informational purposes only and is NOT a medical diagnosis. Always consult a qualified healthcare professional for diagnosis and treatment. In an emergency, seek immediate care.";
      case (#swahili) "Tathmini hii ya awali inatolewa na " # agentName # " kwa madhumuni ya taarifa tu na SI utambuzi wa matibabu. Daima shauriana na mtaalamu wa afya aliye na sifa kwa utambuzi na matibabu. Katika dharura, tafuta matibabu mara moja.";
    };
  };

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /// Concatenate all answer text from the conversation steps into a single
  /// lowercase string for keyword matching. Single-turn triage: each step
  /// carries only the patient's symptom description (no question field).
  func conversationText(steps : [TriageTypes.TriageStep]) : Text {
    let parts = steps.map(
      func(s) { s.answer },
    );
    parts.values().join(" ");
  };

  /// Keyword-based severity classifier used when no cluster forces severe.
  /// Scans the conversation for severe-indicator keywords; defaults to #low.
  func classifySeverity(steps : [TriageTypes.TriageStep]) : Common.Severity {
    let lower = conversationText(steps).toLower();
    let severeKeywords = [
      "severe", "unbearable", "cannot breathe", "chest pain", "unconscious",
      "bleeding heavily", "worst pain", "mbaya sana", "siwezi kupumua",
      "maumivu ya kifua", "kuzimia", "kutokwa damu nyingi",
    ];
    let moderateKeywords = [
      "moderate", "persistent", "worsening", "fever", "vomiting", "diarrhea",
      "kiasi", "inaendelea", "inazidi", "homa", "kutapika", "kuhara",
    ];
    if (severeKeywords.any(func(k : Text) : Bool { lower.contains(#text k) })) {
      #severe;
    } else if (moderateKeywords.any(func(k : Text) : Bool { lower.contains(#text k) })) {
      #moderate;
    } else {
      #low;
    };
  };

  /// Map a Language variant to its ISO code for AI prompts.
  func languageCode(language : Common.Language) : Text {
    switch (language) {
      case (#english) "en";
      case (#swahili) "sw";
    };
  };

  /// Unwrap an optional Text, returning "" when null.
  func optText(t : ?Text) : Text {
    switch t { case null ""; case (?v) v };
  };

  // ---------------------------------------------------------------------------
  // Actionable error-state message helpers (localized EN + SW)
  // ---------------------------------------------------------------------------

  /// Localized "missing OpenAI API key" actionable error message. Surfaced
  /// ONLY to admin/staff callers (AccessControl.isAdmin) when
  /// `aiConfig.apiKey` is empty — the frontend renders this with a direct
  /// link to /settings/ai instead of producing a follow-up or diagnosis.
  /// Non-admin callers receive `maintenanceMessage` instead so end-users are
  /// never prompted to enter an API key.
  func missingKeyMessage(language : Common.Language) : Text {
    switch (language) {
      case (#english) "Please open Settings → AI and configure a valid OpenAI API key to activate the AI Agent";
      case (#swahili) "Tafadhali fungua Mipangilio → AI na usanidi funguo halali ya OpenAI API ili kuamilisha Wakala wa AI";
    };
  };

  /// Localized "maintenance notice" message for NON-ADMIN callers (members,
  /// providers, patients — anyone who is NOT an admin/staff per
  /// AccessControl.isAdmin) when `aiConfig.apiKey` is empty. This is a clean
  /// system notice that does NOT mention API keys, Settings, or configuration,
  /// so end-users are never prompted to enter an API key. Admin/staff callers
  /// receive `missingKeyMessage` instead (the actionable configuration prompt).
  func maintenanceMessage(language : Common.Language) : Text {
    switch (language) {
      case (#english) "Dr. Love is temporarily undergoing maintenance. Please contact system support or your administrator.";
      case (#swahili) "Dr. Love kwa sasa anafanyiwa matengenezo. Tafadhali wasiliana na msaada wa mfumo au msimamizi wako.";
    };
  };

  /// Localized "empty AI reply" actionable error message. Surfaced when the
  /// OpenAI outcall returns a genuinely empty or unparseable body.
  func emptyReplyMessage(language : Common.Language) : Text {
    switch (language) {
      case (#english) "The AI Agent returned an empty response. Please check your OpenAI API key in Settings and try again";
      case (#swahili) "Wakala wa AI alirudisha jibu tupu. Tafadhali angalia funguo yako ya OpenAI API katika Mipangilio na ujaribu tena";
    };
  };

  /// Localized "OpenAI outcall failed" actionable error message. Surfaced
  /// when the OpenAI outcall throws (HTTP 401/403 invalid/unauthorized key,
  /// network error, rate limit, etc.).
  func outcallFailedMessage(language : Common.Language) : Text {
    switch (language) {
      case (#english) "The AI Agent could not reach OpenAI. Please verify your OpenAI API key in Settings is valid and try again";
      case (#swahili) "Wakala wa AI hakuweza kufikia OpenAI. Tafadhali thibitisha funguo yako ya OpenAI API katika Mipangilio ni halali na ujaribu tena";
    };
  };

  /// Extract the message from a Common.Error and localize it for the
  /// actionable error state. Maps the AI-config error variants to their
  /// localized actionable strings; other error variants fall back to a
  /// generic localized "something went wrong" message.
  func errorMessage(error : Common.Error, language : Common.Language) : Text {
    switch (error) {
      case (#aiConfigError { message }) message;
      case (_) {
        switch (language) {
          case (#english) "An unexpected error occurred. Please check your OpenAI API key in Settings and try again";
          case (#swahili) "Hitilafu isiyotarajiwa imetokea. Tafadhali angalia funguo yako ya OpenAI API katika Mipangilio na ujaribu tena";
        };
      };
    };
  };

  /// Minimal JSON string escaper for prompt bodies sent to the AI outcall.
  func escapeJson(s : Text) : Text {
    let backslash : Char = '\\';
    let quote : Char = Nat32.toChar(34);
    let newline : Char = '\n';
    let cr : Char = '\r';
    let tab : Char = '\t';
    let chars = Array.fromIter(s.chars());
    let escaped = chars.map(
      func(c : Char) : Text {
        if (Char.equal(c, backslash)) "\\\\" else if (Char.equal(c, quote)) "\\\"" else if (Char.equal(c, newline)) "\\n" else if (Char.equal(c, cr)) "\\r" else if (Char.equal(c, tab)) "\\t" else c.toText();
      },
    );
    escaped.values().join("");
  };
};
