// Developer-feedback domain public API mixin.
//
// Exposes the employee feedback engine, the Improvement Hub admin review
// queue, the feature draft scratchpad, and the developer note drawer as
// public canister methods. The mixin receives the persisted
// feedbackSubmissions / featureDrafts / developerNotes maps, the
// AccessControl state (admin gate), and the masterRoleSelections map
// (super-admin gate via the linked master principal + nationalId 22932481).
//
// The super-admin gate reuses the existing pattern from
// lib/staff-approval-audit.mo: the caller must be the linked master
// principal (the single entry in masterRoleSelections) AND the supplied
// nationalId must equal 22932481. AccessControl.isAdmin is the secondary
// admin gate for non-super-admin admins acting on the queue.
//
// Every function body delegates to the lib module, which is fully
// implemented (all functions delegate to the lib module).

import Map "mo:core/Map";
import Principal "mo:core/Principal";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import DeveloperFeedbackTypes "../types/developer-feedback";
import DeveloperFeedbackLib "../lib/developer-feedback";

mixin (
  feedbackSubmissions : Map.Map<Text, DeveloperFeedbackTypes.FeedbackSubmission>,
  featureDrafts : Map.Map<Text, DeveloperFeedbackTypes.FeedbackDraft>,
  developerNotes : Map.Map<Text, DeveloperFeedbackTypes.DeveloperNote>,
  accessControlState : AccessControl.AccessControlState,
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {
  /// Submit a new system improvement request. The submitter identity
  /// (principal, phone, role) is captured from the authenticated caller.
  /// Creates a Pending FeedbackSubmission. Returns the created submission
  /// on success, or #invalidInput when a required field is empty.
  public shared ({ caller }) func submitFeedback(
    submitterPhone : Text,
    submitterRole : Text,
    category : DeveloperFeedbackTypes.FeedbackCategory,
    description : Text,
    impactedWorkflow : Text,
    pageUrl : Text,
    screenshotId : ?Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<DeveloperFeedbackTypes.FeedbackSubmission> {
    DeveloperFeedbackLib.submitFeedback(
      feedbackSubmissions, caller, submitterPhone, submitterRole,
      category, description, impactedWorkflow, pageUrl, screenshotId,
    );
  };

  /// List ALL feedback submissions — admin only. The caller must pass the
  /// super-admin gate (linked master principal + nationalId 22932481) OR
  /// hold UserRole #admin via AccessControl. Returns #notAuthorized
  /// otherwise. Surfaced on the Improvement Hub (Feedback & Build Queue)
  /// inside the Super Admin Panel.
  public shared ({ caller }) func listFeedback(
    nationalId : Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<[DeveloperFeedbackTypes.FeedbackSubmission]> {
    DeveloperFeedbackLib.listFeedback(
      feedbackSubmissions, accessControlState, masterRoleSelections,
      caller, nationalId,
    );
  };

  /// List the caller's own feedback submissions. No admin gate; any
  /// authenticated caller may list their own submissions. Used by the
  /// employee "My Submissions" view to track status (Pending / Reviewed /
  /// Approved / Dismissed) and see the admin's dismissReason.
  public shared ({ caller }) func listMyFeedback() : async [DeveloperFeedbackTypes.FeedbackSubmission] {
    DeveloperFeedbackLib.listMyFeedback(feedbackSubmissions, caller);
  };

  /// Update a feedback submission's status — admin only. Optionally sets
  /// adminNotes (technical context attached before approval) and/or
  /// dismissReason (visible to the submitter when dismissing). Returns
  /// #notFound when the id does not exist, #notAuthorized when the caller
  /// is not an admin, or the updated submission on success.
  public shared ({ caller }) func updateFeedbackStatus(
    nationalId : Text,
    submissionId : Text,
    newStatus : DeveloperFeedbackTypes.FeedbackStatus,
    adminNotes : ?Text,
    dismissReason : ?Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<DeveloperFeedbackTypes.FeedbackSubmission> {
    DeveloperFeedbackLib.updateFeedbackStatus(
      feedbackSubmissions, accessControlState, masterRoleSelections,
      caller, nationalId, submissionId, newStatus, adminNotes, dismissReason,
    );
  };

  /// Edit a feedback submission's spec — admin only. Updates the
  /// description (refined spec text) and adminNotes (technical context)
  /// before approval. Returns #notFound when the id does not exist,
  /// #notAuthorized when the caller is not an admin, or the updated
  /// submission on success.
  public shared ({ caller }) func editFeedbackSpec(
    nationalId : Text,
    submissionId : Text,
    description : Text,
    adminNotes : ?Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<DeveloperFeedbackTypes.FeedbackSubmission> {
    DeveloperFeedbackLib.editFeedbackSpec(
      feedbackSubmissions, accessControlState, masterRoleSelections,
      caller, nationalId, submissionId, description, adminNotes,
    );
  };

  /// Create a feature draft — owner-scoped (per caller principal). The
  /// compiled Caffeine prompt is saved for re-copy, edit, and delete.
  /// Returns #invalidInput when title or compiledPrompt is empty.
  public shared ({ caller }) func createFeatureDraft(
    title : Text,
    compiledPrompt : Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<DeveloperFeedbackTypes.FeedbackDraft> {
    DeveloperFeedbackLib.createFeatureDraft(featureDrafts, caller, title, compiledPrompt);
  };

  /// List feature drafts — owner-scoped (per caller principal). Each admin
  /// sees only their own drafts.
  public shared ({ caller }) func listFeatureDrafts() : async [DeveloperFeedbackTypes.FeedbackDraft] {
    DeveloperFeedbackLib.listFeatureDrafts(featureDrafts, caller);
  };

  /// Delete a feature draft — owner-scoped. Returns #notFound when the id
  /// does not exist, #notAuthorized when the caller does not own the draft,
  /// or #ok(()) on success.
  public shared ({ caller }) func deleteFeatureDraft(
    draftId : Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<()> {
    DeveloperFeedbackLib.deleteFeatureDraft(featureDrafts, caller, draftId);
  };

  /// Create a developer note — owner-scoped (per caller principal). The
  /// compiled Caffeine prompt is auto-formatted from the note fields.
  /// Returns #invalidInput when title or description is empty.
  public shared ({ caller }) func createDeveloperNote(
    title : Text,
    category : DeveloperFeedbackTypes.NoteCategory,
    affectedView : Text,
    description : Text,
    compiledPrompt : Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<DeveloperFeedbackTypes.DeveloperNote> {
    DeveloperFeedbackLib.createDeveloperNote(
      developerNotes, caller, title, category, affectedView, description,
      compiledPrompt,
    );
  };

  /// List developer notes — owner-scoped (per caller principal). Each admin
  /// sees only their own notes.
  public shared ({ caller }) func listDeveloperNotes() : async [DeveloperFeedbackTypes.DeveloperNote] {
    DeveloperFeedbackLib.listDeveloperNotes(developerNotes, caller);
  };

  /// Delete a developer note — owner-scoped. Returns #notFound when the id
  /// does not exist, #notAuthorized when the caller does not own the note,
  /// or #ok(()) on success.
  public shared ({ caller }) func deleteDeveloperNote(
    noteId : Text,
  ) : async DeveloperFeedbackTypes.FeedbackResult<()> {
    DeveloperFeedbackLib.deleteDeveloperNote(developerNotes, caller, noteId);
  };
};
