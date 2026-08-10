// Developer-feedback domain logic.
//
// Stateless module functions implementing:
//   - submitFeedback: creates a Pending FeedbackSubmission with the
//     submitter identity (principal, phone, role) captured from the caller.
//   - listFeedback: returns ALL submissions — admin only (super-admin gate
//     via the existing Antony James nationalId 22932481 / isMaster pattern
//     from lib/staff-approval-audit.mo).
//   - listMyFeedback: returns submissions by caller principal (submitter
//     sees only their own submissions).
//   - updateFeedbackStatus: admin only, sets status + optional
//     adminNotes/dismissReason.
//   - editFeedbackSpec: admin only, updates description + adminNotes.
//   - createFeatureDraft / listFeatureDrafts / deleteFeatureDraft:
//     owner-scoped (per caller principal).
//   - createDeveloperNote / listDeveloperNotes / deleteDeveloperNote:
//     owner-scoped (per caller principal).
//
// Stable state (declared in main.mo and passed in as parameters):
//   - feedbackSubmissions : TrieMap<Text, FeedbackSubmission> keyed by id
//   - featureDrafts      : TrieMap<Text, FeedbackDraft> keyed by id
//   - developerNotes     : TrieMap<Text, DeveloperNote> keyed by id
//
// The super-admin gate reuses the existing pattern from
// lib/staff-approval-audit.mo: the caller must be the linked master
// principal (the single entry in masterRoleSelections) AND the supplied
// nationalId must equal 22932481. AccessControl.isAdmin is the secondary
// admin gate for non-super-admin admins acting on the queue.

import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import DeveloperFeedbackTypes "../types/developer-feedback";
import StaffApprovalTypes "../types/staff-approval";

module {
  public type FeedbackSubmission = DeveloperFeedbackTypes.FeedbackSubmission;
  public type FeedbackDraft = DeveloperFeedbackTypes.FeedbackDraft;
  public type DeveloperNote = DeveloperFeedbackTypes.DeveloperNote;
  public type FeedbackCategory = DeveloperFeedbackTypes.FeedbackCategory;
  public type FeedbackStatus = DeveloperFeedbackTypes.FeedbackStatus;
  public type NoteCategory = DeveloperFeedbackTypes.NoteCategory;
  public type FeedbackError = DeveloperFeedbackTypes.FeedbackError;
  public type FeedbackResult<T> = DeveloperFeedbackTypes.FeedbackResult<T>;
  public type MasterRoleSelection = AuthRegistrationTypes.MasterRoleSelection;

  /// Super-admin gate shared by listFeedback / updateFeedbackStatus /
  /// editFeedbackSpec. Mirrors the pattern in lib/staff-approval-audit.mo:
  /// the caller must be the linked master principal (the single entry in
  /// masterRoleSelections) AND the supplied nationalId must equal the
  /// master national ID (22932481). AccessControl.isAdmin is the secondary
  /// gate so non-super-admin admins can also act on the queue.
  func isSuperAdmin(
    accessControlState : AccessControl.AccessControlState,
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    caller : Principal,
    nationalId : Text,
  ) : Bool {
    // Gate 1: recognize the master account. The master is the single entry
    // in masterRoleSelections (Antony James's linked principal). Iterate to
    // find the linked master principal and compare with the caller.
    let masterEntry = masterRoleSelections.entries().next();
    let isMaster : Bool = switch (masterEntry) {
      case null { false };
      case (?entry) { Principal.equal(entry.1.principal, caller) };
    };
    if (isMaster and nationalId == StaffApprovalTypes.masterNationalId) {
      return true;
    };
    // Gate 2: secondary admin gate for non-super-admin admins.
    AccessControl.isAdmin(accessControlState, caller);
  };

  /// Generate a unique Text id for a submission/draft/note. Uses a
  /// timestamp + map-size counter approach so ids are unique within the
  /// canister's lifetime (Time.now() is monotonic; the map-size suffix
  /// disambiguates ids generated within the same nanosecond).
  func generateId<V>(prefix : Text, map : Map.Map<Text, V>) : Text {
    let now = Time.now();
    let count = map.size();
    prefix # "_" # now.toText() # "_" # Int.toText(count);
  };

  /// Create a Pending FeedbackSubmission with the submitter identity
  /// (principal, phone, role) captured from the caller. Returns the created
  /// submission on success, or #invalidInput when a required field is empty.
  public func submitFeedback(
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>,
    caller : Principal,
    submitterPhone : Text,
    submitterRole : Text,
    category : FeedbackCategory,
    description : Text,
    impactedWorkflow : Text,
    pageUrl : Text,
    screenshotId : ?Text,
  ) : FeedbackResult<FeedbackSubmission> {
    // Validate required fields. description and impactedWorkflow must be
    // non-empty; pageUrl may be empty (the button can fire on a page that
    // has not yet routed). category is a variant so it is always valid.
    if (description.size() == 0 or impactedWorkflow.size() == 0) {
      return #err(#invalidInput);
    };
    let now = Time.now();
    let id = generateId("fb", feedbackSubmissions);
    let submission : FeedbackSubmission = {
      id;
      submitterPrincipal = caller;
      // Graceful fallback: empty Text when the caller's phone/role cannot
      // be resolved upstream (the mixin passes them in from the auth state).
      submitterPhone;
      submitterRole;
      category;
      description;
      impactedWorkflow;
      pageUrl;
      screenshotId;
      status = #pending;
      adminNotes = null;
      dismissReason = null;
      createdAt = now;
      updatedAt = now;
    };
    feedbackSubmissions.add(id, submission);
    #ok(submission);
  };

  /// Return ALL feedback submissions — admin only. The caller must pass the
  /// super-admin gate (linked master principal + nationalId 22932481) OR
  /// hold UserRole #admin via AccessControl. Returns #notAuthorized
  /// otherwise.
  public func listFeedback(
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>,
    accessControlState : AccessControl.AccessControlState,
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    caller : Principal,
    nationalId : Text,
  ) : FeedbackResult<[FeedbackSubmission]> {
    if (not isSuperAdmin(accessControlState, masterRoleSelections, caller, nationalId)) {
      return #err(#notAuthorized);
    };
    let arr = feedbackSubmissions.toArray();
    // Sort newest-first (descending createdAt). Each entry is (id, submission).
    let sorted = arr.sort(func(a : (Text, FeedbackSubmission), b : (Text, FeedbackSubmission)) : { #less; #equal; #greater } {
      Int.compare(b.1.createdAt, a.1.createdAt);
    });
    let entries = sorted.map(
      func((_, entry) : (Text, FeedbackSubmission)) : FeedbackSubmission { entry },
    );
    #ok(entries);
  };

  /// Return submissions by caller principal — the submitter sees only their
  /// own submissions. No admin gate; any authenticated caller may list
  /// their own submissions.
  public func listMyFeedback(
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>,
    caller : Principal,
  ) : [FeedbackSubmission] {
    let arr = feedbackSubmissions.toArray();
    // Filter to the caller's own submissions, then sort newest-first.
    arr.filter(func((_, s) : (Text, FeedbackSubmission)) : Bool {
      Principal.equal(s.submitterPrincipal, caller);
    }).sort(func(a : (Text, FeedbackSubmission), b : (Text, FeedbackSubmission)) : { #less; #equal; #greater } {
      Int.compare(b.1.createdAt, a.1.createdAt);
    }).map(func((_, entry) : (Text, FeedbackSubmission)) : FeedbackSubmission { entry });
  };

  /// Update a feedback submission's status — admin only. Optionally sets
  /// adminNotes (technical context attached before approval) and/or
  /// dismissReason (visible to the submitter when dismissing). Returns
  /// #notFound when the id does not exist, #notAuthorized when the caller
  /// is not an admin, or the updated submission on success.
  public func updateFeedbackStatus(
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>,
    accessControlState : AccessControl.AccessControlState,
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    caller : Principal,
    nationalId : Text,
    submissionId : Text,
    newStatus : FeedbackStatus,
    adminNotes : ?Text,
    dismissReason : ?Text,
  ) : FeedbackResult<FeedbackSubmission> {
    if (not isSuperAdmin(accessControlState, masterRoleSelections, caller, nationalId)) {
      return #err(#notAuthorized);
    };
    switch (feedbackSubmissions.get(submissionId)) {
      case null #err(#notFound);
      case (?existing) {
        let now = Time.now();
        let updated : FeedbackSubmission = {
          existing with
          status = newStatus;
          adminNotes;
          dismissReason;
          updatedAt = now;
        };
        feedbackSubmissions.add(submissionId, updated);
        #ok(updated);
      };
    };
  };

  /// Edit a feedback submission's spec — admin only. Updates the
  /// description (refined spec text) and adminNotes (technical context)
  /// before approval. Returns #notFound when the id does not exist,
  /// #notAuthorized when the caller is not an admin, or the updated
  /// submission on success.
  public func editFeedbackSpec(
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>,
    accessControlState : AccessControl.AccessControlState,
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    caller : Principal,
    nationalId : Text,
    submissionId : Text,
    description : Text,
    adminNotes : ?Text,
  ) : FeedbackResult<FeedbackSubmission> {
    if (not isSuperAdmin(accessControlState, masterRoleSelections, caller, nationalId)) {
      return #err(#notAuthorized);
    };
    if (description.size() == 0) {
      return #err(#invalidInput);
    };
    switch (feedbackSubmissions.get(submissionId)) {
      case null #err(#notFound);
      case (?existing) {
        let now = Time.now();
        let updated : FeedbackSubmission = {
          existing with
          description;
          adminNotes;
          updatedAt = now;
        };
        feedbackSubmissions.add(submissionId, updated);
        #ok(updated);
      };
    };
  };

  /// Create a feature draft — owner-scoped (per caller principal). The
  /// compiled Caffeine prompt is saved for re-copy, edit, and delete.
  /// Returns #invalidInput when title or compiledPrompt is empty.
  public func createFeatureDraft(
    featureDrafts : Map.Map<Text, FeedbackDraft>,
    caller : Principal,
    title : Text,
    compiledPrompt : Text,
  ) : FeedbackResult<FeedbackDraft> {
    if (title.size() == 0 or compiledPrompt.size() == 0) {
      return #err(#invalidInput);
    };
    let now = Time.now();
    let id = generateId("fd", featureDrafts);
    let draft : FeedbackDraft = {
      id;
      ownerPrincipal = caller;
      title;
      compiledPrompt;
      createdAt = now;
    };
    featureDrafts.add(id, draft);
    #ok(draft);
  };

  /// List feature drafts — owner-scoped (per caller principal). Each admin
  /// sees only their own drafts.
  public func listFeatureDrafts(
    featureDrafts : Map.Map<Text, FeedbackDraft>,
    caller : Principal,
  ) : [FeedbackDraft] {
    let arr = featureDrafts.toArray();
    arr.filter(func((_, d) : (Text, FeedbackDraft)) : Bool {
      Principal.equal(d.ownerPrincipal, caller);
    }).sort(func(a : (Text, FeedbackDraft), b : (Text, FeedbackDraft)) : { #less; #equal; #greater } {
      Int.compare(b.1.createdAt, a.1.createdAt);
    }).map(func((_, entry) : (Text, FeedbackDraft)) : FeedbackDraft { entry });
  };

  /// Delete a feature draft — owner-scoped. Returns #notFound when the id
  /// does not exist, #notAuthorized when the caller does not own the draft,
  /// or #ok(()) on success.
  public func deleteFeatureDraft(
    featureDrafts : Map.Map<Text, FeedbackDraft>,
    caller : Principal,
    draftId : Text,
  ) : FeedbackResult<()> {
    switch (featureDrafts.get(draftId)) {
      case null #err(#notFound);
      case (?existing) {
        if (not Principal.equal(existing.ownerPrincipal, caller)) {
          return #err(#notAuthorized);
        };
        featureDrafts.remove(draftId);
        #ok(());
      };
    };
  };

  /// Create a developer note — owner-scoped (per caller principal). The
  /// compiled Caffeine prompt is auto-formatted from the note fields.
  /// Returns #invalidInput when title or description is empty.
  public func createDeveloperNote(
    developerNotes : Map.Map<Text, DeveloperNote>,
    caller : Principal,
    title : Text,
    category : NoteCategory,
    affectedView : Text,
    description : Text,
    compiledPrompt : Text,
  ) : FeedbackResult<DeveloperNote> {
    if (title.size() == 0 or description.size() == 0) {
      return #err(#invalidInput);
    };
    let now = Time.now();
    let id = generateId("dn", developerNotes);
    let note : DeveloperNote = {
      id;
      ownerPrincipal = caller;
      title;
      category;
      affectedView;
      description;
      compiledPrompt;
      createdAt = now;
    };
    developerNotes.add(id, note);
    #ok(note);
  };

  /// List developer notes — owner-scoped (per caller principal). Each admin
  /// sees only their own notes.
  public func listDeveloperNotes(
    developerNotes : Map.Map<Text, DeveloperNote>,
    caller : Principal,
  ) : [DeveloperNote] {
    let arr = developerNotes.toArray();
    arr.filter(func((_, n) : (Text, DeveloperNote)) : Bool {
      Principal.equal(n.ownerPrincipal, caller);
    }).sort(func(a : (Text, DeveloperNote), b : (Text, DeveloperNote)) : { #less; #equal; #greater } {
      Int.compare(b.1.createdAt, a.1.createdAt);
    }).map(func((_, entry) : (Text, DeveloperNote)) : DeveloperNote { entry });
  };

  /// Delete a developer note — owner-scoped. Returns #notFound when the id
  /// does not exist, #notAuthorized when the caller does not own the note,
  /// or #ok(()) on success.
  public func deleteDeveloperNote(
    developerNotes : Map.Map<Text, DeveloperNote>,
    caller : Principal,
    noteId : Text,
  ) : FeedbackResult<()> {
    switch (developerNotes.get(noteId)) {
      case null #err(#notFound);
      case (?existing) {
        if (not Principal.equal(existing.ownerPrincipal, caller)) {
          return #err(#notAuthorized);
        };
        developerNotes.remove(noteId);
        #ok(());
      };
    };
  };
};
