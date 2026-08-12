// Help assistant domain types — AI help assistant for Phelp Health app/help
// questions.
//
// The help assistant is a lightweight AI assistant scoped to answering
// questions about USING the Phelp Health app (registration, booking, triage,
// billing, finding features). It is NOT a medical triage agent — general
// health/symptom questions are declined and the user is redirected to the
// Dr. Love (triage). The assistant is callable by ANY caller,
// including anonymous (signed-out users on /, /signin, /register need to ask
// the assistant before signing in).
//
// The assistant reuses the existing Caffeine AI provider pattern from
// lib/triage.mo (http-outcalls) — no new AI package is introduced. The system
// prompt that encodes the app-help-only scope is implemented in the develop
// task; this contract only defines the method signature and Result return
// type.

import Common "common";

module HelpAssistantTypes {
  /// Result alias for the help assistant. The method returns the assistant's
  /// reply string on #ok, or an error message string on #err (e.g. the AI
  /// provider is unconfigured or the outcall failed). Per the requirement,
  /// both payload and error are Text.
  public type HelpResult = Common.Result<Text, Text>;
};
