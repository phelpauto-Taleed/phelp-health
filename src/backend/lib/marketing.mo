// Marketing Hub domain logic — social posts + content calendar.
//
// Implements the storage and lifecycle logic for AI-generated social
// posts (Twitter / Facebook / LinkedIn) and the content calendar. The
// AI post generator (generateSocialPost) calls the OpenAI ChatGPT
// Chat Completions API via OutCall.httpPostRequest with Bearer auth
// from aiConfig.value.apiKey, building a system prompt for Kenyan
// healthcare social media posts with hashtags #SHA #PhelpHealth
// #AfyaYangu. pushToBuffer delegates to lib/buffer.mo pushPostToBuffer.
//
// All admin-write endpoints are super-admin only (guardSuperAdmin). The
// lib functions assume the caller has already been authorized by the
// mixin.

import Array "mo:core/Array";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Text "mo:core/Text";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import Json "mo:json/lib";

import Common "../types/common";
import MarketingTypes "../types/marketing-hub";
import TriageTypes "../types/triage";
import BufferLib "../lib/buffer";

module {
  public type SocialPost = MarketingTypes.SocialPost;
  public type CalendarEntry = MarketingTypes.CalendarEntry;
  public type Result<T> = MarketingTypes.Result<T>;

  // OpenAI Chat Completions endpoint (same as lib/triage.mo).
  let openaiUrl = "https://api.openai.com/v1/chat/completions";
  // Default OpenAI model when the admin has not set one.
  let defaultModel = "gpt-4o-mini";

  /// Generate a formatted social post for a topic + platform using the
  /// admin-configured OpenAI (ChatGPT) provider. Returns a draft
  /// SocialPost (not yet persisted — call savePost to persist). The
  /// generated content + hashtags are extracted from the OpenAI
  /// response. When no API key is configured, the outcall fails, or the
  /// reply is empty, returns #err(#aiConfigError).
  public func generateSocialPost(
    aiConfig : { var value : TriageTypes.AiConfig },
    input : MarketingTypes.GeneratePostInput,
    transform : OutCall.Transform,
  ) : async Result<SocialPost> {
    let cfg = aiConfig.value;
    if (cfg.apiKey == "") {
      return #err(#aiConfigError { message = "Please configure a valid OpenAI API key in Settings to activate the AI post generator." });
    };
    let model = if (cfg.model == "") defaultModel else cfg.model;
    let systemPrompt = buildSocialPostSystemPrompt(input.platform);
    let userMessage = "Topic: " # input.topic;
    let messages = buildChatMessages(systemPrompt, userMessage);
    let body = buildChatCompletionsBody(model, messages, 800);
    let headers : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # cfg.apiKey },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let response = await OutCall.httpPostRequest(openaiUrl, headers, body, transform);
      switch (extractChatContent(response)) {
        case (?raw) {
          let trimmed = raw.trim(#char ' ');
          if (trimmed == "") {
            return #err(#aiConfigError { message = "OpenAI returned an empty response. Please retry." });
          };
          // Parse the AI response: first line is the post content, the
          // remaining hashtags (lines starting with #) are collected.
          let parsed = parseSocialPostResponse(trimmed, input);
          #ok(parsed);
        };
        case null {
          #err(#aiConfigError { message = "OpenAI returned an unparseable response. Please retry." });
        };
      };
    } catch (e) {
      Debug.print(
        "[marketing] generateSocialPost OpenAI call failed: " # e.message()
          # " (code: " # debug_show (e.code()) # ")",
      );
      #err(#aiConfigError { message = "OpenAI call failed: " # e.message() });
    };
  };

  /// Build the system prompt for the social post generator. Instructs
  /// the model to act as a Kenyan healthcare social media manager for
  /// Phelp Health, format the post for the target platform, and append
  /// the canonical hashtags #SHA #PhelpHealth #AfyaYangu.
  func buildSocialPostSystemPrompt(platform : MarketingTypes.SocialPlatform) : Text {
    let platformName = platformText(platform);
    let platformGuidance = switch (platform) {
      case (#twitter) "Keep the post under 280 characters. Use 1-2 hashtags inline.";
      case (#facebook) "Write an engaging post of 100-300 characters. Use 2-3 hashtags at the end.";
      case (#linkedin) "Write a professional post of 200-600 characters. Use 2-3 hashtags at the end.";
    };
    "You are the social media manager for Phelp Health, a Kenyan digital healthcare company offering telemedicine, SHA/NHIF integration, emergency ambulance dispatch, and hospital gap-funding. "
    # "Generate a single social media post for " # platformName # " tailored to the Kenyan market. "
    # platformGuidance # " "
    # "The post must be educational, professional, and aligned with Phelp Health's Clinical Crimson brand voice. "
    # "Reference local care pathways, SHA (Social Health Authority) cover, or Kenyan Ministry of Health guidance where relevant. "
    # "Append the hashtags #SHA #PhelpHealth #AfyaYangu on a new line after the post body. "
    # "Respond with ONLY the post body followed by the hashtag line — no preamble, no JSON, no markdown headings.";
  };

  /// Map a SocialPlatform variant to its display name.
  func platformText(p : MarketingTypes.SocialPlatform) : Text {
    switch p { case (#twitter) "Twitter/X"; case (#facebook) "Facebook"; case (#linkedin) "LinkedIn" };
  };

  /// Build the chat-completions messages array (system + single user turn).
  func buildChatMessages(systemPrompt : Text, userMessage : Text) : Text {
    "["
    # "{\"role\":\"system\",\"content\":\"" # escapeJson(systemPrompt) # "\"},"
    # "{\"role\":\"user\",\"content\":\"" # escapeJson(userMessage) # "\"}"
    # "]";
  };

  /// Build the chat-completions JSON request body.
  func buildChatCompletionsBody(model : Text, messages : Text, maxTokens : Nat) : Text {
    "{"
    # "\"model\":\"" # escapeJson(model) # "\","
    # "\"messages\":" # messages # ","
    # "\"max_tokens\":" # maxTokens.toText()
    # "}";
  };

  /// Extract the assistant text content from a chat-completions response.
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

  /// Parse the AI response into a draft SocialPost. The first line(s)
  /// up to the hashtag line are the post content; the hashtag line(s)
  /// (starting with #) are collected into hashtags. The post is
  /// created with #draft status, no scheduledDate, no bufferResult,
  /// and id 0 (the caller assigns the real id via savePost).
  func parseSocialPostResponse(raw : Text, input : MarketingTypes.GeneratePostInput) : SocialPost {
    let lines = raw.split(#char '\n').toArray();
    var contentLines : [Text] = [];
    var hashtags : [Text] = [];
    for (line in lines.values()) {
      let trimmed = line.trim(#char ' ');
      if (trimmed == "") {
        // skip blank lines
      } else if (trimmed.startsWith(#text "#")) {
        // Collect each hashtag token on the line.
        let tokens = trimmed.split(#char ' ').toArray();
        for (tok in tokens.values()) {
          let t = tok.trim(#char ' ');
          if (t.startsWith(#text "#") and t.size() > 1) {
            hashtags := hashtags.concat([t]);
          };
        };
      } else {
        contentLines := contentLines.concat([trimmed]);
      };
    };
    let content = contentLines.vals().join("\n");
    // Ensure the canonical hashtags are present even if the AI omitted them.
    let canonicalTags = ["#SHA", "#PhelpHealth", "#AfyaYangu"];
    let merged = mergeHashtags(hashtags, canonicalTags);
    let now = Int.abs(Time.now());
    {
      id = 0;
      topic = input.topic;
      platform = input.platform;
      content;
      hashtags = merged;
      status = #draft;
      scheduledDate = null;
      bufferResult = null;
      createdAt = now;
      updatedAt = now;
    };
  };

  /// Merge the AI-supplied hashtags with the canonical set, preserving
  /// order and dropping duplicates (case-sensitive).
  func mergeHashtags(aiTags : [Text], canonical : [Text]) : [Text] {
    var acc : [Text] = aiTags;
    for (tag in canonical.vals()) {
      if (not acc.contains(tag)) {
        acc := acc.concat([tag]);
      };
    };
    acc;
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

  /// Save a new social post (draft). Assigns the next id and timestamps.
  public func savePost(
    posts : Map.Map<Nat, SocialPost>,
    nextPostId : { var next : Nat },
    input : MarketingTypes.SocialPostInput,
  ) : Result<SocialPost> {
    let id = nextPostId.next;
    nextPostId.next := id + 1;
    let now = Int.abs(Time.now());
    let post : SocialPost = {
      id;
      topic = input.topic;
      platform = input.platform;
      content = input.content;
      hashtags = input.hashtags;
      status = input.status;
      scheduledDate = input.scheduledDate;
      bufferResult = null;
      createdAt = now;
      updatedAt = now;
    };
    posts.add(id, post);
    #ok(post);
  };

  /// List all social posts, newest-first by createdAt.
  public func listPosts(
    posts : Map.Map<Nat, SocialPost>,
  ) : [SocialPost] {
    let arr = posts.values().toArray();
    arr.sort(func(a, b) {
      if (a.createdAt > b.createdAt) #less else if (a.createdAt < b.createdAt) #greater else #equal;
    });
  };

  /// Get a single social post by id.
  public func getPost(
    posts : Map.Map<Nat, SocialPost>,
    id : Nat,
  ) : ?SocialPost {
    posts.get(id);
  };

  /// Update an existing social post. Refreshes `updatedAt`.
  public func updatePost(
    posts : Map.Map<Nat, SocialPost>,
    id : Nat,
    input : MarketingTypes.SocialPostInput,
  ) : Result<SocialPost> {
    switch (posts.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : SocialPost = {
          existing with
          topic = input.topic;
          platform = input.platform;
          content = input.content;
          hashtags = input.hashtags;
          status = input.status;
          scheduledDate = input.scheduledDate;
          updatedAt = Int.abs(Time.now());
        };
        posts.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// Delete a social post by id.
  public func deletePost(
    posts : Map.Map<Nat, SocialPost>,
    id : Nat,
  ) : Result<()> {
    switch (posts.get(id)) {
      case null #err(#notFound);
      case (?_) {
        posts.remove(id);
        #ok(());
      };
    };
  };

  /// List all calendar entries, ordered by scheduledDate ascending.
  public func listCalendarEntries(
    calendarEntries : Map.Map<Nat, CalendarEntry>,
  ) : [CalendarEntry] {
    let arr = calendarEntries.values().toArray();
    arr.sort(func(a, b) {
      Int.compare(a.scheduledDate, b.scheduledDate);
    });
  };

  /// Save a new calendar entry linking a scheduled post to a calendar
  /// slot. Assigns the next id.
  public func saveCalendarEntry(
    calendarEntries : Map.Map<Nat, CalendarEntry>,
    nextCalendarEntryId : { var next : Nat },
    input : MarketingTypes.CalendarEntryInput,
  ) : Result<CalendarEntry> {
    let id = nextCalendarEntryId.next;
    nextCalendarEntryId.next := id + 1;
    let entry : CalendarEntry = {
      id;
      postId = input.postId;
      scheduledDate = input.scheduledDate;
      platform = input.platform;
      status = input.status;
    };
    calendarEntries.add(id, entry);
    #ok(entry);
  };

  /// Update an existing calendar entry.
  public func updateCalendarEntry(
    calendarEntries : Map.Map<Nat, CalendarEntry>,
    id : Nat,
    input : MarketingTypes.CalendarEntryInput,
  ) : Result<CalendarEntry> {
    switch (calendarEntries.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : CalendarEntry = {
          existing with
          postId = input.postId;
          scheduledDate = input.scheduledDate;
          platform = input.platform;
          status = input.status;
        };
        calendarEntries.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// Delete a calendar entry by id.
  public func deleteCalendarEntry(
    calendarEntries : Map.Map<Nat, CalendarEntry>,
    id : Nat,
  ) : Result<()> {
    switch (calendarEntries.get(id)) {
      case null #err(#notFound);
      case (?_) {
        calendarEntries.remove(id);
        #ok(());
      };
    };
  };

  /// Push a scheduled post to Buffer for publishing. Delegates to
  /// lib/buffer.mo pushPostToBuffer and records the result in the
  /// bufferPushResults map. Updates the post's status to #scheduled
  /// and records the bufferResult text on success.
  public func pushToBuffer(
    posts : Map.Map<Nat, SocialPost>,
    bufferPushResults : Map.Map<Nat, MarketingTypes.BufferPushResult>,
    nextBufferPushId : { var next : Nat },
    bufferCredentials : { var value : MarketingTypes.BufferCredentials },
    postId : Nat,
    transform : OutCall.Transform,
  ) : async Result<MarketingTypes.BufferPushResult> {
    switch (posts.get(postId)) {
      case null return #err(#notFound);
      case (?post) {
        let pushResult = await BufferLib.pushPostToBuffer(
          bufferCredentials,
          postId,
          post.content,
          post.hashtags,
          post.scheduledDate,
          transform,
        );
        switch (pushResult) {
          case (#err(e)) return #err(e);
          case (#ok(bufferResult)) {
            // Assign the real id from nextBufferPushId BEFORE recording
            // (BufferLib.pushPostToBuffer returns id = 0; the caller owns
            // id assignment so the bufferPushResults map keys stay unique
            // and monotonic).
            let id = nextBufferPushId.next;
            nextBufferPushId.next := id + 1;
            let recorded : MarketingTypes.BufferPushResult = {
              bufferResult with
              id;
            };
            bufferPushResults.add(id, recorded);
            // Update the post: status -> #scheduled, bufferResult text.
            let updatedPost : SocialPost = {
              post with
              status = #scheduled;
              bufferResult = ?("Buffer push scheduled at " # Int.toText(recorded.timestamp));
              updatedAt = Int.abs(Time.now());
            };
            posts.add(postId, updatedPost);
            #ok(recorded);
          };
        };
      };
    };
  };
};
