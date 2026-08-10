// Developer-feedback domain types.
//
// Employee Feedback Engine + Improvement Hub (Admin Review Queue) + the
// Super Admin Developer Suite's note/draft scratchpad. Three concerns live
// here:
//
//   1. FeedbackSubmission — an employee-submitted system improvement request
//      (UI/UX bug, logic bug, SHA claim failure, speed, other) captured from
//      the "Improve This Page / Report Flow Issue" button on every employee
//      interface. Stored persistently with submitter identity, role,
//      timestamp, and a status lifecycle (Pending -> Reviewed / Approved /
//      Dismissed). The Super Admin reviews submissions in the Improvement
//      Hub, edits the spec, attaches technical context, and approves
//      (compiles into a Caffeine prompt + copies to clipboard) or dismisses
//      (with an optional reason visible to the submitter).
//
//   2. FeedbackDraft — a compiled feature prompt saved by the Super Admin
//      inside the Developer Suite for re-copy, edit, and delete. Persisted
//      per owner principal so each admin keeps their own draft list.
//
//   3. DeveloperNote — a note drafted in the Live Developer Drawer overlay
//      while testing in the Super Admin split-screen UI. Categorized as
//      bug / flow correction / enhancement / integration, with an affected
//      view, description, and a compiled Caffeine prompt. Persisted per
//      owner principal.
//
// Scope: this domain owns ONLY the feedback/draft/note types, the
// submission + admin-review lifecycle, and the per-owner draft/note CRUD.
// The split-screen multi-window simulator, real-time cross-window state
// sync, cross-pane event log, saved layout presets, and the in-developer
// chat command console are explicitly excluded by the build contract —
// they are NOT implemented here.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;

  /// Issue category captured on the employee feedback submission form.
  /// Surfaced as a filter on the Improvement Hub queue.
  public type FeedbackCategory = {
    #uiUx;
    #logicBug;
    #shaClaimFailure;
    #speed;
    #other;
  };

  /// Lifecycle status of a feedback submission. Pending is the initial
  /// state on submission; Reviewed is set when an admin opens and reads the
  /// submission; Approved is set when the admin compiles the refined spec
  /// into a Caffeine prompt and copies it to clipboard; Dismissed is set
  /// when the admin rejects the submission (with an optional reason visible
  /// to the submitter).
  public type FeedbackStatus = {
    #pending;
    #reviewed;
    #approved;
    #dismissed;
  };

  /// An employee-submitted system improvement request. Created by
  /// `submitFeedback` with the caller's principal, phone, and role captured
  /// from the authenticated session. The admin can later edit the
  /// `description` and attach `adminNotes` (technical context) before
  /// approving, or set `dismissReason` when dismissing. `screenshotId` is
  /// the optional platform object-storage reference for an attached
  /// screenshot.
  public type FeedbackSubmission = {
    id : Text;
    submitterPrincipal : Principal;
    submitterPhone : Text;
    submitterRole : Text;
    category : FeedbackCategory;
    description : Text;
    impactedWorkflow : Text;
    pageUrl : Text;
    screenshotId : ?Text;
    status : FeedbackStatus;
    adminNotes : ?Text;
    dismissReason : ?Text;
    createdAt : Int;
    updatedAt : Int;
  };

  /// A compiled feature prompt saved by the Super Admin inside the
  /// Developer Suite for re-copy, edit, and delete. Owner-scoped so each
  /// admin keeps their own draft list. `compiledPrompt` is the structured
  /// Caffeine AI prompt text compiled from a refined submission or from a
  /// developer note.
  public type FeedbackDraft = {
    id : Text;
    ownerPrincipal : Principal;
    title : Text;
    compiledPrompt : Text;
    createdAt : Int;
  };

  /// Note category for the Live Developer Drawer overlay in the Super Admin
  /// split-screen UI. Captured while testing flows across docked views.
  public type NoteCategory = {
    #bug;
    #flowCorrection;
    #enhancement;
    #integration;
  };

  /// A developer note drafted in the Live Developer Drawer overlay while
  /// testing in the Super Admin split-screen UI. Owner-scoped so each admin
  /// keeps their own note list. `compiledPrompt` is the structured Caffeine
  /// AI prompt text auto-formatted from the note fields.
  public type DeveloperNote = {
    id : Text;
    ownerPrincipal : Principal;
    title : Text;
    category : NoteCategory;
    affectedView : Text;
    description : Text;
    compiledPrompt : Text;
    createdAt : Int;
  };

  /// Error variants for the developer-feedback domain. `#notFound` is
  /// returned when a submission/draft/note id does not exist; `#notAuthorized`
  /// is returned when a non-admin attempts an admin-only action (list all
  /// feedback, update status, edit spec) or when an owner-scoped action is
  /// attempted by a principal that does not own the target draft/note;
  /// `#invalidInput` is returned when a required field is empty or invalid.
  public type FeedbackError = {
    #notFound;
    #notAuthorized;
    #invalidInput;
  };

  public type FeedbackResult<T> = Common.Result<T, FeedbackError>;
};
