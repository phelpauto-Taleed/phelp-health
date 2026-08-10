// Marketing weekly calendar domain logic.
//
// Generates a 7-day weekly content calendar from a theme prompt and the
// most recently published marketing articles, and manages the
// draft → scheduled → published lifecycle of each weekly calendar entry.
// Each entry is keyed by a unique Text id (Nat.toText of the next id
// counter) and defaults to platform "twitter" and status #draft on
// generation. The lib is stateless: all storage (the weeklyCalendarEntries
// map + nextWeeklyCalendarEntryId counter + the marketingArticles map for
// topic derivation) is injected from main.mo.

import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Time "mo:core/Time";

import MarketingTypes "../types/marketing-hub";

module {
  public type WeeklyCalendarEntry = MarketingTypes.WeeklyCalendarEntry;
  public type MarketingArticle = MarketingTypes.MarketingArticle;
  public type Result<T> = MarketingTypes.Result<T>;

  // Number of days in a generated weekly calendar.
  let weekDayCount = 7;

  // Nanoseconds per day (24h * 60m * 60s * 1_000_000_000).
  let nanosPerDay = 86_400_000_000_000;

  /// Generate a 7-day weekly content calendar from a theme prompt and
  /// the most recently published marketing articles. Creates one entry
  /// per day for the next 7 days starting today, each with status
  /// #draft, platform "twitter", and a topic derived from the most
  /// recent published article titles + the supplied theme prompt. The
  /// generated entries are persisted into the weeklyCalendarEntries map
  /// (keyed by Nat.toText of the next id counter) and returned in
  /// chronological order.
  public func generateWeeklyCalendar(
    themePrompt : Text,
    marketingArticles : Map.Map<Nat, MarketingArticle>,
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>,
    nextWeeklyCalendarEntryId : { var next : Nat },
  ) : async [WeeklyCalendarEntry] {
    let now = Time.now();
    let recentTopics = recentPublishedTopics(marketingArticles);
    var generated : [WeeklyCalendarEntry] = [];
    for (offset in Array.range(0, weekDayCount)) {
      let id = Nat.toText(nextWeeklyCalendarEntryId.next);
      nextWeeklyCalendarEntryId.next := nextWeeklyCalendarEntryId.next + 1;
      let date = now + (offset * nanosPerDay);
      let topic = deriveTopic(themePrompt, recentTopics, offset);
      let entry : WeeklyCalendarEntry = {
        id;
        date;
        platform = "twitter";
        topic;
        articleId = "";
        status = #draft;
      };
      weeklyCalendarEntries.add(id, entry);
      generated := generated.concat([entry]);
    };
    generated;
  };

  /// Return the weekly calendar entries whose `date` falls in the
  /// 7-day window starting at `weekStart` (a nanosecond timestamp).
  /// Entries are returned in chronological order by `date`.
  public func getWeeklyCalendar(
    weekStart : Nat,
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>,
  ) : [WeeklyCalendarEntry] {
    let weekEnd = weekStart + nanosPerDay * weekDayCount;
    let arr = weeklyCalendarEntries.values().toArray();
    let inWindow = arr.filter(func(e : WeeklyCalendarEntry) : Bool {
      let d = Int.abs(e.date);
      d >= weekStart and d < weekEnd;
    });
    inWindow.sort(func(a, b) {
      Int.compare(a.date, b.date);
    });
  };

  /// Update an existing weekly calendar entry's topic, platform, and
  /// linked articleId. The status is NOT changed by this function —
  /// use scheduleCalendarEntry / publishCalendarEntry for lifecycle
  /// transitions. Returns #err(#notFound) when the entry id does not
  /// exist.
  public func updateCalendarEntry(
    id : Text,
    topic : Text,
    platform : Text,
    articleId : Text,
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>,
  ) : Result<()> {
    switch (weeklyCalendarEntries.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : WeeklyCalendarEntry = {
          existing with
          topic;
          platform;
          articleId;
        };
        weeklyCalendarEntries.add(id, updated);
        #ok(());
      };
    };
  };

  /// Transition a weekly calendar entry to #scheduled. Returns
  /// #err(#notFound) when the entry id does not exist.
  public func scheduleCalendarEntry(
    id : Text,
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>,
  ) : Result<()> {
    switch (weeklyCalendarEntries.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : WeeklyCalendarEntry = {
          existing with
          status = #scheduled;
        };
        weeklyCalendarEntries.add(id, updated);
        #ok(());
      };
    };
  };

  /// Transition a weekly calendar entry to #published. Returns
  /// #err(#notFound) when the entry id does not exist. The actual
  /// publication (e.g. Buffer push) is owned by the caller; this
  /// function only flips the status flag.
  public func publishCalendarEntry(
    id : Text,
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>,
  ) : async Result<()> {
    switch (weeklyCalendarEntries.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : WeeklyCalendarEntry = {
          existing with
          status = #published;
        };
        weeklyCalendarEntries.add(id, updated);
        #ok(());
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Topic derivation helpers
  // ---------------------------------------------------------------------------

  /// Collect the titles (English) of the most recently published
  /// marketing articles, newest-first by updatedAt, capped at 7 so the
  /// weekly calendar has up to 7 distinct topic seeds. Returns an empty
  /// array when no articles are published yet.
  func recentPublishedTopics(
    marketingArticles : Map.Map<Nat, MarketingArticle>,
  ) : [Text] {
    let arr = marketingArticles.values().toArray();
    let published = arr.filter(func(a : MarketingArticle) : Bool { a.isPublished });
    let sorted = published.sort(func(a, b) {
      if (a.updatedAt > b.updatedAt) #less else if (a.updatedAt < b.updatedAt) #greater else #equal;
    });
    let capped = if (sorted.size() > weekDayCount) {
      Array.tabulate(weekDayCount, func(i : Nat) : MarketingArticle = sorted[i]);
    } else {
      sorted;
    };
    capped.map(func(a : MarketingArticle) : Text = a.title.en);
  };

  /// Derive a topic for the day at `offset` from the theme prompt and
  /// the recent published topics. When recent topics are available,
  /// rotate through them (one per day); when none are available, fall
  /// back to "<themePrompt> — Day <offset+1>". The theme prompt is
  /// always prepended so the calendar is anchored to the admin's
  /// chosen theme.
  func deriveTopic(themePrompt : Text, recentTopics : [Text], offset : Nat) : Text {
    let trimmedTheme = themePrompt.trim(#char ' ');
    let themeLabel = if (trimmedTheme == "") "Weekly content" else trimmedTheme;
    if (recentTopics.size() == 0) {
      themeLabel # " — Day " # Nat.toText(offset + 1);
    } else {
      let topicIdx = offset % recentTopics.size();
      let seed = recentTopics[topicIdx];
      themeLabel # ": " # seed;
    };
  };
};
