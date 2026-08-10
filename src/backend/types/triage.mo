// AI Triage Agent domain types.

import Common "common";

module {
  public type TriageSessionId = Common.TriageSessionId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type Language = Common.Language;
  public type Severity = Common.Severity;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A single step in the triage transcript. Single-turn triage: the patient
  /// submits one symptom description; there is no follow-up question loop.
  /// `answer` holds the patient's initial symptom description.
  public type TriageStep = {
    stepId : Nat;
    answer : Text;
  };

  /// Input to start a new triage session.
  public type TriageStartInput = {
    patientId : PatientId;
    language : Language;
  };

  /// Input to submit the patient's initial symptom description. Single-turn
  /// triage: the patient describes symptoms once; `answer` carries the
  /// initial symptom description (no question text — there is no follow-up
  /// question loop).
  public type TriageStepInput = {
    sessionId : TriageSessionId;
    stepId : Nat;
    answer : Text;
  };

  /// A conversation-only view of a triage session, exposing the full steps[]
  /// transcript (the patient's initial symptom description and the AI's
  /// diagnosis — no question/answer pairs) for doctor/case-handler review.
  public type TriageConversation = {
    sessionId : TriageSessionId;
    patientId : PatientId;
    language : Language;
    steps : [TriageStep];
    startedAt : Timestamp;
    completedAt : ?Timestamp;
  };

  /// A complete triage session record. Vitals are no longer captured during
  /// triage; they belong at the telemedicine stage (stored on TelemedicineCall).
  /// The optional `diagnosis` field holds the AI-generated preliminary
  /// diagnosis once the triage conversation completes; it is `null` until the
  /// diagnosis generation outcall runs.
  public type TriageSession = {
    id : TriageSessionId;
    patientId : PatientId;
    language : Language;
    steps : [TriageStep];
    severity : ?Severity;
    disclaimerAcknowledged : Bool;
    startedAt : Timestamp;
    completedAt : ?Timestamp;
    escalated : Bool;
    diagnosis : ?PreliminaryDiagnosis;
  };

  /// The mandatory legal disclaimer text shown at session start.
  public type Disclaimer = {
    text : Text;
    language : Language;
  };

  /// A single ranked candidate condition from the preliminary diagnosis.
  /// `confidenceRank` is 1-based: 1 = most likely. The list is ordered by rank
  /// ascending so the frontend can render a short ranked list (2-3 entries).
  public type DiagnosisCondition = {
    conditionLabel : Text;
    rationale : Text;
    confidenceRank : Nat;
  };

  /// A red-flag symptom matched against international emergency warning sign
  /// standards (e.g. WHO emergency warning signs). `matchedKeywords` lists the
  /// patient conversation keywords that triggered the match.
  public type RedFlag = {
    symptom : Text;
    standard : Text;
    matchedKeywords : [Text];
  };

  /// Severity tier for a preliminary diagnosis, mapping the clinical severity
  /// to a straight-to-the-point action lane. `#green` = self-care at home,
  /// `#amber` = see a GP / routine medical evaluation, `#red` = emergency —
  /// seek urgent care or call an ambulance. This is the structured
  /// recommendation tier surfaced to the patient alongside the detailed
  /// `recommendation` text.
  public type SeverityTier = {
    #green; // self-care
    #amber; // see a GP
    #red; // emergency
  };

  /// A ranked candidate condition from the preliminary diagnosis, with
  /// bilingual rationale. `confidenceRank` is 1-based: 1 = most likely. The
  /// list is ordered by rank ascending so the frontend can render a short
  /// ranked list (2-3 entries). This is the structured, bilingual companion
  /// to the existing `DiagnosisCondition` (which carries a single localized
  /// rationale selected at generation time).
  public type PossibleCause = {
    clusterLabel : Text;
    rationaleEN : Text;
    rationaleSW : Text;
    confidenceRank : Nat;
  };

  /// A single bilingual self-care step the patient can take at home. The
  /// preliminary diagnosis surfaces 3-4 of these as straight-to-the-point
  /// home remedies for `#green` and `#amber` tier conditions.
  public type HomeRemedy = {
    stepEN : Text;
    stepSW : Text;
  };

  /// A warning sign that warrants medical attention. `isUrgent` distinguishes
  /// signs that need emergency care (`true`) from signs that warrant a routine
  /// GP visit (`false`). The preliminary diagnosis surfaces a short list of
  /// these so the patient knows exactly when to escalate.
  public type WhenToSeeDoctor = {
    signEN : Text;
    signSW : Text;
    isUrgent : Bool;
  };

  /// The preliminary diagnosis produced by the AI triage agent from the
  /// completed conversation. This is NOT a medical diagnosis — the `disclaimer`
  /// field states that explicitly. The existing fields (`conditions`,
  /// `redFlags`, `severity`, `recommendation`, `disclaimer`) are kept for
  /// backward compatibility. The new structured fields give the patient a
  /// straight-to-the-point response:
  ///   - `severityTier` — the action lane (#green / #amber / #red)
  ///   - `possibleCauses` — ranked candidate conditions with bilingual rationale
  ///   - `homeRemedies` — 3-4 bilingual self-care steps
  ///   - `whenToSeeDoctor` — warning signs that warrant urgent or routine care
  /// The `aiError` field is `null` on a successful AI outcall; when the
  /// OpenAI API key is missing/empty, the outcall returns HTTP 401/403,
  /// throws, or returns an empty body, the backend sets `aiError` to a
  /// localized actionable error message (e.g. "Please configure a valid
  /// OpenAI API key in Settings to activate the AI Agent") and produces no
  /// diagnosis. The frontend renders the actionable error state with a
  /// direct link to /settings/ai instead of a generic fallback response.
  /// There is no `isOfflineMode` flag — the offline-mode banner has been
  /// removed entirely.
  public type PreliminaryDiagnosis = {
    sessionId : TriageSessionId;
    patientId : PatientId;
    conditions : [DiagnosisCondition];
    redFlags : [RedFlag];
    severity : SeverityTier;
    recommendation : Text;
    disclaimer : Text;
    possibleCauses : [PossibleCause];
    homeRemedies : [HomeRemedy];
    whenToSeeDoctor : [WhenToSeeDoctor];
    aiError : ?Text;
    generatedAt : Timestamp;
  };

  /// Bundles a PreliminaryDiagnosis with the originating TriageConversation so
  /// the frontend and the allocated doctor can render both the diagnosis and
  /// the full conversation transcript in a single call.
  public type DiagnosisResult = {
    diagnosis : PreliminaryDiagnosis;
    conversation : TriageConversation;
  };

  /// Payload sent to the AI diagnosis outcall endpoint: the session id, the
  /// patient's selected language, the triage steps (the patient's initial
  /// symptom description — no question/answer pairs), and an optional
  /// `phonePrefix` regional indicator (e.g. "+254" for Kenya) derived from
  /// the member's phone number. The prefix is passed into the AI system
  /// prompt so the agent can contextualize guidance to the member's region
  /// (local care pathways, SHA/NHIF alignment, Ministry of Health / WHO
  /// guidelines). It is NOT persisted on the triage session.
  public type DiagnosisGenerationInput = {
    sessionId : TriageSessionId;
    language : Language;
    steps : [TriageStep];
    phonePrefix : ?Text;
  };

  /// Expected JSON shape returned by the AI diagnosis outcall endpoint. The
  /// backend parses this into a PreliminaryDiagnosis (supplying sessionId,
  /// patientId, disclaimer, and generatedAt itself). `severity` is a Text
  /// label ("green" / "amber" / "red", or the legacy "low" / "moderate" /
  /// "severe") the backend maps to the SeverityTier variant. The optional
  /// structured fields (`possibleCauses`, `homeRemedies`, `whenToSeeDoctor`)
  /// let the AI return the straight-to-the-point structured response directly;
  /// when absent the backend derives them from the matched condition clusters
  /// and severity tier.
  public type DiagnosisHttpResult = {
    conditions : [{
      conditionLabel : Text;
      rationale : Text;
      rank : Nat;
    }];
    redFlags : [{
      symptom : Text;
      matchedKeywords : [Text];
    }];
    severity : Text;
    recommendation : Text;
    possibleCauses : ?[{
      clusterLabel : Text;
      rationaleEN : Text;
      rationaleSW : Text;
      rank : Nat;
    }];
    homeRemedies : ?[{
      stepEN : Text;
      stepSW : Text;
    }];
    whenToSeeDoctor : ?[{
      signEN : Text;
      signSW : Text;
      isUrgent : Bool;
    }];
  };

  /// OLDCARTS clinical reasoning framework dimensions. Each dimension is a
  /// structured probe the triage agent uses to systematically characterize a
  /// reported symptom before concluding. The agent covers each dimension only
  /// when clinically relevant, keeping the conversation natural and doctor-like.
  public type OldcartsDimension = {
    #onset;
    #location;
    #duration;
    #character;
    #aggravatingFactors;
    #relievingFactors;
    #timing;
    #severity;
  };

  /// A structured OLDCARTS symptom profile extracted from the conversation.
  /// Each dimension is optional — only dimensions the patient has actually
  /// addressed are populated. This is the structured representation passed to
  /// the diagnosis generation prompt alongside the raw transcript so the AI
  /// model can reason over a clean clinical picture rather than free text.
  public type OldcartsProfile = {
    onset : ?Text;
    location : ?Text;
    duration : ?Text;
    character : ?Text;
    aggravatingFactors : ?Text;
    relievingFactors : ?Text;
    timing : ?Text;
    severity : ?Text;
  };

  /// A candidate condition cluster for the expanded diagnosis knowledge base.
  /// Each cluster carries a label, bilingual rationale, a set of synonym and
  /// paraphrase-aware symptom keywords (English + Swahili), a minimum match
  /// threshold, and a flag indicating whether matching the cluster forces a
  /// `#severe` severity. The knowledge base covers 20+ common Kenyan/regional
  /// conditions including UTI, appendicitis, asthma, COVID-19, dengue, typhoid,
  /// and pregnancy-related conditions in addition to the original 10 clusters.
  public type ConditionCluster = {
    clusterLabel : Text;
    rationaleEN : Text;
    rationaleSW : Text;
    // Synonym and paraphrase-aware symptom keywords. Each entry is a phrase
    // the patient might use (in English or Swahili); matching is substring-
    // based against the lowercased conversation text so varied wording is
    // still recognized.
    keywords : [Text];
    // Minimum number of distinct keywords that must co-occur for the cluster
    // to be considered matched.
    minMatches : Nat;
    // When true, matching this cluster forces `#severe` severity regardless
    // of the keyword severity classifier.
    forcesSevere : Bool;
  };

  /// A red-flag screening rule. Each rule carries a symptom label, the
  /// clinical standard it references, and the synonym/paraphrase-aware keywords
  /// that trigger a match. The expanded rule set covers warning signs for
  /// appendicitis, dengue warning signs, COVID severe symptoms, asthma red
  /// flags, and pregnancy-related emergencies in addition to the original
  /// WHO emergency warning signs.
  public type RedFlagRule = {
    symptom : Text;
    standard : Text;
    keywords : [Text];
  };

  // ---------------------------------------------------------------------------
  // AI provider configuration (OpenAI / ChatGPT integration)
  // ---------------------------------------------------------------------------

  /// The LLM provider backing the triage agent. OpenAI (ChatGPT) is the
  /// supported provider — the triage AI path speaks directly to OpenAI's
  /// Chat Completions API (https://api.openai.com/v1/chat/completions)
  /// using the admin-configured OpenAI API key. The `#anthropic` and
  /// `#google` variants are retained for forward-compatibility but are
  /// not wired to a transport in this build.
  public type AiProvider = {
    #openai;
    #anthropic;
    #google;
  };

  /// Runtime AI configuration stored in a single stable record. The API key
  /// is loaded at runtime through the admin screen (no secrets baked into
  /// the build pipeline) and persists across canister upgrades. When the
  /// `apiKey` is empty, the triage engine surfaces an actionable `aiError`
  /// on the follow-up and diagnosis results ("Please configure a valid
  /// OpenAI API key in Settings to activate the AI Agent") and produces no
  /// diagnosis or follow-up answer. There is no `isOfflineMode` flag — the
  /// offline-mode banner has been removed entirely.
  public type AiConfig = {
    provider : AiProvider;
    apiKey : Text;
    model : Text;
  };
};
