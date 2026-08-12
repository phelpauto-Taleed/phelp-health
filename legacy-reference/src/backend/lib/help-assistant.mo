// Help assistant lib — domain logic for the AI help assistant.
//
// Implements the system-prompt-scoped AI call that answers Phelp Health
// app/help questions and declines general health/symptom questions by
// redirecting to Dr. Love (triage). Reuses the existing
// Caffeine AI provider pattern from lib/triage.mo (http-outcalls) — no new AI
// package is introduced. The http-outcalls setup, request shape, and response
// parsing mirror lib/triage.mo's tryAiDiagnosis exactly.

import Array "mo:core/Array";
import Char "mo:core/Char";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Text "mo:core/Text";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import Json "mo:json/lib";

import HelpAssistantTypes "../types/help-assistant";
import TriageTypes "../types/triage";

module {
  public type HelpResult = HelpAssistantTypes.HelpResult;
  public type AiConfig = TriageTypes.AiConfig;

  // The help assistant's own display name — kept DISTINCT from the medical
  // triage agent name ("Dr. Love"). The help assistant is the
  // Phelp Health HELP assistant, not the medical triage agent.
  let assistantName = "Phelp Health help assistant";

  // Caffeine AI chat-completions endpoint — same endpoint as lib/triage.mo.
  // The http-outcalls extension provides the transport; the help-only system
  // prompt is what scopes responses to Phelp Health app/help topics.
  let caffeineUrl = "https://api.caffeine.ai/v1/chat/completions";
  // Default model when the admin has not set one — same default as triage.
  let defaultModel = "caffeine-default";

  // Friendly fallback returned when the AI provider is unreachable. Per the
  // requirement, the canister must never crash on an AI failure.
  let fallbackMessage = "Sorry, I could not reach the help service right now. Please try again or contact a customer care rep.";

  /// Build the system prompt that scopes the assistant to Phelp Health
  /// app/help questions only and instructs it to decline general health/
  /// symptom questions by redirecting to Dr. Love (triage).
  /// The assistant replies in the same language the user wrote in.
  public func buildSystemPrompt() : Text {
    "You are " # assistantName # ", the in-app help assistant for the Phelp Health app. "
    # "You answer questions about USING the Phelp Health app only: how to register, how to book a service, how to use the triage feature, how billing works, how to find features in the app, and what the app does. "
    # "Keep replies concise and helpful. Reply in the SAME language the user wrote in (English or Swahili). "
    # "You are NOT a medical triage agent and you do NOT give medical advice. If the user asks a general health, symptom, or medical question (for example describing symptoms, asking what a symptom means, or seeking a diagnosis), DECLINE politely and redirect them to Dr. Love (the triage feature) for those questions. "
    # "Do not attempt to diagnose, recommend treatment, or interpret symptoms. "
    # "If the user wants to speak to a human, tell them to use the 'Contact a customer care rep' button. "
    # "Respond with ONLY the reply text the user will see — no preamble, no JSON, no markdown headings.";
  };

  /// Ask the help assistant a question. `userMessage` is the user's raw
  /// message string. Returns the assistant's reply string on #ok, or an
  /// error message string on #err (provider unconfigured, outcall failed,
  /// empty message). Callable by any caller including anonymous — no
  /// authentication is enforced here. Mirrors lib/triage.mo's tryAiDiagnosis
  /// http-outcalls setup, request shape, and response parsing.
  public func askAssistant(
    userMessage : Text,
    aiConfig : { var value : AiConfig },
    transform : OutCall.Transform,
  ) : async HelpResult {
    let trimmed = userMessage.trim(#char ' ');
    if (trimmed == "") {
      return #err("Please type a question about the Phelp Health app and I'll do my best to help.");
    };
    let cfg = aiConfig.value;
    if (cfg.apiKey == "") {
      return #err(fallbackMessage);
    };
    let model = if (cfg.model == "") defaultModel else cfg.model;
    let systemPrompt = buildSystemPrompt();
    let messages = buildChatMessages(systemPrompt, trimmed);
    let body = buildChatCompletionsBody(model, messages, 800);
    let headers : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # cfg.apiKey },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let response = await OutCall.httpPostRequest(caffeineUrl, headers, body, transform);
      switch (extractChatContent(response)) {
        case (?t) {
          let reply = t.trim(#char ' ');
          if (reply == "") {
            #err(fallbackMessage);
          } else {
            #ok(reply);
          };
        };
        case null #err(fallbackMessage);
      };
    } catch _ {
      #err(fallbackMessage);
    };
  };

  /// Build the chat-completions messages array from the system prompt and the
  /// user's single message. The first message is the system prompt
  /// (role "system"); the user's message is a single user turn. Mirrors
  /// lib/triage.mo's buildChatMessages shape (a system message followed by
  /// user/assistant turns), adapted for the single-turn help question.
  func buildChatMessages(systemPrompt : Text, userMessage : Text) : Text {
    "[{\"role\":\"system\",\"content\":\"" # escapeJson(systemPrompt) # "\"}"
    # ",{\"role\":\"user\",\"content\":\"" # escapeJson(userMessage) # "\"}"
    # "]";
  };

  /// Build the chat-completions JSON request body. The body is a JSON object
  /// with `model`, `messages` (the array produced by buildChatMessages), and
  /// `max_tokens`. All string values are JSON-escaped via escapeJson. Mirrors
  /// lib/triage.mo's buildChatCompletionsBody exactly.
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
  /// cannot be parsed or the path is not found. Mirrors lib/triage.mo's
  /// extractChatContent exactly.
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

  /// Minimal JSON string escaper for prompt bodies sent to the AI outcall.
  /// Mirrors lib/triage.mo's escapeJson exactly.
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
