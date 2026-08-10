import { Language } from "@/backend";

export type Locale = "english" | "swahili";

export type TranslationKey =
  | "app.name"
  | "app.tagline"
  | "nav.dashboard"
  | "nav.triage"
  | "nav.telemedicine"
  | "nav.pharmacy"
  | "nav.hospitalization"
  | "nav.profile"
  | "nav.subscription"
  | "nav.signin"
  | "nav.signout"
  | "nav.language"
  | "emergency.title"
  | "emergency.subtitle"
  | "emergency.location"
  | "emergency.gettingLocation"
  | "emergency.locationDenied"
  | "emergency.nearbyAmbulances"
  | "emergency.noAmbulances"
  | "emergency.dispatch"
  | "emergency.confirm"
  | "emergency.cancel"
  | "emergency.eta"
  | "emergency.unit"
  | "emergency.dispatching"
  | "emergency.dispatchError"
  | "emergency.dispatchErrorHint"
  | "triage.disclaimer"
  | "triage.acknowledge"
  | "triage.start"
  | "triage.continue"
  | "triage.language"
  | "triage.severity.low"
  | "triage.severity.moderate"
  | "triage.severity.severe"
  | "common.save"
  | "common.cancel"
  | "common.confirm"
  | "common.loading"
  | "common.error"
  | "common.retry"
  | "landing.heroTitle"
  | "landing.heroSubtitle"
  | "landing.cta"
  | "landing.ctaSecondary"
  | "landing.featureTriage"
  | "landing.featureTelemedicine"
  | "landing.featureEmergency"
  | "landing.featureTriageDesc"
  | "landing.featureTelemedicineDesc"
  | "landing.featureEmergencyDesc"
  | "triage.describe.feel"
  | "triage.followup.loading"
  | "triage.thinking"
  | "triage.thinking.hint.analyzing"
  | "triage.thinking.hint.warning"
  | "triage.thinking.hint.preparing"
  | "triage.voice.listening"
  | "triage.voice.unsupported"
  | "triage.voice.error"
  | "triage.voice.outputToggle.on"
  | "triage.voice.outputToggle.off"
  | "triage.voice.replay"
  | "triage.voice.speaking"
  | "triage.voice.noMaleVoice"
  | "triage.finish.continue"
  | "triage.conversation.title"
  | "triage.conversation.empty"
  | "triage.conversation.ai"
  | "triage.conversation.you"
  | "triage.aiError.title"
  | "triage.aiError.configureKey"
  | "triage.aiError.openSettings"
  | "triage.aiError.maintenanceTitle"
  | "triage.aiError.maintenanceNotice"
  | "triage.session.authRequired.title"
  | "triage.session.authRequired.body"
  | "triage.session.authRequired.signIn"
  | "triage.session.authRequired.register"
  | "triage.session.transient.title"
  | "triage.session.transient.body"
  | "triage.session.retry"
  | "triage.session.ackError.title"
  | "triage.session.ackError.body"
  | "triage.session.noAccount.title"
  | "triage.session.noAccount.body"
  | "triage.session.accountLoadFailed.title"
  | "triage.session.accountLoadFailed.body"
  | "triage.session.preparing.title"
  | "triage.session.preparing.body"
  | "register.title"
  | "register.subtitle"
  | "register.member.title"
  | "register.member.desc"
  | "register.provider.title"
  | "register.provider.desc"
  | "register.staff.title"
  | "register.staff.desc"
  | "register.continue"
  | "register.back"
  | "register.common.scrollForSubmit"
  | "register.loginPrompt"
  | "register.signInInstead"
  | "register.alreadyHaveAccount"
  | "signin.registerPrompt"
  | "register.member.formTitle"
  | "register.member.formDesc"
  | "register.member.name"
  | "register.member.phone"
  | "register.member.nationalId"
  | "register.member.submit"
  | "register.provider.formTitle"
  | "register.provider.formDesc"
  | "register.provider.type"
  | "register.provider.type.doctor"
  | "register.provider.type.pharmacy"
  | "register.provider.type.hospital"
  | "register.provider.type.ambulance"
  | "register.provider.name"
  | "register.provider.regNumber"
  | "register.provider.region"
  | "register.provider.phone"
  | "register.provider.specialization"
  | "register.provider.affiliatedHospital"
  | "register.provider.hospital"
  | "register.provider.hospitalPlaceholder"
  | "register.provider.branch"
  | "register.provider.branchPlaceholder"
  | "register.provider.branchOptional"
  | "register.provider.noBranch"
  | "register.provider.additionalHospitals"
  | "register.provider.additionalHospitalsDesc"
  | "register.provider.addAdditionalHospital"
  | "register.provider.additionalHospitalPlaceholder"
  | "register.provider.additionalHospitalBranch"
  | "register.provider.additionalHospitalBranchPlaceholder"
  | "register.provider.removeAdditionalHospital"
  | "register.provider.additionalHospitalEmpty"
  | "register.provider.branches"
  | "register.provider.branchesDesc"
  | "register.provider.addBranch"
  | "register.provider.removeBranch"
  | "register.provider.branchNamePlaceholder"
  | "register.provider.bedInventory"
  | "register.provider.vehicleCount"
  | "register.provider.vehicleType"
  | "register.provider.ambulanceLiveLocationNote"
  | "register.provider.kmhflCode"
  | "register.provider.kmhflPlaceholder"
  | "register.provider.kmhflHelper"
  | "register.provider.kmhflLookupPending"
  | "register.provider.kmhflError"
  | "register.provider.kmhflLookupError"
  | "register.provider.kmhflResolved"
  | "register.provider.kmhflRequired"
  | "register.provider.facilityLevel"
  | "register.provider.facilityLevelPlaceholder"
  | "register.provider.facilityLevelRequired"
  | "register.provider.facilityLevelHelper"
  | "register.provider.regNumberHelper"
  | "register.provider.suggestion.title"
  | "register.provider.suggestion.facilityMatch"
  | "register.provider.suggestion.facilityMatchDesc"
  | "register.provider.suggestion.acceptFacility"
  | "register.provider.suggestion.dismiss"
  | "register.provider.suggestion.doctorMatch"
  | "register.provider.suggestion.doctorMatchDesc"
  | "register.provider.suggestion.acceptDoctor"
  | "register.provider.suggestion.appliedFacility"
  | "register.provider.suggestion.appliedDoctor"
  | "register.provider.kmhflLookupFailedManual"
  | "register.provider.submit"
  | "register.staff.formTitle"
  | "register.staff.formDesc"
  | "register.staff.name"
  | "register.staff.phone"
  | "register.staff.nationalid.label"
  | "register.staff.nationalid.placeholder"
  | "register.staff.role"
  | "register.staff.role.caseHandler"
  | "register.staff.role.ceo"
  | "register.staff.role.hr"
  | "register.staff.role.accountant"
  | "register.staff.role.marketing"
  | "register.staff.role.sales"
  | "register.staff.role.admin"
  | "register.staff.submit"
  | "register.staff.pendingNotice"
  | "register.staff.error.alreadyExists"
  | "register.staff.error.unauthorized"
  | "register.staff.signInRequiredTitle"
  | "register.staff.signInRequiredDesc"
  | "register.staff.signInButton"
  | "register.staff.masterAdminGrantedToast"
  | "interface.member"
  | "interface.provider"
  | "interface.staff"
  | "interface.member.tagline"
  | "interface.provider.tagline"
  | "interface.staff.tagline"
  | "pending.title"
  | "pending.subtitle"
  | "pending.status"
  | "pending.checkAgain"
  | "pending.signout"
  | "pending.approved"
  | "pending.rejected"
  | "map.gpsPin"
  | "map.searchPlaceholder"
  | "map.searchButton"
  | "map.searching"
  | "map.geocoding"
  | "map.geocodeError"
  | "map.searchError"
  | "map.noResults"
  | "map.regionAutofilled"
  | "map.addressAutofilled"
  | "map.useGps"
  | "map.locating"
  | "map.pickGps"
  | "map.lookupMap"
  | "map.confirmLocation"
  | "map.changeLocation"
  | "map.deniedHint"
  | "map.capturedAddress"
  | "map.capturedCoords"
  | "facilities.location.title"
  | "facilities.location.description"
  | "facilities.location.locationSet"
  | "facilities.location.areaLabel"
  | "facilities.location.areaPlaceholder"
  | "facilities.location.setManually"
  | "facilities.location.invalidCoords"
  | "facilities.location.areaSet"
  | "triage.diagnosis.title"
  | "triage.diagnosis.disclaimer"
  | "triage.diagnosis.conditions"
  | "triage.diagnosis.redFlags"
  | "triage.diagnosis.severity"
  | "triage.diagnosis.recommendation"
  | "triage.diagnosis.speakWithDoctor"
  | "triage.diagnosis.yes"
  | "triage.diagnosis.no"
  | "triage.diagnosis.allocating"
  | "triage.diagnosis.allocated"
  | "triage.diagnosis.noDoctor"
  | "triage.diagnosis.preliminary"
  | "triage.diagnosis.possibleCauses"
  | "triage.diagnosis.homeRemedies"
  | "triage.diagnosis.whenToSeeDoctor"
  | "triage.diagnosis.severity.green"
  | "triage.diagnosis.severity.amber"
  | "triage.diagnosis.severity.red"
  | "triage.diagnosis.urgent"
  | "triage.doctorSelect.title"
  | "triage.doctorSelect.subtitle"
  | "triage.doctorSelect.noCandidates"
  | "triage.doctorSelect.backToResults"
  | "triage.doctorSelect.rank"
  | "triage.doctorSelect.specialization"
  | "triage.doctorSelect.hospital"
  | "triage.doctorSelect.branch"
  | "triage.doctorSelect.availability.online"
  | "triage.doctorSelect.availability.offline"
  | "triage.doctorSelect.availability.busy"
  | "triage.doctorSelect.matchRationale"
  | "triage.doctorSelect.select"
  | "triage.doctorSelect.selected"
  | "aiConfig.title"
  | "aiConfig.status"
  | "aiConfig.provider"
  | "aiConfig.apiKey"
  | "aiConfig.model"
  | "aiConfig.save"
  | "aiConfig.clear"
  | "aiConfig.keySet"
  | "aiConfig.keyNotSet"
  | "aiConfig.savedSuccess"
  | "aiConfig.clearedSuccess"
  | "aiConfig.saveFailed"
  | "aiConfig.clearFailed"
  | "aiConfig.providerAnthropic"
  | "aiConfig.providerOpenai"
  | "aiConfig.providerGoogle"
  | "aiConfig.accessDenied"
  | "aiConfig.openaiRequired"
  | "aiConfig.openaiRequiredHint"
  | "aiConfig.configureKeyLink"
  | "aiConfig.providerOpenaiNote"
  | "aiConfig.providerOpenaiBadge"
  | "aiConfig.apiKeyRequired"
  | "aiConfig.statusOpenaiActive"
  | "aiConfig.statusKeyRequiredHint"
  | "aiSettings.title"
  | "aiSettings.status.connected"
  | "aiSettings.status.notConfigured"
  | "aiSettings.apiKey.label"
  | "aiSettings.apiKey.placeholder"
  | "aiSettings.save"
  | "aiSettings.saving"
  | "aiSettings.success"
  | "aiSettings.error"
  | "aiSettings.help"
  | "aiSettings.triageBanner.text"
  | "aiSettings.triageBanner.link"
  | "aiSettings.savedKey.label"
  | "aiSettings.savedKey.persisted"
  | "aiSettings.savedKey.masked"
  | "hospitalization.lookup.title"
  | "hospitalization.lookup.subtitle"
  | "hospitalization.lookup.environment.label"
  | "hospitalization.lookup.environment.sandbox"
  | "hospitalization.lookup.environment.uat"
  | "hospitalization.lookup.environment.production"
  | "hospitalization.lookup.identifier.label"
  | "hospitalization.lookup.identifier.placeholder"
  | "hospitalization.lookup.button"
  | "hospitalization.lookup.stepper.idle"
  | "hospitalization.lookup.stepper.fetchingToken"
  | "hospitalization.lookup.stepper.tokenAcquired"
  | "hospitalization.lookup.stepper.lookupRunning"
  | "hospitalization.lookup.stepper.done"
  | "hospitalization.lookup.stepper.failed"
  | "hospitalization.lookup.error.401"
  | "hospitalization.lookup.error.403"
  | "hospitalization.lookup.error.404"
  | "hospitalization.lookup.error.generic"
  | "hospitalization.lookup.retry"
  | "hospitalization.lookup.diagnostics.title"
  | "hospitalization.lookup.diagnostics.commandLabel"
  | "hospitalization.lookup.diagnostics.copy"
  | "hospitalization.lookup.diagnostics.copied"
  | "hospitalization.lookup.diagnostics.lastTokenExchange"
  | "hospitalization.lookup.diagnostics.lastLookupResult"
  | "hospitalization.lookup.result.fid"
  | "hospitalization.lookup.result.facilityName"
  | "hospitalization.lookup.result.facilityLevel"
  | "hospitalization.lookup.result.region"
  | "hospitalization.lookup.result.kephLevel"
  | "hospitalization.lookup.result.verifiedAt"
  | "chat.assistant.name"
  | "chat.assistant.greeting"
  | "chat.assistant.placeholder"
  | "chat.assistant.thinking"
  | "chat.assistant.error"
  | "chat.assistant.decline"
  | "chat.escalate.button"
  | "chat.escalate.confirmation"
  | "chat.escalate.formTitle"
  | "chat.escalate.connectError"
  | "chat.title"
  | "chat.button.ariaLabel"
  | "chat.form.nameLabel"
  | "chat.form.namePlaceholder"
  | "chat.form.phoneLabel"
  | "chat.form.phonePlaceholder"
  | "chat.form.subjectLabel"
  | "chat.form.subjectPlaceholder"
  | "chat.form.categoryLabel"
  | "chat.form.messageLabel"
  | "chat.form.messagePlaceholder"
  | "chat.form.startButton"
  | "chat.form.starting"
  | "chat.form.requiredError"
  | "chat.form.startError"
  | "chat.thread.empty"
  | "chat.thread.inputPlaceholder"
  | "chat.thread.sendButton"
  | "chat.thread.sendError"
  | "chat.thread.active"
  | "chat.thread.replyHint"
  | "chat.close.ariaLabel"
  | "chat.category.general"
  | "chat.category.billing"
  | "chat.category.dispatch"
  | "chat.category.clinical"
  | "chat.category.technical"
  | "chat.category.emergency"
  | "signin.title"
  | "signin.subtitle"
  | "signin.phone"
  | "signin.phonePlaceholder"
  | "signin.password"
  | "signin.passwordPlaceholder"
  | "signin.nationalid.label"
  | "signin.nationalid.placeholder"
  | "signin.staff.toggle"
  | "signin.member.toggle"
  | "signin.staff.hint"
  | "signin.submit"
  | "signin.submitting"
  | "signin.forgotPassword"
  | "signin.remember"
  | "signin.forgotSavedCredentials"
  | "signin.createAccount"
  | "signin.or"
  | "signin.error.invalidCredentials"
  | "signin.error.memberNotFound"
  | "signin.error.accountIncomplete"
  | "signin.error.generic"
  | "signin.error.staffDetectionFailed"
  | "signin.error.backendUnavailable"
  | "register.error.connectionFailed"
  | "forgotPassword.title"
  | "forgotPassword.desc"
  | "forgotPassword.phone"
  | "forgotPassword.phonePlaceholder"
  | "forgotPassword.requestToken"
  | "forgotPassword.requesting"
  | "forgotPassword.tokenLabel"
  | "forgotPassword.tokenPlaceholder"
  | "forgotPassword.newPassword"
  | "forgotPassword.newPasswordPlaceholder"
  | "forgotPassword.submit"
  | "forgotPassword.submitting"
  | "forgotPassword.success"
  | "forgotPassword.error.tokenInvalid"
  | "forgotPassword.error.tokenExpired"
  | "forgotPassword.error.memberNotFound"
  | "forgotPassword.error.generic"
  | "forgotPassword.backToSignIn"
  | "register.member.password"
  | "register.member.passwordPlaceholder"
  | "register.member.passwordHelper"
  | "member.action.triage.label"
  | "member.action.triage.desc"
  | "member.action.telemedicine.label"
  | "member.action.telemedicine.desc"
  | "member.action.pharmacy.label"
  | "member.action.pharmacy.desc"
  | "member.action.hospitalization.label"
  | "member.action.hospitalization.desc"
  | "member.action.crowdfunding.label"
  | "member.action.crowdfunding.desc"
  | "member.action.profile.label"
  | "member.action.profile.desc"
  | "member.action.consent.label"
  | "member.action.consent.desc"
  | "member.action.subscription.label"
  | "member.action.subscription.desc"
  | "member.action.dashboard.label"
  | "member.action.dashboard.desc"
  | "staff.role.caseHandler"
  | "staff.role.admin"
  | "staff.role.doctor"
  | "staff.role.pharmacist"
  | "staff.role.hospital"
  | "staff.role.ambulance"
  | "staff.role.telemedicine"
  | "staff.section.activeCases"
  | "staff.section.workload"
  | "staff.section.pendingApprovals"
  | "staff.section.erpDashboard"
  | "staff.approvals.title"
  | "staff.approvals.description"
  | "staff.approvals.column.name"
  | "staff.approvals.column.phone"
  | "staff.approvals.column.nationalId"
  | "staff.approvals.column.role"
  | "staff.approvals.column.submittedAt"
  | "staff.approvals.approve"
  | "staff.approvals.reject"
  | "staff.approvals.empty"
  | "staff.approvals.toast.approved"
  | "staff.approvals.toast.rejected"
  | "staff.approvals.toast.failed"
  | "staff.approvals.rejectionReason"
  | "staff.approvals.audit.title"
  | "staff.approvals.audit.description"
  | "staff.approvals.audit.column.approver"
  | "staff.approvals.audit.column.target"
  | "staff.approvals.audit.column.phone"
  | "staff.approvals.audit.column.role"
  | "staff.approvals.audit.column.action"
  | "staff.approvals.audit.column.timestamp"
  | "staff.approvals.audit.empty"
  | "staff.approvals.audit.action.approve"
  | "staff.approvals.audit.action.reject"
  | "staff.approvals.audit.action.revoke"
  | "staff.approvals.revoke.button"
  | "staff.approvals.revoke.confirmTitle"
  | "staff.approvals.revoke.confirmMessage"
  | "staff.approvals.revoke.confirm"
  | "staff.approvals.revoke.cancel"
  | "staff.approvals.revoke.toast.success"
  | "staff.approvals.revoke.toast.failed"
  | "staff.approvals.revoke.notSuperAdmin"
  | "staff.approvals.revoke.cannotRevokeSelf"
  | "staff.approvals.revoke.section.title"
  | "staff.approvals.revoke.section.description"
  | "landing.feature.triage.title"
  | "landing.feature.triage.desc"
  | "landing.feature.telemedicine.title"
  | "landing.feature.telemedicine.desc"
  | "landing.feature.facilities.title"
  | "landing.feature.facilities.desc"
  | "landing.feature.subscription.title"
  | "landing.feature.subscription.desc"
  | "landing.section.careTitle"
  | "landing.section.careDesc"
  | "landing.section.subscribeTitle"
  | "landing.section.subscribeDesc"
  | "emergency.broadcastInfo.subtitle"
  | "emergency.broadcastInfo.title"
  | "emergency.broadcastInfo.body"
  | "telemedicine.diagnosis.rankLabel"
  | "telemedicine.eligibility.title"
  | "telemedicine.eligibility.subtitle"
  | "telemedicine.eligibility.verified"
  | "telemedicine.eligibility.inactive"
  | "telemedicine.eligibility.pending"
  | "telemedicine.eligibility.expired"
  | "telemedicine.eligibility.unknown"
  | "telemedicine.eligibility.lastVerified"
  | "telemedicine.eligibility.lastVerifiedNever"
  | "telemedicine.eligibility.reverify"
  | "telemedicine.eligibility.reverifySuccess"
  | "telemedicine.eligibility.reverifyError"
  | "telemedicine.eligibility.required"
  | "telemedicine.billing.title"
  | "telemedicine.billing.subtitle"
  | "telemedicine.billing.completeButton"
  | "telemedicine.billing.completing"
  | "telemedicine.billing.success"
  | "telemedicine.billing.error"
  | "telemedicine.billing.claimRef"
  | "telemedicine.billing.noClaim"
  | "telemedicine.billing.amount"
  | "telemedicine.billing.diagnosis"
  | "telemedicine.billing.procedures"
  | "telemedicine.billing.prescriptions"
  | "telemedicine.doctors.title"
  | "telemedicine.doctors.subtitle"
  | "telemedicine.doctors.searchPlaceholder"
  | "telemedicine.doctors.filterSpecialization"
  | "telemedicine.doctors.filterHospital"
  | "telemedicine.doctors.allSpecializations"
  | "telemedicine.doctors.allHospitals"
  | "telemedicine.doctors.connect"
  | "telemedicine.doctors.noResults"
  | "telemedicine.doctors.useConnectFlow"
  | "telemedicine.doctors.browseDoctors"
  | "telemedicine.doctors.verified"
  | "telemedicine.doctors.pending"
  | "telemedicine.doctors.hospitals"
  | "telemedicine.doctors.region"
  | "telemedicine.doctors.specialization"
  | "hospital.doctors.title"
  | "hospital.doctors.attachExisting"
  | "hospital.doctors.registerNew"
  | "hospital.doctors.registrationNumber"
  | "hospital.doctors.verify"
  | "hospital.doctors.detach"
  | "hospital.doctors.noDoctors"
  | "hospital.doctors.primary"
  | "hospital.doctors.consultant"
  | "hospital.doctors.verified"
  | "hospital.doctors.pending"
  | "hospital.doctors.attachNotFound"
  | "hospital.doctors.attachSuccess"
  | "hospital.doctors.registerSuccess"
  | "hospital.doctors.verifySuccess"
  | "hospital.doctors.detachSuccess"
  | "hospital.doctors.attachExistingHelper"
  | "hospital.doctors.name"
  | "hospital.doctors.specialization"
  | "hospital.doctors.branch"
  | "hospital.doctors.region"
  | "hospital.doctors.shaPuid"
  | "hospital.doctors.attach"
  | "hospital.doctors.register"
  | "hospital.doctors.attached"
  | "subscription.toast.success"
  | "subscription.toast.error"
  | "register.member.successToast"
  | "register.staff.successToast"
  | "register.provider.successToast"
  | "emergency.guestSubtitle"
  | "emergency.guestPhoneLabel"
  | "emergency.guestPhoneError"
  | "emergency.guestPhoneHint"
  | "emergency.guestBroadcastBody"
  | "subscription.channel.airtelMoney.label"
  | "subscription.channel.airtelMoney.desc"
  | "subscription.channel.tkash.label"
  | "subscription.channel.tkash.desc"
  | "nav.member.dependents.link"
  | "nav.member.doctors"
  | "nav.member.sessions"
  | "nav.staff.ambulances.link"
  | "nav.admin.facilityImport"
  | "nav.admin.branchManagement"
  | "nav.admin.marketingCalendar"
  | "nav.admin.analytics"
  | "profile.dependents.title"
  | "profile.dependents.subtitle"
  | "profile.dependents.add"
  | "profile.dependents.addTitle"
  | "profile.dependents.editTitle"
  | "profile.dependents.edit"
  | "profile.dependents.remove"
  | "profile.dependents.save"
  | "profile.dependents.cancel"
  | "profile.dependents.confirmRemove"
  | "profile.dependents.confirmRemoveDescription"
  | "profile.dependents.confirmRemoveConfirm"
  | "profile.dependents.confirmRemoveCancel"
  | "profile.dependents.field.name"
  | "profile.dependents.field.relationship"
  | "profile.dependents.field.birthDate"
  | "profile.dependents.field.gender"
  | "profile.dependents.field.phone"
  | "profile.dependents.field.nationalId"
  | "profile.dependents.fields.name"
  | "profile.dependents.fields.relationship"
  | "profile.dependents.fields.relationshipPlaceholder"
  | "profile.dependents.fields.birthDate"
  | "profile.dependents.fields.gender"
  | "profile.dependents.fields.genderPlaceholder"
  | "profile.dependents.fields.phone"
  | "profile.dependents.fields.nationalId"
  | "profile.dependents.relationship.spouse"
  | "profile.dependents.relationship.child"
  | "profile.dependents.relationship.parent"
  | "profile.dependents.relationship.other"
  | "profile.dependents.relationships.spouse"
  | "profile.dependents.relationships.child"
  | "profile.dependents.relationships.parent"
  | "profile.dependents.relationships.sibling"
  | "profile.dependents.relationships.other"
  | "profile.dependents.gender.male"
  | "profile.dependents.gender.female"
  | "profile.dependents.gender.other"
  | "profile.dependents.genders.male"
  | "profile.dependents.genders.female"
  | "profile.dependents.genders.other"
  | "profile.dependents.empty.title"
  | "profile.dependents.empty.description"
  | "profile.dependents.empty.add"
  | "profile.dependents.toast.added"
  | "profile.dependents.toast.updated"
  | "profile.dependents.toast.removed"
  | "profile.dependents.toast.error"
  | "profile.dependents.editDependents"
  | "member.action.dependents.label"
  | "member.action.dependents.desc"
  | "member.action.dependents.description"
  | "profile.dependents.loading"
  | "profile.dependents.submitting"
  | "profile.dependents.removing"
  | "profile.dependents.error.nameRequired"
  | "profile.dependents.error.relationshipRequired"
  | "profile.dependents.error.genderRequired"
  | "profile.dependents.error.phoneFormat"
  | "profile.dependents.error.nationalIdFormat"
  | "profile.dependents.error.birthDateFuture"
  | "profile.dependents.error.duplicateName"
  | "hr.tab.bulk"
  | "hr.bulk.title"
  | "hr.bulk.description"
  | "hr.bulk.hospitalLabel"
  | "hr.bulk.hospitalPlaceholder"
  | "hr.bulk.noHospitals"
  | "hr.bulk.addRow"
  | "hr.bulk.removeRow"
  | "hr.bulk.registerAll"
  | "hr.bulk.registering"
  | "hr.bulk.col.name"
  | "hr.bulk.col.regNumber"
  | "hr.bulk.col.puid"
  | "hr.bulk.col.branch"
  | "hr.bulk.col.specialization"
  | "hr.bulk.col.status"
  | "hr.bulk.placeholder.name"
  | "hr.bulk.placeholder.regNumber"
  | "hr.bulk.placeholder.puid"
  | "hr.bulk.placeholder.branch"
  | "hr.bulk.placeholder.specialization"
  | "hr.bulk.error.nameRequired"
  | "hr.bulk.error.regNumberRequired"
  | "hr.bulk.error.puidRequired"
  | "hr.bulk.error.branchRequired"
  | "hr.bulk.error.specializationRequired"
  | "hr.bulk.summary.registered"
  | "hr.bulk.summary.failed"
  | "hr.bulk.summary.total"
  | "hr.bulk.summary.title"
  | "hr.bulk.summary.empty"
  | "hr.bulk.rowSuccess"
  | "hr.bulk.rowFailure"
  | "hr.bulk.toast.success"
  | "hr.bulk.toast.partial"
  | "hr.bulk.toast.failure"
  | "hr.bulk.noRows"
  | "hr.bulk.selectHospitalFirst"
  | "hr.bulk.invalidRows"
  | "compliance.claims.create.title"
  | "compliance.claims.create.subtitle"
  | "compliance.claims.create.section.patient"
  | "compliance.claims.create.section.provider"
  | "compliance.claims.create.section.diagnosis"
  | "compliance.claims.create.section.lineItems"
  | "compliance.claims.create.section.period"
  | "compliance.claims.create.section.review"
  | "compliance.claims.create.patient.searchLabel"
  | "compliance.claims.create.patient.searchPlaceholder"
  | "compliance.claims.create.patient.searchButton"
  | "compliance.claims.create.patient.searching"
  | "compliance.claims.create.patient.notFound"
  | "compliance.claims.create.patient.memberNumber"
  | "compliance.claims.create.patient.fullName"
  | "compliance.claims.create.patient.scheme"
  | "compliance.claims.create.patient.status"
  | "compliance.claims.create.patient.error"
  | "compliance.claims.create.provider.type"
  | "compliance.claims.create.provider.type.hospitalDoctor"
  | "compliance.claims.create.provider.type.pharmacy"
  | "compliance.claims.create.provider.select"
  | "compliance.claims.create.provider.placeholder"
  | "compliance.claims.create.provider.shaId"
  | "compliance.claims.create.provider.noSelection"
  | "compliance.claims.create.diagnosis.searchLabel"
  | "compliance.claims.create.diagnosis.searchPlaceholder"
  | "compliance.claims.create.diagnosis.empty"
  | "compliance.claims.create.diagnosis.added"
  | "compliance.claims.create.diagnosis.remove"
  | "compliance.claims.create.lineItems.code"
  | "compliance.claims.create.lineItems.tariff"
  | "compliance.claims.create.lineItems.servicedStart"
  | "compliance.claims.create.lineItems.servicedEnd"
  | "compliance.claims.create.lineItems.add"
  | "compliance.claims.create.lineItems.remove"
  | "compliance.claims.create.lineItems.empty"
  | "compliance.claims.create.lineItems.placeholder"
  | "compliance.claims.create.period.billableStart"
  | "compliance.claims.create.period.billableEnd"
  | "compliance.claims.create.period.hint"
  | "compliance.claims.create.review.total"
  | "compliance.claims.create.review.totalLabel"
  | "compliance.claims.create.review.type"
  | "compliance.claims.create.review.type.preauth"
  | "compliance.claims.create.review.type.claim"
  | "compliance.claims.create.submit"
  | "compliance.claims.create.submitting"
  | "compliance.claims.create.cancel"
  | "compliance.claims.create.success"
  | "compliance.claims.create.error"
  | "compliance.claims.create.error.patientRequired"
  | "compliance.claims.create.error.providerRequired"
  | "compliance.claims.create.error.diagnosisRequired"
  | "compliance.claims.create.error.lineItemRequired"
  | "compliance.claims.create.error.periodRequired"
  | "compliance.claims.create.error.totalInvalid"
  | "provider.doctor.shaPuid.label"
  | "provider.doctor.shaPuid.helper"
  | "provider.doctor.shaPuid.notSet"
  | "provider.doctor.shaPuid.notSetHelper"
  | "provider.doctor.shaPuid.loading"
  | "provider.hospital.shaFid.label"
  | "provider.hospital.shaFid.helper"
  | "provider.hospital.shaFid.notSet"
  | "provider.hospital.shaFid.notSetHelper"
  | "hospital.preauth.section.title"
  | "hospital.preauth.section.subtitle"
  | "hospital.preauth.eligibility.verified"
  | "hospital.preauth.eligibility.inactive"
  | "hospital.preauth.eligibility.pending"
  | "hospital.preauth.eligibility.expired"
  | "hospital.preauth.eligibility.unknown"
  | "hospital.preauth.eligibility.lastVerified"
  | "hospital.preauth.eligibility.lastVerifiedNever"
  | "hospital.preauth.eligibility.reverify"
  | "hospital.preauth.eligibility.reverifySuccess"
  | "hospital.preauth.eligibility.reverifyError"
  | "hospital.preauth.eligibility.required"
  | "hospital.preauth.submit.button"
  | "hospital.preauth.submit.success"
  | "hospital.preauth.submit.error"
  | "hospital.preauth.status.pending"
  | "hospital.preauth.status.approved"
  | "hospital.preauth.status.rejected"
  | "hospital.preauth.status.draft"
  | "hospital.preauth.status.submitted"
  | "hospital.preauth.status.accepted"
  | "hospital.preauth.status.paid"
  | "hospital.preauth.status.partial"
  | "hospital.preauth.refresh.button"
  | "hospital.preauth.refresh.success"
  | "hospital.preauth.refresh.error"
  | "hospital.preauth.claimRef.label"
  | "hospital.preauth.noClaim"
  | "hospital.preauth.submitting"
  | "hospital.preauth.refreshing"
  | "provider.pharmacy.shaPharmacyId.label"
  | "provider.pharmacy.shaPharmacyId.helper"
  | "provider.pharmacy.shaPharmacyId.notSet"
  | "provider.pharmacy.shaPharmacyId.notSetHelper"
  | "facility.onboarding.dashboard.title"
  | "facility.onboarding.dashboard.subtitle"
  | "facility.onboarding.dashboard.empty.title"
  | "facility.onboarding.dashboard.empty.cta"
  | "facility.onboarding.dashboard.card.name"
  | "facility.onboarding.dashboard.card.mfl"
  | "facility.onboarding.dashboard.card.level"
  | "facility.onboarding.dashboard.card.adapter"
  | "facility.onboarding.dashboard.card.status"
  | "facility.onboarding.dashboard.card.view"
  | "facility.onboarding.dashboard.card.test"
  | "facility.onboarding.dashboard.card.region"
  | "facility.onboarding.dashboard.card.empanelment"
  | "facility.onboarding.wizard.title"
  | "facility.onboarding.wizard.step.identification"
  | "facility.onboarding.wizard.step.endpoints"
  | "facility.onboarding.wizard.step.handshake"
  | "facility.onboarding.wizard.mfl.label"
  | "facility.onboarding.wizard.mfl.placeholder"
  | "facility.onboarding.wizard.mfl.lookup"
  | "facility.onboarding.wizard.mfl.looking"
  | "facility.onboarding.wizard.mfl.found.name"
  | "facility.onboarding.wizard.mfl.found.level"
  | "facility.onboarding.wizard.mfl.found.address"
  | "facility.onboarding.wizard.mfl.notFound"
  | "facility.onboarding.wizard.endpoints.webhook.label"
  | "facility.onboarding.wizard.endpoints.webhook.placeholder"
  | "facility.onboarding.wizard.endpoints.hmisBaseUrl.label"
  | "facility.onboarding.wizard.endpoints.hmisBaseUrl.placeholder"
  | "facility.onboarding.wizard.endpoints.hmisApiKey.label"
  | "facility.onboarding.wizard.endpoints.hmisApiKey.placeholder"
  | "facility.onboarding.wizard.endpoints.adapterMode.label"
  | "facility.onboarding.wizard.endpoints.adapterMode.directFhir"
  | "facility.onboarding.wizard.endpoints.adapterMode.directFhir.desc"
  | "facility.onboarding.wizard.endpoints.adapterMode.portalMode"
  | "facility.onboarding.wizard.endpoints.adapterMode.portalMode.desc"
  | "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector"
  | "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector.desc"
  | "facility.onboarding.wizard.endpoints.connectorPreset.label"
  | "facility.onboarding.wizard.endpoints.connectorPreset.openmrs"
  | "facility.onboarding.wizard.endpoints.connectorPreset.kehmis"
  | "facility.onboarding.wizard.endpoints.connectorPreset.smartApplications"
  | "facility.onboarding.wizard.endpoints.connectorPreset.custom"
  | "facility.onboarding.wizard.handshake.connect"
  | "facility.onboarding.wizard.handshake.connecting"
  | "facility.onboarding.wizard.handshake.success"
  | "facility.onboarding.wizard.handshake.failure"
  | "facility.onboarding.wizard.handshake.httpsInvalid"
  | "facility.onboarding.wizard.handshake.sslInvalid"
  | "facility.onboarding.wizard.handshake.responseTime"
  | "facility.onboarding.wizard.handshake.httpStatus"
  | "facility.onboarding.wizard.security.badge"
  | "facility.onboarding.wizard.back"
  | "facility.onboarding.wizard.next"
  | "facility.onboarding.wizard.prev"
  | "facility.onboarding.detail.title"
  | "facility.onboarding.detail.endpoints"
  | "facility.onboarding.detail.endpoints.webhook"
  | "facility.onboarding.detail.endpoints.hmisBaseUrl"
  | "facility.onboarding.detail.endpoints.hmisApiKey"
  | "facility.onboarding.detail.endpoints.adapterMode"
  | "facility.onboarding.detail.endpoints.connectorPreset"
  | "facility.onboarding.detail.lastHandshake"
  | "facility.onboarding.detail.status"
  | "facility.onboarding.detail.edit"
  | "facility.onboarding.detail.test"
  | "facility.onboarding.detail.save"
  | "facility.onboarding.detail.testing"
  | "facility.onboarding.detail.notFound"
  | "facility.onboarding.status.connected"
  | "facility.onboarding.status.disconnected"
  | "facility.onboarding.status.unverified"
  | "facility.onboarding.wizard.subtitle"
  | "facility.onboarding.wizard.mfl_code"
  | "facility.onboarding.wizard.mfl_placeholder"
  | "facility.onboarding.wizard.lookup"
  | "facility.onboarding.wizard.environment"
  | "facility.onboarding.wizard.webhook_url"
  | "facility.onboarding.wizard.hmis_api_base"
  | "facility.onboarding.wizard.hmis_api_key"
  | "facility.onboarding.wizard.adapter_mode"
  | "facility.onboarding.wizard.adapter.direct_fhir"
  | "facility.onboarding.wizard.adapter.portal_mode"
  | "facility.onboarding.wizard.adapter.prebuilt_connector"
  | "facility.onboarding.wizard.connector_preset"
  | "facility.onboarding.wizard.connect_facility"
  | "facility.onboarding.wizard.status_connected"
  | "facility.onboarding.wizard.status_failed"
  | "facility.onboarding.wizard.ssl_badge"
  | "facility.onboarding.wizard.summary"
  | "facility.onboarding.wizard.success_message"
  | "facility.onboarding.wizard.error_message"
  | "facility.onboarding.wizard.step.identification_help"
  | "facility.onboarding.wizard.step.endpoints_help"
  | "facility.onboarding.wizard.step.handshake_help"
  | "facility.onboarding.wizard.field.facility"
  | "facility.onboarding.wizard.field.region"
  | "facility.onboarding.wizard.field.keph_level"
  | "facility.onboarding.wizard.field.verified_at"
  | "facility.onboarding.wizard.field.response_time"
  | "facility.onboarding.detail.mfl_code_label"
  | "facility.onboarding.detail.endpoints_title"
  | "facility.onboarding.detail.webhook_url_label"
  | "facility.onboarding.detail.hmis_api_base_url_label"
  | "facility.onboarding.detail.hmis_api_key_label"
  | "facility.onboarding.detail.adapter_mode_label"
  | "facility.onboarding.detail.adapter_mode.direct_fhir"
  | "facility.onboarding.detail.adapter_mode.portal_mode"
  | "facility.onboarding.detail.adapter_mode.prebuilt_connector"
  | "facility.onboarding.detail.connector_preset_label"
  | "facility.onboarding.detail.connector_preset.openmrs"
  | "facility.onboarding.detail.connector_preset.kehmis"
  | "facility.onboarding.detail.connector_preset.smart_applications"
  | "facility.onboarding.detail.connector_preset.custom"
  | "facility.onboarding.detail.handshake_title"
  | "facility.onboarding.detail.test_connection_button"
  | "facility.onboarding.detail.ssl_validated"
  | "facility.onboarding.detail.last_handshake_label"
  | "facility.onboarding.detail.http_status_label"
  | "facility.onboarding.detail.response_time_label"
  | "facility.onboarding.detail.reason_label"
  | "facility.onboarding.detail.edit_title"
  | "facility.onboarding.detail.edit_button"
  | "facility.onboarding.detail.cancel_button"
  | "facility.onboarding.detail.save_button"
  | "facility.onboarding.detail.saving"
  | "facility.onboarding.detail.save_success"
  | "facility.onboarding.detail.save_error"
  | "facility.onboarding.detail.test_error"
  | "facility.onboarding.detail.api_key_placeholder"
  | "facility.onboarding.detail.api_key_hint"
  | "role.switch.facility"
  | "role.switch.emergency"
  | "emergency.scan.title"
  | "emergency.scan.capture"
  | "emergency.scan.matching"
  | "emergency.scan.confidence"
  | "emergency.scan.noMatch"
  | "emergency.scan.fastTrack"
  | "emergency.criticalFile.fullName"
  | "emergency.criticalFile.crId"
  | "emergency.criticalFile.emergencyContacts"
  | "emergency.criticalFile.bloodType"
  | "emergency.criticalFile.allergies"
  | "emergency.criticalFile.chronicConditions"
  | "emergency.criticalFile.preAuthorizations"
  | "emergency.criticalFile.nextOfKin"
  | "photo.upload.capture"
  | "photo.upload.file"
  | "photo.upload.progress"
  | "photo.upload.retake"
  | "photo.upload.success"
  | "biometric.verify"
  | "biometric.verify_subtitle"
  | "biometric.patient_id"
  | "biometric.practitioner_id"
  | "biometric.facility_mfl"
  | "biometric.capture_label"
  | "biometric.captured_image_alt"
  | "biometric.captured_ready"
  | "biometric.verifying"
  | "biometric.result_title"
  | "biometric.result_idle_hint"
  | "biometric.pending"
  | "biometric.pending_hint"
  | "biometric.confirmed"
  | "biometric.confirmed_hint"
  | "biometric.failed"
  | "biometric.failed_hint"
  | "biometric.confidence"
  | "biometric.retry"
  | "audit.facialLookup"
  | "audit.biometricConfirm"
  | "compliance.shaConfig.title"
  | "compliance.shaConfig.environment"
  | "compliance.shaConfig.sandbox"
  | "compliance.shaConfig.production"
  | "compliance.shaConfig.baseSettings"
  | "compliance.shaConfig.baseUrl"
  | "compliance.shaConfig.apiKey"
  | "compliance.shaConfig.secretKey"
  | "compliance.shaConfig.grantType"
  | "compliance.shaConfig.clientId"
  | "compliance.shaConfig.authEndpoint"
  | "compliance.shaConfig.tokenRefreshInterval"
  | "compliance.shaConfig.oauthScope"
  | "compliance.shaConfig.endpoints"
  | "compliance.shaConfig.eligibilityEndpoint"
  | "compliance.shaConfig.facilityEndpoint"
  | "compliance.shaConfig.benefitPackageEndpoint"
  | "compliance.shaConfig.preAuthEndpoint"
  | "compliance.shaConfig.claimSubmissionEndpoint"
  | "compliance.shaConfig.claimStatusEndpoint"
  | "compliance.shaConfig.drugFormularyEndpoint"
  | "compliance.shaConfig.testConnection"
  | "compliance.shaConfig.connectionStatus"
  | "compliance.shaConfig.connected"
  | "compliance.shaConfig.invalidCredentials"
  | "compliance.shaConfig.endpointUnreachable"
  | "compliance.shaConfig.validationMode"
  | "compliance.shaConfig.runValidation"
  | "compliance.shaConfig.eligibilityTtl"
  | "compliance.shaConfig.dataMapping"
  | "compliance.shaConfig.hieConfigLink"
  | "compliance.shaConfig.dhaConfigLink"
  | "compliance.shaConfig.save"
  | "compliance.shaConfig.saved"
  | "profile.eligibility.title"
  | "profile.eligibility.subtitle"
  | "profile.eligibility.shaNumber"
  | "profile.eligibility.shaNumberPlaceholder"
  | "profile.eligibility.shaNumberHelper"
  | "profile.eligibility.status.verified"
  | "profile.eligibility.status.inactive"
  | "profile.eligibility.status.pending"
  | "profile.eligibility.status.expired"
  | "profile.eligibility.status.unknown"
  | "profile.eligibility.lastVerified"
  | "profile.eligibility.lastVerifiedNever"
  | "profile.eligibility.reverify"
  | "profile.eligibility.reverifying"
  | "profile.eligibility.reverifySuccess"
  | "profile.eligibility.reverifyError"
  | "profile.eligibility.noShaNumber"
  | "profile.eligibility.coverLimit"
  | "profile.eligibility.coverRemaining"
  | "profile.eligibility.benefitPeriodEnd"
  | "compliance.claimDetail.adjudication.title"
  | "compliance.claimDetail.adjudication.subtitle"
  | "compliance.claimDetail.adjudication.totalBilled"
  | "compliance.claimDetail.adjudication.shaApproved"
  | "compliance.claimDetail.adjudication.patientCopay"
  | "compliance.claimDetail.adjudication.fundingGap"
  | "compliance.claimDetail.adjudication.status"
  | "compliance.claimDetail.adjudication.status.fullApproval"
  | "compliance.claimDetail.adjudication.status.partialApproval"
  | "compliance.claimDetail.adjudication.status.rejection"
  | "compliance.claimDetail.adjudication.notAdjudicated"
  | "compliance.claimDetail.adjudication.loading"
  | "compliance.claimDetail.gap.banner.partialTitle"
  | "compliance.claimDetail.gap.banner.partialBody"
  | "compliance.claimDetail.gap.banner.fullTitle"
  | "compliance.claimDetail.gap.banner.fullBody"
  | "compliance.claimDetail.gap.banner.rejectionTitle"
  | "compliance.claimDetail.gap.banner.rejectionBody"
  | "compliance.claimDetail.gap.banner.rejectionCodes"
  | "compliance.claimDetail.gap.banner.rejectionReasons"
  | "compliance.claimDetail.gap.campaign.label"
  | "compliance.claimDetail.gap.campaign.viewLink"
  | "compliance.claimDetail.gap.campaign.none"
  | "compliance.claimDetail.gap.requestManualButton"
  | "compliance.claimDetail.gap.requestManualPending"
  | "compliance.claimDetail.gap.notifyBillingButton"
  | "compliance.claimDetail.gap.notifyBillingPending"
  | "compliance.claimDetail.gap.toast.triggerSuccess"
  | "compliance.claimDetail.gap.toast.triggerError"
  | "compliance.claimDetail.gap.toast.manualSuccess"
  | "compliance.claimDetail.gap.toast.manualError"
  | "compliance.claimDetail.gap.toast.notifyBillingSuccess"
  | "compliance.claimDetail.gap.toast.notifyBillingError"
  | "developer.suite.title"
  | "developer.suite.views.member"
  | "developer.suite.views.hospital"
  | "developer.suite.views.doctor"
  | "developer.suite.views.ambulance"
  | "developer.suite.views.healthAgent"
  | "developer.suite.views.crowdfund"
  | "developer.suite.layout.2panes"
  | "developer.suite.layout.3panes"
  | "developer.suite.layout.4panes"
  | "developer.suite.pane.remove"
  | "developer.suite.pane.replace"
  | "developer.drawer.title"
  | "developer.drawer.category.bug"
  | "developer.drawer.category.flow"
  | "developer.drawer.category.enhancement"
  | "developer.drawer.category.integration"
  | "developer.drawer.affectedView"
  | "developer.drawer.description"
  | "developer.drawer.pushToCaffeine"
  | "developer.drawer.history"
  | "developer.feedback.improve"
  | "developer.feedback.report"
  | "developer.feedback.category"
  | "developer.feedback.category.uiUx"
  | "developer.feedback.category.logicBug"
  | "developer.feedback.category.shaClaim"
  | "developer.feedback.category.speed"
  | "developer.feedback.category.other"
  | "developer.feedback.description"
  | "developer.feedback.workflow"
  | "developer.feedback.pageUrl"
  | "developer.feedback.screenshot"
  | "developer.feedback.submit"
  | "developer.feedback.myFeedback"
  | "developer.hub.title"
  | "developer.hub.filters"
  | "developer.hub.approve"
  | "developer.hub.dismiss"
  | "developer.hub.status.pending"
  | "developer.hub.status.reviewed"
  | "developer.hub.status.approved"
  | "developer.hub.status.dismissed"
  | "developer.addFeature.title"
  | "developer.addFeature.compile"
  | "developer.addFeature.copy"
  | "developer.addFeature.drafts"
  | "developer.integrations.title"
  | "developer.integrations.sha"
  | "developer.integrations.ai"
  | "developer.integrations.hie"
  | "developer.integrations.dha"
  | "developer.integrations.mpesa"
  | "developer.integrations.configured"
  | "developer.integrations.notConfigured"
  | "developer.integrations.configure"
  | "developer.suite.aiStatus.title"
  | "developer.suite.aiStatus.configured"
  | "developer.suite.aiStatus.notConfigured"
  | "developer.suite.aiStatus.notConfiguredHint"
  | "developer.suite.superAdmin"
  | "developer.suite.developerNotes"
  | "developer.suite.improvementHub"
  | "developer.suite.viewContext"
  | "developer.suite.viewContextPlaceholder"
  | "developer.suite.tab.workspace"
  | "developer.suite.tab.addFeature"
  | "developer.suite.tab.integrations"
  | "developer.suite.tab.cache"
  | "developer.suite.tab.dataVault"
  | "developer.toast.copied"
  | "greeting.welcomeBack"
  | "greeting.welcomeBackName"
  | "greeting.staff"
  | "nav.resources"
  | "seo.category.hospitalEmergency"
  | "seo.category.shaFunding"
  | "seo.category.telemedicineTriage"
  | "seo.category.pharmacyDiagnostics"
  | "seo.category.patientGuide"
  | "seo.breadcrumb.home"
  | "seo.breadcrumb.resources"
  | "seo.breadcrumb.hospitals"
  | "seo.faq.title"
  | "seo.directory.hospitalsIn"
  | "seo.directory.ambulanceIn"
  | "seo.resource.hero.title"
  | "seo.resource.hero.subtitle"
  | "seo.resource.hero.accent"
  | "seo.resource.search.placeholder"
  | "seo.resource.search.aria"
  | "seo.resource.categories.title"
  | "seo.resource.categories.subtitle"
  | "seo.resource.guides.title"
  | "seo.resource.guides.subtitle"
  | "seo.resource.guides.viewAll"
  | "seo.resource.guides.readMore"
  | "seo.resource.guides.empty"
  | "seo.resource.faq.subtitle"
  | "seo.resource.meta.description"
  | "seo.resource.meta.keywords"
  | "seo.resource.geo.placename"
  | "nav.account"
  | "dispatch.status.title"
  | "dispatch.status.subtitle"
  | "dispatch.status.estimatedArrival"
  | "dispatch.status.minutesShort"
  | "dispatch.status.assignedAmbulance"
  | "dispatch.status.unitId"
  | "dispatch.status.driver"
  | "dispatch.status.plate"
  | "dispatch.status.attendant"
  | "dispatch.status.callCrew"
  | "dispatch.status.callCrewUnit"
  | "dispatch.status.route"
  | "dispatch.status.pickup"
  | "dispatch.status.destination"
  | "dispatch.status.nearestFacility"
  | "dispatch.status.hospitalId"
  | "dispatch.status.timeline"
  | "dispatch.status.notFound"
  | "dispatch.status.notFoundHint"
  | "dispatch.status.backHome"
  | "dispatch.status.updatesEveryFewSeconds"
  | "dispatch.status.broadcasting"
  | "dispatch.status.broadcastingDesc"
  | "dispatch.status.autoAssigned"
  | "dispatch.status.autoAssignedDesc"
  | "dispatch.status.accepted"
  | "dispatch.status.acceptedDesc"
  | "dispatch.status.enRoute"
  | "dispatch.status.enRouteDesc"
  | "dispatch.status.onScene"
  | "dispatch.status.onSceneDesc"
  | "dispatch.status.transporting"
  | "dispatch.status.transportingDesc"
  | "dispatch.status.completed"
  | "dispatch.status.completedDesc"
  | "dispatch.status.canceled"
  | "dispatch.status.canceledDesc"
  | "dispatch.status.dispatched"
  | "dispatch.status.waitingForAmbulanceLocation"
  | "dispatch.status.waitingForAmbulanceLocationHint"
  | "dispatch.status.loadError"
  | "dispatch.status.loadErrorHint"
  | "dispatch.status.retry"
  | "dispatch.map.title"
  | "dispatch.map.subtitle"
  | "dispatch.map.ambulanceMarker"
  | "dispatch.map.pickupMarker"
  | "dispatch.map.destinationMarker"
  | "dispatch.map.hospitalMarker"
  | "dispatch.map.routeLabel"
  | "dispatch.map.waitingForLocation"
  | "dispatch.map.waitingForLocationHint"
  | "dispatch.map.broadcastingLocation"
  | "dispatch.map.broadcastingLocationHint"
  | "dispatch.map.locationDenied"
  | "dispatch.map.locationUnavailable"
  | "dispatch.map.locationError"
  | "dispatch.map.locationErrorHint"
  | "dispatch.map.retryLocation"
  | "dispatch.map.recenter"
  | "dispatch.map.fitRoute"
  | "dispatch.map.onScene"
  | "dispatch.map.onSceneHint"
  | "dispatch.map.etaLabel"
  | "dispatch.map.statusLabel"
  | "dispatch.map.onItsWay"
  | "dispatch.map.arrived"
  | "dispatch.map.lastUpdate"
  | "dispatch.map.patient"
  | "dispatch.map.crewVehicle"
  | "dispatch.map.tripDetails"
  | "dispatch.map.regPlate"
  | "dispatch.map.unitId"
  | "dispatch.map.driver"
  | "dispatch.map.attendant"
  | "dispatch.map.destination"
  | "dispatch.map.nearestFacility"
  | "dispatch.map.hospitalId"
  | "dispatch.map.couldNotLoad"
  | "dispatch.map.retry"
  | "dispatch.map.dispatchNotFound"
  | "dispatch.map.liveTracking"
  | "dispatch.map.unitDispatch"
  | "dispatch.map.loadingMap"
  | "nav.staff.compliance.preauth.link"
  | "nav.staff.compliance.eclaims.link"
  | "nav.staff.compliance.checkin.link"
  | "sha.progress.aria_label"
  | "sha.progress.optional"
  | "sha.progress.admission.checkin"
  | "sha.progress.admission.eligibility"
  | "sha.progress.admission.crid"
  | "sha.progress.admission.encounter"
  | "sha.progress.step_checkin"
  | "sha.progress.step_eligibility"
  | "sha.progress.step_crid_confirm"
  | "sha.progress.step_facial_recognition"
  | "sha.progress.step_biometric_confirm"
  | "sha.progress.step_encounter"
  | "sha.checkin.cr_id_lookup"
  | "sha.checkin.national_id"
  | "sha.checkin.benefit_package_phcf"
  | "sha.checkin.benefit_package_shif"
  | "sha.checkin.benefit_package_eccif"
  | "sha.checkin.not_found"
  | "sha.checkin.verified"
  | "sha.checkin.lookup_button"
  | "sha.checkin.reverify"
  | "sha.checkin.encounter_open"
  | "sha.checkin.operator_context_title"
  | "sha.checkin.operator_practitioner_id"
  | "sha.checkin.operator_facility_mfl"
  | "sha.checkin.operator_practitioner_placeholder"
  | "sha.checkin.operator_facility_placeholder"
  | "sha.checkin.operator_required"
  | "sha.checkin.facial_step_title"
  | "sha.checkin.facial_step_subtitle"
  | "sha.checkin.facial_step_instruction"
  | "sha.checkin.facial_matching"
  | "sha.checkin.facial_matched"
  | "sha.checkin.facial_matched_hint"
  | "sha.checkin.facial_no_match"
  | "sha.checkin.facial_no_match_hint"
  | "sha.checkin.facial_error"
  | "sha.checkin.facial_confidence"
  | "sha.checkin.facial_retry"
  | "sha.checkin.facial_capture_alt"
  | "sha.checkin.biometric_step_title"
  | "sha.checkin.biometric_step_subtitle"
  | "sha.checkin.biometric_step_instruction"
  | "sha.checkin.biometric_verifying"
  | "sha.checkin.biometric_confirmed"
  | "sha.checkin.biometric_confirmed_hint"
  | "sha.checkin.biometric_failed"
  | "sha.checkin.biometric_failed_hint"
  | "sha.checkin.biometric_confidence"
  | "sha.checkin.biometric_retry"
  | "sha.checkin.biometric_capture_alt"
  | "sha.checkin.encounter_blocked"
  | "sha.checkin.encounter_blocked_hint"
  | "sha.checkin.proceed_to_biometric"
  | "sha.checkin.proceed_to_encounter"
  | "sha.progress.discharge.admission"
  | "sha.progress.discharge.encounter"
  | "sha.progress.discharge.icd11"
  | "sha.progress.discharge.preauth"
  | "sha.progress.discharge.fhir"
  | "sha.progress.discharge.submit"
  | "hospitalization.discharge.title"
  | "hospitalization.discharge.subtitle"
  | "hospitalization.discharge.confirm.title"
  | "hospitalization.discharge.confirm.subtitle"
  | "hospitalization.discharge.confirm.bundle_summary"
  | "hospitalization.discharge.confirm.diagnoses"
  | "hospitalization.discharge.confirm.interventions"
  | "hospitalization.discharge.confirm.total_claimed"
  | "hospitalization.discharge.confirm.patient_owes"
  | "hospitalization.discharge.confirm.facility"
  | "hospitalization.discharge.confirm.cancel"
  | "hospitalization.discharge.confirm.submit"
  | "hospitalization.discharge.confirm.submitting"
  | "hospitalization.discharge.icd11.label"
  | "hospitalization.discharge.icd11.placeholder"
  | "hospitalization.discharge.icd11.attached"
  | "hospitalization.discharge.icd11.remove"
  | "hospitalization.discharge.preauth.required"
  | "hospitalization.discharge.preauth.not_required"
  | "hospitalization.discharge.preauth.approved"
  | "hospitalization.discharge.preauth.pending"
  | "hospitalization.discharge.preauth.declined"
  | "hospitalization.discharge.preauth.trigger"
  | "hospitalization.discharge.preauth.title"
  | "hospitalization.discharge.progress.title"
  | "hospitalization.discharge.icd11.title"
  | "hospitalization.discharge.icd11.subtitle"
  | "hospitalization.discharge.icd11.search_placeholder"
  | "hospitalization.discharge.icd11.searching"
  | "hospitalization.discharge.confirm.description"
  | "hospitalization.discharge.confirm.fhir_summary"
  | "hospitalization.discharge.confirm.fhir_pending"
  | "hospitalization.discharge.confirm.total_kes"
  | "hospitalization.discharge.confirm.confirm"
  | "hospitalization.discharge.button"
  | "hospitalization.discharge.button_disabled"
  | "hospitalization.discharge.success"
  | "hospitalization.discharge.fhir_generated"
  | "hospitalization.discharge.fhir_summary"
  | "hospitalization.discharge.view_claim"
  | "hospitalization.admission.progress_title"
  | "hospitalization.discharge.progress_title"
  | "sha.icd11.placeholder"
  | "sha.icd11.aria_label"
  | "sha.icd11.searching"
  | "sha.icd11.no_results"
  | "sha.icd11.validated"
  | "sha.icd11.invalid"
  | "sha.scheme.shif"
  | "sha.scheme.eccif"
  | "sha.scheme.pcif"
  | "sha.scheme.phcf"
  | "sha.scheme.pomf"
  | "sha.scheme.ecdf"
  | "sha.scheme.unknown"
  | "sha.scheme.inactive"
  | "sha.empanelment.empanelled"
  | "sha.empanelment.pending"
  | "sha.empanelment.contracted"
  | "sha.empanelment.suspended"
  | "sha.facility.level2"
  | "sha.facility.level3"
  | "sha.facility.level4"
  | "sha.facility.level5"
  | "sha.facility.level6"
  | "sha.facility.level_unknown"
  | "sha.tariff.not_mapped"
  | "sha.tariff.inactive"
  | "sha.tariff.preauth_required"
  | "sha.icd11.mandatory.required"
  | "sha.icd11.mandatory.search"
  | "sha.icd11.mandatory.select"
  | "sha.icd11.mandatory.validated"
  | "sha.icd11.mandatory.tariff"
  | "sha.query.title"
  | "sha.query.open_count"
  | "sha.query.empty"
  | "sha.query.raised_at"
  | "sha.query.response_placeholder"
  | "sha.query.response_aria"
  | "sha.query.attach"
  | "sha.query.files_attached"
  | "sha.query.submit_response"
  | "sha.query.error_empty"
  | "sha.query.error_submit"
  | "sha.query.resolved_section"
  | "sha.query.response_label"
  | "sha.query.rejectionReason"
  | "sha.query.attachDocument"
  | "sha.query.resubmit"
  | "sha.query.resubmitted"
  | "sha.preauth.title"
  | "sha.preauth.subtitle"
  | "sha.preauth.create"
  | "sha.preauth.status.submitted"
  | "sha.preauth.status.inreview"
  | "sha.preauth.status.approved"
  | "sha.preauth.status.query"
  | "sha.preauth.alerts.status_change"
  | "sha.preauth.columns.patient"
  | "sha.preauth.columns.procedure"
  | "sha.preauth.columns.icd11"
  | "sha.preauth.columns.amount"
  | "sha.preauth.columns.status"
  | "sha.preauth.no_preauth_warning"
  | "sha.eclaims.title"
  | "sha.eclaims.subtitle"
  | "sha.eclaims.stats.total_submitted"
  | "sha.eclaims.stats.total_approved_amount"
  | "sha.eclaims.stats.total_rejected"
  | "sha.eclaims.stats.total_disbursed"
  | "sha.eclaims.columns.submitted"
  | "sha.eclaims.columns.submitted_hint"
  | "sha.eclaims.columns.approved"
  | "sha.eclaims.columns.approved_hint"
  | "sha.eclaims.columns.rejected"
  | "sha.eclaims.columns.rejected_hint"
  | "sha.eclaims.columns.disbursement"
  | "sha.eclaims.columns.disbursement_hint"
  | "sha.eclaims.columns.status"
  | "sha.eclaims.column.empty"
  | "sha.eclaims.card.patient"
  | "sha.eclaims.card.amount"
  | "sha.eclaims.card.view_detail"
  | "sha.eclaims.detail.title"
  | "sha.eclaims.detail.subtitle"
  | "sha.eclaims.detail.close"
  | "sha.eclaims.detail.adjudication_title"
  | "sha.eclaims.detail.adjudication_subtitle"
  | "sha.eclaims.detail.timeline_title"
  | "sha.eclaims.detail.timeline_subtitle"
  | "sha.eclaims.detail.total_billed"
  | "sha.eclaims.detail.sha_approved"
  | "sha.eclaims.detail.patient_copay"
  | "sha.eclaims.detail.funding_gap"
  | "sha.eclaims.detail.not_adjudicated"
  | "sha.eclaims.detail.no_timeline"
  | "sha.eclaims.loading"
  | "sha.eclaims.error"
  | "sha.eclaims.empty_title"
  | "sha.eclaims.empty_body"
  | "sha.checkin.title"
  | "sha.checkin.subtitle"
  | "sha.checkin.cr_id_lookup"
  | "sha.checkin.national_id"
  | "sha.checkin.benefit_package_phcf"
  | "sha.checkin.benefit_package_shif"
  | "sha.checkin.benefit_package_eccif"
  | "sha.checkin.not_found"
  | "sha.checkin.verified"
  | "sha.checkin.lookup_button"
  | "sha.checkin.reverify"
  | "sha.checkin.encounter_open"
  | "sha.progress.step_checkin"
  | "sha.progress.step_eligibility"
  | "sha.progress.step_crid_confirm"
  | "sha.progress.step_facial_recognition"
  | "sha.progress.step_biometric_confirm"
  | "sha.progress.step_encounter"
  | "marketing.hub.title"
  | "marketing.tab.generator"
  | "marketing.tab.calendar"
  | "marketing.tab.blog"
  | "marketing.tab.integrations"
  | "marketing.tab.ai-status"
  | "marketing.generator.topic"
  | "marketing.generator.platforms"
  | "marketing.generator.platform.twitter"
  | "marketing.generator.platform.facebook"
  | "marketing.generator.platform.linkedin"
  | "marketing.generator.generate"
  | "marketing.generator.presets"
  | "marketing.generator.preset.monday"
  | "marketing.generator.preset.wednesday"
  | "marketing.generator.preset.friday"
  | "marketing.generator.preview"
  | "marketing.generator.charcount"
  | "marketing.generator.savetocalendar"
  | "marketing.generator.error.nokey"
  | "marketing.generator.error.openai"
  | "marketing.calendar.title"
  | "marketing.calendar.filter.platform"
  | "marketing.calendar.filter.status"
  | "marketing.calendar.status.draft"
  | "marketing.calendar.status.scheduled"
  | "marketing.calendar.status.published"
  | "marketing.calendar.entry.detail"
  | "marketing.calendar.entry.platform"
  | "marketing.calendar.entry.scheduledDate"
  | "marketing.calendar.entry.status"
  | "marketing.calendar.entry.postId"
  | "marketing.calendar.entry.content"
  | "marketing.calendar.entry.edit"
  | "marketing.calendar.entry.save"
  | "marketing.calendar.entry.delete"
  | "marketing.calendar.entry.close"
  | "marketing.calendar.entry.deleteConfirm"
  | "marketing.calendar.platform.all"
  | "marketing.calendar.platform.twitter"
  | "marketing.calendar.platform.facebook"
  | "marketing.calendar.platform.linkedin"
  | "marketing.calendar.status.all"
  | "marketing.calendar.empty"
  | "marketing.calendar.loading"
  | "marketing.calendar.error"
  | "marketing.calendar.retry"
  | "marketing.calendar.legend"
  | "marketing.blog.title"
  | "marketing.blog.list.search"
  | "marketing.blog.list.category"
  | "marketing.blog.editor.title"
  | "marketing.blog.editor.summary"
  | "marketing.blog.editor.body"
  | "marketing.blog.editor.publish"
  | "marketing.blog.editor.slug"
  | "marketing.blog.editor.bilingual"
  | "marketing.blog.list.create"
  | "marketing.blog.list.edit"
  | "marketing.blog.list.delete"
  | "marketing.blog.list.empty"
  | "marketing.blog.list.loading"
  | "marketing.blog.list.published"
  | "marketing.blog.list.draft"
  | "marketing.blog.list.updated"
  | "marketing.blog.list.all"
  | "marketing.blog.list.confirm_delete"
  | "marketing.blog.list.confirm_delete_desc"
  | "marketing.blog.editor.new"
  | "marketing.blog.editor.edit"
  | "marketing.blog.editor.save"
  | "marketing.blog.editor.cancel"
  | "marketing.blog.editor.publish_btn"
  | "marketing.blog.editor.unpublish_btn"
  | "marketing.blog.editor.slug_auto"
  | "marketing.blog.editor.slug_manual"
  | "marketing.blog.editor.slug_taken"
  | "marketing.blog.editor.lang.en"
  | "marketing.blog.editor.lang.sw"
  | "marketing.blog.editor.category"
  | "marketing.blog.editor.saved"
  | "marketing.blog.editor.published"
  | "marketing.blog.editor.unpublished"
  | "marketing.blog.editor.deleted"
  | "marketing.blog.editor.delete_failed"
  | "marketing.blog.editor.save_failed"
  | "marketing.blog.editor.publish_failed"
  | "marketing.blog.category.hospitalEmergency"
  | "marketing.blog.category.shaFunding"
  | "marketing.blog.category.telemedicineTriage"
  | "marketing.blog.category.pharmacyDiagnostics"
  | "marketing.blog.category.patientGuide"
  | "marketing.integrations.title"
  | "marketing.integrations.mpesa"
  | "marketing.integrations.mpesa.consumerkey"
  | "marketing.integrations.mpesa.consumersecret"
  | "marketing.integrations.mpesa.shortcode"
  | "marketing.integrations.mpesa.passkey"
  | "marketing.integrations.mpesa.environment"
  | "marketing.integrations.mpesa.sandbox"
  | "marketing.integrations.mpesa.production"
  | "marketing.integrations.mpesa.teststk"
  | "marketing.integrations.mpesa.phone"
  | "marketing.integrations.mpesa.amount"
  | "marketing.integrations.mpesa.transactions"
  | "marketing.integrations.buffer"
  | "marketing.integrations.buffer.token"
  | "marketing.integrations.buffer.push"
  | "marketing.aistatus.title"
  | "marketing.aistatus.mock"
  | "marketing.aistatus.canister"
  | "marketing.aistatus.keyconfigured"
  | "marketing.aistatus.keynotconfigured"
  | "marketing.aistatus.guidance.mock"
  | "marketing.aistatus.guidance.canister"
  | "marketing.aistatus.link.settings"
  | "marketing.calendar.filters"
  | "marketing.calendar.platform"
  | "marketing.calendar.all_platforms"
  | "marketing.calendar.status"
  | "marketing.calendar.all_statuses"
  | "marketing.calendar.previous_window"
  | "marketing.calendar.next_window"
  | "marketing.calendar.select_entry"
  | "marketing.calendar.edit_entry"
  | "marketing.calendar.cancel"
  | "marketing.calendar.scheduled_date"
  | "marketing.calendar.post_content"
  | "marketing.calendar.content_placeholder"
  | "marketing.calendar.save"
  | "marketing.calendar.save_error"
  | "marketing.calendar.entry"
  | "marketing.calendar.post_id"
  | "marketing.calendar.close"
  | "marketing.calendar.edit"
  | "marketing.calendar.delete"
  | "marketing.calendar.delete_error"
  | "marketing.integrations.daraja.title"
  | "marketing.integrations.daraja.description"
  | "marketing.integrations.daraja.checking"
  | "marketing.integrations.daraja.consumerKeyPlaceholder"
  | "marketing.integrations.daraja.consumerSecretPlaceholder"
  | "marketing.integrations.daraja.shortcodePlaceholder"
  | "marketing.integrations.daraja.passkeyPlaceholder"
  | "marketing.integrations.daraja.saving"
  | "marketing.integrations.daraja.clearing"
  | "marketing.integrations.daraja.saveErrorTitle"
  | "marketing.integrations.daraja.saveErrorDesc"
  | "marketing.integrations.daraja.saveSuccessTitle"
  | "marketing.integrations.daraja.saveSuccessDesc"
  | "marketing.integrations.daraja.clearErrorTitle"
  | "marketing.integrations.daraja.clearErrorDesc"
  | "marketing.integrations.daraja.clearSuccessTitle"
  | "marketing.integrations.daraja.clearSuccessDesc"
  | "marketing.integrations.daraja.stkTitle"
  | "marketing.integrations.daraja.stkPhone"
  | "marketing.integrations.daraja.stkPhonePlaceholder"
  | "marketing.integrations.daraja.stkAmount"
  | "marketing.integrations.daraja.stkAmountPlaceholder"
  | "marketing.integrations.daraja.stkAmountInvalid"
  | "marketing.integrations.daraja.stkSending"
  | "marketing.integrations.daraja.stkSend"
  | "marketing.integrations.daraja.stkErrorTitle"
  | "marketing.integrations.daraja.stkErrorDesc"
  | "marketing.integrations.daraja.stkSuccessTitle"
  | "marketing.integrations.daraja.stkSuccessDesc"
  | "marketing.integrations.daraja.stkResultTitle"
  | "marketing.integrations.daraja.historyTitle"
  | "marketing.integrations.daraja.colTimestamp"
  | "marketing.integrations.daraja.historyEmpty"
  | "marketing.integrations.buffer.title"
  | "marketing.integrations.buffer.description"
  | "marketing.integrations.buffer.checking"
  | "marketing.integrations.buffer.accessTokenPlaceholder"
  | "marketing.integrations.buffer.saving"
  | "marketing.integrations.buffer.clearing"
  | "marketing.integrations.buffer.saveErrorTitle"
  | "marketing.integrations.buffer.saveErrorDesc"
  | "marketing.integrations.buffer.saveSuccessTitle"
  | "marketing.integrations.buffer.saveSuccessDesc"
  | "marketing.integrations.buffer.clearErrorTitle"
  | "marketing.integrations.buffer.clearErrorDesc"
  | "marketing.integrations.buffer.clearSuccessTitle"
  | "marketing.integrations.buffer.clearSuccessDesc"
  | "marketing.integrations.buffer.pushTitle"
  | "marketing.integrations.buffer.selectPostPlaceholder"
  | "marketing.integrations.buffer.noPosts"
  | "marketing.integrations.buffer.pushing"
  | "marketing.integrations.buffer.pushErrorTitle"
  | "marketing.integrations.buffer.pushErrorDesc"
  | "marketing.integrations.buffer.pushSuccessTitle"
  | "marketing.integrations.buffer.pushSuccessDesc"
  | "marketing.integrations.buffer.pushResultTitle"
  | "marketing.integrations.buffer.pushResultSuccess"
  | "marketing.integrations.buffer.pushResultFailed"
  | "marketing.integrations.buffer.pushResultScheduled"
  | "marketing.integrations.daraja.consumerKey"
  | "marketing.integrations.daraja.consumerSecret"
  | "marketing.integrations.daraja.shortcode"
  | "marketing.integrations.daraja.passkey"
  | "marketing.integrations.daraja.environment"
  | "marketing.integrations.daraja.sandbox"
  | "marketing.integrations.daraja.production"
  | "marketing.integrations.daraja.configured"
  | "marketing.integrations.daraja.notConfigured"
  | "marketing.integrations.daraja.save"
  | "marketing.integrations.daraja.clear"
  | "marketing.integrations.daraja.clearConfirm"
  | "marketing.integrations.daraja.testStk"
  | "marketing.integrations.daraja.phone"
  | "marketing.integrations.daraja.amount"
  | "marketing.integrations.daraja.send"
  | "marketing.integrations.daraja.result"
  | "marketing.integrations.daraja.transactions"
  | "marketing.integrations.daraja.noTransactions"
  | "marketing.integrations.daraja.colTime"
  | "marketing.integrations.daraja.colPhone"
  | "marketing.integrations.daraja.colAmount"
  | "marketing.integrations.daraja.colResult"
  | "marketing.integrations.daraja.colStatus"
  | "marketing.integrations.daraja.statusSuccess"
  | "marketing.integrations.daraja.statusFailed"
  | "marketing.integrations.daraja.statusPending"
  | "marketing.integrations.buffer.accessToken"
  | "marketing.integrations.buffer.configured"
  | "marketing.integrations.buffer.notConfigured"
  | "marketing.integrations.buffer.save"
  | "marketing.integrations.buffer.clear"
  | "marketing.integrations.buffer.clearConfirm"
  | "marketing.integrations.buffer.pushToBuffer"
  | "marketing.integrations.buffer.selectPost"
  | "marketing.integrations.buffer.result"
  | "marketing.integrations.buffer.success"
  | "marketing.integrations.buffer.failed"
  | "share.title"
  | "share.whatsapp"
  | "share.twitter"
  | "share.facebook"
  | "retry.toast"
  | "admin.refreshCache"
  | "admin.cacheRefreshed"
  | "register.member.duplicatePhone.prompt"
  | "register.member.error.alreadyExists"
  | "register.member.error.unauthorized"
  | "register.member.signInRequiredTitle"
  | "register.member.signInRequiredDesc"
  | "register.member.signInButton"
  | "register.member.actorNotReady"
  | "crowdfund.deficitAlert.title"
  | "crowdfund.deficitAlert.amount"
  | "crowdfund.startCampaign.button"
  | "crowdfund.startCampaign.loading"
  | "crowdfund.startCampaign.success"
  | "crowdfund.depositRequest.button"
  | "crowdfund.depositRequest.title"
  | "crowdfund.depositRequest.lengthOfStay"
  | "crowdfund.depositRequest.surgicalIcu"
  | "crowdfund.depositRequest.auxiliaryServices"
  | "crowdfund.depositRequest.outOfPocketGap"
  | "crowdfund.depositRequest.total"
  | "crowdfund.depositRequest.submit"
  | "crowdfund.depositRequest.cancel"
  | "crowdfund.privateInsurance.label"
  | "crowdfund.privateInsurance.save"
  | "crowdfund.stripe.donationLink"
  | "crowdfund.stripe.copyLink"
  | "crowdfund.stripe.copied"
  | "crowdfund.stripe.raised"
  | "crowdfund.stripe.goal"
  | "crowdfund.stripe.configureNotice"
  | "crowdfund.banner.title"
  | "crowdfund.banner.description"
  | "doctor.workspace.title"
  | "doctor.workspace.subtitle"
  | "doctor.workspace.queueTabs.inpatients"
  | "doctor.workspace.queueTabs.telemedicine"
  | "doctor.workspace.queueTabs.emergency"
  | "doctor.workspace.queueTabs.labRadiologyReview"
  | "doctor.workspace.soapSections.subjective"
  | "doctor.workspace.soapSections.objective"
  | "doctor.workspace.soapSections.assessment"
  | "doctor.workspace.soapSections.plan"
  | "doctor.workspace.eprescription.title"
  | "doctor.workspace.eprescription.drugName"
  | "doctor.workspace.eprescription.dosage"
  | "doctor.workspace.eprescription.frequency"
  | "doctor.workspace.eprescription.duration"
  | "doctor.workspace.eprescription.instructions"
  | "doctor.workspace.eprescription.add"
  | "doctor.workspace.fhirPreview.title"
  | "doctor.workspace.fhirPreview.description"
  | "doctor.workspace.fhirPreview.resourceCount"
  | "doctor.workspace.fhirPreview.signatureStatus"
  | "doctor.workspace.fhirPreview.fullySigned"
  | "doctor.workspace.fhirPreview.pendingSignatures"
  | "doctor.workspace.actions.saveDraft"
  | "doctor.workspace.actions.signAndSubmit"
  | "doctor.workspace.actions.previewBundle"
  | "doctor.workspace.actions.submitClaim"
  | "doctor.workspace.actions.cancel"
  | "doctor.workspace.statuses.draft"
  | "doctor.workspace.statuses.signed"
  | "doctor.workspace.statuses.amended"
  | "doctor.workspace.statuses.pending"
  | "doctor.workspace.statuses.active"
  | "doctor.workspace.statuses.review"
  | "doctor.workspace.statuses.completed"
  | "doctor.workspace.statuses.escalated"
  | "soap.icd11Tagging.title"
  | "soap.icd11Tagging.description"
  | "soap.icd11Tagging.code"
  | "soap.icd11Tagging.display"
  | "soap.icd11Tagging.primary"
  | "soap.icd11Tagging.add"
  | "soap.shaInterventionSelection.title"
  | "soap.shaInterventionSelection.description"
  | "soap.shaInterventionSelection.code"
  | "soap.shaInterventionSelection.category"
  | "soap.shaInterventionSelection.add"
  | "soap.signatureLabel"
  | "soap.previewLabel"
  | "navigation.module.executiveDashboard"
  | "navigation.module.clinicalAuxiliarySuite"
  | "navigation.module.emergencyTelemedicineSync"
  | "navigation.module.insuranceClaimsMouFinancialCenter"
  | "navigation.module.facilityBillingSettings"
  | "navigation.module.dhiIntegration"
  | "dhi.dashboard.title"
  | "dhi.dashboard.subtitle"
  | "dhi.role.doctor"
  | "dhi.role.pharmacist"
  | "dhi.role.billingManager"
  | "dhi.header.patientContext"
  | "dhi.header.patientName"
  | "dhi.header.crId"
  | "dhi.header.nationalId"
  | "dhi.header.age"
  | "dhi.header.gender"
  | "dhi.header.shaStatus"
  | "dhi.header.fundCoverage"
  | "dhi.header.phcfActive"
  | "dhi.header.shifCovered"
  | "dhi.header.eccifPreAuthorized"
  | "dhi.header.connectivity"
  | "dhi.header.dhaIsl"
  | "dhi.header.shaGateway"
  | "dhi.header.connected"
  | "dhi.header.disconnected"
  | "dhi.header.latency"
  | "dhi.doctor.title"
  | "dhi.doctor.icd11Search"
  | "dhi.doctor.icd11Placeholder"
  | "dhi.doctor.drugGrid"
  | "dhi.doctor.drugName"
  | "dhi.doctor.shaCode"
  | "dhi.doctor.dosage"
  | "dhi.doctor.frequency"
  | "dhi.doctor.duration"
  | "dhi.doctor.route"
  | "dhi.doctor.addLine"
  | "dhi.doctor.removeLine"
  | "dhi.doctor.tariffCalculator"
  | "dhi.doctor.shaMruPrice"
  | "dhi.doctor.facilityPrice"
  | "dhi.doctor.runningTotal"
  | "dhi.doctor.preAuthRequired"
  | "dhi.doctor.requestPreAuth"
  | "dhi.doctor.preAuthRequested"
  | "dhi.doctor.preAuthFailed"
  | "dhi.doctor.diagnosis"
  | "dhi.doctor.prescription"
  | "dhi.pharmacy.title"
  | "dhi.pharmacy.lookup"
  | "dhi.pharmacy.qrScan"
  | "dhi.pharmacy.crIdEntry"
  | "dhi.pharmacy.crIdPlaceholder"
  | "dhi.pharmacy.lookupButton"
  | "dhi.pharmacy.dispenseTable"
  | "dhi.pharmacy.itemDescription"
  | "dhi.pharmacy.prescribedQty"
  | "dhi.pharmacy.dispensedQty"
  | "dhi.pharmacy.unitPrice"
  | "dhi.pharmacy.shaCoverage"
  | "dhi.pharmacy.patientCopay"
  | "dhi.pharmacy.action"
  | "dhi.pharmacy.dispense"
  | "dhi.pharmacy.netShaClaim"
  | "dhi.pharmacy.outOfPocket"
  | "dhi.pharmacy.authenticate"
  | "dhi.pharmacy.biometric"
  | "dhi.pharmacy.mpesaOtp"
  | "dhi.pharmacy.guardian"
  | "dhi.pharmacy.payerOverride"
  | "dhi.pharmacy.verifying"
  | "dhi.pharmacy.verified"
  | "dhi.pharmacy.verificationFailed"
  | "dhi.pharmacy.receipt"
  | "dhi.pharmacy.receiptId"
  | "dhi.pharmacy.signature"
  | "dhi.pharmacy.generatedAt"
  | "dhi.pharmacy.done"
  | "dhi.pharmacy.noPrescription"
  | "dhi.claims.title"
  | "dhi.claims.fhirPreview"
  | "dhi.claims.validation"
  | "dhi.claims.valid"
  | "dhi.claims.invalid"
  | "dhi.claims.ledger"
  | "dhi.claims.claimId"
  | "dhi.claims.submissionTimestamp"
  | "dhi.claims.fundCategory"
  | "dhi.claims.claimValue"
  | "dhi.claims.adjudicationStatus"
  | "dhi.claims.actions"
  | "dhi.claims.viewDetails"
  | "dhi.claims.resubmit"
  | "dhi.claims.resubmitting"
  | "dhi.claims.resubmitted"
  | "dhi.claims.resubmitFailed"
  | "dhi.claims.demo"
  | "dhi.claims.section.patient"
  | "dhi.claims.section.encounter"
  | "dhi.claims.section.coverage"
  | "dhi.claims.section.medicationRequest"
  | "dhi.claims.section.medicationDispense"
  | "dhi.claims.section.claim"
  | "dhi.claims.fullBundle"
  | "dhi.claims.noClaims"
  | "dhi.claims.selectClaim"
  | "dhi.claims.status.submitted"
  | "dhi.claims.status.inReview"
  | "dhi.claims.status.approved"
  | "dhi.claims.status.flagged"
  | "dhi.claims.status.disbursed"
  | "dhi.claims.fund.phcf"
  | "dhi.claims.fund.shif"
  | "dhi.claims.fund.eccif"
  | "dataVault.tab.title"
  | "dataVault.environment.label"
  | "dataVault.environment.localKenya"
  | "dataVault.environment.awsCapeTown"
  | "dataVault.apiGatewayHealthUrl.helper"
  | "dataVault.apiGatewayHealthUrl.label"
  | "dataVault.apiGatewayHealthUrl.placeholder"
  | "dataVault.awsRegion.label"
  | "dataVault.architectureCard.apiGatewayNote"
  | "dataVault.architectureCard.databaseHostNote"
  | "dataVault.architectureCard.dataResidencyNote"
  | "dataVault.architectureCard.getPostOnly"
  | "dataVault.architectureCard.headersStripped"
  | "dataVault.architectureCard.httpsOnly"
  | "dataVault.architectureCard.title"
  | "dataVault.clientKey.label"
  | "dataVault.clientKey.placeholder"
  | "dataVault.clientKey.reveal"
  | "dataVault.clientKey.hide"
  | "dataVault.generateKey.button"
  | "dataVault.testConnection.button"
  | "dataVault.testConnection.success"
  | "dataVault.testConnection.failed"
  | "dataVault.testConnection.autoCorrected"
  | "dataVault.apiGatewayHealthUrl.autocorrectBanner.title"
  | "dataVault.apiGatewayHealthUrl.autocorrectBanner.body"
  | "dataVault.apiGatewayHealthUrl.autocorrectBanner.dismiss.ariaLabel"
  | "dataVault.testConnection.testing"
  | "dataVault.save.button"
  | "dataVault.saved.message"
  | "dataVault.rds.section.title"
  | "dataVault.rds.section.description"
  | "dataVault.engine.label"
  | "dataVault.engine.postgresql"
  | "dataVault.engine.auroraPostgresql"
  | "dataVault.engineVersion.label"
  | "dataVault.engineVersion.17x"
  | "dataVault.engineVersion.17_4"
  | "dataVault.engineVersion.17_2"
  | "dataVault.engineVersion.17_0"
  | "dataVault.encryption.badge"
  | "dataVault.sslmode.warning"
  | "dataVault.dbName.label"
  | "dataVault.dbName.placeholder"
  | "dataVault.sessionTokenExpiry.label"
  | "dataVault.sessionTokenExpiry.fifteen_minutes"
  | "dataVault.sessionTokenExpiry.thirty_minutes"
  | "dataVault.sessionTokenExpiry.one_hour"
  | "dataVault.sessionTokenExpiry.four_hours"
  | "dataVault.sessionTokenExpiry.eight_hours"
  | "dataVault.sessionTokenExpiry.twenty_four_hours"
  | "dataVault.dataResidency.label"
  | "dataVault.dataResidency.description"
  | "dataVault.dataResidency.odpc"
  | "dataVault.dataResidency.popia"
  | "dataVault.databaseHost.helper"
  | "dataVault.databaseHost.label"
  | "dataVault.databaseHost.placeholder"
  | "dataVault.backupRegion.label"
  | "dataVault.backupRegion.placeholder"
  | "dataVault.backupRegion.warning"
  | "dataVault.status.connected"
  | "dataVault.status.disconnected"
  | "dataVault.status.notTested"
  | "dataVault.status.connection"
  | "dataVault.status.none"
  | "dataVault.status.primaryRegion"
  | "dataVault.status.backupRegion"
  | "dataVault.status.encryption"
  | "dataVault.copy.button"
  | "dataVault.copy.copied"
  | "dataVault.copy.ariaLabel.databaseHost"
  | "dataVault.copy.ariaLabel.apiGatewayHealthUrl"
  | "dataVault.copy.ariaLabel.clientApiKey"
  | "dataVault.databaseHost.hint"
  | "dataVault.databaseHost.autocorrectHint"
  | "dataVault.apiGatewayHealthUrl.hint"
  | "dataVault.apiGatewayHealthUrl.autocorrectHint"
  | "dataVault.apiGatewayHealthUrl.autocorrectDetail"
  | "dataVault.databaseHost.autocorrectDetail"
  | "dataVault.autocorrect.char.smartQuote"
  | "dataVault.autocorrect.char.nonBreakingSpace"
  | "dataVault.autocorrect.char.zeroWidthSpace"
  | "dataVault.autocorrect.char.zeroWidthNonJoiner"
  | "dataVault.autocorrect.char.zeroWidthJoiner"
  | "dataVault.autocorrect.char.bom"
  | "dataVault.autocorrect.char.newline"
  | "dataVault.autocorrect.char.carriageReturn"
  | "dataVault.autocorrect.char.tab"
  | "dataVault.autocorrect.char.angleBracket"
  | "dataVault.autocorrect.char.backtick"
  | "dataVault.autocorrect.char.pipe"
  | "dataVault.autocorrect.char.other"
  | "dataVault.autocorrect.char.markdown"
  | "dataVault.apiGatewayHealthUrl.error.empty"
  | "dataVault.apiGatewayHealthUrl.error.https"
  | "dataVault.apiGatewayHealthUrl.error.malformed"
  | "dataVault.clientKey.helper"
  | "dataVault.clientKey.hint"
  | "dataVault.testConnection.diagnosis.dns"
  | "dataVault.testConnection.diagnosis.non200"
  | "dataVault.testConnection.diagnosis.emptyBody"
  | "dataVault.testConnection.diagnosis.auth"
  | "dataVault.testConnection.diagnosis.timeout"
  | "dataVault.testConnection.diagnosis.generic"
  | "dataVault.testConnection.diagnosis.statusCodeLabel"
  | "dataVault.testConnection.diagnosis.bodyLabel"
  | "dataVault.testConnection.diagnosis.diagnosisLabel"
  | "compliance.section.title"
  | "compliance.section.subtitle"
  | "compliance.dpa2019.title"
  | "compliance.dpa2019.summary"
  | "compliance.digitalHealthAct2023.title"
  | "compliance.digitalHealthAct2023.summary"
  | "compliance.shaPrivacy.title"
  | "compliance.shaPrivacy.summary"
  | "compliance.aiTriageGovernance.title"
  | "compliance.aiTriageGovernance.summary"
  | "compliance.apiLayerReference.title"
  | "compliance.apiLayerReference.summary"
  | "compliance.viewDetails"
  | "compliance.backToList"
  | "ambulance.tracking.push.errorTitle"
  | "ambulance.tracking.push.errorHint"
  | "ambulance.tracking.push.activeTitle"
  | "ambulance.tracking.push.activeHint"
  | "ambulance.tracking.push.nullLocation"
  | "rider.portal.title"
  | "rider.queue.title"
  | "rider.otp.handover"
  | "patient.prescriptions.title"
  | "patient.consultation.title"
  | "patient.adherence.title"
  | "systemHealth.title"
  | "systemHealth.runCheck"
  | "systemHealth.healthScore"
  | "systemHealth.issueLog.title"
  | "systemHealth.issueLog.file"
  | "systemHealth.issueLog.component"
  | "systemHealth.issueLog.error"
  | "systemHealth.issueLog.impact"
  | "systemHealth.severity.critical"
  | "systemHealth.severity.warning"
  | "systemHealth.severity.optional"
  | "systemHealth.filter.all"
  | "systemHealth.filter.critical"
  | "systemHealth.filter.warning"
  | "systemHealth.filter.optional"
  | "systemHealth.filter.category"
  | "systemHealth.repair.autoFixAll"
  | "systemHealth.repair.repairIssue"
  | "systemHealth.repair.steps.1"
  | "systemHealth.repair.steps.2"
  | "systemHealth.repair.steps.3"
  | "systemHealth.repair.steps.4"
  | "systemHealth.repair.steps.5"
  | "systemHealth.repair.cancel"
  | "systemHealth.repair.close"
  | "systemHealth.repair.inProgress"
  | "systemHealth.ledger.title"
  | "systemHealth.ledger.timestamp"
  | "systemHealth.ledger.issue"
  | "systemHealth.ledger.patch"
  | "systemHealth.ledger.buildVersion"
  | "systemHealth.ledger.outcome"
  | "systemHealth.ledger.viewDiff"
  | "systemHealth.ledger.empty"
  | "systemHealth.rollback.title"
  | "systemHealth.rollback.confirm"
  | "systemHealth.rollback.confirmBtn"
  | "systemHealth.rollback.cancel"
  | "systemHealth.override.acknowledge"
  | "systemHealth.override.wontFix"
  | "systemHealth.override.acknowledged"
  | "systemHealth.emptyState"
  | "systemHealth.loading"
  | "systemHealth.noIssues"
  | "nav.admin.systemHealth";

type Dictionary = Record<TranslationKey, string>;

const english: Dictionary = {
  "app.name": "phelp health",
  "app.tagline": "Healthcare, when it matters most",
  "nav.dashboard": "Dashboard",
  "nav.triage": "AI Triage",
  "nav.telemedicine": "Telemedicine",
  "nav.pharmacy": "Pharmacy",
  "nav.hospitalization": "Hospitalization",
  "nav.profile": "Profile",
  "nav.subscription": "Subscription",
  "nav.signin": "Sign in",
  "nav.signout": "Sign out",
  "nav.language": "Language",
  "emergency.title": "Emergency Ambulance",
  "emergency.subtitle": "Dispatch an ambulance to your location immediately",
  "emergency.location": "Your location",
  "emergency.gettingLocation": "Getting your location...",
  "emergency.locationDenied":
    "Location access denied. Please enable location services.",
  "emergency.nearbyAmbulances": "Nearby ambulances",
  "emergency.noAmbulances": "No ambulances available nearby right now.",
  "emergency.dispatch": "Dispatch Ambulance",
  "emergency.confirm": "Confirm Dispatch",
  "emergency.cancel": "Cancel",
  "emergency.eta": "ETA",
  "emergency.unit": "Unit",
  "emergency.dispatching": "Dispatching ambulance...",
  "emergency.dispatchError": "Could not dispatch ambulance",
  "emergency.dispatchErrorHint":
    "We couldn't reach the network. Please try again.",
  "triage.disclaimer":
    "Dr. Love provides general guidance only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of a qualified health provider with any questions about a medical condition.",
  "triage.acknowledge": "I understand and acknowledge this disclaimer",
  "triage.start": "Start Triage",
  "triage.continue": "Continue",
  "triage.language": "Triage language",
  "triage.severity.low": "Low severity",
  "triage.severity.moderate": "Moderate severity",
  "triage.severity.severe": "Severe — seek immediate care",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.loading": "Loading...",
  "common.error": "Something went wrong",
  "common.retry": "Try again",
  "landing.heroTitle": "Healthcare, when it matters most",
  "landing.heroSubtitle":
    "AI-powered triage, telemedicine, and emergency ambulance dispatch — built for Kenya. Subscribe for 182 KES/week and get care in minutes.",
  "landing.cta": "Get started",
  "landing.ctaSecondary": "Sign in",
  "landing.featureTriage": "AI Triage",
  "landing.featureTelemedicine": "Telemedicine",
  "landing.featureEmergency": "Emergency Ambulance",
  "landing.featureTriageDesc":
    "Guided symptom assessment in English or Swahili, with vitals input and severity scoring.",
  "landing.featureTelemedicineDesc":
    "Escalate to a licensed doctor for a voice or video consultation, with e-prescriptions.",
  "landing.featureEmergencyDesc":
    "One tap dispatches the nearest ambulance to your location with live ETA.",
  "triage.describe.feel":
    "Describe how you feel in your own words. You can type or use voice input.",
  "triage.followup.loading": "AI is thinking...",
  "triage.thinking": "Thinking...",
  "triage.thinking.hint.analyzing": "Analyzing your symptoms...",
  "triage.thinking.hint.warning": "Checking for warning signs...",
  "triage.thinking.hint.preparing": "Preparing your assessment...",
  "triage.voice.listening": "Listening...",
  "triage.voice.unsupported":
    "Voice input is not supported in this browser. Please type your answer.",
  "triage.voice.error":
    "Voice input failed. Please check your microphone and try again.",
  "triage.voice.outputToggle.on": "Voice on",
  "triage.voice.outputToggle.off": "Voice off",
  "triage.voice.replay": "Replay",
  "triage.voice.speaking": "Speaking...",
  "triage.voice.noMaleVoice":
    "Using a default voice — no deep male voice found on this device.",
  "triage.finish.continue": "Continue",
  "triage.conversation.title": "Conversation",
  "triage.conversation.empty":
    "No questions answered yet. The conversation will appear here.",
  "triage.conversation.ai": "Dr. Love",
  "triage.conversation.you": "You",
  "triage.aiError.title": "AI agent unavailable",
  "triage.aiError.configureKey":
    "Please configure a valid OpenAI API key in Settings to activate the AI Agent.",
  "triage.aiError.openSettings": "Open AI Settings",
  "triage.aiError.maintenanceTitle": "Dr. Love is temporarily unavailable",
  "triage.aiError.maintenanceNotice":
    "Dr. Love is temporarily undergoing maintenance. Please contact system support or your administrator.",
  "triage.session.authRequired.title": "Sign in to start your session",
  "triage.session.authRequired.body":
    "You must be signed in as a registered member to start a Dr. Love triage session. Sign in or register to continue.",
  "triage.session.authRequired.signIn": "Sign in",
  "triage.session.authRequired.register": "Register",
  "triage.session.transient.title": "Could not start your session",
  "triage.session.transient.body":
    "We couldn't reach Dr. Love just now. This is usually a temporary connection issue — please retry.",
  "triage.session.retry": "Retry",
  "triage.session.ackError.title": "Could not confirm the disclaimer",
  "triage.session.ackError.body":
    "The disclaimer acknowledgement didn't go through. Please retry so Dr. Love can accept your messages.",
  "triage.session.noAccount.title": "You need a member account to use Dr. Love",
  "triage.session.noAccount.body":
    "You're signed in, but we couldn't find a patient profile tied to your account. Register as a member to start a triage session.",
  "triage.session.accountLoadFailed.title": "We couldn't load your account",
  "triage.session.accountLoadFailed.body":
    "Something went wrong fetching your member profile. Please retry — if the problem persists, sign out and back in.",
  "triage.session.preparing.title": "Preparing your session",
  "triage.session.preparing.body":
    "Securing your connection to Dr. Love. This only takes a moment — please wait while your session is being prepared.",
  "register.title": "Choose how you'll use phelp health",
  "register.subtitle":
    "Select the interface that fits you. You'll sign in with your phone number and password after choosing.",
  "register.member.title": "Member",
  "register.member.desc":
    "Patients seeking care — triage, telemedicine, pharmacy, and ambulance.",
  "register.provider.title": "Service Provider",
  "register.provider.desc":
    "Doctors, pharmacies, hospitals, and ambulance operators.",
  "register.staff.title": "Staff",
  "register.staff.desc":
    "phelp health employees — case handlers, executives, and back-office.",
  "register.continue": "Continue",
  "register.back": "Back",
  "register.common.scrollForSubmit": "Scroll down to submit",
  "register.loginPrompt": "Already have an account? Sign in",
  "register.signInInstead": "Sign in instead",
  "register.alreadyHaveAccount": "Already have an account? Sign in",
  "register.member.formTitle": "Member registration",
  "register.member.formDesc":
    "Tell us your name, phone, and national ID to join phelp health.",
  "register.member.name": "Full name",
  "register.member.phone": "Phone number",
  "register.member.nationalId": "National ID",
  "register.member.submit": "Register as member",
  "register.provider.formTitle": "Service provider registration",
  "register.provider.formDesc":
    "Register your practice, pharmacy, hospital, or ambulance service.",
  "register.provider.type": "Provider type",
  "register.provider.type.doctor": "Doctor",
  "register.provider.type.pharmacy": "Pharmacy",
  "register.provider.type.hospital": "Hospital",
  "register.provider.type.ambulance": "Ambulance operator",
  "register.provider.name": "Provider name",
  "register.provider.regNumber": "Registration number",
  "register.provider.region": "Region",
  "register.provider.phone": "Phone (optional)",
  "register.provider.specialization": "Specialization (doctors)",
  "register.provider.affiliatedHospital":
    "Affiliated hospital & branch (doctors)",
  "register.provider.hospital": "Hospital",
  "register.provider.hospitalPlaceholder": "Select a hospital",
  "register.provider.branch": "Branch",
  "register.provider.branchPlaceholder": "Select a branch",
  "register.provider.branchOptional": "Optional",
  "register.provider.noBranch": "No specific branch",
  "register.provider.additionalHospitals": "Additional hospitals",
  "register.provider.additionalHospitalsDesc":
    "Attach this doctor to one or more additional hospitals. Each attachment starts in pending verification.",
  "register.provider.addAdditionalHospital": "Add hospital",
  "register.provider.additionalHospitalPlaceholder": "Select a hospital",
  "register.provider.additionalHospitalBranch": "Branch (optional)",
  "register.provider.additionalHospitalBranchPlaceholder": "Select a branch",
  "register.provider.removeAdditionalHospital": "Remove",
  "register.provider.additionalHospitalEmpty":
    "No additional hospitals attached yet.",
  "register.provider.branches": "Branches (hospitals)",
  "register.provider.branchesDesc":
    "Add one or more branches for this hospital. Leave empty if single-site.",
  "register.provider.addBranch": "Add branch",
  "register.provider.removeBranch": "Remove",
  "register.provider.branchNamePlaceholder": "Branch name (e.g. Westlands)",
  "register.provider.bedInventory": "Bed inventory (hospitals)",
  "register.provider.vehicleCount": "Vehicle count (ambulance)",
  "register.provider.vehicleType": "Vehicle type (ambulance)",
  "register.provider.ambulanceLiveLocationNote":
    "Live location is captured from your device after registration — no pin needed.",
  "register.provider.kmhflCode": "KMHFL Code",
  "register.provider.kmhflPlaceholder": "Enter KMHFL facility code",
  "register.provider.kmhflHelper": "Kenya Master Health Facility List code",
  "register.provider.kmhflLookupPending": "Looking up facility...",
  "register.provider.kmhflError": "KMHFL lookup failed",
  "register.provider.kmhflLookupError": "Facility not found in KMHFL registry",
  "register.provider.kmhflResolved": "Facility verified",
  "register.provider.kmhflRequired": "KMHFL code is required",
  "register.provider.facilityLevel": "Facility Level",
  "register.provider.facilityLevelPlaceholder": "Select facility level",
  "register.provider.facilityLevelRequired": "Facility level is required",
  "register.provider.facilityLevelHelper":
    "Level 2-6 per Kenya facility classification",
  "register.provider.regNumberHelper":
    "KMPDC regulatory number (e.g. KMPDC/PR/24082)",
  "register.provider.suggestion.title": "Suggested Diani facility",
  "register.provider.suggestion.facilityMatch": "Diani Beach Hospital detected",
  "register.provider.suggestion.facilityMatchDesc":
    "We recognised a Diani-area facility. Apply the verified KMHFL code, level, region, KMPDC number, and GPS pin, or keep typing to override.",
  "register.provider.suggestion.acceptFacility": "Apply Diani facility details",
  "register.provider.suggestion.dismiss": "Dismiss",
  "register.provider.suggestion.doctorMatch":
    "Diani-affiliated doctor detected",
  "register.provider.suggestion.doctorMatchDesc":
    "We recognised a Diani-area doctor. Apply the verified KMPDC number, specialization, region, and SHA-PUID, or keep typing to override.",
  "register.provider.suggestion.acceptDoctor": "Apply Diani doctor details",
  "register.provider.suggestion.appliedFacility":
    "Diani facility details applied — edit any field as needed",
  "register.provider.suggestion.appliedDoctor":
    "Diani doctor details applied — edit any field as needed",
  "register.provider.kmhflLookupFailedManual":
    "KMHFL lookup failed. You can still submit by entering the facility name, level, and region manually.",
  "register.provider.submit": "Register as provider",
  "register.staff.formTitle": "Staff registration",
  "register.staff.formDesc":
    "Submit your details for admin approval. You'll get access once approved.",
  "register.staff.name": "Full name",
  "register.staff.phone": "Phone number",
  "register.staff.nationalid.label": "National ID",
  "register.staff.nationalid.placeholder": "Enter your National ID",
  "register.staff.role": "Staff role",
  "register.staff.role.caseHandler": "Case Handler",
  "register.staff.role.ceo": "CEO",
  "register.staff.role.hr": "HR",
  "register.staff.role.accountant": "Accountant",
  "register.staff.role.marketing": "Marketing",
  "register.staff.role.sales": "Sales",
  "register.staff.role.admin": "Admin",
  "register.staff.submit": "Submit for approval",
  "register.staff.pendingNotice":
    "Your request is pending admin approval. You'll be redirected once approved.",
  "register.staff.error.alreadyExists":
    "You already have a pending staff registration request. Please wait for admin approval before trying again.",
  "register.staff.error.unauthorized":
    "You must be signed in with Internet Identity to register as staff. Use the sign-in button above to authenticate, then submit your details.",
  "register.staff.signInRequiredTitle": "Sign in required",
  "register.staff.signInRequiredDesc":
    "Staff registration uses Internet Identity to verify your identity. Sign in to continue.",
  "register.staff.signInButton": "Sign in with Internet Identity",
  "register.staff.masterAdminGrantedToast": "Super-admin access granted",
  "interface.member": "Member",
  "interface.provider": "Service Provider",
  "interface.staff": "Staff",
  "interface.member.tagline": "Your health, in your hands",
  "interface.provider.tagline": "Care delivery, coordinated",
  "interface.staff.tagline": "Run the network",
  "pending.title": "Approval pending",
  "pending.subtitle":
    "Your staff registration is awaiting admin approval. Check back shortly.",
  "pending.status": "Status",
  "pending.checkAgain": "Check again",
  "pending.signout": "Sign out",
  "pending.approved": "Your registration has been approved. Redirecting…",
  "pending.rejected":
    "Your registration was rejected. Please contact your administrator.",
  "map.gpsPin": "GPS PIN",
  "map.searchPlaceholder": "Search a place by name…",
  "map.searchButton": "Search",
  "map.searching": "Searching…",
  "map.geocoding": "Looking up location…",
  "map.geocodeError":
    "Couldn't look up the region and address for this spot. You can still submit manually.",
  "map.searchError": "Place search failed. Try again or drop the pin manually.",
  "map.noResults": "No places matched that name. Try another search.",
  "map.regionAutofilled": "Region auto-filled from map",
  "map.addressAutofilled": "Address auto-filled from map",
  "map.useGps": "Use My Current GPS Location",
  "map.locating": "Locating…",
  "map.pickGps": "Pick up GPS position",
  "map.lookupMap": "Look up on map",
  "map.confirmLocation": "Confirm location",
  "map.changeLocation": "Change",
  "map.deniedHint": "GPS unavailable. Try looking up on the map instead.",
  "map.capturedAddress": "Captured address",
  "map.capturedCoords": "Coordinates",
  "facilities.location.title": "Find nearest",
  "facilities.location.description":
    "Use your current location or drop a pin to find the closest facilities.",
  "facilities.location.locationSet": "Location set",
  "facilities.location.areaLabel": "Or enter a location / area name",
  "facilities.location.areaPlaceholder": "e.g. Nairobi, Westlands",
  "facilities.location.setManually": "Set location manually",
  "facilities.location.invalidCoords":
    "Enter valid latitude and longitude values.",
  "facilities.location.areaSet": "Location set to {area}",
  "triage.diagnosis.title": "Preliminary Assessment",
  "triage.diagnosis.disclaimer":
    "This is a preliminary AI-generated assessment for informational purposes only and is not a medical diagnosis. Always consult a qualified healthcare provider.",
  "triage.diagnosis.conditions": "Possible Conditions",
  "triage.diagnosis.redFlags": "Red Flags",
  "triage.diagnosis.severity": "Severity",
  "triage.diagnosis.recommendation": "Recommendation",
  "triage.diagnosis.speakWithDoctor": "Would you like to speak with a doctor?",
  "triage.diagnosis.yes": "Yes, connect me",
  "triage.diagnosis.no": "No, not now",
  "triage.diagnosis.allocating": "Finding an available doctor...",
  "triage.diagnosis.allocated": "Connected to",
  "triage.diagnosis.noDoctor":
    "No doctor available right now. Your request has been queued.",
  "triage.diagnosis.preliminary":
    "Preliminary AI-generated assessment — not a medical diagnosis",
  "triage.diagnosis.possibleCauses": "Possible Causes",
  "triage.diagnosis.homeRemedies": "Home Remedies",
  "triage.diagnosis.whenToSeeDoctor": "When to See a Doctor",
  "triage.diagnosis.severity.green": "Green — self-care",
  "triage.diagnosis.severity.amber": "Amber — see a GP",
  "triage.diagnosis.severity.red": "Red — emergency",
  "triage.diagnosis.urgent": "Urgent",
  "triage.doctorSelect.title": "Choose a doctor",
  "triage.doctorSelect.subtitle":
    "Based on your triage, these doctors are the best match. Pick one to start your consultation.",
  "triage.doctorSelect.noCandidates":
    "No doctors are available right now. Please try again later.",
  "triage.doctorSelect.backToResults": "Back to results",
  "triage.doctorSelect.rank": "Match #",
  "triage.doctorSelect.specialization": "Specialization",
  "triage.doctorSelect.hospital": "Hospital",
  "triage.doctorSelect.branch": "Branch",
  "triage.doctorSelect.availability.online": "Available now",
  "triage.doctorSelect.availability.offline": "Offline",
  "triage.doctorSelect.availability.busy": "On another call",
  "triage.doctorSelect.matchRationale": "Why this doctor",
  "triage.doctorSelect.select": "Select this doctor",
  "triage.doctorSelect.selected": "Selected",
  "aiConfig.title": "AI Configuration",
  "aiConfig.status": "Current Status",
  "aiConfig.provider": "Provider",
  "aiConfig.apiKey": "API Key",
  "aiConfig.model": "Model",
  "aiConfig.save": "Save",
  "aiConfig.clear": "Clear",
  "aiConfig.keySet": "Key is set",
  "aiConfig.keyNotSet": "Key is not set",
  "aiConfig.savedSuccess": "Saved successfully",
  "aiConfig.clearedSuccess": "Cleared successfully",
  "aiConfig.saveFailed": "Failed to save",
  "aiConfig.clearFailed": "Failed to clear",
  "aiConfig.providerAnthropic": "Anthropic Claude",
  "aiConfig.providerOpenai": "OpenAI GPT",
  "aiConfig.providerGoogle": "Google Gemini",
  "aiConfig.accessDenied": "Access denied",
  "aiConfig.openaiRequired": "An OpenAI API key is required",
  "aiConfig.openaiRequiredHint":
    "The health agent uses OpenAI. Enter your API key to enable clinical analysis.",
  "aiConfig.configureKeyLink": "Configure API key",
  "aiConfig.providerOpenaiNote": "OpenAI powers Dr. Love.",
  "aiConfig.providerOpenaiBadge": "OpenAI",
  "aiConfig.apiKeyRequired": "API key required",
  "aiConfig.statusOpenaiActive": "OpenAI is the active provider.",
  "aiConfig.statusKeyRequiredHint":
    "Enter your OpenAI API key in AI Settings to enable the health agent.",
  "aiSettings.title": "Dr. Love configuration",
  "aiSettings.status.connected": "AI health agent connected",
  "aiSettings.status.notConfigured": "AI health agent not yet configured",
  "aiSettings.apiKey.label": "OpenAI API key",
  "aiSettings.apiKey.placeholder": "sk-...",
  "aiSettings.save": "Save API key",
  "aiSettings.saving": "Saving...",
  "aiSettings.success": "API key saved — the health agent is now enabled",
  "aiSettings.error": "Could not save the API key. Please try again.",
  "aiSettings.help":
    "This key powers the clinical AI responses from Dr. Love. Without it, the agent cannot produce a diagnosis or follow-up answers.",
  "aiSettings.triageBanner.text": "The AI health agent is not yet configured.",
  "aiSettings.triageBanner.link":
    "Add an OpenAI API key to enable full clinical analysis.",
  "aiSettings.savedKey.label": "Saved API key",
  "aiSettings.savedKey.persisted":
    "Key saved and persisted — it survives deploys and remains stored durably on the canister.",
  "aiSettings.savedKey.masked": "Masked key",
  "hospitalization.lookup.title": "Facility & Patient Lookup",
  "hospitalization.lookup.subtitle":
    "Verify a facility against the Kenya Master Facility List through the HIE registry. The agent auto-acquires a token and runs the lookup in one step.",
  "hospitalization.lookup.environment.label": "Environment",
  "hospitalization.lookup.environment.sandbox": "Sandbox",
  "hospitalization.lookup.environment.uat": "UAT",
  "hospitalization.lookup.environment.production": "Production",
  "hospitalization.lookup.identifier.label": "UPI / Identifier",
  "hospitalization.lookup.identifier.placeholder":
    "Enter UPI or member number (e.g. KMP-000123)",
  "hospitalization.lookup.button": "Lookup",
  "hospitalization.lookup.stepper.idle": "Idle",
  "hospitalization.lookup.stepper.fetchingToken": "Fetching token",
  "hospitalization.lookup.stepper.tokenAcquired": "Token acquired",
  "hospitalization.lookup.stepper.lookupRunning": "Lookup running",
  "hospitalization.lookup.stepper.done": "Done",
  "hospitalization.lookup.stepper.failed": "Failed",
  "hospitalization.lookup.error.401":
    "Unauthorized (401) — the HIE token was rejected. Please retry to re-authenticate.",
  "hospitalization.lookup.error.403":
    "Forbidden (403) — this account is not permitted to query this registry in the selected environment.",
  "hospitalization.lookup.error.404":
    "Not Found (404) — no facility or member matches that identifier.",
  "hospitalization.lookup.error.generic":
    "HTTP error {{status}} — the registry request failed. Please retry.",
  "hospitalization.lookup.retry": "Retry",
  "hospitalization.lookup.diagnostics.title": "Diagnostics",
  "hospitalization.lookup.diagnostics.commandLabel":
    "dfx canister call command",
  "hospitalization.lookup.diagnostics.copy": "Copy",
  "hospitalization.lookup.diagnostics.copied": "Copied",
  "hospitalization.lookup.diagnostics.lastTokenExchange":
    "Last token exchange result",
  "hospitalization.lookup.diagnostics.lastLookupResult": "Last lookup result",
  "hospitalization.lookup.result.fid": "Facility ID (FID)",
  "hospitalization.lookup.result.facilityName": "Facility name",
  "hospitalization.lookup.result.facilityLevel": "Facility level",
  "hospitalization.lookup.result.region": "Region",
  "hospitalization.lookup.result.kephLevel": "KEPH level",
  "hospitalization.lookup.result.verifiedAt": "Verified at",
  "chat.assistant.name": "Phelp Health help assistant",
  "chat.assistant.greeting":
    "Hi! I am the Phelp Health help assistant. I can answer questions about how to use the app — registration, booking, triage, billing, and finding features. How can I help?",
  "chat.assistant.placeholder": "Ask about using the app...",
  "chat.assistant.thinking": "Assistant is typing...",
  "chat.assistant.error":
    "Sorry, I could not reach the help service right now. Please try again or contact a customer care rep.",
  "chat.assistant.decline":
    "I can only help with Phelp Health app questions. For health or symptom questions, please use Dr. Love in the Triage page.",
  "chat.escalate.button": "Contact a customer care rep",
  "chat.escalate.confirmation":
    "Your request has been sent to a customer care rep. They will reply here shortly.",
  "chat.escalate.formTitle": "Contact a customer care rep",
  "chat.escalate.connectError":
    "Could not connect you to a customer care rep. Please try again.",
  "chat.title": "Help & Support",
  "chat.button.ariaLabel": "Open help chat",
  "chat.form.nameLabel": "Your name",
  "chat.form.namePlaceholder": "Enter your name",
  "chat.form.phoneLabel": "Phone number",
  "chat.form.phonePlaceholder": "Enter your phone number",
  "chat.form.subjectLabel": "Subject",
  "chat.form.subjectPlaceholder": "What do you need help with?",
  "chat.form.categoryLabel": "Category",
  "chat.form.messageLabel": "Message",
  "chat.form.messagePlaceholder": "Describe your issue...",
  "chat.form.startButton": "Start conversation",
  "chat.form.starting": "Starting...",
  "chat.form.requiredError":
    "Please fill in all fields to start a conversation.",
  "chat.form.startError": "Could not start conversation. Please try again.",
  "chat.thread.empty": "No messages yet. Say hello below.",
  "chat.thread.inputPlaceholder": "Type a message...",
  "chat.thread.sendButton": "Send message",
  "chat.thread.sendError": "Message could not be sent.",
  "chat.thread.active": "Conversation active",
  "chat.thread.replyHint": "We typically reply in minutes",
  "chat.close.ariaLabel": "Close chat",
  "chat.category.general": "General",
  "chat.category.billing": "Billing",
  "chat.category.dispatch": "Dispatch",
  "chat.category.clinical": "Clinical",
  "chat.category.technical": "Technical",
  "chat.category.emergency": "Emergency",
  "signin.title": "Sign in",
  "signin.subtitle":
    "Welcome back. Sign in with your phone number and password.",
  "signin.phone": "Phone number",
  "signin.phonePlaceholder": "e.g. +254712345678",
  "signin.password": "Password",
  "signin.passwordPlaceholder": "Enter your password",
  "signin.nationalid.label": "National ID",
  "signin.nationalid.placeholder": "Enter your National ID",
  "signin.staff.toggle": "Staff sign-in",
  "signin.member.toggle": "Member sign-in",
  "signin.staff.hint":
    "Staff must enter their National ID alongside phone and password.",
  "signin.submit": "Sign in",
  "signin.submitting": "Signing in...",
  "signin.forgotPassword": "Forgot password?",
  "signin.remember": "Remember me",
  "signin.forgotSavedCredentials": "Forgot saved credentials",
  "signin.createAccount": "Don't have an account? Create one",
  "signin.or": "or",
  "signin.registerPrompt": "Don't have an account? Register",
  "signin.error.invalidCredentials":
    "The phone number or password is incorrect. Please try again.",
  "signin.error.memberNotFound":
    "No account found for that phone number. Please register first.",
  "signin.error.accountIncomplete":
    "Your account is incomplete. Please contact support to fix your registration.",
  "signin.error.generic":
    "We could not sign you in right now. Please try again.",
  "signin.error.staffDetectionFailed":
    "We could not confirm your staff registration. Please try again, or contact an administrator if the problem persists.",
  "signin.error.backendUnavailable":
    "We could not reach the service right now. Please check your connection and try again.",
  "register.error.connectionFailed":
    "We could not reach the service to complete your registration. Please check your connection and try again.",
  "forgotPassword.title": "Reset your password",
  "forgotPassword.desc":
    "Enter your registered phone number to receive a reset token, then choose a new password.",
  "forgotPassword.phone": "Phone number",
  "forgotPassword.phonePlaceholder": "e.g. +254712345678",
  "forgotPassword.requestToken": "Request reset token",
  "forgotPassword.requesting": "Requesting...",
  "forgotPassword.tokenLabel": "Reset token",
  "forgotPassword.tokenPlaceholder": "Paste the token you received",
  "forgotPassword.newPassword": "New password",
  "forgotPassword.newPasswordPlaceholder": "Enter your new password",
  "forgotPassword.submit": "Reset password",
  "forgotPassword.submitting": "Resetting...",
  "forgotPassword.success":
    "Your password has been reset. You can now sign in with your new password.",
  "forgotPassword.error.tokenInvalid":
    "The reset token is invalid. Please request a new one.",
  "forgotPassword.error.tokenExpired":
    "The reset token has expired. Please request a new one.",
  "forgotPassword.error.memberNotFound":
    "No account found for that phone number.",
  "forgotPassword.error.generic":
    "We could not reset your password right now. Please try again.",
  "forgotPassword.backToSignIn": "Back to sign in",
  "register.member.password": "Password (optional)",
  "register.member.passwordPlaceholder": "Leave blank to use your National ID",
  "register.member.passwordHelper":
    "Leave blank to use your National ID as your password",
  "member.action.triage.label": "Start AI Triage",
  "member.action.triage.desc": "Assess your symptoms",
  "member.action.telemedicine.label": "Telemedicine",
  "member.action.telemedicine.desc": "See a doctor now",
  "member.action.pharmacy.label": "Pharmacy",
  "member.action.pharmacy.desc": "Find nearby chemists",
  "member.action.hospitalization.label": "Hospitalization",
  "member.action.hospitalization.desc": "Admissions & billing",
  "member.action.crowdfunding.label": "Crowdfunding",
  "member.action.crowdfunding.desc": "Raise funds for care",
  "member.action.profile.label": "Profile",
  "member.action.profile.desc": "Your details",
  "member.action.consent.label": "Consent",
  "member.action.consent.desc": "Manage your consents",
  "member.action.subscription.label": "Subscription",
  "member.action.subscription.desc": "KES 182/week cover",
  "member.action.dashboard.label": "Dashboard",
  "member.action.dashboard.desc": "Overview",
  "staff.role.caseHandler": "Case Handler",
  "staff.role.admin": "Administrator",
  "staff.role.doctor": "Doctor",
  "staff.role.pharmacist": "Pharmacist",
  "staff.role.hospital": "Hospital",
  "staff.role.ambulance": "Ambulance",
  "staff.role.telemedicine": "Telemedicine",
  "staff.section.activeCases": "Active cases",
  "staff.section.workload": "Workload",
  "staff.section.pendingApprovals": "Pending staff approvals",
  "staff.section.erpDashboard": "ERP Dashboard",
  "staff.approvals.title": "Staff approval queue",
  "staff.approvals.description":
    "Review and approve or reject pending staff registration requests across every role.",
  "staff.approvals.column.name": "Name",
  "staff.approvals.column.phone": "Phone",
  "staff.approvals.column.nationalId": "National ID",
  "staff.approvals.column.role": "Requested role",
  "staff.approvals.column.submittedAt": "Submitted",
  "staff.approvals.approve": "Approve",
  "staff.approvals.reject": "Reject",
  "staff.approvals.empty": "No pending staff approvals. The queue is clear.",
  "staff.approvals.toast.approved": "Staff member approved",
  "staff.approvals.toast.rejected": "Staff member rejected",
  "staff.approvals.toast.failed": "Failed: {message}",
  "staff.approvals.rejectionReason": "Rejection reason",
  "staff.approvals.audit.title": "Approval Audit Log",
  "staff.approvals.audit.description":
    "Immutable record of every staff approval, rejection, and admin-authority revocation.",
  "staff.approvals.audit.column.approver": "Approver",
  "staff.approvals.audit.column.target": "Target",
  "staff.approvals.audit.column.phone": "Phone",
  "staff.approvals.audit.column.role": "Role",
  "staff.approvals.audit.column.action": "Action",
  "staff.approvals.audit.column.timestamp": "Timestamp",
  "staff.approvals.audit.empty": "No approval actions have been recorded yet.",
  "staff.approvals.audit.action.approve": "Approve",
  "staff.approvals.audit.action.reject": "Reject",
  "staff.approvals.audit.action.revoke": "Revoke",
  "staff.approvals.revoke.button": "Revoke Admin",
  "staff.approvals.revoke.confirmTitle": "Revoke admin authority",
  "staff.approvals.revoke.confirmMessage":
    "This will demote the admin back to pending so they can be re-approved later. Only Antony James can perform this action.",
  "staff.approvals.revoke.confirm": "Yes, revoke",
  "staff.approvals.revoke.cancel": "Cancel",
  "staff.approvals.revoke.toast.success": "Admin authority revoked",
  "staff.approvals.revoke.toast.failed": "Failed to revoke: {message}",
  "staff.approvals.revoke.notSuperAdmin":
    "Only the super-admin (Antony James) can revoke admin authority.",
  "staff.approvals.revoke.cannotRevokeSelf":
    "You cannot revoke your own admin authority.",
  "staff.approvals.revoke.section.title": "Approved admins",
  "staff.approvals.revoke.section.description":
    "Revoke admin authority from an approved admin. Revoked admins are demoted back to pending.",
  "landing.feature.triage.title": "AI Triage",
  "landing.feature.triage.desc": "Guided symptom assessment with Dr. Love",
  "landing.feature.telemedicine.title": "Telemedicine",
  "landing.feature.telemedicine.desc": "See a doctor from anywhere",
  "landing.feature.facilities.title": "Facilities",
  "landing.feature.facilities.desc": "Hospitals and pharmacies near you",
  "landing.feature.subscription.title": "Subscription",
  "landing.feature.subscription.desc": "KES 182/week health cover",
  "landing.section.careTitle": "Care that meets you where you are",
  "landing.section.careDesc":
    "From triage to hospitalization, PhelpHealth connects you to care.",
  "landing.section.subscribeTitle": "Subscribe for 182 KES/week",
  "landing.section.subscribeDesc":
    "Affordable health cover for you and your dependents.",
  "emergency.broadcastInfo.subtitle": "· Broadcast to all nearby ambulances",
  "emergency.broadcastInfo.title": "Uber-style dispatch",
  "emergency.broadcastInfo.body":
    "Your request broadcasts to every nearby ambulance. The first to accept gets the dispatch.",
  "telemedicine.diagnosis.rankLabel": "Rank #{rank}",
  "telemedicine.eligibility.title": "Eligibility check",
  "telemedicine.eligibility.subtitle":
    "Verify the patient's SHA scheme coverage before the consultation.",
  "telemedicine.eligibility.verified": "Verified",
  "telemedicine.eligibility.inactive": "Inactive",
  "telemedicine.eligibility.pending": "Pending",
  "telemedicine.eligibility.expired": "Expired",
  "telemedicine.eligibility.unknown": "Unknown",
  "telemedicine.eligibility.lastVerified": "Last verified {time}",
  "telemedicine.eligibility.lastVerifiedNever": "Never verified",
  "telemedicine.eligibility.reverify": "Re-verify now",
  "telemedicine.eligibility.reverifySuccess": "Eligibility re-verified",
  "telemedicine.eligibility.reverifyError": "Could not re-verify eligibility",
  "telemedicine.eligibility.required":
    "Enter the patient's member number to verify SHA eligibility.",
  "telemedicine.billing.title": "Complete visit & bill",
  "telemedicine.billing.subtitle":
    "Finalize the consultation and generate a SHA telemedicine claim.",
  "telemedicine.billing.completeButton": "Complete visit & submit claim",
  "telemedicine.billing.completing": "Completing visit…",
  "telemedicine.billing.success": "Visit completed. Claim {ref} submitted.",
  "telemedicine.billing.error": "Could not complete the visit",
  "telemedicine.billing.claimRef": "Claim reference",
  "telemedicine.billing.noClaim": "No claim was generated",
  "telemedicine.billing.amount": "Total billing (KES)",
  "telemedicine.billing.diagnosis": "Diagnosis ICD-11 codes (comma-separated)",
  "telemedicine.billing.procedures": "Procedure codes (comma-separated)",
  "telemedicine.billing.prescriptions": "Prescription codes (comma-separated)",
  "telemedicine.doctors.title": "Available Doctors",
  "telemedicine.doctors.subtitle":
    "Browse doctors available for telemedicine consultation",
  "telemedicine.doctors.searchPlaceholder": "Search by doctor name...",
  "telemedicine.doctors.filterSpecialization": "Specialization",
  "telemedicine.doctors.filterHospital": "Hospital",
  "telemedicine.doctors.allSpecializations": "All specializations",
  "telemedicine.doctors.allHospitals": "All hospitals",
  "telemedicine.doctors.connect": "Connect",
  "telemedicine.doctors.noResults":
    "No doctors found. Try adjusting your filters or use the connect flow.",
  "telemedicine.doctors.useConnectFlow": "Use auto-connect instead",
  "telemedicine.doctors.browseDoctors": "Browse doctors",
  "telemedicine.doctors.verified": "Verified",
  "telemedicine.doctors.pending": "Pending verification",
  "telemedicine.doctors.hospitals": "Hospitals",
  "telemedicine.doctors.region": "Region",
  "telemedicine.doctors.specialization": "Specialization",
  "hospital.doctors.title": "Doctors at this hospital",
  "hospital.doctors.attachExisting": "Attach existing doctor",
  "hospital.doctors.registerNew": "Register new doctor",
  "hospital.doctors.registrationNumber": "Doctor registration number",
  "hospital.doctors.verify": "Verify",
  "hospital.doctors.detach": "Detach",
  "hospital.doctors.noDoctors": "No doctors attached to this hospital yet.",
  "hospital.doctors.primary": "Primary",
  "hospital.doctors.consultant": "Consultant",
  "hospital.doctors.verified": "Verified",
  "hospital.doctors.pending": "Pending verification",
  "hospital.doctors.attachNotFound":
    "Doctor not found with that registration number.",
  "hospital.doctors.attachSuccess": "Doctor attached successfully.",
  "hospital.doctors.registerSuccess": "Doctor registered successfully.",
  "hospital.doctors.verifySuccess": "Doctor attachment verified.",
  "hospital.doctors.detachSuccess": "Doctor detached from this hospital.",
  "hospital.doctors.attachExistingHelper":
    "Enter the doctor KMPDC registration number to attach them to this hospital.",
  "hospital.doctors.name": "Doctor name",
  "hospital.doctors.specialization": "Specialization",
  "hospital.doctors.branch": "Branch",
  "hospital.doctors.region": "Region",
  "hospital.doctors.shaPuid": "SHA PUID",
  "hospital.doctors.attach": "Attach",
  "hospital.doctors.register": "Register",
  "hospital.doctors.attached": "Attached",
  "subscription.toast.success": "Subscription activated",
  "subscription.toast.error": "Could not activate subscription",
  "register.member.successToast":
    "Welcome, {name}! You're registered with phone number {phone}. You can now sign in with that phone number and your password. Redirecting to your dashboard…",
  "register.staff.successToast":
    "Welcome, {name}! Your staff registration was submitted with phone number {phone} and National ID {nationalId}. Admin approval is required before you can sign in with those credentials. Redirecting…",
  "register.provider.successToast":
    "Welcome, {name}! Your provider account is registered with phone number {phone}. You can now sign in with that phone number and your password. Redirecting to your dashboard…",
  "emergency.guestSubtitle":
    "No sign-up needed — enter your phone number and we'll broadcast to nearby ambulances.",
  "emergency.guestPhoneLabel": "Your phone number",
  "emergency.guestPhoneError":
    "Please enter a valid phone number so ambulances can reach you.",
  "emergency.guestPhoneHint":
    "We'll use this to coordinate pickup. No account required.",
  "emergency.guestBroadcastBody":
    "Broadcasting your emergency to all nearby ambulances. The first to accept gets the dispatch.",
  "subscription.channel.airtelMoney.label": "Airtel Money",
  "subscription.channel.airtelMoney.desc": "Airtel wallet — coming soon",
  "subscription.channel.tkash.label": "T-Kash",
  "subscription.channel.tkash.desc": "Telkom wallet — coming soon",
  "nav.member.dependents.link": "Dependents",
  "nav.member.doctors": "Doctors",
  "nav.member.sessions": "Active Sessions",
  "nav.staff.ambulances.link": "Ambulances",
  "nav.admin.facilityImport": "Bulk Facility Import",
  "nav.admin.branchManagement": "Branch Management",
  "nav.admin.marketingCalendar": "Weekly Calendar",
  "nav.admin.analytics": "Analytics",
  "profile.dependents.title": "Dependents",
  "profile.dependents.subtitle":
    "Manage family members covered under your account",
  "profile.dependents.add": "Add dependent",
  "profile.dependents.addTitle": "Add a dependent",
  "profile.dependents.editTitle": "Edit dependent",
  "profile.dependents.edit": "Edit",
  "profile.dependents.remove": "Remove",
  "profile.dependents.save": "Save",
  "profile.dependents.cancel": "Cancel",
  "profile.dependents.confirmRemove": "Remove this dependent?",
  "profile.dependents.confirmRemoveDescription":
    "This will permanently remove the dependent from your account. This action cannot be undone.",
  "profile.dependents.confirmRemoveConfirm": "Yes, remove",
  "profile.dependents.confirmRemoveCancel": "Keep",
  "profile.dependents.field.name": "Full name",
  "profile.dependents.field.relationship": "Relationship",
  "profile.dependents.field.birthDate": "Date of birth",
  "profile.dependents.field.gender": "Gender",
  "profile.dependents.field.phone": "Phone (optional)",
  "profile.dependents.field.nationalId": "National ID (optional)",
  "profile.dependents.fields.name": "Full name",
  "profile.dependents.fields.relationship": "Relationship",
  "profile.dependents.fields.relationshipPlaceholder": "Select relationship",
  "profile.dependents.fields.birthDate": "Date of birth",
  "profile.dependents.fields.gender": "Gender",
  "profile.dependents.fields.genderPlaceholder": "Select gender",
  "profile.dependents.fields.phone": "Phone (optional)",
  "profile.dependents.fields.nationalId": "National ID (optional)",
  "profile.dependents.relationship.spouse": "Spouse",
  "profile.dependents.relationship.child": "Child",
  "profile.dependents.relationship.parent": "Parent",
  "profile.dependents.relationship.other": "Other",
  "profile.dependents.relationships.spouse": "Spouse",
  "profile.dependents.relationships.child": "Child",
  "profile.dependents.relationships.parent": "Parent",
  "profile.dependents.relationships.sibling": "Sibling",
  "profile.dependents.relationships.other": "Other",
  "profile.dependents.gender.male": "Male",
  "profile.dependents.gender.female": "Female",
  "profile.dependents.gender.other": "Other",
  "profile.dependents.genders.male": "Male",
  "profile.dependents.genders.female": "Female",
  "profile.dependents.genders.other": "Other",
  "profile.dependents.empty.title": "No dependents yet",
  "profile.dependents.empty.description":
    "Add family members covered under your account to get started.",
  "profile.dependents.empty.add": "Add the first dependent",
  "profile.dependents.toast.added": "Dependent added",
  "profile.dependents.toast.updated": "Dependent updated",
  "profile.dependents.toast.removed": "Dependent removed",
  "profile.dependents.toast.error": "Something went wrong",
  "profile.dependents.editDependents": "Edit dependents",
  "member.action.dependents.label": "Manage dependents",
  "member.action.dependents.desc":
    "Add or remove family members on your account",
  "member.action.dependents.description":
    "Add or remove family members on your account",
  "profile.dependents.loading": "Loading...",
  "profile.dependents.submitting": "Saving...",
  "profile.dependents.removing": "Removing...",
  "profile.dependents.error.nameRequired": "Name is required",
  "profile.dependents.error.relationshipRequired": "Relationship is required",
  "profile.dependents.error.genderRequired": "Gender is required",
  "profile.dependents.error.phoneFormat":
    "Enter a valid phone number (e.g. 0712345678 or +254712345678)",
  "profile.dependents.error.nationalIdFormat":
    "National ID must be a numeric string of 6 to 10 digits",
  "profile.dependents.error.birthDateFuture":
    "Date of birth cannot be in the future",
  "profile.dependents.error.duplicateName":
    "A dependent with this name already exists",
  "hr.tab.bulk": "Bulk Register",
  "hr.bulk.title": "Bulk doctor registration",
  "hr.bulk.description":
    "Paste one row per doctor (name, registration number, SHA PUID, branch, specialization) and register them all against a hospital in one step.",
  "hr.bulk.hospitalLabel": "Hospital",
  "hr.bulk.hospitalPlaceholder": "Select a hospital",
  "hr.bulk.noHospitals":
    "No hospitals registered yet. Register a hospital first.",
  "hr.bulk.addRow": "Add row",
  "hr.bulk.removeRow": "Remove",
  "hr.bulk.registerAll": "Register all",
  "hr.bulk.registering": "Registering...",
  "hr.bulk.col.name": "Name",
  "hr.bulk.col.regNumber": "Reg. number",
  "hr.bulk.col.puid": "SHA PUID",
  "hr.bulk.col.branch": "Branch",
  "hr.bulk.col.specialization": "Specialization",
  "hr.bulk.col.status": "Status",
  "hr.bulk.placeholder.name": "Dr. Jane Doe",
  "hr.bulk.placeholder.regNumber": "KMP-000123",
  "hr.bulk.placeholder.puid": "PUID-ABC-001",
  "hr.bulk.placeholder.branch": "Westlands",
  "hr.bulk.placeholder.specialization": "Cardiology",
  "hr.bulk.error.nameRequired": "Name is required",
  "hr.bulk.error.regNumberRequired": "Registration number is required",
  "hr.bulk.error.puidRequired": "SHA PUID is required",
  "hr.bulk.error.branchRequired": "Branch is required",
  "hr.bulk.error.specializationRequired": "Specialization is required",
  "hr.bulk.summary.registered": "Registered",
  "hr.bulk.summary.failed": "Failed",
  "hr.bulk.summary.total": "Total",
  "hr.bulk.summary.title": "Registration summary",
  "hr.bulk.summary.empty":
    "Register doctors to see a summary of successes and failures here.",
  "hr.bulk.rowSuccess": "Registered (ID #{{id}})",
  "hr.bulk.rowFailure": "Failed: {{error}}",
  "hr.bulk.toast.success": "All doctors registered successfully",
  "hr.bulk.toast.partial":
    "{{registered}} of {{total}} doctors registered ({{failed}} failed)",
  "hr.bulk.toast.failure": "Bulk registration failed",
  "hr.bulk.noRows": "Add at least one doctor row to register.",
  "hr.bulk.selectHospitalFirst": "Please select a hospital first.",
  "hr.bulk.invalidRows":
    "Please complete all required fields on every row before registering.",
  "compliance.claims.create.title": "Create SHA Claim",
  "compliance.claims.create.subtitle":
    "Compose a FHIR R4 claim bundle for a patient encounter. Capture the SHA-assigned unique identifiers for the billing provider, ICD-11 diagnoses, and intervention-coded line items.",
  "compliance.claims.create.section.patient": "Patient",
  "compliance.claims.create.section.provider": "Billing provider",
  "compliance.claims.create.section.diagnosis": "Diagnosis (ICD-11)",
  "compliance.claims.create.section.lineItems": "Line items",
  "compliance.claims.create.section.period": "Billable period",
  "compliance.claims.create.section.review": "Review & submit",
  "compliance.claims.create.patient.searchLabel": "Search patient",
  "compliance.claims.create.patient.searchPlaceholder":
    "Name or member number (e.g. KMP-000123)",
  "compliance.claims.create.patient.searchButton": "Search",
  "compliance.claims.create.patient.searching": "Searching…",
  "compliance.claims.create.patient.notFound":
    "No patient found for that identifier.",
  "compliance.claims.create.patient.memberNumber": "Member number",
  "compliance.claims.create.patient.fullName": "Full name",
  "compliance.claims.create.patient.scheme": "Scheme",
  "compliance.claims.create.patient.status": "Status",
  "compliance.claims.create.patient.error":
    "Patient lookup failed. Please retry.",
  "compliance.claims.create.provider.type": "Provider type",
  "compliance.claims.create.provider.type.hospitalDoctor": "Hospital / Doctor",
  "compliance.claims.create.provider.type.pharmacy": "Pharmacy",
  "compliance.claims.create.provider.select": "Billing provider",
  "compliance.claims.create.provider.placeholder": "Select a provider",
  "compliance.claims.create.provider.shaId": "SHA identifier",
  "compliance.claims.create.provider.noSelection":
    "Select a provider to view its SHA-assigned identifier.",
  "compliance.claims.create.diagnosis.searchLabel": "Search ICD-11",
  "compliance.claims.create.diagnosis.searchPlaceholder":
    "Code or term (e.g. CA40.0, malaria)",
  "compliance.claims.create.diagnosis.empty":
    "Search for an ICD-11 code to add a diagnosis.",
  "compliance.claims.create.diagnosis.added": "Add",
  "compliance.claims.create.diagnosis.remove": "Remove",
  "compliance.claims.create.lineItems.code": "Intervention code",
  "compliance.claims.create.lineItems.tariff": "Tariff (KES)",
  "compliance.claims.create.lineItems.servicedStart": "Serviced from",
  "compliance.claims.create.lineItems.servicedEnd": "Serviced to",
  "compliance.claims.create.lineItems.add": "Add line item",
  "compliance.claims.create.lineItems.remove": "Remove",
  "compliance.claimDetail.adjudication.title": "Adjudication breakdown",
  "compliance.claimDetail.adjudication.subtitle":
    "SHA-approved amount, patient copay, and the funding gap for this claim.",
  "compliance.claimDetail.adjudication.totalBilled": "Total billed",
  "compliance.claimDetail.adjudication.shaApproved": "SHA approved",
  "compliance.claimDetail.adjudication.patientCopay": "Patient copay",
  "compliance.claimDetail.adjudication.fundingGap": "Funding gap",
  "compliance.claimDetail.adjudication.status": "Adjudication status",
  "compliance.claimDetail.adjudication.status.fullApproval": "Full approval",
  "compliance.claimDetail.adjudication.status.partialApproval":
    "Partial approval",
  "compliance.claimDetail.adjudication.status.rejection": "Rejection",
  "compliance.claimDetail.adjudication.notAdjudicated":
    "This claim has not been adjudicated yet.",
  "compliance.claimDetail.adjudication.loading":
    "Loading adjudication breakdown…",
  "compliance.claimDetail.gap.banner.partialTitle":
    "Partial approval — funding gap detected",
  "compliance.claimDetail.gap.banner.partialBody":
    "SHA approved {{approved}} of {{billed}}. A gap of {{gap}} remains for the patient. A gap-funding campaign can cover the difference.",
  "compliance.claimDetail.gap.banner.fullTitle":
    "Full approval — no funding gap",
  "compliance.claimDetail.gap.banner.fullBody":
    "SHA approved the full billed amount. No gap funding is required.",
  "compliance.claimDetail.gap.banner.rejectionTitle":
    "Claim rejected — gap funding unavailable",
  "compliance.claimDetail.gap.banner.rejectionBody":
    "SHA rejected this claim. Resolve the rejection reasons before requesting gap funding.",
  "compliance.claimDetail.gap.banner.rejectionCodes": "Rejection codes",
  "compliance.claimDetail.gap.banner.rejectionReasons": "Rejection reasons",
  "compliance.claimDetail.gap.campaign.label": "Gap-funding campaign",
  "compliance.claimDetail.gap.campaign.viewLink": "View campaign",
  "compliance.claimDetail.gap.campaign.none":
    "No gap-funding campaign has been created yet.",
  "compliance.claimDetail.gap.requestManualButton": "Request Gap Funding",
  "compliance.claimDetail.gap.requestManualPending": "Requesting…",
  "compliance.claimDetail.gap.notifyBillingButton": "Notify Billing",
  "compliance.claimDetail.gap.notifyBillingPending": "Notifying…",
  "compliance.claimDetail.gap.toast.triggerSuccess":
    "Gap funding auto-triggered for {{ref}}.",
  "compliance.claimDetail.gap.toast.triggerError":
    "Could not auto-trigger gap funding: {{error}}",
  "compliance.claimDetail.gap.toast.manualSuccess":
    "Gap funding requested for {{ref}}.",
  "compliance.claimDetail.gap.toast.manualError":
    "Could not request gap funding: {{error}}",
  "compliance.claimDetail.gap.toast.notifyBillingSuccess":
    "Billing team notified about the funding gap for {{ref}}.",
  "compliance.claimDetail.gap.toast.notifyBillingError":
    "Could not notify billing team: {{error}}",
  "compliance.claims.create.lineItems.empty":
    "Add at least one intervention-coded line item.",
  "compliance.claims.create.lineItems.placeholder":
    "Select an intervention code",
  "compliance.claims.create.period.billableStart": "Billable from",
  "compliance.claims.create.period.billableEnd": "Billable to",
  "compliance.claims.create.period.hint":
    "The billable period covers the whole encounter; servicedPeriod is per line item.",
  "compliance.claims.create.review.total": "Total claimed",
  "compliance.claims.create.review.totalLabel": "Total claimed (KES)",
  "compliance.claims.create.review.type": "Claim type",
  "compliance.claims.create.review.type.preauth": "Preauthorization",
  "compliance.claims.create.review.type.claim": "Institutional / professional",
  "compliance.claims.create.submit": "Create claim",
  "compliance.claims.create.submitting": "Creating…",
  "compliance.claims.create.cancel": "Cancel",
  "compliance.claims.create.success": "Claim {{ref}} created",
  "compliance.claims.create.error": "Could not create the claim. Please retry.",
  "compliance.claims.create.error.patientRequired": "Select a patient first.",
  "compliance.claims.create.error.providerRequired":
    "Select a billing provider first.",
  "compliance.claims.create.error.diagnosisRequired":
    "Add at least one ICD-11 diagnosis.",
  "compliance.claims.create.error.lineItemRequired":
    "Add at least one intervention line item.",
  "compliance.claims.create.error.periodRequired":
    "Set both billable-period dates.",
  "compliance.claims.create.error.totalInvalid":
    "Total claimed must be greater than zero.",
  "provider.doctor.shaPuid.label": "SHA Provider Unique Identifier (PUID)",
  "provider.doctor.shaPuid.helper":
    "The unique identifier assigned to you by the Social Health Authority (SHA). It is required on every claim submitted to the DHI claims engine.",
  "provider.doctor.shaPuid.notSet": "Not yet set",
  "provider.doctor.shaPuid.notSetHelper":
    "Your SHA PUID will appear here once it is captured during registration. Claims cannot be submitted until it is set.",
  "provider.doctor.shaPuid.loading": "Loading your SHA PUID…",
  "provider.hospital.shaFid.label": "SHA Facility Identifier (FID)",
  "provider.hospital.shaFid.helper":
    "The unique facility identifier assigned to this hospital by the Social Health Authority (SHA). It is required on every claim submitted to the DHI claims engine.",
  "provider.hospital.shaFid.notSet": "Not yet set",
  "provider.hospital.shaFid.notSetHelper":
    "The hospital's SHA FID will appear here once it is captured during registration. Claims cannot be submitted until it is set.",
  "hospital.preauth.section.title": "SHA Pre-authorization",
  "hospital.preauth.section.subtitle":
    "Verify the patient's SHA eligibility, then submit a pre-authorization request and track its approval.",
  "hospital.preauth.eligibility.verified": "Eligibility verified",
  "hospital.preauth.eligibility.inactive": "Eligibility inactive",
  "hospital.preauth.eligibility.pending": "Eligibility pending",
  "hospital.preauth.eligibility.expired": "Eligibility expired",
  "hospital.preauth.eligibility.unknown": "Eligibility unknown",
  "hospital.preauth.eligibility.lastVerified": "Last verified {{when}}",
  "hospital.preauth.eligibility.lastVerifiedNever": "Not verified yet",
  "hospital.preauth.eligibility.reverify": "Re-verify now",
  "hospital.preauth.eligibility.reverifySuccess":
    "Eligibility re-verified successfully.",
  "hospital.preauth.eligibility.reverifyError":
    "Could not re-verify eligibility. Please try again.",
  "hospital.preauth.eligibility.required":
    "Verify eligibility before submitting a pre-authorization request.",
  "hospital.preauth.submit.button": "Submit Pre-auth",
  "hospital.preauth.submit.success": "Pre-authorization request submitted.",
  "hospital.preauth.submit.error":
    "Could not submit the pre-authorization request. Please try again.",
  "hospital.preauth.status.pending": "Pending",
  "hospital.preauth.status.approved": "Approved",
  "hospital.preauth.status.rejected": "Rejected",
  "hospital.preauth.status.draft": "Draft",
  "hospital.preauth.status.submitted": "Submitted",
  "hospital.preauth.status.accepted": "Accepted",
  "hospital.preauth.status.paid": "Paid",
  "hospital.preauth.status.partial": "Partially paid",
  "hospital.preauth.refresh.button": "Refresh status",
  "hospital.preauth.refresh.success": "Claim status refreshed.",
  "hospital.preauth.refresh.error":
    "Could not refresh the claim status. Please try again.",
  "hospital.preauth.claimRef.label": "Claim reference",
  "hospital.preauth.noClaim":
    "No pre-authorization request has been submitted yet.",
  "hospital.preauth.submitting": "Submitting…",
  "hospital.preauth.refreshing": "Refreshing…",
  "provider.pharmacy.shaPharmacyId.label": "SHA Pharmacy Identifier",
  "provider.pharmacy.shaPharmacyId.helper":
    "The unique pharmacy identifier assigned by the Social Health Authority (SHA). It is required on every claim submitted to the DHI claims engine when billing for dispensed medication.",
  "provider.pharmacy.shaPharmacyId.notSet": "Not yet set",
  "provider.pharmacy.shaPharmacyId.notSetHelper":
    "The SHA Pharmacy Identifier will appear here once it is captured during registration. Claims cannot be submitted until it is set.",
  "facility.onboarding.dashboard.title": "My Facilities",
  "facility.onboarding.dashboard.subtitle":
    "Manage your onboarded facilities and connection status",
  "facility.onboarding.dashboard.empty.title": "No facilities yet",
  "facility.onboarding.dashboard.empty.cta": "Onboard your first facility",
  "facility.onboarding.dashboard.card.name": "Facility",
  "facility.onboarding.dashboard.card.mfl": "MFL Code",
  "facility.onboarding.dashboard.card.level": "Level",
  "facility.onboarding.dashboard.card.adapter": "Adapter",
  "facility.onboarding.dashboard.card.status": "Status",
  "facility.onboarding.dashboard.card.view": "View Details",
  "facility.onboarding.dashboard.card.test": "Test Connection",
  "facility.onboarding.dashboard.card.region": "Region",
  "facility.onboarding.dashboard.card.empanelment": "Empanelment Status",
  "facility.onboarding.wizard.title": "Onboard a Facility",
  "facility.onboarding.wizard.step.identification":
    "Step 1: Facility Identification",
  "facility.onboarding.wizard.step.endpoints": "Step 2: Integration Endpoints",
  "facility.onboarding.wizard.step.handshake": "Step 3: Auto-Ping & Handshake",
  "facility.onboarding.wizard.mfl.label": "MFL / FID Code",
  "facility.onboarding.wizard.mfl.placeholder":
    "Enter the Master Facility List code",
  "facility.onboarding.wizard.mfl.lookup": "Look Up Facility",
  "facility.onboarding.wizard.mfl.looking": "Looking up...",
  "facility.onboarding.wizard.mfl.found.name": "Facility Name",
  "facility.onboarding.wizard.mfl.found.level": "Facility Level",
  "facility.onboarding.wizard.mfl.found.address": "Address",
  "facility.onboarding.wizard.mfl.notFound":
    "Facility not found in the Kenya HIE Registry",
  "facility.onboarding.wizard.endpoints.webhook.label": "Outgoing Webhook URL",
  "facility.onboarding.wizard.endpoints.webhook.placeholder":
    "https://hmis.hospital.co.ke/api/v1/fhir-listener",
  "facility.onboarding.wizard.endpoints.hmisBaseUrl.label":
    "HMIS API Base Endpoint",
  "facility.onboarding.wizard.endpoints.hmisBaseUrl.placeholder":
    "https://hmis.hospital.co.ke/api/v1",
  "facility.onboarding.wizard.endpoints.hmisApiKey.label":
    "HMIS API Bearer Token",
  "facility.onboarding.wizard.endpoints.hmisApiKey.placeholder":
    "Enter the API bearer token",
  "facility.onboarding.wizard.endpoints.adapterMode.label": "Adapter Mode",
  "facility.onboarding.wizard.endpoints.adapterMode.directFhir":
    "Direct FHIR R4 API",
  "facility.onboarding.wizard.endpoints.adapterMode.directFhir.desc":
    "For digital hospitals with OpenMRS, KeHMIS, or custom HMIS",
  "facility.onboarding.wizard.endpoints.adapterMode.portalMode": "Portal Mode",
  "facility.onboarding.wizard.endpoints.adapterMode.portalMode.desc":
    "For semi-digitized clinics without an API endpoint; orders and referrals land on a web dashboard",
  "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector":
    "Pre-built Connectors",
  "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector.desc":
    "Drop-down presets for popular local EMRs",
  "facility.onboarding.wizard.endpoints.connectorPreset.label":
    "Software Provider",
  "facility.onboarding.wizard.endpoints.connectorPreset.openmrs": "OpenMRS",
  "facility.onboarding.wizard.endpoints.connectorPreset.kehmis": "KeHMIS",
  "facility.onboarding.wizard.endpoints.connectorPreset.smartApplications":
    "Smart Applications",
  "facility.onboarding.wizard.endpoints.connectorPreset.custom": "Custom",
  "facility.onboarding.wizard.handshake.connect": "Connect Facility",
  "facility.onboarding.wizard.handshake.connecting": "Running handshake...",
  "facility.onboarding.wizard.handshake.success":
    "Connected to Phelp Health Interoperability Hub",
  "facility.onboarding.wizard.handshake.failure": "Connection failed",
  "facility.onboarding.wizard.handshake.httpsInvalid":
    "Endpoint must use HTTPS",
  "facility.onboarding.wizard.handshake.sslInvalid":
    "SSL certificate validation failed",
  "facility.onboarding.wizard.handshake.responseTime": "Response time",
  "facility.onboarding.wizard.handshake.httpStatus": "HTTP status",
  "facility.onboarding.wizard.security.badge": "SSL-Validated HTTPS Connection",
  "facility.onboarding.wizard.back": "Back",
  "facility.onboarding.wizard.next": "Next",
  "facility.onboarding.wizard.prev": "Previous",
  "facility.onboarding.detail.title": "Facility Details",
  "facility.onboarding.detail.endpoints": "Integration Endpoints",
  "facility.onboarding.detail.endpoints.webhook": "Webhook URL",
  "facility.onboarding.detail.endpoints.hmisBaseUrl": "HMIS API Base URL",
  "facility.onboarding.detail.endpoints.hmisApiKey": "HMIS API Key",
  "facility.onboarding.detail.endpoints.adapterMode": "Adapter Mode",
  "facility.onboarding.detail.endpoints.connectorPreset": "Connector Preset",
  "facility.onboarding.detail.lastHandshake": "Last Handshake",
  "facility.onboarding.detail.status": "Connection Status",
  "facility.onboarding.detail.edit": "Edit Endpoints",
  "facility.onboarding.detail.test": "Test Connection",
  "facility.onboarding.detail.save": "Save Changes",
  "facility.onboarding.detail.testing": "Testing connection...",
  "facility.onboarding.detail.notFound": "Facility not found",
  "facility.onboarding.status.connected": "Connected",
  "facility.onboarding.status.disconnected": "Disconnected",
  "facility.onboarding.status.unverified": "Unverified",
  "facility.onboarding.wizard.subtitle":
    "Set up your facility integration in 3 steps",
  "facility.onboarding.wizard.mfl_code": "MFL / FID Code",
  "facility.onboarding.wizard.mfl_placeholder":
    "Enter the Master Facility List code",
  "facility.onboarding.wizard.lookup": "Look Up Facility",
  "facility.onboarding.wizard.environment": "Environment",
  "facility.onboarding.wizard.webhook_url": "Outgoing Webhook URL",
  "facility.onboarding.wizard.hmis_api_base": "HMIS API Base Endpoint",
  "facility.onboarding.wizard.hmis_api_key": "HMIS API Bearer Token",
  "facility.onboarding.wizard.adapter_mode": "Adapter Mode",
  "facility.onboarding.wizard.adapter.direct_fhir": "Direct FHIR R4 API",
  "facility.onboarding.wizard.adapter.portal_mode": "Portal Mode",
  "facility.onboarding.wizard.adapter.prebuilt_connector":
    "Pre-built Connectors",
  "facility.onboarding.wizard.connector_preset": "Software Provider",
  "facility.onboarding.wizard.connect_facility": "Connect Facility",
  "facility.onboarding.wizard.status_connected":
    "Connected to Phelp Health Interoperability Hub",
  "facility.onboarding.wizard.status_failed": "Connection failed",
  "facility.onboarding.wizard.ssl_badge": "SSL-Validated HTTPS Connection",
  "facility.onboarding.wizard.summary": "Summary",
  "facility.onboarding.wizard.success_message":
    "Facility onboarded successfully",
  "facility.onboarding.wizard.error_message": "Failed to onboard facility",
  "facility.onboarding.wizard.step.identification_help":
    "Enter your facility MFL/FID code to look up official details",
  "facility.onboarding.wizard.step.endpoints_help":
    "Enter your integration endpoints and credentials",
  "facility.onboarding.wizard.step.handshake_help":
    "Verify your connection with an automated handshake",
  "facility.onboarding.wizard.field.facility": "Facility",
  "facility.onboarding.wizard.field.region": "Region",
  "facility.onboarding.wizard.field.keph_level": "KEPH Level",
  "facility.onboarding.wizard.field.verified_at": "Verified At",
  "facility.onboarding.wizard.field.response_time": "Response time",
  "facility.onboarding.detail.mfl_code_label": "MFL Code",
  "facility.onboarding.detail.endpoints_title": "Integration Endpoints",
  "facility.onboarding.detail.webhook_url_label": "Webhook URL",
  "facility.onboarding.detail.hmis_api_base_url_label": "HMIS API Base URL",
  "facility.onboarding.detail.hmis_api_key_label": "HMIS API Key",
  "facility.onboarding.detail.adapter_mode_label": "Adapter Mode",
  "facility.onboarding.detail.adapter_mode.direct_fhir": "Direct FHIR R4 API",
  "facility.onboarding.detail.adapter_mode.portal_mode": "Portal Mode",
  "facility.onboarding.detail.adapter_mode.prebuilt_connector":
    "Pre-built Connectors",
  "facility.onboarding.detail.connector_preset_label": "Connector Preset",
  "facility.onboarding.detail.connector_preset.openmrs": "OpenMRS",
  "facility.onboarding.detail.connector_preset.kehmis": "KeHMIS",
  "facility.onboarding.detail.connector_preset.smart_applications":
    "Smart Applications",
  "facility.onboarding.detail.connector_preset.custom": "Custom",
  "facility.onboarding.detail.handshake_title": "Last Handshake Result",
  "facility.onboarding.detail.test_connection_button": "Test Connection",
  "facility.onboarding.detail.ssl_validated": "SSL Validated",
  "facility.onboarding.detail.last_handshake_label": "Last Handshake",
  "facility.onboarding.detail.http_status_label": "HTTP Status",
  "facility.onboarding.detail.response_time_label": "Response Time",
  "facility.onboarding.detail.reason_label": "Reason",
  "facility.onboarding.detail.edit_title": "Edit Endpoints",
  "facility.onboarding.detail.edit_button": "Edit Endpoints",
  "facility.onboarding.detail.cancel_button": "Cancel",
  "facility.onboarding.detail.save_button": "Save Changes",
  "facility.onboarding.detail.saving": "Saving...",
  "facility.onboarding.detail.save_success": "Endpoints updated successfully",
  "facility.onboarding.detail.save_error": "Failed to update endpoints",
  "facility.onboarding.detail.test_error": "Connection test failed",
  "facility.onboarding.detail.api_key_placeholder": "Enter new API key",
  "facility.onboarding.detail.api_key_hint": "Leave blank to keep current key",
  "role.switch.facility": "Facility Portal",
  "role.switch.emergency": "Emergency Scanner",
  "emergency.scan.title": "Emergency Patient Scanner",
  "emergency.scan.capture": "Capture Patient Photo",
  "emergency.scan.matching": "Matching face...",
  "emergency.scan.confidence": "Match confidence",
  "emergency.scan.noMatch":
    "No matching patient found. Please register the patient to continue.",
  "emergency.scan.fastTrack": "Fast-track patient to emergency care",
  "emergency.criticalFile.fullName": "Full Name",
  "emergency.criticalFile.crId": "Critical Record ID",
  "emergency.criticalFile.emergencyContacts": "Emergency Contacts",
  "emergency.criticalFile.bloodType": "Blood Type",
  "emergency.criticalFile.allergies": "Allergies",
  "emergency.criticalFile.chronicConditions": "Chronic Conditions",
  "emergency.criticalFile.preAuthorizations": "Pre-Authorized Treatments",
  "emergency.criticalFile.nextOfKin": "Next of Kin",
  "photo.upload.capture": "Capture Photo",
  "photo.upload.file": "Upload Photo",
  "photo.upload.progress": "Uploading photo...",
  "photo.upload.retake": "Retake Photo",
  "photo.upload.success": "Photo uploaded successfully",
  "biometric.verify": "Verify Identity",
  "biometric.verify_subtitle": "Camera-based facial identity confirmation",
  "biometric.patient_id": "Patient ID",
  "biometric.practitioner_id": "Practitioner PUID",
  "biometric.facility_mfl": "Facility MFL Code",
  "biometric.capture_label": "Capture facial image",
  "biometric.captured_image_alt": "Captured facial preview",
  "biometric.captured_ready": "Image captured and ready for verification.",
  "biometric.verifying": "Verifying...",
  "biometric.result_title": "Verification result",
  "biometric.result_idle_hint":
    "Capture an image and submit to verify the patient's identity.",
  "biometric.pending": "Verifying identity...",
  "biometric.pending_hint":
    "Matching facial biometrics against patient record.",
  "biometric.confirmed": "Identity confirmed via facial recognition",
  "biometric.confirmed_hint":
    "The patient's identity has been confirmed. You may proceed with the authorized action.",
  "biometric.failed": "Facial recognition failed to confirm identity",
  "biometric.failed_hint":
    "The captured image did not match the patient record. Please retry with a clearer image.",
  "biometric.confidence": "Biometric confidence",
  "biometric.retry": "Retry",
  "audit.facialLookup": "Facial lookup performed for patient identification",
  "audit.biometricConfirm": "Biometric identity confirmation recorded",
  "compliance.shaConfig.title": "SHA Configuration",
  "compliance.shaConfig.environment": "Environment",
  "compliance.shaConfig.sandbox": "Sandbox",
  "compliance.shaConfig.production": "Production",
  "compliance.shaConfig.baseSettings": "Base Settings",
  "compliance.shaConfig.baseUrl": "Base URL",
  "compliance.shaConfig.apiKey": "API Key",
  "compliance.shaConfig.secretKey": "Secret Key",
  "compliance.shaConfig.grantType": "Grant Type",
  "compliance.shaConfig.clientId": "Client ID",
  "compliance.shaConfig.authEndpoint": "OAuth Auth Endpoint",
  "compliance.shaConfig.tokenRefreshInterval":
    "Token Refresh Interval (seconds)",
  "compliance.shaConfig.oauthScope": "OAuth Scope",
  "compliance.shaConfig.endpoints": "Endpoint URLs",
  "compliance.shaConfig.eligibilityEndpoint": "Eligibility Endpoint",
  "compliance.shaConfig.facilityEndpoint": "Facility Endpoint",
  "compliance.shaConfig.benefitPackageEndpoint": "Benefit Package Endpoint",
  "compliance.shaConfig.preAuthEndpoint": "Pre-Authorization Endpoint",
  "compliance.shaConfig.claimSubmissionEndpoint": "Claim Submission Endpoint",
  "compliance.shaConfig.claimStatusEndpoint": "Claim Status Endpoint",
  "compliance.shaConfig.drugFormularyEndpoint": "Drug Formulary Endpoint",
  "compliance.shaConfig.testConnection": "Test Connection",
  "compliance.shaConfig.connectionStatus": "Connection Status",
  "compliance.shaConfig.connected": "Connected",
  "compliance.shaConfig.invalidCredentials": "Invalid credentials",
  "compliance.shaConfig.endpointUnreachable": "Endpoint unreachable",
  "compliance.shaConfig.validationMode": "Validation Mode",
  "compliance.shaConfig.runValidation": "Run Validation",
  "compliance.shaConfig.eligibilityTtl": "Eligibility Cache TTL (hours)",
  "compliance.shaConfig.dataMapping": "Data Mapping",
  "compliance.shaConfig.hieConfigLink": "Open HIE Configuration",
  "compliance.shaConfig.dhaConfigLink": "Open DHA/AfyaLink Configuration",
  "compliance.shaConfig.save": "Save Configuration",
  "compliance.shaConfig.saved": "Configuration saved",
  "profile.eligibility.title": "SHA Eligibility",
  "profile.eligibility.subtitle":
    "Your Social Health Authority coverage status, verified against the SHA registry.",
  "profile.eligibility.shaNumber": "SHA Registration Number",
  "profile.eligibility.shaNumberPlaceholder": "e.g. SHA-2024-00123",
  "profile.eligibility.shaNumberHelper":
    "Your SHA member number from your registration confirmation.",
  "profile.eligibility.status.verified": "Verified — Active Cover",
  "profile.eligibility.status.inactive": "Inactive",
  "profile.eligibility.status.pending": "Pending Verification",
  "profile.eligibility.status.expired": "Expired",
  "profile.eligibility.status.unknown": "Not Verified",
  "profile.eligibility.lastVerified": "Last verified {{when}}",
  "profile.eligibility.lastVerifiedNever": "Not yet verified",
  "profile.eligibility.reverify": "Re-verify now",
  "profile.eligibility.reverifying": "Verifying…",
  "profile.eligibility.reverifySuccess": "Eligibility re-verified against SHA",
  "profile.eligibility.reverifyError":
    "Could not re-verify eligibility. Please try again.",
  "profile.eligibility.noShaNumber":
    "Add your SHA Registration Number to verify eligibility.",
  "profile.eligibility.coverLimit": "Cover limit",
  "profile.eligibility.coverRemaining": "Remaining cover",
  "profile.eligibility.benefitPeriodEnd": "Benefit period ends",
  "developer.suite.title": "Developer Suite",
  "developer.suite.views.member": "Member Dashboard",
  "developer.suite.views.hospital": "Hospital View",
  "developer.suite.views.doctor": "Doctor View",
  "developer.suite.views.ambulance": "Ambulance Dispatch",
  "developer.suite.views.healthAgent": "Health Agent View",
  "developer.suite.views.crowdfund": "Crowdfunding View",
  "developer.suite.layout.2panes": "2 Panes",
  "developer.suite.layout.3panes": "3 Panes",
  "developer.suite.layout.4panes": "4 Panes",
  "developer.suite.pane.remove": "Remove Pane",
  "developer.suite.pane.replace": "Replace Pane",
  "developer.drawer.title": "Developer Drawer",
  "developer.drawer.category.bug": "Bug",
  "developer.drawer.category.flow": "User Flow",
  "developer.drawer.category.enhancement": "Enhancement",
  "developer.drawer.category.integration": "Integration",
  "developer.drawer.affectedView": "Affected view",
  "developer.drawer.description": "Description",
  "developer.drawer.pushToCaffeine": "Push to Caffeine AI",
  "developer.drawer.history": "History",
  "developer.feedback.improve": "Improve This Page",
  "developer.feedback.report": "Report an Issue",
  "developer.feedback.category": "Category",
  "developer.feedback.category.uiUx": "UI / UX",
  "developer.feedback.category.logicBug": "Logic Bug",
  "developer.feedback.category.shaClaim": "SHA Claim",
  "developer.feedback.category.speed": "Performance",
  "developer.feedback.category.other": "Other",
  "developer.feedback.description": "Describe what happened",
  "developer.feedback.workflow": "Workflow",
  "developer.feedback.pageUrl": "Page URL",
  "developer.feedback.screenshot": "Attach screenshot",
  "developer.feedback.submit": "Submit Feedback",
  "developer.feedback.myFeedback": "My Feedback",
  "developer.hub.title": "Developer Hub",
  "developer.hub.filters": "Filters",
  "developer.hub.approve": "Approve & Send to Caffeine AI",
  "developer.hub.dismiss": "Dismiss",
  "developer.hub.status.pending": "Pending",
  "developer.hub.status.reviewed": "Reviewed",
  "developer.hub.status.approved": "Approved",
  "developer.hub.status.dismissed": "Dismissed",
  "developer.addFeature.title": "Add Feature",
  "developer.addFeature.compile": "Compile Prompt",
  "developer.addFeature.copy": "Copy Prompt",
  "developer.addFeature.drafts": "Drafts",
  "developer.integrations.title": "Integrations",
  "developer.integrations.sha": "SHA e-Claims",
  "developer.integrations.ai": "AI Provider",
  "developer.integrations.hie": "Health Information Exchange",
  "developer.integrations.dha": "DHA Registry",
  "developer.integrations.mpesa": "M-Pesa Daraja",
  "developer.integrations.configured": "Configured",
  "developer.integrations.notConfigured": "Not Configured",
  "developer.integrations.configure": "Configure",
  "developer.suite.aiStatus.title": "AI Provider Status",
  "developer.suite.aiStatus.configured": "Configured",
  "developer.suite.aiStatus.notConfigured": "Not Configured",
  "developer.suite.aiStatus.notConfiguredHint":
    "Set the OpenAI API key in the Integrations tab (AI Provider) to enable Dr. Love triage responses.",
  "developer.suite.superAdmin": "SUPER ADMIN",
  "developer.suite.developerNotes": "Developer Notes",
  "developer.suite.improvementHub": "Improvement Hub",
  "developer.suite.viewContext": "View Context",
  "developer.suite.viewContextPlaceholder": "Select Role...",
  "developer.suite.tab.workspace": "Workspace",
  "developer.suite.tab.addFeature": "Add Feature",
  "developer.suite.tab.integrations": "Integrations",
  "developer.suite.tab.cache": "Cache",
  "developer.suite.tab.dataVault": "Data Vault",
  "developer.toast.copied": "Prompt copied to clipboard",
  "greeting.welcomeBack": "Welcome back",
  "greeting.welcomeBackName": "Welcome back, {name}",
  "greeting.staff": "Staff",
  "nav.resources": "Resource Center",
  "seo.category.hospitalEmergency": "Hospital & Emergency",
  "seo.category.shaFunding": "SHA & Healthcare Funding",
  "seo.category.telemedicineTriage": "Telemedicine & Triage",
  "seo.category.pharmacyDiagnostics": "Pharmacy & Diagnostics",
  "seo.category.patientGuide": "Patient Guide",
  "seo.breadcrumb.home": "Home",
  "seo.breadcrumb.resources": "Resources",
  "seo.breadcrumb.hospitals": "Hospitals",
  "seo.faq.title": "Frequently Asked Questions",
  "seo.directory.hospitalsIn": "Hospitals in {region}",
  "seo.directory.ambulanceIn": "Ambulance Services in {region}",
  "seo.resource.hero.title": "Phelp Health Resource Center",
  "seo.resource.hero.subtitle":
    "Patient guides, health FAQs, and trusted information for Kenyan families across Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, and the Coast Region.",
  "seo.resource.hero.accent": "Trusted health knowledge for Kenya",
  "seo.resource.search.placeholder":
    "Search patient guides and health topics...",
  "seo.resource.search.aria": "Search resource center articles",
  "seo.resource.categories.title": "Browse by Category",
  "seo.resource.categories.subtitle":
    "Explore curated health guides organized by topic.",
  "seo.resource.guides.title": "Recent Patient Guides",
  "seo.resource.guides.subtitle":
    "Fresh, reviewed health articles to help you make informed decisions.",
  "seo.resource.guides.viewAll": "View all guides",
  "seo.resource.guides.readMore": "Read guide",
  "seo.resource.guides.empty":
    "No guides match your search. Try a different keyword.",
  "seo.resource.faq.subtitle":
    "Quick answers to the questions Kenyan patients ask most.",
  "seo.resource.meta.description":
    "Browse Phelp Health's Resource Center for patient guides, health FAQs, and trusted medical information covering hospitals, ambulance services, SHA coverage, telemedicine, and pharmacies across Kenya.",
  "seo.resource.meta.keywords":
    "Kenya health guides, patient resources, SHA coverage Kenya, ambulance Nairobi, hospital Mombasa, telemedicine Kisumu, pharmacy Nakuru, health FAQs Kenya, Coast Region hospitals",
  "seo.resource.geo.placename": "Kenya",
  "nav.account": "Account",
  "dispatch.status.title": "Your Ambulance",
  "dispatch.status.subtitle":
    "Live dispatch status · updates every few seconds",
  "dispatch.status.estimatedArrival": "Estimated arrival",
  "dispatch.status.minutesShort": "min",
  "dispatch.status.assignedAmbulance": "Assigned Ambulance",
  "dispatch.status.unitId": "Unit ID",
  "dispatch.status.driver": "Driver",
  "dispatch.status.plate": "Plate",
  "dispatch.status.attendant": "Attendant",
  "dispatch.status.callCrew": "Call crew:",
  "dispatch.status.callCrewUnit": "Unit",
  "dispatch.status.route": "Route",
  "dispatch.status.pickup": "Pickup",
  "dispatch.status.destination": "Destination",
  "dispatch.status.nearestFacility": "Nearest facility",
  "dispatch.status.hospitalId": "Hospital #{id}",
  "dispatch.status.timeline": "Status Timeline",
  "dispatch.status.notFound": "Dispatch not found",
  "dispatch.status.notFoundHint":
    "We couldn't find dispatch #{id}. It may have expired or been reassigned.",
  "dispatch.status.backHome": "Back to home",
  "dispatch.status.updatesEveryFewSeconds":
    "Live dispatch status · updates every few seconds",
  "dispatch.status.broadcasting": "Broadcasting",
  "dispatch.status.broadcastingDesc": "Alert sent to nearby ambulances",
  "dispatch.status.autoAssigned": "Auto-assigned",
  "dispatch.status.autoAssignedDesc": "Ambulance auto-assigned to your case",
  "dispatch.status.accepted": "Accepted",
  "dispatch.status.acceptedDesc": "Ambulance assigned to your case",
  "dispatch.status.enRoute": "En route",
  "dispatch.status.enRouteDesc": "Unit heading to your pickup location",
  "dispatch.status.onScene": "On scene",
  "dispatch.status.onSceneDesc": "Crew has arrived at your location",
  "dispatch.status.transporting": "Transporting",
  "dispatch.status.transportingDesc": "Patient on board, heading to hospital",
  "dispatch.status.completed": "Completed",
  "dispatch.status.completedDesc": "Dispatch finished — billing will follow",
  "dispatch.status.canceled": "Canceled",
  "dispatch.status.canceledDesc": "Dispatch was canceled",
  "dispatch.status.dispatched": "Dispatched",
  "dispatch.status.waitingForAmbulanceLocation":
    "Waiting for ambulance location",
  "dispatch.status.waitingForAmbulanceLocationHint":
    "The crew's device will share its position once the unit starts moving.",
  "dispatch.status.loadError": "Could not load live dispatch",
  "dispatch.status.loadErrorHint":
    "We could not reach the live tracking service. Retrying automatically…",
  "dispatch.status.retry": "Retry now",
  "dispatch.map.title": "Live Ambulance Tracking",
  "dispatch.map.subtitle": "Unit {unitId} · Dispatch #{dispatchId}",
  "dispatch.map.ambulanceMarker": "Ambulance current location",
  "dispatch.map.pickupMarker": "Pickup location",
  "dispatch.map.destinationMarker": "Destination",
  "dispatch.map.hospitalMarker": "Destination hospital",
  "dispatch.map.routeLabel": "Ambulance route",
  "dispatch.map.waitingForLocation": "Waiting for location",
  "dispatch.map.waitingForLocationHint":
    "Awaiting the first GPS fix from this device…",
  "dispatch.map.broadcastingLocation": "Broadcasting live location",
  "dispatch.map.broadcastingLocationHint":
    "Device GPS is updating your position on the map.",
  "dispatch.map.locationDenied": "Location permission denied",
  "dispatch.map.locationUnavailable": "Location unavailable",
  "dispatch.map.locationError": "Location error",
  "dispatch.map.locationErrorHint":
    "Enable location access to broadcast your live position.",
  "dispatch.map.retryLocation": "Retry location",
  "dispatch.map.recenter": "Recenter",
  "dispatch.map.fitRoute": "Fit route",
  "dispatch.map.onScene": "On scene",
  "dispatch.map.onSceneHint": "Ambulance has arrived at the destination.",
  "dispatch.map.etaLabel": "Estimated time to arrival",
  "dispatch.map.statusLabel": "Status",
  "dispatch.map.onItsWay": "On its way",
  "dispatch.map.arrived": "Arrived",
  "dispatch.map.lastUpdate": "Last update",
  "dispatch.map.patient": "Patient",
  "dispatch.map.crewVehicle": "Crew & Vehicle",
  "dispatch.map.tripDetails": "Trip Details",
  "dispatch.map.regPlate": "Reg. Plate",
  "dispatch.map.unitId": "Unit ID",
  "dispatch.map.driver": "Driver",
  "dispatch.map.attendant": "Attendant",
  "dispatch.map.destination": "Destination",
  "dispatch.map.nearestFacility": "Nearest facility",
  "dispatch.map.hospitalId": "Hospital #{id}",
  "dispatch.map.couldNotLoad": "Could not load dispatch",
  "dispatch.map.retry": "Retry",
  "dispatch.map.dispatchNotFound": "Dispatch not found.",
  "dispatch.map.liveTracking": "Live Ambulance Tracking",
  "dispatch.map.unitDispatch": "Unit {unitId} · Dispatch #{dispatchId}",
  "dispatch.map.loadingMap": "Loading map…",
  "nav.staff.compliance.preauth.link": "Pre-Authorization Portal",
  "nav.staff.compliance.eclaims.link": "E-Claims Dashboard",
  "nav.staff.compliance.checkin.link": "Patient Check-in",
  "sha.progress.aria_label": "Workflow progress",
  "sha.progress.optional": "optional",
  "sha.icd11.placeholder": "Search ICD-11 diagnosis code or description…",
  "sha.icd11.aria_label": "ICD-11 diagnosis selector",
  "sha.icd11.searching": "Searching ICD-11…",
  "sha.icd11.no_results": "No matching ICD-11 codes found",
  "sha.icd11.validated": "ICD-11 code validated",
  "sha.icd11.invalid": "Invalid ICD-11 code",
  "sha.scheme.shif": "SHIF",
  "sha.scheme.eccif": "ECCIF",
  "sha.scheme.pcif": "PCIF",
  "sha.scheme.phcf": "PHCF",
  "sha.scheme.pomf": "POMF",
  "sha.scheme.ecdf": "ECDF",
  "sha.scheme.unknown": "Unknown scheme",
  "sha.scheme.inactive": "inactive",
  "sha.empanelment.empanelled": "Empanelled",
  "sha.empanelment.pending": "Empanelment pending",
  "sha.empanelment.contracted": "Contracted",
  "sha.empanelment.suspended": "Suspended",
  "sha.facility.level2": "Level 2",
  "sha.facility.level3": "Level 3",
  "sha.facility.level4": "Level 4",
  "sha.facility.level5": "Level 5",
  "sha.facility.level6": "Level 6",
  "sha.facility.level_unknown": "Unknown level",
  "sha.tariff.not_mapped": "No tariff mapping for this intervention",
  "sha.tariff.inactive": "Tariff inactive",
  "sha.tariff.preauth_required": "Pre-auth required",
  "sha.icd11.mandatory.required":
    "At least one validated ICD-11 diagnosis code is required before submitting.",
  "sha.icd11.mandatory.search":
    "Search the ICD-11 catalog by code or description to attach a diagnosis.",
  "sha.icd11.mandatory.select":
    "Select a diagnosis from the ICD-11 search results to attach it to this encounter.",
  "sha.icd11.mandatory.validated": "ICD-11 diagnosis validated and attached.",
  "sha.icd11.mandatory.tariff": "SHA tariff mapping",
  "sha.query.title": "Query Resolution",
  "sha.query.open_count": "open",
  "sha.query.empty": "No queries raised on this claim.",
  "sha.query.raised_at": "Raised at",
  "sha.query.response_placeholder": "Type your response to the query…",
  "sha.query.response_aria": "Query response",
  "sha.query.attach": "Attach files",
  "sha.query.files_attached": "files attached",
  "sha.query.submit_response": "Submit response",
  "sha.query.error_empty": "Response cannot be empty",
  "sha.query.error_submit": "Failed to submit response",
  "sha.query.resolved_section": "Resolved queries",
  "sha.query.response_label": "Response",
  "sha.query.rejectionReason": "Rejection reason",
  "sha.query.attachDocument": "Attach supporting document",
  "sha.query.resubmit": "Resubmit claim",
  "sha.query.resubmitted": "Resubmitted",
  "sha.preauth.title": "Pre-Authorization Portal",
  "sha.preauth.subtitle":
    "Submit and track SHA pre-authorizations before service delivery",
  "sha.preauth.create": "Create Pre-Authorization",
  "sha.preauth.status.submitted": "Submitted",
  "sha.preauth.status.inreview": "In Review",
  "sha.preauth.status.approved": "Approved",
  "sha.preauth.status.query": "Query Raised",
  "sha.preauth.alerts.status_change": "Pre-authorization status updated",
  "sha.preauth.columns.patient": "Patient",
  "sha.preauth.columns.procedure": "Procedure",
  "sha.preauth.columns.icd11": "ICD-11 Code",
  "sha.preauth.columns.amount": "Requested Amount",
  "sha.preauth.columns.status": "Status",
  "sha.preauth.no_preauth_warning":
    "This procedure requires pre-authorization. Submit a pre-auth request before service delivery.",
  "sha.eclaims.title": "E-Claims Dashboard",
  "sha.eclaims.subtitle":
    "Monitor claim status, adjudication, and query resolution",
  "sha.eclaims.stats.total_submitted": "Total Submitted",
  "sha.eclaims.stats.total_approved_amount": "Total Approved Amount",
  "sha.eclaims.stats.total_rejected": "Rejected / Queried",
  "sha.eclaims.stats.total_disbursed": "Total Disbursed",
  "sha.eclaims.columns.submitted": "Submitted Claims",
  "sha.eclaims.columns.submitted_hint": "Awaiting adjudication",
  "sha.eclaims.columns.approved": "Approved Amount",
  "sha.eclaims.columns.approved_hint": "Accepted by SHA",
  "sha.eclaims.columns.rejected": "Rejected / Queried",
  "sha.eclaims.columns.rejected_hint": "Needs resolution",
  "sha.eclaims.columns.disbursement": "Disbursement Status",
  "sha.eclaims.columns.disbursement_hint": "Paid to facility",
  "sha.eclaims.columns.status": "Status",
  "sha.eclaims.column.empty": "No claims in this stage",
  "sha.eclaims.card.patient": "Patient",
  "sha.eclaims.card.amount": "Amount",
  "sha.eclaims.card.view_detail": "View detail",
  "sha.eclaims.detail.title": "Claim Detail",
  "sha.eclaims.detail.subtitle": "Submitted on",
  "sha.eclaims.detail.close": "Close",
  "sha.eclaims.detail.adjudication_title": "Adjudication Breakdown",
  "sha.eclaims.detail.adjudication_subtitle":
    "SHA assessment of billed services",
  "sha.eclaims.detail.timeline_title": "Claim Lifecycle",
  "sha.eclaims.detail.timeline_subtitle":
    "Status events from submission to disbursement",
  "sha.eclaims.detail.total_billed": "Total Billed",
  "sha.eclaims.detail.sha_approved": "SHA Approved",
  "sha.eclaims.detail.patient_copay": "Patient Copay",
  "sha.eclaims.detail.funding_gap": "Funding Gap",
  "sha.eclaims.detail.not_adjudicated": "Not yet adjudicated",
  "sha.eclaims.detail.no_timeline": "No lifecycle events recorded",
  "sha.eclaims.loading": "Loading claims...",
  "sha.eclaims.error": "Failed to load claims. Please retry.",
  "sha.eclaims.empty_title": "No claims yet",
  "sha.eclaims.empty_body":
    "Submitted SHA claims will appear here once they are created.",
  "sha.checkin.title": "Patient Check-in",
  "sha.checkin.subtitle":
    "Verify eligibility and check in patients for SHA-covered services",
  "sha.checkin.cr_id_lookup": "CR-ID / Member number lookup",
  "sha.checkin.national_id": "National ID or member number",
  "sha.checkin.benefit_package_phcf": "Primary Health Care Fund (PHCF/PCIF)",
  "sha.checkin.benefit_package_shif": "Social Health Insurance Fund (SHIF)",
  "sha.checkin.benefit_package_eccif":
    "Emergency & Critical Care Insurance Fund (ECCIF)",
  "sha.checkin.not_found":
    "Client not found in the SHA registry. Confirm the identifier and retry.",
  "sha.checkin.verified": "Eligibility verified",
  "sha.checkin.lookup_button": "Look up client",
  "sha.checkin.reverify": "Re-verify eligibility",
  "sha.checkin.encounter_open": "Open encounter",
  "sha.progress.step_checkin": "Check-in",
  "sha.progress.step_eligibility": "Eligibility",
  "sha.progress.step_crid_confirm": "CR-ID confirm",
  "sha.progress.step_encounter": "Encounter",
  "sha.progress.step_facial_recognition": "Facial Recognition",
  "sha.progress.step_biometric_confirm": "Biometric Confirm",
  "sha.checkin.operator_context_title": "Operator Context",
  "sha.checkin.operator_practitioner_id": "Practitioner PUID",
  "sha.checkin.operator_facility_mfl": "Facility MFL Code",
  "sha.checkin.operator_practitioner_placeholder":
    "Enter SHA practitioner unique ID",
  "sha.checkin.operator_facility_placeholder": "Enter facility MFL code",
  "sha.checkin.operator_required": "Operator context required to proceed",
  "sha.checkin.facial_step_title": "Facial Recognition",
  "sha.checkin.facial_step_subtitle":
    "Capture the patient face to verify identity",
  "sha.checkin.facial_step_instruction":
    "Position the patient face within the frame and capture",
  "sha.checkin.facial_matching": "Matching face...",
  "sha.checkin.facial_matched": "Identity matched",
  "sha.checkin.facial_matched_hint":
    "Facial recognition succeeded. Proceed to biometric confirmation.",
  "sha.checkin.facial_no_match": "No match found",
  "sha.checkin.facial_no_match_hint":
    "Facial recognition could not confirm the patient identity. Retry the capture.",
  "sha.checkin.facial_error": "Facial recognition error",
  "sha.checkin.facial_confidence": "Confidence",
  "sha.checkin.facial_retry": "Retry facial capture",
  "sha.checkin.facial_capture_alt": "Capture face",
  "sha.checkin.biometric_step_title": "Biometric Confirmation",
  "sha.checkin.biometric_step_subtitle":
    "Confirm patient identity with biometric capture",
  "sha.checkin.biometric_step_instruction":
    "Position the patient face within the frame and capture",
  "sha.checkin.biometric_verifying": "Verifying biometric...",
  "sha.checkin.biometric_confirmed": "Identity confirmed",
  "sha.checkin.biometric_confirmed_hint":
    "Biometric confirmation succeeded. The encounter can now be opened.",
  "sha.checkin.biometric_failed": "Biometric verification failed",
  "sha.checkin.biometric_failed_hint":
    "Biometric confirmation could not verify the patient identity. Retry the capture.",
  "sha.checkin.biometric_confidence": "Confidence",
  "sha.checkin.biometric_retry": "Retry biometric capture",
  "sha.checkin.biometric_capture_alt": "Capture biometric",
  "sha.checkin.encounter_blocked": "Encounter blocked",
  "sha.checkin.encounter_blocked_hint":
    "Complete facial recognition and biometric confirmation to proceed",
  "sha.checkin.proceed_to_biometric": "Proceed to biometric confirmation",
  "sha.checkin.proceed_to_encounter": "Open encounter",
  "sha.progress.admission.checkin": "Check-in",
  "sha.progress.admission.eligibility": "Eligibility",
  "sha.progress.admission.crid": "CR-ID confirm",
  "sha.progress.admission.encounter": "Encounter",
  "sha.progress.discharge.admission": "Admission",
  "sha.progress.discharge.encounter": "Clinical encounter",
  "sha.progress.discharge.icd11": "ICD-11 tagging",
  "sha.progress.discharge.preauth": "Pre-auth (if required)",
  "sha.progress.discharge.fhir": "FHIR bundle generation",
  "sha.progress.discharge.submit": "Submission",
  "hospitalization.admission.progress_title": "Admission progress",
  "hospitalization.discharge.progress_title": "Discharge progress",
  "hospitalization.discharge.title": "Discharge patient",
  "hospitalization.discharge.subtitle":
    "Attach ICD-11 diagnoses, trigger pre-auth if required, generate the FHIR bundle, and submit the SHA claim before discharge.",
  "hospitalization.discharge.icd11.label": "ICD-11 diagnosis codes",
  "hospitalization.discharge.icd11.placeholder": "Search ICD-11 code or term…",
  "hospitalization.discharge.icd11.attached": "Attached",
  "hospitalization.discharge.icd11.remove": "Remove",
  "hospitalization.discharge.preauth.required": "Pre-auth required",
  "hospitalization.discharge.preauth.not_required": "Pre-auth not required",
  "hospitalization.discharge.preauth.approved": "Pre-auth approved",
  "hospitalization.discharge.preauth.pending": "Pre-auth pending",
  "hospitalization.discharge.preauth.declined": "Pre-auth declined",
  "hospitalization.discharge.preauth.trigger": "Trigger pre-auth",
  "hospitalization.discharge.button": "Discharge patient",
  "hospitalization.discharge.button_disabled":
    "Attach ICD-11 codes and approve pre-auth (if required) to discharge",
  "hospitalization.discharge.success":
    "Patient discharged and SHA claim submitted",
  "hospitalization.discharge.fhir_generated": "FHIR bundle generated",
  "hospitalization.discharge.fhir_summary": "FHIR bundle summary",
  "hospitalization.discharge.view_claim": "View claim",
  "hospitalization.discharge.confirm.title": "Confirm discharge",
  "hospitalization.discharge.confirm.subtitle":
    "Review the generated FHIR bundle and submit the SHA claim to discharge the patient.",
  "hospitalization.discharge.confirm.bundle_summary": "FHIR bundle",
  "hospitalization.discharge.confirm.diagnoses": "Diagnoses (ICD-11)",
  "hospitalization.discharge.confirm.interventions": "Interventions",
  "hospitalization.discharge.confirm.total_claimed": "Total claimed (KES)",
  "hospitalization.discharge.confirm.patient_owes": "Patient owes (KES)",
  "hospitalization.discharge.confirm.facility": "Facility",
  "hospitalization.discharge.confirm.cancel": "Cancel",
  "hospitalization.discharge.confirm.submit": "Submit & discharge",
  "hospitalization.discharge.confirm.submitting": "Submitting…",
  "hospitalization.discharge.preauth.title": "Pre-authorization",
  "hospitalization.discharge.progress.title": "Discharge progress",
  "hospitalization.discharge.icd11.title": "ICD-11 diagnosis codes",
  "hospitalization.discharge.icd11.subtitle":
    "Search and attach ICD-11 diagnosis codes for this admission.",
  "hospitalization.discharge.icd11.search_placeholder":
    "Search ICD-11 code or term…",
  "hospitalization.discharge.icd11.searching": "Searching ICD-11 codes…",
  "hospitalization.discharge.confirm.description":
    "Review the discharge summary and FHIR bundle before submitting the SHA claim.",
  "hospitalization.discharge.confirm.fhir_summary": "FHIR bundle summary",
  "hospitalization.discharge.confirm.fhir_pending": "Generating FHIR bundle…",
  "hospitalization.discharge.confirm.total_kes": "Total billed (KES)",
  "hospitalization.discharge.confirm.confirm": "Confirm & discharge",
  "marketing.hub.title": "Marketing Hub",
  "marketing.tab.generator": "AI Post Generator",
  "marketing.tab.calendar": "Content Calendar",
  "marketing.tab.blog": "Blog Manager",
  "marketing.tab.integrations": "Integrations",
  "marketing.tab.ai-status": "AI Provider Status",
  "marketing.generator.topic": "Topic",
  "marketing.generator.platforms": "Platforms",
  "marketing.generator.platform.twitter": "Twitter/X",
  "marketing.generator.platform.facebook": "Facebook",
  "marketing.generator.platform.linkedin": "LinkedIn",
  "marketing.generator.generate": "Generate Post",
  "marketing.generator.presets": "Weekly Theme Presets",
  "marketing.generator.preset.monday": "Monday: SHA & Insurance",
  "marketing.generator.preset.wednesday": "Wednesday: Telemedicine & Dr. Love",
  "marketing.generator.preset.friday": "Friday: Emergency & Ambulance",
  "marketing.generator.preview": "Preview",
  "marketing.generator.charcount": "characters",
  "marketing.generator.savetocalendar": "Save to Calendar",
  "marketing.generator.error.nokey":
    "No OpenAI key configured. Set it in AI Settings.",
  "marketing.generator.error.openai": "OpenAI returned an error",
  "marketing.calendar.title": "30-Day Content Calendar",
  "marketing.calendar.filter.platform": "Filter by Platform",
  "marketing.calendar.filter.status": "Filter by Status",
  "marketing.calendar.status.draft": "Draft",
  "marketing.calendar.status.scheduled": "Scheduled",
  "marketing.calendar.status.published": "Published",
  "marketing.calendar.entry.detail": "Entry Details",
  "marketing.calendar.entry.platform": "Platform",
  "marketing.calendar.entry.scheduledDate": "Scheduled Date",
  "marketing.calendar.entry.status": "Status",
  "marketing.calendar.entry.postId": "Linked Post",
  "marketing.calendar.entry.content": "Post Content",
  "marketing.calendar.entry.edit": "Edit",
  "marketing.calendar.entry.save": "Save Changes",
  "marketing.calendar.entry.delete": "Delete",
  "marketing.calendar.entry.close": "Close",
  "marketing.calendar.entry.deleteConfirm":
    "Delete this calendar entry? This cannot be undone.",
  "marketing.calendar.platform.all": "All Platforms",
  "marketing.calendar.platform.twitter": "Twitter/X",
  "marketing.calendar.platform.facebook": "Facebook",
  "marketing.calendar.platform.linkedin": "LinkedIn",
  "marketing.calendar.status.all": "All Statuses",
  "marketing.calendar.empty": "No calendar entries match the current filters.",
  "marketing.calendar.loading": "Loading calendar entries…",
  "marketing.calendar.error": "Failed to load calendar entries.",
  "marketing.calendar.retry": "Retry",
  "marketing.calendar.legend": "Legend",
  "marketing.blog.title": "Blog Manager",
  "marketing.blog.list.search": "Search articles",
  "marketing.blog.list.category": "Category",
  "marketing.blog.editor.title": "Title",
  "marketing.blog.editor.summary": "Summary",
  "marketing.blog.editor.body": "Body",
  "marketing.blog.editor.publish": "Published",
  "marketing.blog.editor.slug": "Slug",
  "marketing.blog.editor.bilingual": "Bilingual EN/SW",
  "marketing.blog.list.create": "New Article",
  "marketing.blog.list.edit": "Edit",
  "marketing.blog.list.delete": "Delete",
  "marketing.blog.list.empty":
    "No articles yet. Create your first article to publish to the resource center.",
  "marketing.blog.list.loading": "Loading articles...",
  "marketing.blog.list.published": "Published",
  "marketing.blog.list.draft": "Draft",
  "marketing.blog.list.updated": "Updated",
  "marketing.blog.list.all": "All categories",
  "marketing.blog.list.confirm_delete": "Delete article?",
  "marketing.blog.list.confirm_delete_desc":
    "This will permanently remove the article from the resource center. This action cannot be undone.",
  "marketing.blog.editor.new": "New Article",
  "marketing.blog.editor.edit": "Edit Article",
  "marketing.blog.editor.save": "Save Draft",
  "marketing.blog.editor.cancel": "Cancel",
  "marketing.blog.editor.publish_btn": "Publish",
  "marketing.blog.editor.unpublish_btn": "Unpublish",
  "marketing.blog.editor.slug_auto": "Auto from title",
  "marketing.blog.editor.slug_manual": "Manual",
  "marketing.blog.editor.slug_taken": "Slug already in use by another article",
  "marketing.blog.editor.lang.en": "English",
  "marketing.blog.editor.lang.sw": "Swahili",
  "marketing.blog.editor.category": "Category",
  "marketing.blog.editor.saved": "Article saved",
  "marketing.blog.editor.published": "Article published to resource center",
  "marketing.blog.editor.unpublished": "Article unpublished",
  "marketing.blog.editor.deleted": "Article deleted",
  "marketing.blog.editor.delete_failed": "Failed to delete article",
  "marketing.blog.editor.save_failed": "Failed to save article",
  "marketing.blog.editor.publish_failed": "Failed to publish article",
  "marketing.blog.category.hospitalEmergency": "Hospital Emergency",
  "marketing.blog.category.shaFunding": "SHA Funding",
  "marketing.blog.category.telemedicineTriage": "Telemedicine Triage",
  "marketing.blog.category.pharmacyDiagnostics": "Pharmacy Diagnostics",
  "marketing.blog.category.patientGuide": "Patient Guide",
  "marketing.integrations.title": "Integrations",
  "marketing.integrations.mpesa": "M-Pesa Daraja",
  "marketing.integrations.mpesa.consumerkey": "Consumer Key",
  "marketing.integrations.mpesa.consumersecret": "Consumer Secret",
  "marketing.integrations.mpesa.shortcode": "Shortcode",
  "marketing.integrations.mpesa.passkey": "Passkey",
  "marketing.integrations.mpesa.environment": "Environment",
  "marketing.integrations.mpesa.sandbox": "Sandbox",
  "marketing.integrations.mpesa.production": "Production",
  "marketing.integrations.mpesa.teststk": "Test STK Push",
  "marketing.integrations.mpesa.phone": "Phone Number",
  "marketing.integrations.mpesa.amount": "Amount",
  "marketing.integrations.mpesa.transactions": "Transaction History",
  "marketing.integrations.buffer": "Buffer",
  "marketing.integrations.buffer.token": "Access Token",
  "marketing.integrations.buffer.push": "Push to Buffer",
  "marketing.aistatus.title": "AI Provider Status",
  "marketing.aistatus.mock": "Mock Backend (In-Memory)",
  "marketing.aistatus.canister": "Live Canister",
  "marketing.aistatus.keyconfigured": "OpenAI Key: Configured",
  "marketing.aistatus.keynotconfigured": "OpenAI Key: Not Configured",
  "marketing.aistatus.guidance.mock":
    "The app is running against a mock backend. The OpenAI key is in-memory only and resets each session. Provision a real canister ID in env.json to persist the key across tabs and devices.",
  "marketing.aistatus.guidance.canister":
    "The app is connected to a live canister. The OpenAI key persists in canister stable storage across upgrades, tabs, and devices.",
  "marketing.aistatus.link.settings": "Go to AI Settings",
  "marketing.calendar.filters": "Filters",
  "marketing.calendar.platform": "Platform",
  "marketing.calendar.all_platforms": "All Platforms",
  "marketing.calendar.status": "Status",
  "marketing.calendar.all_statuses": "All Statuses",
  "marketing.calendar.previous_window": "Previous",
  "marketing.calendar.next_window": "Next",
  "marketing.calendar.select_entry": "Select an entry",
  "marketing.calendar.edit_entry": "Edit Entry",
  "marketing.calendar.cancel": "Cancel",
  "marketing.calendar.scheduled_date": "Scheduled Date",
  "marketing.calendar.post_content": "Post Content",
  "marketing.calendar.content_placeholder": "Enter post content...",
  "marketing.calendar.save": "Save",
  "marketing.calendar.save_error": "Failed to save",
  "marketing.calendar.entry": "Entry",
  "marketing.calendar.post_id": "Post ID",
  "marketing.calendar.close": "Close",
  "marketing.calendar.edit": "Edit",
  "marketing.calendar.delete": "Delete",
  "marketing.calendar.delete_error": "Failed to delete",
  "marketing.integrations.daraja.title": "M-Pesa Daraja",
  "marketing.integrations.daraja.description":
    "Configure Daraja credentials and test STK Push payments.",
  "marketing.integrations.daraja.checking": "Checking...",
  "marketing.integrations.daraja.consumerKeyPlaceholder": "Enter consumer key",
  "marketing.integrations.daraja.consumerSecretPlaceholder":
    "Enter consumer secret",
  "marketing.integrations.daraja.shortcodePlaceholder": "Enter shortcode",
  "marketing.integrations.daraja.passkeyPlaceholder": "Enter passkey",
  "marketing.integrations.daraja.saving": "Saving...",
  "marketing.integrations.daraja.clearing": "Clearing...",
  "marketing.integrations.daraja.saveErrorTitle": "Save failed",
  "marketing.integrations.daraja.saveErrorDesc": "Please fill in all fields.",
  "marketing.integrations.daraja.saveSuccessTitle": "Saved",
  "marketing.integrations.daraja.saveSuccessDesc": "Daraja credentials saved.",
  "marketing.integrations.daraja.clearErrorTitle": "Clear failed",
  "marketing.integrations.daraja.clearErrorDesc":
    "Failed to clear credentials.",
  "marketing.integrations.daraja.clearSuccessTitle": "Cleared",
  "marketing.integrations.daraja.clearSuccessDesc":
    "Daraja credentials cleared.",
  "marketing.integrations.daraja.stkTitle": "Test STK Push",
  "marketing.integrations.daraja.stkPhone": "Phone Number",
  "marketing.integrations.daraja.stkPhonePlaceholder": "2547XXXXXXXX",
  "marketing.integrations.daraja.stkAmount": "Amount",
  "marketing.integrations.daraja.stkAmountPlaceholder": "100",
  "marketing.integrations.daraja.stkAmountInvalid":
    "Amount must be a positive number.",
  "marketing.integrations.daraja.stkSending": "Sending...",
  "marketing.integrations.daraja.stkSend": "Send",
  "marketing.integrations.daraja.stkErrorTitle": "STK Push failed",
  "marketing.integrations.daraja.stkErrorDesc":
    "Enter a valid phone and amount.",
  "marketing.integrations.daraja.stkSuccessTitle": "STK Push sent",
  "marketing.integrations.daraja.stkSuccessDesc":
    "Check your phone to complete the payment.",
  "marketing.integrations.daraja.stkResultTitle": "Result",
  "marketing.integrations.daraja.historyTitle": "Transaction History",
  "marketing.integrations.daraja.colTimestamp": "Time",
  "marketing.integrations.daraja.historyEmpty": "No transactions",
  "marketing.integrations.buffer.title": "Buffer",
  "marketing.integrations.buffer.description":
    "Configure Buffer access token and push posts to your queue.",
  "marketing.integrations.buffer.checking": "Checking...",
  "marketing.integrations.buffer.accessTokenPlaceholder": "Enter access token",
  "marketing.integrations.buffer.saving": "Saving...",
  "marketing.integrations.buffer.clearing": "Clearing...",
  "marketing.integrations.buffer.saveErrorTitle": "Save failed",
  "marketing.integrations.buffer.saveErrorDesc": "Access token is required.",
  "marketing.integrations.buffer.saveSuccessTitle": "Saved",
  "marketing.integrations.buffer.saveSuccessDesc": "Buffer credentials saved.",
  "marketing.integrations.buffer.clearErrorTitle": "Clear failed",
  "marketing.integrations.buffer.clearErrorDesc":
    "Failed to clear credentials.",
  "marketing.integrations.buffer.clearSuccessTitle": "Cleared",
  "marketing.integrations.buffer.clearSuccessDesc":
    "Buffer credentials cleared.",
  "marketing.integrations.buffer.pushTitle": "Push to Buffer",
  "marketing.integrations.buffer.selectPostPlaceholder": "Select a post",
  "marketing.integrations.buffer.noPosts": "No posts available",
  "marketing.integrations.buffer.pushing": "Pushing...",
  "marketing.integrations.buffer.pushErrorTitle": "Push failed",
  "marketing.integrations.buffer.pushErrorDesc": "Select a post to push.",
  "marketing.integrations.buffer.pushSuccessTitle": "Pushed",
  "marketing.integrations.buffer.pushSuccessDesc": "Post pushed to Buffer.",
  "marketing.integrations.buffer.pushResultTitle": "Result",
  "marketing.integrations.buffer.pushResultSuccess":
    "Successfully pushed to Buffer.",
  "marketing.integrations.buffer.pushResultFailed": "Push failed.",
  "marketing.integrations.buffer.pushResultScheduled": "Scheduled at",
  "marketing.integrations.daraja.consumerKey": "Consumer Key",
  "marketing.integrations.daraja.consumerSecret": "Consumer Secret",
  "marketing.integrations.daraja.shortcode": "Shortcode",
  "marketing.integrations.daraja.passkey": "Passkey",
  "marketing.integrations.daraja.environment": "Environment",
  "marketing.integrations.daraja.sandbox": "Sandbox",
  "marketing.integrations.daraja.production": "Production",
  "marketing.integrations.daraja.configured": "Configured",
  "marketing.integrations.daraja.notConfigured": "Not Configured",
  "marketing.integrations.daraja.save": "Save",
  "marketing.integrations.daraja.clear": "Clear",
  "marketing.integrations.daraja.clearConfirm": "Clear credentials?",
  "marketing.integrations.daraja.testStk": "Test STK Push",
  "marketing.integrations.daraja.phone": "Phone Number",
  "marketing.integrations.daraja.amount": "Amount",
  "marketing.integrations.daraja.send": "Send",
  "marketing.integrations.daraja.result": "Result",
  "marketing.integrations.daraja.transactions": "Transaction History",
  "marketing.integrations.daraja.noTransactions": "No transactions",
  "marketing.integrations.daraja.colTime": "Time",
  "marketing.integrations.daraja.colPhone": "Phone",
  "marketing.integrations.daraja.colAmount": "Amount",
  "marketing.integrations.daraja.colResult": "Result",
  "marketing.integrations.daraja.colStatus": "Status",
  "marketing.integrations.daraja.statusSuccess": "Success",
  "marketing.integrations.daraja.statusFailed": "Failed",
  "marketing.integrations.daraja.statusPending": "Pending",
  "marketing.integrations.buffer.accessToken": "Access Token",
  "marketing.integrations.buffer.configured": "Configured",
  "marketing.integrations.buffer.notConfigured": "Not Configured",
  "marketing.integrations.buffer.save": "Save",
  "marketing.integrations.buffer.clear": "Clear",
  "marketing.integrations.buffer.clearConfirm": "Clear credentials?",
  "marketing.integrations.buffer.pushToBuffer": "Push to Buffer",
  "marketing.integrations.buffer.selectPost": "Select Post",
  "marketing.integrations.buffer.result": "Result",
  "marketing.integrations.buffer.success": "Success",
  "marketing.integrations.buffer.failed": "Failed",
  "share.title": "Share",
  "share.whatsapp": "WhatsApp",
  "share.twitter": "X",
  "share.facebook": "Facebook",
  "retry.toast": "Retrying…",
  "admin.refreshCache": "Refresh cache",
  "admin.cacheRefreshed": "Cache refreshed",
  "register.member.duplicatePhone.prompt":
    "An account with this number already exists. Please Sign In.",
  "register.member.error.alreadyExists":
    "You already have a member registration on file for this account. Please sign in instead of registering again.",
  "register.member.error.unauthorized":
    "You must be signed in with Internet Identity to register as a member. Use the sign-in button above to authenticate, then submit your details.",
  "register.member.signInRequiredTitle": "Sign in required",
  "register.member.signInRequiredDesc":
    "Member registration uses Internet Identity to verify your identity and store your credential securely. Sign in to continue.",
  "register.member.signInButton": "Sign in with Internet Identity",
  "register.member.actorNotReady": "Connecting to your secure session…",
  "crowdfund.deficitAlert.title": "Deficit Alert / Out-of-Pocket Balance",
  "crowdfund.deficitAlert.amount": "Out-of-pocket deficit",
  "crowdfund.startCampaign.button": "Start Crowdfunding Campaign",
  "crowdfund.startCampaign.loading": "Creating campaign...",
  "crowdfund.startCampaign.success": "Campaign created successfully",
  "crowdfund.depositRequest.button": "Request Patient Deposit",
  "crowdfund.depositRequest.title": "Patient Deposit Request",
  "crowdfund.depositRequest.lengthOfStay": "Estimated Length of Stay (Nights)",
  "crowdfund.depositRequest.surgicalIcu":
    "Estimated Surgical / Intensive Care Procedures",
  "crowdfund.depositRequest.auxiliaryServices":
    "Auxiliary Services (CT, MRI, Specialist Fees)",
  "crowdfund.depositRequest.outOfPocketGap":
    "Deductible / Out-of-Pocket Insurance Gap",
  "crowdfund.depositRequest.total": "Total Estimated Deposit",
  "crowdfund.depositRequest.submit": "Submit Deposit Request",
  "crowdfund.depositRequest.cancel": "Cancel",
  "crowdfund.privateInsurance.label": "Private Insurance Approved Amount",
  "crowdfund.privateInsurance.save": "Save",
  "crowdfund.stripe.donationLink": "Donation Link",
  "crowdfund.stripe.copyLink": "Copy Link",
  "crowdfund.stripe.copied": "Copied!",
  "crowdfund.stripe.raised": "Raised",
  "crowdfund.stripe.goal": "Goal",
  "crowdfund.stripe.configureNotice": "Configure Stripe for live card payments",
  "crowdfund.banner.title": "Crowdfunding Campaign Active",
  "crowdfund.banner.description":
    "Community mobilization for out-of-pocket deficit",
  "doctor.workspace.title": "Doctor Workspace",
  "doctor.workspace.subtitle":
    "SOAP notes, e-prescription, and FHIR claim bundles in one place",
  "doctor.workspace.queueTabs.inpatients": "Inpatients",
  "doctor.workspace.queueTabs.telemedicine": "Telemedicine",
  "doctor.workspace.queueTabs.emergency": "Emergency",
  "doctor.workspace.queueTabs.labRadiologyReview": "Lab & Radiology Review",
  "doctor.workspace.soapSections.subjective": "Subjective",
  "doctor.workspace.soapSections.objective": "Objective",
  "doctor.workspace.soapSections.assessment": "Assessment",
  "doctor.workspace.soapSections.plan": "Plan",
  "doctor.workspace.eprescription.title": "E-Prescription",
  "doctor.workspace.eprescription.drugName": "Drug Name",
  "doctor.workspace.eprescription.dosage": "Dosage",
  "doctor.workspace.eprescription.frequency": "Frequency",
  "doctor.workspace.eprescription.duration": "Duration",
  "doctor.workspace.eprescription.instructions": "Instructions",
  "doctor.workspace.eprescription.add": "Add Prescription",
  "doctor.workspace.fhirPreview.title": "FHIR R4 Bundle Preview",
  "doctor.workspace.fhirPreview.description":
    "Review the HL7 FHIR R4 JSON bundle before submitting to the SHA HIE",
  "doctor.workspace.fhirPreview.resourceCount": "Resources",
  "doctor.workspace.fhirPreview.signatureStatus": "Signature Status",
  "doctor.workspace.fhirPreview.fullySigned": "Fully signed",
  "doctor.workspace.fhirPreview.pendingSignatures": "Pending signatures",
  "doctor.workspace.actions.saveDraft": "Save Draft",
  "doctor.workspace.actions.signAndSubmit": "Sign & Submit",
  "doctor.workspace.actions.previewBundle": "Preview FHIR Bundle",
  "doctor.workspace.actions.submitClaim": "Submit Claim",
  "doctor.workspace.actions.cancel": "Cancel",
  "doctor.workspace.statuses.draft": "Draft",
  "doctor.workspace.statuses.signed": "Signed",
  "doctor.workspace.statuses.amended": "Amended",
  "doctor.workspace.statuses.pending": "Pending",
  "doctor.workspace.statuses.active": "Active",
  "doctor.workspace.statuses.review": "In Review",
  "doctor.workspace.statuses.completed": "Completed",
  "doctor.workspace.statuses.escalated": "Escalated",
  "soap.icd11Tagging.title": "ICD-11 Diagnosis Tagging",
  "soap.icd11Tagging.description":
    "Tag the assessment with structured ICD-11 diagnosis codes",
  "soap.icd11Tagging.code": "ICD-11 Code",
  "soap.icd11Tagging.display": "Display",
  "soap.icd11Tagging.primary": "Primary",
  "soap.icd11Tagging.add": "Add ICD-11 Tag",
  "soap.shaInterventionSelection.title": "SHA Intervention Code Selection",
  "soap.shaInterventionSelection.description":
    "Select SHA intervention codes for the procedures performed",
  "soap.shaInterventionSelection.code": "Intervention Code",
  "soap.shaInterventionSelection.category": "Category",
  "soap.shaInterventionSelection.add": "Add Intervention",
  "soap.signatureLabel": "Sign as",
  "soap.previewLabel": "Preview FHIR bundle before submit",
  "navigation.module.executiveDashboard": "Executive Dashboard",
  "navigation.module.clinicalAuxiliarySuite": "Clinical & Auxiliary Suite",
  "navigation.module.emergencyTelemedicineSync":
    "Emergency & Telemedicine Sync",
  "navigation.module.insuranceClaimsMouFinancialCenter":
    "Insurance / Claims / MOU Financial Center",
  "navigation.module.facilityBillingSettings": "Facility & Billing Settings",
  "navigation.module.dhiIntegration": "SHA & Pharmacy DHI Dashboard",
  "dhi.dashboard.title": "SHA & Pharmacy DHI Dashboard",
  "dhi.dashboard.subtitle":
    "Integrated claims, pharmacy, and pre-authorization across SHA funds",
  "dhi.role.doctor": "Doctor",
  "dhi.role.pharmacist": "Pharmacist",
  "dhi.role.billingManager": "Billing Manager",
  "dhi.header.patientContext": "Patient Context",
  "dhi.header.patientName": "Patient",
  "dhi.header.crId": "CR-ID / Afya Yangu ID",
  "dhi.header.nationalId": "National ID / Passport",
  "dhi.header.age": "Age",
  "dhi.header.gender": "Gender",
  "dhi.header.shaStatus": "SHA Registration",
  "dhi.header.fundCoverage": "Fund Coverage",
  "dhi.header.phcfActive": "PHCF Active",
  "dhi.header.shifCovered": "SHIF Covered",
  "dhi.header.eccifPreAuthorized": "ECCIF Pre-Authorized",
  "dhi.header.connectivity": "System Connectivity",
  "dhi.header.dhaIsl": "DHA ISL",
  "dhi.header.shaGateway": "SHA eClaims Gateway",
  "dhi.header.connected": "Connected",
  "dhi.header.disconnected": "Disconnected",
  "dhi.header.latency": "Latency",
  "dhi.doctor.title": "Doctor Panel",
  "dhi.doctor.icd11Search": "ICD-11 Diagnosis Search",
  "dhi.doctor.icd11Placeholder": "Search ICD-11 code or description…",
  "dhi.doctor.drugGrid": "Prescription Lines",
  "dhi.doctor.drugName": "Drug Name",
  "dhi.doctor.shaCode": "SHA Code",
  "dhi.doctor.dosage": "Dosage",
  "dhi.doctor.frequency": "Frequency",
  "dhi.doctor.duration": "Duration",
  "dhi.doctor.route": "Route",
  "dhi.doctor.addLine": "Add Line",
  "dhi.doctor.removeLine": "Remove",
  "dhi.doctor.tariffCalculator": "Tariff Calculator",
  "dhi.doctor.shaMruPrice": "SHA MRU Price",
  "dhi.doctor.facilityPrice": "Facility Price",
  "dhi.doctor.runningTotal": "Running Total (KES)",
  "dhi.doctor.preAuthRequired": "Pre-Auth Required",
  "dhi.doctor.requestPreAuth": "Request Pre-Auth",
  "dhi.doctor.preAuthRequested": "Pre-authorization requested",
  "dhi.doctor.preAuthFailed": "Pre-authorization request failed",
  "dhi.doctor.diagnosis": "Selected Diagnosis",
  "dhi.doctor.prescription": "Prescription",
  "dhi.pharmacy.title": "Pharmacy Dispense",
  "dhi.pharmacy.lookup": "Prescription Lookup",
  "dhi.pharmacy.qrScan": "SHR QR Code",
  "dhi.pharmacy.crIdEntry": "CR / Afya Yangu ID",
  "dhi.pharmacy.crIdPlaceholder": "Enter CR ID or Afya Yangu number…",
  "dhi.pharmacy.lookupButton": "Look Up",
  "dhi.pharmacy.dispenseTable": "Dispense Verification",
  "dhi.pharmacy.itemDescription": "Item Description",
  "dhi.pharmacy.prescribedQty": "Prescribed Qty",
  "dhi.pharmacy.dispensedQty": "Dispensed Qty",
  "dhi.pharmacy.unitPrice": "Unit Price (KES)",
  "dhi.pharmacy.shaCoverage": "SHA Coverage (KES)",
  "dhi.pharmacy.patientCopay": "Patient Copay (KES)",
  "dhi.pharmacy.action": "Action",
  "dhi.pharmacy.dispense": "Dispense",
  "dhi.pharmacy.netShaClaim": "Net SHA Claim",
  "dhi.pharmacy.outOfPocket": "Out-of-Pocket",
  "dhi.pharmacy.authenticate": "Authenticate Patient",
  "dhi.pharmacy.biometric": "Biometric",
  "dhi.pharmacy.mpesaOtp": "M-Pesa OTP",
  "dhi.pharmacy.guardian": "Guardian",
  "dhi.pharmacy.payerOverride": "Payer Override",
  "dhi.pharmacy.verifying": "Verifying…",
  "dhi.pharmacy.verified": "Verified",
  "dhi.pharmacy.verificationFailed": "Verification failed",
  "dhi.pharmacy.receipt": "Digital Receipt",
  "dhi.pharmacy.receiptId": "Receipt ID",
  "dhi.pharmacy.signature": "Authorized Signature",
  "dhi.pharmacy.generatedAt": "Generated At",
  "dhi.pharmacy.done": "Done",
  "dhi.pharmacy.noPrescription":
    "No prescription loaded. Scan a QR code or enter a CR ID to begin.",
  "dhi.claims.title": "Claims & Billing",
  "dhi.claims.fhirPreview": "FHIR Bundle Preview",
  "dhi.claims.validation": "Validation Engine",
  "dhi.claims.valid": "Valid",
  "dhi.claims.invalid": "Invalid",
  "dhi.claims.ledger": "Claims Tracking Ledger",
  "dhi.claims.claimId": "Claim ID",
  "dhi.claims.submissionTimestamp": "Submitted",
  "dhi.claims.fundCategory": "Fund",
  "dhi.claims.claimValue": "Value (KES)",
  "dhi.claims.adjudicationStatus": "Status",
  "dhi.claims.actions": "Actions",
  "dhi.claims.viewDetails": "View Details",
  "dhi.claims.resubmit": "Re-submit",
  "dhi.claims.resubmitting": "Re-submitting…",
  "dhi.claims.resubmitted": "Claim re-submitted successfully",
  "dhi.claims.resubmitFailed": "Re-submission failed",
  "dhi.claims.demo": "Demo",
  "dhi.claims.section.patient": "Patient",
  "dhi.claims.section.encounter": "Encounter",
  "dhi.claims.section.coverage": "Coverage",
  "dhi.claims.section.medicationRequest": "Medication Request",
  "dhi.claims.section.medicationDispense": "Medication Dispense",
  "dhi.claims.section.claim": "Claim",
  "dhi.claims.fullBundle": "Full Bundle",
  "dhi.claims.noClaims": "No claims in the ledger yet.",
  "dhi.claims.selectClaim":
    "Select a claim from the ledger to preview its FHIR bundle.",
  "dhi.claims.status.submitted": "Submitted",
  "dhi.claims.status.inReview": "In Review",
  "dhi.claims.status.approved": "Approved",
  "dhi.claims.status.flagged": "Flagged",
  "dhi.claims.status.disbursed": "Disbursed",
  "dhi.claims.fund.phcf": "PHCF",
  "dhi.claims.fund.shif": "SHIF",
  "dhi.claims.fund.eccif": "ECCIF",
  "dataVault.tab.title": "Data Vault",
  "dataVault.environment.label": "Environment",
  "dataVault.environment.localKenya": "Local Kenya",
  "dataVault.environment.awsCapeTown": "AWS Cape Town",
  "dataVault.apiGatewayHealthUrl.helper":
    "HTTPS endpoint the Test Connection button pings. This is the only endpoint the canister targets over outbound calls.",
  "dataVault.apiGatewayHealthUrl.label": "API Gateway Health URL",
  "dataVault.apiGatewayHealthUrl.placeholder":
    "https://api.phelp-health.com/v1/health",
  "dataVault.awsRegion.label": "AWS Region",
  "dataVault.architectureCard.apiGatewayNote":
    "The API Gateway Health URL is the only endpoint the canister Test Connection button and outbound calls target.",
  "dataVault.architectureCard.databaseHostNote":
    "The Database Host field is for downstream non-canister services (Lambda/ECS/EC2 workers) connecting via TCP 5432 with sslmode=require. The canister itself never opens a TCP socket to it.",
  "dataVault.architectureCard.dataResidencyNote":
    "Data residency: ICP subnet nodes are not geographically pinned. The tokenization protocol (only Age/Gender/Symptoms/Vitals leave the canister) is the compliance mitigation.",
  "dataVault.architectureCard.getPostOnly":
    "GET and POST only — PUT/DELETE are not supported; CRUD operations must map onto GET/POST.",
  "dataVault.architectureCard.headersStripped":
    "Response headers are stripped — all metadata must live in the JSON body, not headers.",
  "dataVault.architectureCard.httpsOnly":
    "Caffeine canisters can only make HTTPS outbound calls — no raw TCP, no port 5432.",
  "dataVault.architectureCard.title":
    "Connection Architecture & Platform Constraints",
  "dataVault.clientKey.label": "Client API Key",
  "dataVault.clientKey.placeholder": "Enter or generate a client API key",
  "dataVault.clientKey.reveal": "Show API key",
  "dataVault.clientKey.hide": "Hide API key",
  "dataVault.generateKey.button": "Generate Key",
  "dataVault.testConnection.button": "Test Connection",
  "dataVault.testConnection.success": "Connection test succeeded",
  "dataVault.testConnection.failed": "Connection test failed",
  "dataVault.testConnection.autoCorrected":
    "The API Gateway Health URL was malformed and has been auto-corrected. Saving the corrected URL before testing the connection.",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.title": "URL auto-corrected",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.body":
    "The API Gateway Health URL was malformed and has been auto-corrected. Save the configuration to confirm the corrected URL.",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.dismiss.ariaLabel":
    "Dismiss auto-correction confirmation banner",
  "dataVault.testConnection.testing": "Testing connection…",
  "dataVault.save.button": "Save Configuration",
  "dataVault.saved.message": "Data Vault configuration saved",
  "dataVault.rds.section.title": "AWS RDS / Aurora Configuration",
  "dataVault.rds.section.description":
    "Database engine and version for the AWS-hosted Data Vault endpoint.",
  "dataVault.engine.label": "Database Engine",
  "dataVault.engine.postgresql": "PostgreSQL",
  "dataVault.engine.auroraPostgresql": "Aurora PostgreSQL",
  "dataVault.engineVersion.label": "Engine Version",
  "dataVault.engineVersion.17x": "17.x (Latest Stable - PostgreSQL 17)",
  "dataVault.engineVersion.17_4": "17.4 (PostgreSQL 17.4)",
  "dataVault.engineVersion.17_2": "17.2 (PostgreSQL 17.2)",
  "dataVault.engineVersion.17_0": "17.0 (PostgreSQL 17.0)",
  "dataVault.encryption.badge": "AES-256 Enabled",
  "dataVault.sslmode.warning":
    "sslmode was auto-corrected to require for this connection.",
  "dataVault.dbName.label": "Database Name",
  "dataVault.dbName.placeholder": "Enter database name",
  "dataVault.sessionTokenExpiry.label": "Session Token Expiry",
  "dataVault.sessionTokenExpiry.fifteen_minutes": "15 minutes",
  "dataVault.sessionTokenExpiry.thirty_minutes": "30 minutes",
  "dataVault.sessionTokenExpiry.one_hour": "1 hour",
  "dataVault.sessionTokenExpiry.four_hours": "4 hours",
  "dataVault.sessionTokenExpiry.eight_hours": "8 hours",
  "dataVault.sessionTokenExpiry.twenty_four_hours": "24 hours",
  "dataVault.dataResidency.label": "Data Residency",
  "dataVault.dataResidency.description":
    "Select the regulatory regime governing where patient data is stored.",
  "dataVault.dataResidency.odpc": "ODPC (Kenya Data Protection Act 2019)",
  "dataVault.dataResidency.popia": "POPIA (South Africa)",
  "dataVault.databaseHost.helper":
    "Raw RDS/Aurora TCP hostname. Used by downstream non-canister workers (Lambda/ECS/EC2) connecting via TCP port 5432 with sslmode=require. The canister never opens a TCP socket to this host.",
  "dataVault.databaseHost.label": "Database Host / Connection Endpoint",
  "dataVault.databaseHost.placeholder":
    "database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com",
  "dataVault.backupRegion.label": "Backup Region",
  "dataVault.backupRegion.placeholder": "Select a backup region",
  "dataVault.backupRegion.warning":
    "Backup region is for disaster recovery only. Automatic failover is not enabled — reconfiguration is manual.",
  "dataVault.status.connected": "Connected",
  "dataVault.status.disconnected": "Disconnected",
  "dataVault.status.notTested": "Not Tested",
  "dataVault.status.connection": "Connection",
  "dataVault.status.none": "None",
  "dataVault.status.primaryRegion": "Primary Region",
  "dataVault.status.backupRegion": "Backup Region",
  "dataVault.status.encryption": "Encryption",
  "dataVault.copy.button": "Copy",
  "dataVault.copy.copied": "Copied",
  "dataVault.copy.ariaLabel.databaseHost":
    "Copy Database Host / Connection Endpoint value to clipboard",
  "dataVault.copy.ariaLabel.apiGatewayHealthUrl":
    "Copy API Gateway Health URL value to clipboard",
  "dataVault.copy.ariaLabel.clientApiKey":
    "Copy the currently revealed Client API Key value to clipboard",
  "dataVault.databaseHost.hint":
    "Accepts a raw RDS/Aurora hostname only — no http:// or https:// scheme, no port. This host is never HTTP-pinged by the canister; downstream non-canister workers connect to it over TCP 5432 with sslmode=require.",
  "dataVault.databaseHost.autocorrectHint":
    "Auto-corrected: invalid characters removed",
  "dataVault.apiGatewayHealthUrl.hint":
    "Requires a full https:// URL pointing at an HTTP health endpoint in front of RDS (e.g. an API Gateway /v1/health route) — not the raw RDS host. The canister pings this URL over HTTPS GET with the X-App-Client-Key header.",
  "dataVault.apiGatewayHealthUrl.autocorrectHint":
    "Auto-corrected: invalid characters removed",
  "dataVault.apiGatewayHealthUrl.autocorrectDetail":
    "Removed {count} invalid character(s): {chars}",
  "dataVault.databaseHost.autocorrectDetail":
    "Removed {count} invalid character(s): {chars}",
  "dataVault.autocorrect.char.smartQuote": "smart quote",
  "dataVault.autocorrect.char.nonBreakingSpace": "non-breaking space",
  "dataVault.autocorrect.char.zeroWidthSpace": "zero-width space",
  "dataVault.autocorrect.char.zeroWidthNonJoiner": "zero-width non-joiner",
  "dataVault.autocorrect.char.zeroWidthJoiner": "zero-width joiner",
  "dataVault.autocorrect.char.bom": "BOM",
  "dataVault.autocorrect.char.newline": "newline",
  "dataVault.autocorrect.char.carriageReturn": "carriage return",
  "dataVault.autocorrect.char.tab": "tab",
  "dataVault.autocorrect.char.angleBracket": "angle bracket",
  "dataVault.autocorrect.char.backtick": "backtick",
  "dataVault.autocorrect.char.pipe": "pipe",
  "dataVault.autocorrect.char.other": "other non-URI character",
  "dataVault.autocorrect.char.markdown": "markdown link syntax",
  "dataVault.apiGatewayHealthUrl.error.empty":
    "API Gateway Health URL cannot be empty. Enter a full https:// URL.",
  "dataVault.apiGatewayHealthUrl.error.https":
    "API Gateway Health URL must start with https://. Plain http:// URLs are not accepted.",
  "dataVault.apiGatewayHealthUrl.error.malformed":
    "API Gateway Health URL is not a valid URL. Check the format and try again.",
  "dataVault.clientKey.helper":
    "The X-App-Client-Key value the API Gateway trusts on Test Connection. Stored AES-encrypted at rest; reveal the key before copying it. An empty key causes an auth failure on Test Connection.",
  "dataVault.clientKey.hint":
    "Copy is disabled while the key is masked — reveal the key first so a placeholder is never copied to the clipboard.",
  "dataVault.testConnection.diagnosis.dns":
    "DNS or network unreachable — the canister could not resolve or reach the API Gateway host. Check the hostname spelling, DNS records, and that the endpoint is publicly reachable from the Internet Computer.",
  "dataVault.testConnection.diagnosis.non200":
    "Non-200 response — the API Gateway responded but did not return a healthy status. The endpoint may be up but the health route is returning an error.",
  "dataVault.testConnection.diagnosis.emptyBody":
    "Empty response body — the endpoint returned a status but no body. Response headers are stripped by the platform, so the health status must be returned in the JSON body, not a header. Update the health route to emit JSON.",
  "dataVault.testConnection.diagnosis.auth":
    "401/403 — invalid or missing X-App-Client-Key. The API Gateway rejected the request because the client API key is absent, wrong, or not yet configured. Generate a key in the Data Vault and ensure the gateway trusts it.",
  "dataVault.testConnection.diagnosis.timeout":
    "Request timed out — the API Gateway did not respond within the canister call window. The endpoint may be overloaded, cold-starting, or blocking the canister subnet. Retry, and verify the health route responds quickly.",
  "dataVault.testConnection.diagnosis.generic":
    "Connection test failed. See the status code and response body snippet below for details.",
  "dataVault.testConnection.diagnosis.statusCodeLabel": "HTTP status",
  "dataVault.testConnection.diagnosis.bodyLabel":
    "Response body (first ~200 chars)",
  "dataVault.testConnection.diagnosis.diagnosisLabel": "Diagnosis",
  "compliance.section.title": "Compliance & Governance",
  "compliance.section.subtitle":
    "Statutory and regulatory frameworks governing phelp.ai health agent",
  "compliance.dpa2019.title": "Data Protection Act 2019",
  "compliance.dpa2019.summary":
    "Kenya's Data Protection Act governing the collection, processing, and storage of personal health data.",
  "compliance.digitalHealthAct2023.title": "Digital Health Act 2023",
  "compliance.digitalHealthAct2023.summary":
    "Framework for digital health systems, data exchange standards, and health information governance in Kenya.",
  "compliance.shaPrivacy.title": "SHA Privacy Notice",
  "compliance.shaPrivacy.summary":
    "Social Health Authority privacy notice covering the handling of beneficiary data under the SHA scheme.",
  "compliance.aiTriageGovernance.title": "AI Triage Governance",
  "compliance.aiTriageGovernance.summary":
    "Governance policy for the AI triage assistant, including tokenization, consent, and clinical escalation rules.",
  "compliance.apiLayerReference.title":
    "AWS af-south-1 API Layer — Endpoint Specification & IaC Reference",
  "compliance.apiLayerReference.summary":
    "Endpoint specification, security requirements, and a reference Terraform template for the HTTPS API layer Caffeine calls in af-south-1.",
  "compliance.viewDetails": "View details",
  "compliance.backToList": "Back to compliance documents",
  "ambulance.tracking.push.errorTitle": "Failed to send location",
  "ambulance.tracking.push.errorHint":
    "An error occurred while updating your location. We will retry automatically.",
  "ambulance.tracking.push.activeTitle": "Location is being shared live",
  "ambulance.tracking.push.activeHint":
    "Your device GPS is updating your position on the map.",
  "ambulance.tracking.push.nullLocation": "No location received yet.",
  "rider.portal.title": "Rider Portal",
  "rider.queue.title": "Delivery Queue",
  "rider.otp.handover": "OTP Handover",
  "patient.prescriptions.title": "My Prescriptions",
  "patient.consultation.title": "Telehealth Consultation",
  "patient.adherence.title": "Medication Adherence",
  "systemHealth.title": "System Health Check",
  "systemHealth.runCheck": "Run System Health Check",
  "systemHealth.healthScore": "System Health Score",
  "systemHealth.issueLog.title": "Issue Log",
  "systemHealth.issueLog.file": "File",
  "systemHealth.issueLog.component": "Component",
  "systemHealth.issueLog.error": "Error",
  "systemHealth.issueLog.impact": "Impact",
  "systemHealth.severity.critical": "CRITICAL",
  "systemHealth.severity.warning": "WARNING",
  "systemHealth.severity.optional": "OPTIONAL OPTIMIZATION",
  "systemHealth.filter.all": "All",
  "systemHealth.filter.critical": "Critical",
  "systemHealth.filter.warning": "Warning",
  "systemHealth.filter.optional": "Optional",
  "systemHealth.filter.category": "Category",
  "systemHealth.repair.autoFixAll": "Auto-Fix All Identified Bugs",
  "systemHealth.repair.repairIssue": "Repair Issue",
  "systemHealth.repair.steps.1": "Analyzing error root cause...",
  "systemHealth.repair.steps.2": "Generating code patch & fallback handlers...",
  "systemHealth.repair.steps.3": "Re-compiling application build...",
  "systemHealth.repair.steps.4": "Running regression test...",
  "systemHealth.repair.steps.5":
    "System successfully patched! Health Score restored to 100%.",
  "systemHealth.repair.cancel": "Cancel",
  "systemHealth.repair.close": "Close",
  "systemHealth.repair.inProgress": "Repair in progress...",
  "systemHealth.ledger.title": "Repair History Ledger",
  "systemHealth.ledger.timestamp": "Timestamp",
  "systemHealth.ledger.issue": "Issue",
  "systemHealth.ledger.patch": "Patch Applied",
  "systemHealth.ledger.buildVersion": "Build Version",
  "systemHealth.ledger.outcome": "Outcome",
  "systemHealth.ledger.viewDiff": "View Diff",
  "systemHealth.ledger.empty": "No repair history yet.",
  "systemHealth.rollback.title": "Rollback to Prior Build",
  "systemHealth.rollback.confirm":
    "Are you sure you want to rollback to the prior stable build checkpoint? This action will be recorded in the audit log.",
  "systemHealth.rollback.confirmBtn": "Confirm Rollback",
  "systemHealth.rollback.cancel": "Cancel",
  "systemHealth.override.acknowledge": "Acknowledge",
  "systemHealth.override.wontFix": "Won't Fix",
  "systemHealth.override.acknowledged": "Acknowledged",
  "systemHealth.emptyState": "All systems healthy. No issues detected.",
  "systemHealth.loading": "Running diagnostics...",
  "systemHealth.noIssues": "No issues found",
  "nav.admin.systemHealth": "System Health",
};

const swahili: Dictionary = {
  "app.name": "phelp health",
  "app.tagline": "Afya, wakati muhimu zaidi",
  "nav.dashboard": "Dashibodi",
  "nav.triage": "Triage ya AI",
  "nav.telemedicine": "Tibadawa",
  "nav.pharmacy": "Duka la Dawa",
  "nav.hospitalization": "Kulazwa Hospitalini",
  "nav.profile": "Wasifu",
  "nav.subscription": "Usajili",
  "nav.signin": "Ingia",
  "nav.signout": "Toka",
  "nav.language": "Lugha",
  "emergency.title": "Ambulansi ya Dharura",
  "emergency.subtitle": "Tuma ambulansi kwenye eneo lako mara moja",
  "emergency.location": "Eneo lako",
  "emergency.gettingLocation": "Inapata eneo lako...",
  "emergency.locationDenied":
    "Ruhusa ya eneo imekataliwa. Tafadhali wezesha huduma za eneo.",
  "emergency.nearbyAmbulances": "Ambulansi karibu",
  "emergency.noAmbulances": "Hakuna ambulansi zinazopatikana karibu sasa.",
  "emergency.dispatch": "Tuma Ambulansi",
  "emergency.confirm": "Thibitisha Utumaji",
  "emergency.cancel": "Ghairi",
  "emergency.eta": "Muda wa kuwasili",
  "emergency.unit": "Kitengo",
  "emergency.dispatching": "Inatuma ambulansi...",
  "emergency.dispatchError": "Imeshindwa kutuma ambulansi",
  "emergency.dispatchErrorHint":
    "Tukuweza kufikia mtandao. Tafadhali jaribu tena.",
  "triage.disclaimer":
    "Wakala wa afya wa phelp.ai anatoa mwongozo wa jumla tu na si mbadala wa ushauri, uchunguzi, au matibabu ya kitaalamu. Daima tafuta ushauri wa mtoa huduma wa afya aliye na sifa kuhusu maswali yoyote ya hali ya afya.",
  "triage.acknowledge": "Naelewa na nakubali onyo hili",
  "triage.start": "Anza Triage",
  "triage.continue": "Endelea",
  "triage.language": "Lugha ya triage",
  "triage.severity.low": "Ukali wa chini",
  "triage.severity.moderate": "Ukali wa kati",
  "triage.severity.severe": "Ukali mkubwa — tafuta matibabu mara moja",
  "common.save": "Hifadhi",
  "common.cancel": "Ghairi",
  "common.confirm": "Thibitisha",
  "common.loading": "Inapakia...",
  "common.error": "Hitilafu imetokea",
  "common.retry": "Jaribu tena",
  "landing.heroTitle": "Afya, wakati muhimu zaidi",
  "landing.heroSubtitle":
    "Triage inayotumia AI, tibadawa, na utumaji wa ambulansi ya dharura — iliyojengwa kwa Kenya. Jisajili kwa KES 182/wiki na upate huduma ndani ya dakika.",
  "landing.cta": "Anza",
  "landing.ctaSecondary": "Ingia",
  "landing.featureTriage": "Triage ya AI",
  "landing.featureTelemedicine": "Tibadawa",
  "landing.featureEmergency": "Ambulansi ya Dharura",
  "landing.featureTriageDesc":
    "Tathmini ya dalili iliyoongozwa kwa Kiingereza au Kiswahili, na kuingiza viashiria vya mwili na alama za ukali.",
  "landing.featureTelemedicineDesc":
    "Pandisha kwa daktari aliye na leseni kwa ushauri wa sauti au video, na dawa za kidijitali.",
  "landing.featureEmergencyDesc":
    "Bofya mara moja kutuma ambulansi iliyo karibu kwenye eneo lako na muda wa kuwasili wa moja kwa moja.",
  "triage.describe.feel":
    "Eleza jinsi unavyojis kwa maneno yako mwenyewe. Unaweza kuandika au kutumia sauti.",
  "triage.followup.loading": "AI inafikiri...",
  "triage.thinking": "Inafikiri...",
  "triage.thinking.hint.analyzing": "Inachambua dalili zako...",
  "triage.thinking.hint.warning": "Inakagua ishara za hatari...",
  "triage.thinking.hint.preparing": "Inaandaa tathmini yako...",
  "triage.voice.listening": "Inasikiliza...",
  "triage.voice.unsupported":
    "Ingizo la sauti haliwezekani kwenye kivinjari hiki. Tafadhali andika jibu lako.",
  "triage.voice.error":
    "Ingizo la sauti limekosa. Tafadhali angalia kipaza sauti chako na ujaribu tena.",
  "triage.voice.outputToggle.on": "Sauti imewashwa",
  "triage.voice.outputToggle.off": "Sauti imezimwa",
  "triage.voice.replay": "Cheza tena",
  "triage.voice.speaking": "Anazungumza...",
  "triage.voice.noMaleVoice":
    "Inatumia sauti ya kawaida — hakuna sauti ya kiume iliyopatikana kwenye kifaa hiki.",
  "triage.finish.continue": "Endelea",
  "triage.conversation.title": "Mazungumzo",
  "triage.conversation.empty":
    "Hakuna maswali yaliyojibiwa bado. Mazungumzo yataonekana hapa.",
  "triage.conversation.ai": "Dr. Love",
  "triage.conversation.you": "Wewe",
  "triage.aiError.title": "Wakala wa AI hapatikani",
  "triage.aiError.configureKey":
    "Tafadhali weka funguo sahihi ya OpenAI API katika Mipangilio ili kuwasha Wakala wa AI.",
  "triage.aiError.openSettings": "Fungua Mipangilio ya AI",
  "triage.aiError.maintenanceTitle": "Dr. Love hayupo kwa sasa",
  "triage.aiError.maintenanceNotice":
    "Dr. Love kwa sasa anafanyiwa matengenezo. Tafadhali wasiliana na usaidizi wa mfumo au msimamizi wako.",
  "triage.session.authRequired.title": "Ingia kuanza kikao chako",
  "triage.session.authRequired.body":
    "Lazima uingie kama mwanachama aliyesajiliwa kuanza kikao cha tathmini cha Dr. Love. Ingia au jisajili kuendelea.",
  "triage.session.authRequired.signIn": "Ingia",
  "triage.session.authRequired.register": "Jisajili",
  "triage.session.transient.title": "Imeshindwa kuanza kikao chako",
  "triage.session.transient.body":
    "Tulishindwa kumfikia Dr. Love kwa sasa. Hii kwa kawaida ni tatizo la muda la muunganisho — tafadhali jaribu tena.",
  "triage.session.retry": "Jaribu Tena",
  "triage.session.ackError.title": "Imeshindwa kuthibitisha onyo",
  "triage.session.ackError.body":
    "Uthibitisho wa onyo haukupita. Tafadhali jaribu tena ili Dr. Love aweze kupokea ujumbe wako.",
  "triage.session.noAccount.title":
    "Unahitaji akaunti ya mwanachama kutumia Dr. Love",
  "triage.session.noAccount.body":
    "Umeingia, lakini hatukuweza kupata wasifu wa mgonjwa unaohusiana na akaunti yako. Jisajili kama mwanachama kuanza kikao cha tathmini.",
  "triage.session.accountLoadFailed.title": "Tulishindwa kupakia akaunti yako",
  "triage.session.accountLoadFailed.body":
    "Hitilafu fulani ilitokea wakati wa kuchota wasifu wako wa mwanachama. Tafadhali jaribu tena — kama tatizo linaendelea, toka kisha ingia tena.",
  "triage.session.preparing.title": "Tunatayarisha kikao chako",
  "triage.session.preparing.body":
    "Tunahakikisha muunganisho wako na Dr. Love. Huchukua muda mfupi tu — tafadhali subiri wakati kikao chako kinatayarishwa.",
  "register.title": "Chagua jinsi utakavyotumia phelp health",
  "register.subtitle":
    "Chagua kiolesura kinachokufaa. Utaingia kwa nambari yako ya simu na nenosiri baada ya kuchagua.",
  "register.member.title": "Mwanachama",
  "register.member.desc":
    "Wagonjwa wanaotafuta huduma — triage, tibadawa, duka la dawa, na ambulansi.",
  "register.provider.title": "Mtoa Huduma",
  "register.provider.desc":
    "Madaktari, maduka ya dawa, hospitali, na waendeshaji wa ambulansi.",
  "register.staff.title": "Wafanyakazi",
  "register.staff.desc":
    "Wafanyakazi wa phelp health — wahandisi wa kesi, watendaji, na ofisi ya nyuma.",
  "register.continue": "Endelea",
  "register.back": "Rudi",
  "register.common.scrollForSubmit": "Sogeza chini kuwasilisha",
  "register.loginPrompt": "Tayari una akaunti? Ingia",
  "register.signInInstead": "Ingia badala yake",
  "register.alreadyHaveAccount": "Tayari una akaunti? Ingia",
  "register.member.formTitle": "Usajili wa mwanachama",
  "register.member.formDesc":
    "Tuambie jina lako, simu, na kitambulisho cha kitaifa ili kujiunga na phelp health.",
  "register.member.name": "Jina kamili",
  "register.member.phone": "Nambari ya simu",
  "register.member.nationalId": "Kitambulisho cha kitaifa",
  "register.member.submit": "Jisajili kama mwanachama",
  "register.provider.formTitle": "Usajili wa mtoa huduma",
  "register.provider.formDesc":
    "Jisajilisha kitendo chako, duka la dawa, hospitali, au huduma ya ambulansi.",
  "register.provider.type": "Aina ya mtoa huduma",
  "register.provider.type.doctor": "Daktari",
  "register.provider.type.pharmacy": "Duka la dawa",
  "register.provider.type.hospital": "Hospitali",
  "register.provider.type.ambulance": "Mwendeshaji wa ambulansi",
  "register.provider.name": "Jina la mtoa huduma",
  "register.provider.regNumber": "Nambari ya usajili",
  "register.provider.region": "Mkoa",
  "register.provider.phone": "Simu (hiari)",
  "register.provider.specialization": "Taaluma (madaktari)",
  "register.provider.affiliatedHospital":
    "Hospitali na tawi lililounganishwa (madaktari)",
  "register.provider.hospital": "Hospitali",
  "register.provider.hospitalPlaceholder": "Chagua hospitali",
  "register.provider.branch": "Tawi",
  "register.provider.branchPlaceholder": "Chagua tawi",
  "register.provider.branchOptional": "Hiari",
  "register.provider.noBranch": "Hakuna tawi maalum",
  "register.provider.additionalHospitals": "Hospitali za ziada",
  "register.provider.additionalHospitalsDesc":
    "Ambatisha daktari huyu kwenye hospitali moja au zaidi za ziada. Kila uambatishaji huanza kusubiri uthibitisho.",
  "register.provider.addAdditionalHospital": "Ongeza hospitali",
  "register.provider.additionalHospitalPlaceholder": "Chagua hospitali",
  "register.provider.additionalHospitalBranch": "Tawi (hiari)",
  "register.provider.additionalHospitalBranchPlaceholder": "Chagua tawi",
  "register.provider.removeAdditionalHospital": "Ondoa",
  "register.provider.additionalHospitalEmpty":
    "Hakuna hospitali za ziada zilizoambatishwa bado.",
  "register.provider.branches": "Matawi (hospitali)",
  "register.provider.branchesDesc":
    "Ongeza tawi moja au zaidi kwa hospitali hii. Iacha wazi ikiwa ni mahali pamoja.",
  "register.provider.addBranch": "Ongeza tawi",
  "register.provider.removeBranch": "Ondoa",
  "register.provider.branchNamePlaceholder": "Jina la tawi (mfano Westlands)",
  "register.provider.bedInventory": "Idadi ya vitanda (hospitali)",
  "register.provider.vehicleCount": "Idadi ya magari (ambulansi)",
  "register.provider.vehicleType": "Aina ya gari (ambulansi)",
  "register.provider.ambulanceLiveLocationNote":
    "Eneo la moja kwa moja linachukuliwa kutoka kifaa chako baada ya usajili — hakuna pini inayohitajika.",
  "register.provider.kmhflCode": "Msimbo wa KMHFL",
  "register.provider.kmhflPlaceholder": "Ingiza msimbo wa kituo cha KMHFL",
  "register.provider.kmhflHelper":
    "Msimbo wa Orodha ya Vituo vya Afya ya Kenya",
  "register.provider.kmhflLookupPending": "Inatafuta kituo...",
  "register.provider.kmhflError": "Utafutaji wa KMHFL umeshindwa",
  "register.provider.kmhflLookupError":
    "Kituo hakipatikani katika usajili wa KMHFL",
  "register.provider.kmhflResolved": "Kituo kimehakikiwa",
  "register.provider.kmhflRequired": "Msimbo wa KMHFL unahitajika",
  "register.provider.facilityLevel": "Kiwango cha Kituo",
  "register.provider.facilityLevelPlaceholder": "Chagua kiwango cha kituo",
  "register.provider.facilityLevelRequired": "Kiwango cha kituo kinahitajika",
  "register.provider.facilityLevelHelper":
    "Kiwango 2-6 kulingana na uainishaji wa vituo vya Kenya",
  "register.provider.regNumberHelper":
    "Nambari ya udhibiti wa KMPDC (mfano KMPDC/PR/24082)",
  "register.provider.suggestion.title": "Kituo cha Diani kilichopendekezwa",
  "register.provider.suggestion.facilityMatch":
    "Diani Beach Hospital imegundulika",
  "register.provider.suggestion.facilityMatchDesc":
    "Tumetambua kituo cha eneo la Diani. Tumia kodi ya KMHFL iliyothibitishwa, kiwango, eneo, nambari ya KMPDC, na pini ya GPS, au endelea kuandika kubadilisha.",
  "register.provider.suggestion.acceptFacility":
    "Tumia maelezo ya kituo cha Diani",
  "register.provider.suggestion.dismiss": "Futa",
  "register.provider.suggestion.doctorMatch": "Daktari wa Diani amegundulika",
  "register.provider.suggestion.doctorMatchDesc":
    "Tumetambua daktari wa eneo la Diani. Tumia nambari ya KMPDC iliyothibitishwa, taaluma, eneo, na SHA-PUID, au endelea kuandika kubadilisha.",
  "register.provider.suggestion.acceptDoctor":
    "Tumia maelezo ya daktari wa Diani",
  "register.provider.suggestion.appliedFacility":
    "Maelezo ya kituo cha Diani yametumika — hariri sehemu yoyote inavyohitajika",
  "register.provider.suggestion.appliedDoctor":
    "Maelezo ya daktari wa Diani yametumika — hariri sehemu yoyote inavyohitajika",
  "register.provider.kmhflLookupFailedManual":
    "Utafutaji wa KMHFL umeshindwa. Unaweza bado kuwasilisha kwa kuingiza jina la kituo, kiwango, na eneo mwenyewe.",
  "register.provider.submit": "Jisajili kama mtoa huduma",
  "register.staff.formTitle": "Usajili wa wafanyakazi",
  "register.staff.formDesc":
    "Wasilisha maelezo yako kwa idhini ya msimamizi. Utapata ufikiaji ukithibitishwa.",
  "register.staff.name": "Jina kamili",
  "register.staff.phone": "Nambari ya simu",
  "register.staff.nationalid.label": "Kitambulisho cha Taifa",
  "register.staff.nationalid.placeholder":
    "Ingiza Kitambulisho chako cha Taifa",
  "register.staff.role": "Nafasi ya wafanyakazi",
  "register.staff.role.caseHandler": "Mhandisi wa Kesi",
  "register.staff.role.ceo": "CEO",
  "register.staff.role.hr": "HR",
  "register.staff.role.accountant": "Mhasibu",
  "register.staff.role.marketing": "Masoko",
  "register.staff.role.sales": "Mauzo",
  "register.staff.role.admin": "Msimamizi",
  "register.staff.submit": "Wasilisha kwa idhini",
  "register.staff.pendingNotice":
    "Ombi lako linasubiri idhini ya msimamizi. Utaelekezwa ukithibitishwa.",
  "register.staff.error.alreadyExists":
    "Tayari una ombi la usajili wa wafanyakazi linalosubiri. Tafadhali subiri idhini ya msimamizi kabla ya kujaribu tena.",
  "register.staff.error.unauthorized":
    "Lazima uingie kwa kutumia Internet Identity ili kujiandikisha kama mfanyakazi. Tumia kitufe cha kuingia hapo juu kujithibitisha, kisha wasilisha maelezo yako.",
  "register.staff.signInRequiredTitle": "Kuingia kunahitajika",
  "register.staff.signInRequiredDesc":
    "Usajili wa wafanyakazi hutumia Internet Identity kuthibitisha utambulisho wako. Ingia ili kuendelea.",
  "register.staff.signInButton": "Ingia kwa Internet Identity",
  "register.staff.masterAdminGrantedToast":
    "Ufikiaji wa msimamizi mkuu umetolewa",
  "interface.member": "Mwanachama",
  "interface.provider": "Mtoa Huduma",
  "interface.staff": "Wafanyakazi",
  "interface.member.tagline": "Afya yako, mikononi mwako",
  "interface.provider.tagline": "Utoaji wa huduma, uliopangwa",
  "interface.staff.tagline": "Endesha mtandao",
  "pending.title": "Idhini inasubiri",
  "pending.subtitle":
    "Usajili wako wa wafanyakazi unasubiri idhini ya msimamizi. Angalia tena hivi karibuni.",
  "pending.status": "Hali",
  "pending.checkAgain": "Angalia tena",
  "pending.signout": "Toka",
  "pending.approved": "Usajili wako umethibitishwa. Inaelekeza…",
  "pending.rejected":
    "Usajili wako umekataliwa. Tafadhali wasiliana na msimamizi wako.",
  "map.gpsPin": "Pini ya GPS",
  "map.searchPlaceholder": "Tafuta eneo kwa jina…",
  "map.searchButton": "Tafuta",
  "map.searching": "Inatafuta…",
  "map.geocoding": "Inatafuta maelezo ya eneo…",
  "map.geocodeError":
    "Imeshindwa kupata mkoa na anwani kwa eneo hili. Unaweza kuwasilisha kwa mikono.",
  "map.searchError":
    "Utafutaji umeshindwa. Jaribu tena au weka pini kwa mikono.",
  "map.noResults": "Hakuna maeneo yaliyolingana na jina hilo. Jaribu tena.",
  "map.regionAutofilled": "Mkoa umewekwa otomatiki kutoka ramani",
  "map.addressAutofilled": "Anwani imewekwa otomatiki kutoka ramani",
  "map.useGps": "Tumia Eneo Langu la GPS Sasa",
  "map.locating": "Inafafuta eneo…",
  "map.pickGps": "Chukua nafasi ya GPS",
  "map.lookupMap": "Tafuta kwenye ramani",
  "map.confirmLocation": "Thibitisha eneo",
  "map.changeLocation": "Badilisha",
  "map.deniedHint":
    "GPS haipatikani. Jaribu kutafuta kwenye ramani badala yake.",
  "map.capturedAddress": "Anwani iliyokamatwa",
  "map.capturedCoords": "Viwiano",
  "facilities.location.title": "Tafuta karibu",
  "facilities.location.description":
    "Tumia eneo lako la sasa au weka pini kupata vituo vya karibu zaidi.",
  "facilities.location.locationSet": "Eneo limewekwa",
  "facilities.location.areaLabel": "Au ingiza jina la eneo / eneo",
  "facilities.location.areaPlaceholder": "mfano Nairobi, Westlands",
  "facilities.location.setManually": "Weka eneo kwa mikono",
  "facilities.location.invalidCoords": "Ingiza latitudo na longitudo halali.",
  "facilities.location.areaSet": "Eneo limewekwa kwa {area}",
  "triage.diagnosis.title": "Tathmini ya Awali",
  "triage.diagnosis.disclaimer":
    "Hii ni tathmini ya awali iliyoandaliwa na AI kwa madhumuni ya taarifa tu na sio uaguzi wa kitabibu. Daima shauriana na mtoa huduma wa afya aliye na sifa.",
  "triage.diagnosis.conditions": "Hali Zinazowezekana",
  "triage.diagnosis.redFlags": "Bendera Nyekundu",
  "triage.diagnosis.severity": "Ukali",
  "triage.diagnosis.recommendation": "Mapendekezo",
  "triage.diagnosis.speakWithDoctor": "Je, ungependa kuongea na daktari?",
  "triage.diagnosis.yes": "Ndiyo, nunganishe",
  "triage.diagnosis.no": "Hapana, sio sasa",
  "triage.diagnosis.allocating": "Inatafuta daktari anayepatikana...",
  "triage.diagnosis.allocated": "Umeunganishwa na",
  "triage.diagnosis.noDoctor":
    "Hakuna daktari anayepatikana sasa. Ombi lako limewekwa kwenye foleni.",
  "triage.diagnosis.preliminary":
    "Tathmini ya awali ya AI — sio uaguzi wa kitabibu",
  "triage.diagnosis.possibleCauses": "Sababu Zinazowezekana",
  "triage.diagnosis.homeRemedies": "Matibabu ya Nyumbani",
  "triage.diagnosis.whenToSeeDoctor": "Wakati wa Kuona Daktari",
  "triage.diagnosis.severity.green": "Kijani — jali mwenyewe",
  "triage.diagnosis.severity.amber": "Manjano — ona daktari",
  "triage.diagnosis.severity.red": "Nyekundu — dharura",
  "triage.diagnosis.urgent": "Ya Dharura",
  "triage.doctorSelect.title": "Chagua daktari",
  "triage.doctorSelect.subtitle":
    "Kulingana na triage yako, madaktari hawa ni wa kufaa zaidi. Chagua mmoja kuanza ushauri wako.",
  "triage.doctorSelect.noCandidates":
    "Hakuna madaktari wanaopatikana kwa sasa. Tafadhali jaribu tena baadaye.",
  "triage.doctorSelect.backToResults": "Rudi kwenye matokeo",
  "triage.doctorSelect.rank": "Hadhi ya kufaa #",
  "triage.doctorSelect.specialization": "Taaluma",
  "triage.doctorSelect.hospital": "Hospitali",
  "triage.doctorSelect.branch": "Tawi",
  "triage.doctorSelect.availability.online": "Anapatikana sasa",
  "triage.doctorSelect.availability.offline": "Hapatikani",
  "triage.doctorSelect.availability.busy": "Kwenye simu nyingine",
  "triage.doctorSelect.matchRationale": "Kwanini daktari huyu",
  "triage.doctorSelect.select": "Chagua daktari huyu",
  "triage.doctorSelect.selected": "Amechaguliwa",
  "aiConfig.title": "Usanidi wa AI",
  "aiConfig.status": "Hali ya Sasa",
  "aiConfig.provider": "Mtoa Huduma",
  "aiConfig.apiKey": "Ufunguo wa API",
  "aiConfig.model": "Modeli",
  "aiConfig.save": "Hifadhi",
  "aiConfig.clear": "Futa",
  "aiConfig.keySet": "Ufunguo umewekwa",
  "aiConfig.keyNotSet": "Ufunguo haujawekwa",
  "aiConfig.savedSuccess": "Imehifadhiwa kwa mafanikio",
  "aiConfig.clearedSuccess": "Imefutwa kwa mafanikio",
  "aiConfig.saveFailed": "Imeshindwa kuhifadhi",
  "aiConfig.clearFailed": "Imeshindwa kufuta",
  "aiConfig.providerAnthropic": "Anthropic Claude",
  "aiConfig.providerOpenai": "OpenAI GPT",
  "aiConfig.providerGoogle": "Google Gemini",
  "aiConfig.accessDenied": "Ufikiaji umekataliwa",
  "aiConfig.openaiRequired": "Ufunguo wa API wa OpenAI unahitajika",
  "aiConfig.openaiRequiredHint":
    "Wakala wa afya anatumia OpenAI. Ingiza ufunguo wako wa API kuwezesha uchambuzi wa kliniki.",
  "aiConfig.configureKeyLink": "Sanidi ufunguo wa API",
  "aiConfig.providerOpenaiNote":
    "OpenAI inaendesha wakala wa afya wa phelp.ai.",
  "aiConfig.providerOpenaiBadge": "OpenAI",
  "aiConfig.apiKeyRequired": "Ufunguo wa API unahitajika",
  "aiConfig.statusOpenaiActive": "OpenAI ni mtoa huduma aliye hai.",
  "aiConfig.statusKeyRequiredHint":
    "Ingiza ufunguo wako wa API wa OpenAI katika Mipangilio ya AI kuwezesha wakala wa afya.",
  "aiSettings.title": "Usanidi wa wakala wa afya wa phelp.ai",
  "aiSettings.status.connected": "Wakala wa afya wa AI ameunganishwa",
  "aiSettings.status.notConfigured": "Wakala wa afya wa AI bado haujasanidiwa",
  "aiSettings.apiKey.label": "Ufunguo wa API wa OpenAI",
  "aiSettings.apiKey.placeholder": "sk-...",
  "aiSettings.save": "Hifadhi ufunguo wa API",
  "aiSettings.saving": "Inahifadhi...",
  "aiSettings.success":
    "Ufunguo wa API umehifadhiwa — wakala wa afya sasa amewashwa",
  "aiSettings.error":
    "Haikuweza kuhifadhi ufunguo wa API. Tafadhali jaribu tena.",
  "aiSettings.help":
    "Ufunguo huu huendesha majibu ya kliniki ya AI kutoka kwa wakala wa afya wa phelp.ai. Bila huo, wakala hurudi kwenye hali ya nje ya mtandao iliyo mdogo.",
  "aiSettings.triageBanner.text": "Wakala wa afya wa AI bado haujasanidiwa.",
  "aiSettings.triageBanner.link":
    "Ongeza ufunguo wa API wa OpenAI kuwezesha uchambuzi kamili wa kliniki.",
  "aiSettings.savedKey.label": "Ufunguo wa API uliohifadhiwa",
  "aiSettings.savedKey.persisted":
    "Ufunguo umehifadhiwa kwa kudumu — unavusisha uwekaji upya na unabaki umehifadhiwa kwenye kanister.",
  "aiSettings.savedKey.masked": "Ufunguo uliofichwa",
  "hospitalization.lookup.title": "Utafutaji wa Kituo na Mgonjwa",
  "hospitalization.lookup.subtitle":
    "Thibitisha kituo dhidi ya Orodha Kuu ya Vituo vya Kenya kupitia usajili wa HIE. Wakala huchukua tokeni otomatiki na kufanya utafutaji kwa hatua moja.",
  "hospitalization.lookup.environment.label": "Mazingira",
  "hospitalization.lookup.environment.sandbox": "Sandbox",
  "hospitalization.lookup.environment.uat": "UAT",
  "hospitalization.lookup.environment.production": "Uzalishaji",
  "hospitalization.lookup.identifier.label": "UPI / Kitambulisho",
  "hospitalization.lookup.identifier.placeholder":
    "Weka UPI au nambari ya mwanachama (mfano KMP-000123)",
  "hospitalization.lookup.button": "Tafuta",
  "hospitalization.lookup.stepper.idle": "Haina kazi",
  "hospitalization.lookup.stepper.fetchingToken": "Inapata tokeni",
  "hospitalization.lookup.stepper.tokenAcquired": "Tokeni imepokewa",
  "hospitalization.lookup.stepper.lookupRunning": "Utafutaji unaendelea",
  "hospitalization.lookup.stepper.done": "Imekamilika",
  "hospitalization.lookup.stepper.failed": "Imeshindwa",
  "hospitalization.lookup.error.401":
    "Hauruhusiwi (401) — tokeni ya HIE imekataliwa. Tafadhali jaribu tena kuthibitisha upya.",
  "hospitalization.lookup.error.403":
    "Hauruhusiwi (403) — akaunti hii haina ruhusa ya kuuliza usajili huu katika mazingira yaliyochaguliwa.",
  "hospitalization.lookup.error.404":
    "Haijapatikana (404) — hakuna kituo au mwanachama unaolingana na kitambulisho hicho.",
  "hospitalization.lookup.error.generic":
    "Kosa la HTTP {{status}} — ombi la usajili limeshindwa. Tafadhali jaribu tena.",
  "hospitalization.lookup.retry": "Jaribu tena",
  "hospitalization.lookup.diagnostics.title": "Uchunguzi",
  "hospitalization.lookup.diagnostics.commandLabel":
    "Amri ya dfx canister call",
  "hospitalization.lookup.diagnostics.copy": "Nakili",
  "hospitalization.lookup.diagnostics.copied": "Imenakiliwa",
  "hospitalization.lookup.diagnostics.lastTokenExchange":
    "Matokeo ya mwisho ya ubadilishaji wa tokeni",
  "hospitalization.lookup.diagnostics.lastLookupResult":
    "Matokeo ya mwisho ya utafutaji",
  "hospitalization.lookup.result.fid": "Kitambulisho cha Kituo (FID)",
  "hospitalization.lookup.result.facilityName": "Jina la kituo",
  "hospitalization.lookup.result.facilityLevel": "Kiwango cha kituo",
  "hospitalization.lookup.result.region": "Mkoa",
  "hospitalization.lookup.result.kephLevel": "Kiwango cha KEPH",
  "hospitalization.lookup.result.verifiedAt": "Imethibitishwa saa",
  "chat.assistant.name": "Msaidizi wa Phelp Health",
  "chat.assistant.greeting":
    "Habari! Mimi ni msaidizi wa Phelp Health. Ninaweza kujibu maswali kuhusu jinsi ya kutumia programu — usajili, uhifadhi wa miadi, triage, bili, na kupata vipengele. Ninaweza kukusaidia vipi?",
  "chat.assistant.placeholder": "Uliza kuhusu kutumia programu...",
  "chat.assistant.thinking": "Msaidizi anaandika...",
  "chat.assistant.error":
    "Samahani, sikuweza kufikia huduma ya msaada sasa hivi. Tafadhali jaribu tena au wasiliana na mwakilishi wa huduma kwa wateja.",
  "chat.assistant.decline":
    "Ninaweza kusaidia tu na maswali ya programu ya Phelp Health. Kwa maswali ya afya au dalili, tafadhali tumia wakala wa afya wa phelp.ai kwenye ukurasa wa Triage.",
  "chat.escalate.button": "Wasiliana na mwakilishi wa huduma kwa wateja",
  "chat.escalate.confirmation":
    "Ombi lako limetumwa kwa mwakilishi wa huduma kwa wateja. Atajibu hapa hivi karibuni.",
  "chat.escalate.formTitle": "Wasiliana na mwakilishi wa huduma kwa wateja",
  "chat.escalate.connectError":
    "Imeshindikana kukuhusisha na mwakilishi wa huduma. Tafadhali jaribu tena.",
  "chat.title": "Msaada na Usaidizi",
  "chat.button.ariaLabel": "Funga mazungumzo ya msaada",
  "chat.form.nameLabel": "Jina lako",
  "chat.form.namePlaceholder": "Andika jina lako",
  "chat.form.phoneLabel": "Nambari ya simu",
  "chat.form.phonePlaceholder": "Andika nambari ya simu",
  "chat.form.subjectLabel": "Mada",
  "chat.form.subjectPlaceholder": "Unahitaji msaada kuhusu nini?",
  "chat.form.categoryLabel": "Kategoria",
  "chat.form.messageLabel": "Ujumbe",
  "chat.form.messagePlaceholder": "Eleza tatizo lako...",
  "chat.form.startButton": "Anza mazungumzo",
  "chat.form.starting": "Inaanza...",
  "chat.form.requiredError": "Tafadhali jaza sehemu zote kuanza mazungumzo.",
  "chat.form.startError":
    "Imeshindikana kuanza mazungumzo. Tafadhali jaribu tena.",
  "chat.thread.empty": "Hakuna ujumbe bado. Salimu hapa chini.",
  "chat.thread.inputPlaceholder": "Andika ujumbe...",
  "chat.thread.sendButton": "Tuma ujumbe",
  "chat.thread.sendError": "Ujumbe haukuweza kutumwa.",
  "chat.thread.active": "Mazungumzo yanaendelea",
  "chat.thread.replyHint": "Kwa kawaida tunajibu ndani ya dakika",
  "chat.close.ariaLabel": "Funga mazungumzo",
  "chat.category.general": "Mambo ya kawaida",
  "chat.category.billing": "Bili",
  "chat.category.dispatch": "Upelelezi",
  "chat.category.clinical": "Kliniki",
  "chat.category.technical": "Kiufundi",
  "chat.category.emergency": "Dharura",
  "signin.title": "Ingia",
  "signin.subtitle": "Karibu tena. Ingia kwa nambari yako ya simu na nenosiri.",
  "signin.phone": "Nambari ya simu",
  "signin.phonePlaceholder": "mfano +254712345678",
  "signin.password": "Nenosiri",
  "signin.passwordPlaceholder": "Andika nenosiri lako",
  "signin.nationalid.label": "Kitambulisho cha Taifa",
  "signin.nationalid.placeholder": "Ingiza Kitambulisho chako cha Taifa",
  "signin.staff.toggle": "Ingia kama mfanyakazi",
  "signin.member.toggle": "Ingia kama mwanachama",
  "signin.staff.hint":
    "Wafanyakazi wanapaswa kuweka Kitambulisho chao cha Taifa pamoja na simu na nenosiri.",
  "signin.submit": "Ingia",
  "signin.submitting": "Inaingia...",
  "signin.forgotPassword": "Umesahau nenosiri?",
  "signin.remember": "Nikumbuke",
  "signin.forgotSavedCredentials": "Sahau vitambulisho vilivyohifadhiwa",
  "signin.createAccount": "Huna akaunti? Unda moja",
  "signin.or": "au",
  "signin.registerPrompt": "Huna akaunti? Jisajili",
  "signin.error.invalidCredentials":
    "Nambari ya simu au nenosiri si sahihi. Tafadhali jaribu tena.",
  "signin.error.memberNotFound":
    "Hakuna akaunti inayopatikana kwa nambari hiyo ya simu. Tafadhali jisajili kwanza.",
  "signin.error.accountIncomplete":
    "Akaunti yako haijakamilika. Tafadhali wasiliana na usaidizi ili kurekebisha usajili wako.",
  "signin.error.generic":
    "Tukuweza kuku-ingiza sasa hivi. Tafadhali jaribu tena.",
  "signin.error.staffDetectionFailed":
    "Hatukuweza kuthibitisha usajili wako wa wafanyakazi. Tafadhali jaribu tena, au wasiliana na msimamizi ikiwa tatizo linaendelea.",
  "signin.error.backendUnavailable":
    "Hatukuweza kufikia huduma sasa hivi. Tafadhali angalia muunganisho wako na ujaribu tena.",
  "register.error.connectionFailed":
    "Hatukuweza kufikia huduma kukamilisha usajili wako. Tafadhali angalia muunganisho wako na ujaribu tena.",
  "forgotPassword.title": "Weka upya nenosiri lako",
  "forgotPassword.desc":
    "Weka nambari yako ya simu iliyoandikishwa kupokea tokeni ya kuweka upya, kisha chagua nenosiri jipya.",
  "forgotPassword.phone": "Nambari ya simu",
  "forgotPassword.phonePlaceholder": "mfano +254712345678",
  "forgotPassword.requestToken": "Omba tokeni ya kuweka upya",
  "forgotPassword.requesting": "Inaomba...",
  "forgotPassword.tokenLabel": "Tokeni ya kuweka upya",
  "forgotPassword.tokenPlaceholder": "Bandika tokeni uliyopokea",
  "forgotPassword.newPassword": "Nenosiri jipya",
  "forgotPassword.newPasswordPlaceholder": "Andika nenosiri lako jipya",
  "forgotPassword.submit": "Weka upya nenosiri",
  "forgotPassword.submitting": "Inaweka upya...",
  "forgotPassword.success":
    "Nenosiri lako limewekwa upya. Sasa unaweza kuingia kwa nenosiri jipya.",
  "forgotPassword.error.tokenInvalid":
    "Tokeni ya kuweka upya si sahihi. Tafadhali omba mpya.",
  "forgotPassword.error.tokenExpired":
    "Tokeni ya kuweka upya imekwisha muda. Tafadhali omba mpya.",
  "forgotPassword.error.memberNotFound":
    "Hakuna akaunti inayopatikana kwa nambari hiyo ya simu.",
  "forgotPassword.error.generic":
    "Tukuweza kuweka upya nenosiri lako sasa hivi. Tafadhali jaribu tena.",
  "forgotPassword.backToSignIn": "Rudi kwenye kuingia",
  "register.member.password": "Nenosiri (hiari)",
  "register.member.passwordPlaceholder":
    "Iacha wazi kutumia Kitambulisho cha Kitaifa",
  "register.member.passwordHelper":
    "Iacha wazi kutumia Kitambulisho chako cha Kitaifa kama nenosiri",
  "member.action.triage.label": "Anza Triage ya AI",
  "member.action.triage.desc": "Tathmini dalili zako",
  "member.action.telemedicine.label": "Tibadamu",
  "member.action.telemedicine.desc": "Ona daktari sasa",
  "member.action.pharmacy.label": "Famasia",
  "member.action.pharmacy.desc": "Pata famasia karibu",
  "member.action.hospitalization.label": "Kulazwa Hospitalini",
  "member.action.hospitalization.desc": "Kulazwa na bili",
  "member.action.crowdfunding.label": "Mfuko wa Kusaidiana",
  "member.action.crowdfunding.desc": "Kusanya fedha za matibabu",
  "member.action.profile.label": "Wasifu",
  "member.action.profile.desc": "Maelezo yako",
  "member.action.consent.label": "Ridhaa",
  "member.action.consent.desc": "Dhibiti ridhaa zako",
  "member.action.subscription.label": "Usajili",
  "member.action.subscription.desc": "KES 182/wiki",
  "member.action.dashboard.label": "Dashibodi",
  "member.action.dashboard.desc": "Muhtasari",
  "staff.role.caseHandler": "Mshughulikiaji wa Kesi",
  "staff.role.admin": "Msimamizi",
  "staff.role.doctor": "Daktari",
  "staff.role.pharmacist": "Mfamasia",
  "staff.role.hospital": "Hospitali",
  "staff.role.ambulance": "Ambulansi",
  "staff.role.telemedicine": "Tibadamu",
  "staff.section.activeCases": "Kesi zinazoendelea",
  "staff.section.workload": "Kazi",
  "staff.section.pendingApprovals": "Idhini za wafanyakazi zinazosubiri",
  "staff.section.erpDashboard": "Dashibodi ya ERP",
  "staff.approvals.title": "Foleni ya idhini za wafanyakazi",
  "staff.approvals.description":
    "Kagua na uidhinishe au kukataa maombi ya usajili wa wafanyakazi yote ya kazi tofauti.",
  "staff.approvals.column.name": "Jina",
  "staff.approvals.column.phone": "Simu",
  "staff.approvals.column.nationalId": "Kitambulisho cha Taifa",
  "staff.approvals.column.role": "Nafasi iliyoombwa",
  "staff.approvals.column.submittedAt": "Iliyowasilishwa",
  "staff.approvals.approve": "Idhinisha",
  "staff.approvals.reject": "Kataa",
  "staff.approvals.empty":
    "Hakuna idhini za wafanyakazi zinazosubiri. Foleni ni wazi.",
  "staff.approvals.toast.approved": "Mfanyakazi ameidhinishwa",
  "staff.approvals.toast.rejected": "Mfanyakazi amekataliwa",
  "staff.approvals.toast.failed": "Imeshindwa: {message}",
  "staff.approvals.rejectionReason": "Sababu ya kukataa",
  "staff.approvals.audit.title": "Kumbukumbu ya Uidhinishaji",
  "staff.approvals.audit.description":
    "Historia ya utekelezaji wa uidhinishaji na kukataa",
  "staff.approvals.audit.column.approver": "Muidhinishaji",
  "staff.approvals.audit.column.target": "Mfanyikazi",
  "staff.approvals.audit.column.phone": "Simu",
  "staff.approvals.audit.column.role": "Wastani",
  "staff.approvals.audit.column.action": "Kitendo",
  "staff.approvals.audit.column.timestamp": "Muda",
  "staff.approvals.audit.empty": "Hakuna maingizo ya kumbukumbu bado",
  "staff.approvals.audit.action.approve": "Imeidhinishwa",
  "staff.approvals.audit.action.reject": "Imekataliwa",
  "staff.approvals.audit.action.revoke": "Imebatilishwa",
  "staff.approvals.revoke.button": "Batilisha Uadmin",
  "staff.approvals.revoke.confirmTitle": "Thibitisha Ubatilishaji wa Uadmin",
  "staff.approvals.revoke.confirmMessage":
    "Je, una uhakika unataka kubatilisha mamlaka ya admin kwa mfanyikazi huyu? Atarudishwa kwenye hali ya kusubiri na anaweza kuidhinishwa tena baadaye.",
  "staff.approvals.revoke.confirm": "Ndio, Batilisha",
  "staff.approvals.revoke.cancel": "Ghairi",
  "staff.approvals.revoke.toast.success":
    "Mamlaka ya admin zimebatilishwa kwa mafanikio",
  "staff.approvals.revoke.toast.failed":
    "Imeshindwa kubatilisha mamlaka ya admin",
  "staff.approvals.revoke.notSuperAdmin":
    "Ni Antony James pekee anayeweza kubatilisha mamlaka ya admin",
  "staff.approvals.revoke.cannotRevokeSelf":
    "Huwezi kubatilisha mamlaka yako mwenyewe",
  "staff.approvals.revoke.section.title": "Maafisa walioidhinishwa",
  "staff.approvals.revoke.section.description":
    "Batilisha mamlaka ya admin kwa admin aliyekubaliwa. Waliobatilishwa warudishwa kwenye hali ya kusubiri.",
  "landing.feature.triage.title": "Triage ya AI",
  "landing.feature.triage.desc":
    "Tathmini ya dalili kwa msaada wa wakala wa afya phelp.ai",
  "landing.feature.telemedicine.title": "Tibadamu",
  "landing.feature.telemedicine.desc": "Ona daktari popote",
  "landing.feature.facilities.title": "Vituo",
  "landing.feature.facilities.desc": "Hospitali na famasia karibu nawe",
  "landing.feature.subscription.title": "Usajili",
  "landing.feature.subscription.desc": "Bima ya afya KES 182/wiki",
  "landing.section.careTitle": "Huduma inayokukutia ulipo",
  "landing.section.careDesc":
    "Kutoka triage hadi kulazwa, PhelpHealth inakunganisha na huduma.",
  "landing.section.subscribeTitle": "Jisajili kwa KES 182/wiki",
  "landing.section.subscribeDesc":
    "Bima ya afya nafuu kwa wewe na wategemezi wako.",
  "emergency.broadcastInfo.subtitle": "· Tangaza kwa ambulansi zote karibu",
  "emergency.broadcastInfo.title": "Umtumaji wa mtindo wa Uber",
  "emergency.broadcastInfo.body":
    "Ombi lako lina tangazwa kwa ambulansi zote karibu. Ya kwanza kukubali hupata uteuzi.",
  "telemedicine.diagnosis.rankLabel": "Nafasi #{rank}",
  "telemedicine.eligibility.title": "Uthibitisho wa ustahili",
  "telemedicine.eligibility.subtitle":
    "Thibitisha ustahili wa mgonjwa kwenye mpango wa SHA kabla ya ushauri.",
  "telemedicine.eligibility.verified": "Imethibitishwa",
  "telemedicine.eligibility.inactive": "Haijachukuliwa",
  "telemedicine.eligibility.pending": "Inasubiri",
  "telemedicine.eligibility.expired": "Imeisha",
  "telemedicine.eligibility.unknown": "Haijulikani",
  "telemedicine.eligibility.lastVerified": "Imethibitishwa mwisho {time}",
  "telemedicine.eligibility.lastVerifiedNever": "Haijawahi kuthibitishwa",
  "telemedicine.eligibility.reverify": "Thibitisha tena sasa",
  "telemedicine.eligibility.reverifySuccess": "Ustahili umethibitishwa tena",
  "telemedicine.eligibility.reverifyError":
    "Imeshindwa kuthibitisha ustahili tena",
  "telemedicine.eligibility.required":
    "Andika nambari ya uanachama ya mgonjwa kuthibitisha ustahili wa SHA.",
  "telemedicine.billing.title": "Maliza ziara na toa bili",
  "telemedicine.billing.subtitle":
    "Maliza ushauri na tengeneza dai la tibadamu la SHA.",
  "telemedicine.billing.completeButton": "Maliza ziara na wasilisha dai",
  "telemedicine.billing.completing": "Inamaliza ziara…",
  "telemedicine.billing.success":
    "Ziara imemalizika. Dai {ref} limewasilishwa.",
  "telemedicine.billing.error": "Imeshindwa kumaliza ziara",
  "telemedicine.billing.claimRef": "Namba ya dai",
  "telemedicine.billing.noClaim": "Hakuna dai lililotengenezwa",
  "telemedicine.billing.amount": "Jumla ya bili (KES)",
  "telemedicine.billing.diagnosis": "Misimbo ya ICD-11 ya ugonjwa (kwa koma)",
  "telemedicine.billing.procedures": "Misimbo ya taratibu (kwa koma)",
  "telemedicine.billing.prescriptions": "Misimbo ya dawa (kwa koma)",
  "telemedicine.doctors.title": "Madaktari Waliopo",
  "telemedicine.doctors.subtitle":
    "Angalia madaktari waliopo kwa ushauri wa telemedicine",
  "telemedicine.doctors.searchPlaceholder": "Tafuta kwa jina la daktari...",
  "telemedicine.doctors.filterSpecialization": "Taaluma",
  "telemedicine.doctors.filterHospital": "Hospitali",
  "telemedicine.doctors.allSpecializations": "Taaluma zote",
  "telemedicine.doctors.allHospitals": "Hospitali zote",
  "telemedicine.doctors.connect": "Unganisha",
  "telemedicine.doctors.noResults":
    "Hakuna madaktari waliopatikana. Jaribu kubadilisha chujio au tumia mtiririko wa kuunganisha.",
  "telemedicine.doctors.useConnectFlow":
    "Tumia kuunganisha otomatiki badala yake",
  "telemedicine.doctors.browseDoctors": "Angalia madaktari",
  "telemedicine.doctors.verified": "Imethibitishwa",
  "telemedicine.doctors.pending": "Inasubiri uthibitisho",
  "telemedicine.doctors.hospitals": "Hospitali",
  "telemedicine.doctors.region": "Mkoa",
  "telemedicine.doctors.specialization": "Taaluma",
  "hospital.doctors.title": "Madaktari katika hospitali hii",
  "hospital.doctors.attachExisting": "Ambatisha daktari aliyeopo",
  "hospital.doctors.registerNew": "Sajili daktari mpya",
  "hospital.doctors.registrationNumber": "Namba ya usajili ya daktari",
  "hospital.doctors.verify": "Thibitisha",
  "hospital.doctors.detach": "Tenganisha",
  "hospital.doctors.noDoctors":
    "Hakuna madaktari waliyoambatishwa kwenye hospitali hii bado.",
  "hospital.doctors.primary": "Mkuu",
  "hospital.doctors.consultant": "Mshauri",
  "hospital.doctors.verified": "Imethibitishwa",
  "hospital.doctors.pending": "Inasubiri uthibitisho",
  "hospital.doctors.attachNotFound":
    "Daktari hajapatikana kwa namba hiyo ya usajili.",
  "hospital.doctors.attachSuccess": "Daktari ameambatishwa kwa fanaka.",
  "hospital.doctors.registerSuccess": "Daktari amesajiliwa kwa fanaka.",
  "hospital.doctors.verifySuccess": "Uambatishaji wa daktari umethibitishwa.",
  "hospital.doctors.detachSuccess": "Daktari ametengwa kutoka hospitali hii.",
  "hospital.doctors.attachExistingHelper":
    "Ingiza namba ya usajili ya KMPDC ya daktari kumambatisha kwenye hospitali hii.",
  "hospital.doctors.name": "Jina la daktari",
  "hospital.doctors.specialization": "Taaluma",
  "hospital.doctors.branch": "Tawi",
  "hospital.doctors.region": "Mkoa",
  "hospital.doctors.shaPuid": "SHA PUID",
  "hospital.doctors.attach": "Ambatisha",
  "hospital.doctors.register": "Sajili",
  "hospital.doctors.attached": "Ameambatishwa",
  "subscription.toast.success": "Usajili umeanza",
  "subscription.toast.error": "Usajili haukuweza kuanza",
  "register.member.successToast":
    "Karibu, {name}! Umesajiliwa kwa nambari ya simu {phone}. Sasa unaweza kuingia kwa kutumia nambari hiyo ya simu na nenosiri lako. Inakuelekeza kwenye dashibodi yako…",
  "register.staff.successToast":
    "Karibu, {name}! Usajili wako wa wafanyakazi umewasilishwa kwa nambari ya simu {phone} na Kitambulisho cha Taifa {nationalId}. Idhini ya msimamizi inahitajika kabla huwezi kuingia kwa kutumia vitambulisho hivyo. Inakuelekeza…",
  "register.provider.successToast":
    "Karibu, {name}! Akaunti yako ya mtoa huduma imesajiliwa kwa nambari ya simu {phone}. Sasa unaweza kuingia kwa kutumia nambari hiyo ya simu na nenosiri lako. Inakuelekeza kwenye dashibodi yako…",
  "emergency.guestSubtitle":
    "Huhitaji kujiunga — andika nambari yako ya simu na tutatangaza kwa ambulansi zilizo karibu.",
  "emergency.guestPhoneLabel": "Nambari yako ya simu",
  "emergency.guestPhoneError":
    "Tafadhali andika nambari sahihi ya simu ili ambulansi ziweza kukufikia.",
  "emergency.guestPhoneHint":
    "Tutatumia hii kuratibu kuchukua. Hakuna akaunti inayohitajika.",
  "emergency.guestBroadcastBody":
    "Tunatangaza dharura yako kwa ambulansi zote karibu. Ya kwanza kukubali hupata uteuzi.",
  "subscription.channel.airtelMoney.label": "Airtel Money",
  "subscription.channel.airtelMoney.desc":
    "Pochi ya Airtel — inakuja hivi karibuni",
  "subscription.channel.tkash.label": "T-Kash",
  "subscription.channel.tkash.desc": "Pochi ya Telkom — inakuja hivi karibuni",
  "nav.member.dependents.link": "Wategemezi",
  "nav.member.doctors": "Madaktari",
  "nav.member.sessions": "Vikao Vyo Hai",
  "nav.staff.ambulances.link": "Ambulansi",
  "nav.admin.facilityImport": "Ingiza Taarifa za Vituo",
  "nav.admin.branchManagement": "Usimamizi wa Tawi",
  "nav.admin.marketingCalendar": "Kalenda ya Wiki",
  "nav.admin.analytics": "Uchanganuzi",
  "profile.dependents.title": "Wategemezi",
  "profile.dependents.subtitle":
    "Dhibiti wanafamilia waliohifadhiwa chini akaunti yako",
  "profile.dependents.add": "Ongeza mtegemezi",
  "profile.dependents.addTitle": "Ongeza mtegemezi",
  "profile.dependents.editTitle": "Hariri mtegemezi",
  "profile.dependents.edit": "Hariri",
  "profile.dependents.remove": "Ondoa",
  "profile.dependents.save": "Hifadhi",
  "profile.dependents.cancel": "Ghairi",
  "profile.dependents.confirmRemove": "Ondoa mtegemezi huyu?",
  "profile.dependents.confirmRemoveDescription":
    "Hii itaondoa mtegemezi kwa kudumu kutoka akaunti yako. Kitendo hiki hakiwezi kurudishwa.",
  "profile.dependents.confirmRemoveConfirm": "Ndiyo, ondoa",
  "profile.dependents.confirmRemoveCancel": "Endelea",
  "profile.dependents.field.name": "Jina kamili",
  "profile.dependents.field.relationship": "Uhusiano",
  "profile.dependents.field.birthDate": "Tarehe ya kuzaliwa",
  "profile.dependents.field.gender": "Jinsia",
  "profile.dependents.field.phone": "Simu (hiari)",
  "profile.dependents.field.nationalId": "Kitambulisho cha taifa (hiari)",
  "profile.dependents.fields.name": "Jina kamili",
  "profile.dependents.fields.relationship": "Uhusiano",
  "profile.dependents.fields.relationshipPlaceholder": "Chagua uhusiano",
  "profile.dependents.fields.birthDate": "Tarehe ya kuzaliwa",
  "profile.dependents.fields.gender": "Jinsia",
  "profile.dependents.fields.genderPlaceholder": "Chagua jinsia",
  "profile.dependents.fields.phone": "Simu (hiari)",
  "profile.dependents.fields.nationalId": "Kitambulisho cha taifa (hiari)",
  "profile.dependents.relationship.spouse": "Mke/Mume",
  "profile.dependents.relationship.child": "Mtoto",
  "profile.dependents.relationship.parent": "Mzazi",
  "profile.dependents.relationship.other": "Mwingine",
  "profile.dependents.relationships.spouse": "Mke/Mume",
  "profile.dependents.relationships.child": "Mtoto",
  "profile.dependents.relationships.parent": "Mzazi",
  "profile.dependents.relationships.sibling": "Kaka/Dada",
  "profile.dependents.relationships.other": "Mwingine",
  "profile.dependents.gender.male": "Me",
  "profile.dependents.gender.female": "Ke",
  "profile.dependents.gender.other": "Nyingine",
  "profile.dependents.genders.male": "Me",
  "profile.dependents.genders.female": "Ke",
  "profile.dependents.genders.other": "Nyingine",
  "profile.dependents.empty.title": "Hakuna wategemezi bado",
  "profile.dependents.empty.description":
    "Ongeza wanafamilia waliohifadhiwa chini akaunti yako kuanza.",
  "profile.dependents.empty.add": "Ongeza mtegemezi wa kwanza",
  "profile.dependents.toast.added": "Mtegemezi ameongezwa",
  "profile.dependents.toast.updated": "Mtegemezi amesasishwa",
  "profile.dependents.toast.removed": "Mtegemezi ameondolewa",
  "profile.dependents.toast.error": "Hitilafu imetokea",
  "profile.dependents.editDependents": "Hariri wategemezi",
  "member.action.dependents.label": "Dhibiti wategemezi",
  "member.action.dependents.desc":
    "Ongeza au ondoa wanafamilia kwenye akaunti yako",
  "member.action.dependents.description":
    "Ongeza au ondoa wanafamilia kwenye akaunti yako",
  "profile.dependents.loading": "Inapakia...",
  "profile.dependents.submitting": "Inahifadhi...",
  "profile.dependents.removing": "Inaondoa...",
  "profile.dependents.error.nameRequired": "Jina linahitajika",
  "profile.dependents.error.relationshipRequired": "Uhusiano unahitajika",
  "profile.dependents.error.genderRequired": "Jinsia inahitajika",
  "profile.dependents.error.phoneFormat":
    "Andika nambari sahihi ya simu (mf. 0712345678 au +254712345678)",
  "profile.dependents.error.nationalIdFormat":
    "Kitambulisho cha taifa lazima kiwe namba ya tarakimu 6 hadi 10",
  "profile.dependents.error.birthDateFuture":
    "Tarehe ya kuzaliwa haiwezi kuwa baadaye",
  "profile.dependents.error.duplicateName":
    "Mtegemezi mwenye jina hili tayari yupo",
  "hr.tab.bulk": "Usajili wa Wingi",
  "hr.bulk.title": "Usajili wa wingi wa madaktari",
  "hr.bulk.description":
    "Bandika safu moja kwa kila daktari (jina, nambari ya usajili, SHA PUID, tawi, taaluma) na wasajili wote kwenye hospitali moja kwa hatua moja.",
  "hr.bulk.hospitalLabel": "Hospitali",
  "hr.bulk.hospitalPlaceholder": "Chagua hospitali",
  "hr.bulk.noHospitals":
    "Hakuna hospitali zilizosajiliwa bado. Sajili hospitali kwanza.",
  "hr.bulk.addRow": "Ongeza safu",
  "hr.bulk.removeRow": "Ondoa",
  "hr.bulk.registerAll": "Sajili wote",
  "hr.bulk.registering": "Inasajili...",
  "hr.bulk.col.name": "Jina",
  "hr.bulk.col.regNumber": "Nambari ya usajili",
  "hr.bulk.col.puid": "SHA PUID",
  "hr.bulk.col.branch": "Tawi",
  "hr.bulk.col.specialization": "Taaluma",
  "hr.bulk.col.status": "Hali",
  "hr.bulk.placeholder.name": "Dkt. Jane Doe",
  "hr.bulk.placeholder.regNumber": "KMP-000123",
  "hr.bulk.placeholder.puid": "PUID-ABC-001",
  "hr.bulk.placeholder.branch": "Westlands",
  "hr.bulk.placeholder.specialization": "Kadiolojia",
  "hr.bulk.error.nameRequired": "Jina linahitajika",
  "hr.bulk.error.regNumberRequired": "Nambari ya usajili inahitajika",
  "hr.bulk.error.puidRequired": "SHA PUID inahitajika",
  "hr.bulk.error.branchRequired": "Tawi linahitajika",
  "hr.bulk.error.specializationRequired": "Taaluma inahitajika",
  "hr.bulk.summary.registered": "Wamesajiliwa",
  "hr.bulk.summary.failed": "Wameshindwa",
  "hr.bulk.summary.total": "Jumla",
  "hr.bulk.summary.title": "Muhtasari wa usajili",
  "hr.bulk.summary.empty":
    "Sajili madaktari kuona muhtasari wa mafanikio na makosa hapa.",
  "hr.bulk.rowSuccess": "Amesajiliwa (ID #{{id}})",
  "hr.bulk.rowFailure": "Ameshindwa: {{error}}",
  "hr.bulk.toast.success": "Madaktari wote wamesajiliwa kwa mafanikio",
  "hr.bulk.toast.partial":
    "{{registered}} kati ya {{total}} wamesajiliwa ({{failed}} wameshindwa)",
  "hr.bulk.toast.failure": "Usajili wa wingi umeshindwa",
  "hr.bulk.noRows": "Ongeza angalau safu moja ya daktari kusajili.",
  "hr.bulk.selectHospitalFirst": "Tafadhali chagua hospitali kwanza.",
  "hr.bulk.invalidRows":
    "Tafadhali kamilisha sehemu zote zinazohitajika kwenye kila safu kabla ya kusajili.",
  "provider.doctor.shaPuid.label":
    "Kitambulisho cha Kipekee cha Mtaalamu cha SHA (PUID)",
  "provider.doctor.shaPuid.helper":
    "Kitambulisho cha kipekee kilichotolewa kwako na Mamlaka ya Afya ya Jamii (SHA). Kinahitajika kwenye kila madai inayowasilishwa kwa injini ya madai ya DHI.",
  "provider.doctor.shaPuid.notSet": "Haijawekwa bado",
  "provider.doctor.shaPuid.notSetHelper":
    "PUID ya SHA itaonekana hapa mara itakapokamatwa wakati wa usajili. Madai haziwezi kuwasilishwa hadi kiwekwe.",
  "provider.doctor.shaPuid.loading": "Inapakia PUID yako ya SHA…",
  "provider.hospital.shaFid.label": "Kitambulisho cha Kituo cha SHA (FID)",
  "provider.hospital.shaFid.helper":
    "Kitambulisho cha kipekee cha kituo kilichotolewa kwa hospitali hii na Mamlaka ya Afya ya Jamii (SHA). Kinahitajika kwenye kila madai inayowasilishwa kwa injini ya madai ya DHI.",
  "provider.hospital.shaFid.notSet": "Haijawekwa bado",
  "provider.hospital.shaFid.notSetHelper":
    "FID ya SHA ya hospitali itaonekana hapa mara itakapokamatwa wakati wa usajili. Madai haziwezi kuwasilishwa hadi kiwekwe.",
  "hospital.preauth.section.title": "Iliyoidhinishwa mapema ya SHA",
  "hospital.preauth.section.subtitle":
    "Thibitisha ustahili wa mgonjwa wa SHA, kisha wasilisha ombi la idhini mapema na ufuate kuidhinishwa kwake.",
  "hospital.preauth.eligibility.verified": "Ustahili umethibitishwa",
  "hospital.preauth.eligibility.inactive": "Ustahili hauwezi",
  "hospital.preauth.eligibility.pending": "Ustahili unasubiri",
  "hospital.preauth.eligibility.expired": "Ustahili umeisha",
  "hospital.preauth.eligibility.unknown": "Ustahili haijulikani",
  "hospital.preauth.eligibility.lastVerified": "Imethibitishwa mwisho {{when}}",
  "hospital.preauth.eligibility.lastVerifiedNever": "Haijathibitishwa bado",
  "hospital.preauth.eligibility.reverify": "Thibitisha tena sasa",
  "hospital.preauth.eligibility.reverifySuccess":
    "Ustahili umethibitishwa tena kwa mafanikio.",
  "hospital.preauth.eligibility.reverifyError":
    "Imeshindwa kuthibitisha ustahili tena. Tafadhali jaribu tena.",
  "hospital.preauth.eligibility.required":
    "Thibitisha ustahili kabla ya kuwasilisha ombi la idhini mapema.",
  "hospital.preauth.submit.button": "Wasilisha idhini mapema",
  "hospital.preauth.submit.success": "Ombi la idhini mapema limewasilishwa.",
  "hospital.preauth.submit.error":
    "Imeshindwa kuwasilisha ombi la idhini mapema. Tafadhali jaribu tena.",
  "hospital.preauth.status.pending": "Inasubiri",
  "hospital.preauth.status.approved": "Imeidhinishwa",
  "hospital.preauth.status.rejected": "Imekataliwa",
  "hospital.preauth.status.draft": "Rasimu",
  "hospital.preauth.status.submitted": "Imewasilishwa",
  "hospital.preauth.status.accepted": "Imekubaliwa",
  "hospital.preauth.status.paid": "Imelipwa",
  "hospital.preauth.status.partial": "Imelipwa kiasi",
  "hospital.preauth.refresh.button": "Onyesha hali",
  "hospital.preauth.refresh.success": "Hali ya madai imeonyeshwa.",
  "hospital.preauth.refresh.error":
    "Imeshindwa kuonyesha hali ya madai. Tafadhali jaribu tena.",
  "hospital.preauth.claimRef.label": "Rejeleo la madai",
  "hospital.preauth.noClaim":
    "Hakuna ombi la idhini mapema lililowasilishwa bado.",
  "hospital.preauth.submitting": "Inawasilisha…",
  "hospital.preauth.refreshing": "Inaonyesha…",
  "provider.pharmacy.shaPharmacyId.label":
    "Kitambulisho cha Duka la Dawa cha SHA",
  "provider.pharmacy.shaPharmacyId.helper":
    "Kitambulisho cha kipekee cha duka la dawa kilichotolewa na Mamlaka ya Afya ya Jamii (SHA). Kinahitajika kwenye kila madai inayowasilishwa kwa injini ya madai ya DHI wakati wa kulipia dawa zilizogawiwa.",
  "provider.pharmacy.shaPharmacyId.notSet": "Haijawekwa bado",
  "provider.pharmacy.shaPharmacyId.notSetHelper":
    "Kitambulisho cha Duka la Dawa cha SHA kitaonekana hapa mara kitakapokamatwa wakati wa usajili. Madai haziwezi kuwasilishwa hadi kiwekwe.",
  "compliance.claims.create.title": "Unda Madai ya SHA",
  "compliance.claims.create.subtitle":
    "Tengeneza kifurushi cha madai cha FHIR R4 kwa ajili ya kukutana na mgonjwa. Kamate vitambulisho vya kipekee vilivyotolewa na SHA kwa mtoa huduma anayelipia, utambulisho wa ICD-11, na mistari ya huduma yenye misimbo ya kingatio.",
  "compliance.claims.create.section.patient": "Mgonjwa",
  "compliance.claims.create.section.provider": "Mtoa huduma anayelipia",
  "compliance.claims.create.section.diagnosis": "Ugonjwa (ICD-11)",
  "compliance.claims.create.section.lineItems": "Mistari ya huduma",
  "compliance.claims.create.section.period": "Kipindi cha kulia",
  "compliance.claims.create.section.review": "Kagua na wasilisha",
  "compliance.claims.create.patient.searchLabel": "Tafuta mgonjwa",
  "compliance.claims.create.patient.searchPlaceholder":
    "Jina au nambari ya uanachama (mfano KMP-000123)",
  "compliance.claims.create.patient.searchButton": "Tafuta",
  "compliance.claims.create.patient.searching": "Inatafuta…",
  "compliance.claims.create.patient.notFound":
    "Hakuna mgonjwa aliyepatikana kwa kitambulisho hicho.",
  "compliance.claims.create.patient.memberNumber": "Nambari ya uanachama",
  "compliance.claims.create.patient.fullName": "Jina kamili",
  "compliance.claims.create.patient.scheme": "Mpango",
  "compliance.claims.create.patient.status": "Hali",
  "compliance.claims.create.patient.error":
    "Utafutaji wa mgonjwa umeshindwa. Tafadhali jaribu tena.",
  "compliance.claims.create.provider.type": "Aina ya mtoa huduma",
  "compliance.claims.create.provider.type.hospitalDoctor":
    "Hospitali / Daktari",
  "compliance.claims.create.provider.type.pharmacy": "Duka la Dawa",
  "compliance.claims.create.provider.select": "Mtoa huduma anayelipia",
  "compliance.claims.create.provider.placeholder": "Chagua mtoa huduma",
  "compliance.claims.create.provider.shaId": "Kitambulisho cha SHA",
  "compliance.claims.create.provider.noSelection":
    "Chagua mtoa huduma kuona kitambulisho chake cha kipekee cha SHA.",
  "compliance.claims.create.diagnosis.searchLabel": "Tafuta ICD-11",
  "compliance.claims.create.diagnosis.searchPlaceholder":
    "Msimbo au neno (mfano CA40.0, malaria)",
  "compliance.claims.create.diagnosis.empty":
    "Tafuta msimbo wa ICD-11 kuongeza ugonjwa.",
  "compliance.claims.create.diagnosis.added": "Ongeza",
  "compliance.claims.create.diagnosis.remove": "Ondoa",
  "compliance.claims.create.lineItems.code": "Msimbo wa kingatio",
  "compliance.claims.create.lineItems.tariff": "Ada (KES)",
  "compliance.claims.create.lineItems.servicedStart": "Huduma kutoka",
  "compliance.claims.create.lineItems.servicedEnd": "Huduma hadi",
  "compliance.claims.create.lineItems.add": "Ongeza mstari wa huduma",
  "compliance.claims.create.lineItems.remove": "Ondoa",
  "compliance.claimDetail.adjudication.title": "Mchanganuo wa uamuzi",
  "compliance.claimDetail.adjudication.subtitle":
    "Kiasi kilichoidhinishwa na SHA, malipo ya mgonjwa, na pengo la ufadhili kwa madai haya.",
  "compliance.claimDetail.adjudication.totalBilled": "Jumla ya bili",
  "compliance.claimDetail.adjudication.shaApproved": "Imeidhinishwa na SHA",
  "compliance.claimDetail.adjudication.patientCopay": "Malipo ya mgonjwa",
  "compliance.claimDetail.adjudication.fundingGap": "Pengo la ufadhili",
  "compliance.claimDetail.adjudication.status": "Hali ya uamuzi",
  "compliance.claimDetail.adjudication.status.fullApproval": "Idhini kamili",
  "compliance.claimDetail.adjudication.status.partialApproval":
    "Idhini ya sehemu",
  "compliance.claimDetail.adjudication.status.rejection": "Kukataliwa",
  "compliance.claimDetail.adjudication.notAdjudicated":
    "Madai haya bado hayajaidhinishwa.",
  "compliance.claimDetail.adjudication.loading":
    "Inapakia mchanganuo wa uamuzi…",
  "compliance.claimDetail.gap.banner.partialTitle":
    "Idhini ya sehemu — pengo la ufadhili limegunduliwa",
  "compliance.claimDetail.gap.banner.partialBody":
    "SHA imeidhinisha {{approved}} kati ya {{billed}}. Pengo la {{gap}} linabaki kwa mgonjwa. Kampeni ya ufadhili wa pengo inaweza kufunika tofauti.",
  "compliance.claimDetail.gap.banner.fullTitle":
    "Idhini kamili — hakuna pengo la ufadhili",
  "compliance.claimDetail.gap.banner.fullBody":
    "SHA imeidhinisha kiasi chote cha bili. Hakuna haja ya ufadhili wa pengo.",
  "compliance.claimDetail.gap.banner.rejectionTitle":
    "Madai yamekataliwa — ufadhili wa pengo haupatikani",
  "compliance.claimDetail.gap.banner.rejectionBody":
    "SHA imekataza madai haya. Tatua sababu za ukatali kabla ya kuomba ufadhili wa pengo.",
  "compliance.claimDetail.gap.banner.rejectionCodes": "Misimbo ya ukatali",
  "compliance.claimDetail.gap.banner.rejectionReasons": "Sababu za ukatali",
  "compliance.claimDetail.gap.campaign.label": "Kampeni ya ufadhili wa pengo",
  "compliance.claimDetail.gap.campaign.viewLink": "Tazama kampeni",
  "compliance.claimDetail.gap.campaign.none":
    "Hakuna kampeni ya ufadhili wa pengo iliyoundwa bado.",
  "compliance.claimDetail.gap.requestManualButton": "Oomba Ufadhili wa Pengo",
  "compliance.claimDetail.gap.requestManualPending": "Inaomba…",
  "compliance.claimDetail.gap.notifyBillingButton": "Arifu Idara ya Bili",
  "compliance.claimDetail.gap.notifyBillingPending": "Inaarifu…",
  "compliance.claimDetail.gap.toast.triggerSuccess":
    "Ufadhili wa pengo umeanzishwa otomatiki kwa {{ref}}.",
  "compliance.claimDetail.gap.toast.triggerError":
    "Imeshindwa kuanzisha ufadhili wa pengo otomatiki: {{error}}",
  "compliance.claimDetail.gap.toast.manualSuccess":
    "Ufadhili wa pengo umehitajika kwa {{ref}}.",
  "compliance.claimDetail.gap.toast.manualError":
    "Imeshindwa kuomba ufadhili wa pengo: {{error}}",
  "compliance.claimDetail.gap.toast.notifyBillingSuccess":
    "Timu ya bili imearifiwa kuhusu pengo la ufadhili kwa {{ref}}.",
  "compliance.claimDetail.gap.toast.notifyBillingError":
    "Imeshindwa kuarifu timu ya bili: {{error}}",
  "compliance.claims.create.lineItems.empty":
    "Ongeza angalau mstari mmoja wa huduma wenye msimbo wa kingatio.",
  "compliance.claims.create.lineItems.placeholder": "Chagua msimbo wa kingatio",
  "compliance.claims.create.period.billableStart": "Kulia kutoka",
  "compliance.claims.create.period.billableEnd": "Kulia hadi",
  "compliance.claims.create.period.hint":
    "Kipindi cha kulia kinashughulikia kukutana kote; servicedPeriod ni kwa kila mstari.",
  "compliance.claims.create.review.total": "Jumla ya madai",
  "compliance.claims.create.review.totalLabel": "Jumla ya madai (KES)",
  "compliance.claims.create.review.type": "Aina ya madai",
  "compliance.claims.create.review.type.preauth": "Uidhinishaji wa awali",
  "compliance.claims.create.review.type.claim": "Taasisi / kitaalamu",
  "compliance.claims.create.submit": "Unda madai",
  "compliance.claims.create.submitting": "Inaunda…",
  "compliance.claims.create.cancel": "Ghairi",
  "compliance.claims.create.success": "Madai {{ref}} yameundwa",
  "compliance.claims.create.error":
    "Imeshindwa kuunda madai. Tafadhali jaribu tena.",
  "compliance.claims.create.error.patientRequired": "Chagua mgonjwa kwanza.",
  "compliance.claims.create.error.providerRequired":
    "Chagua mtoa huduma anayelipia kwanza.",
  "compliance.claims.create.error.diagnosisRequired":
    "Ongeza angalau ugonjwa mmoja wa ICD-11.",
  "compliance.claims.create.error.lineItemRequired":
    "Ongeza angalau mstari mmoja wa huduma ya kingatio.",
  "compliance.claims.create.error.periodRequired":
    "Weka tarehe zote mbili za kipindi cha kulia.",
  "compliance.claims.create.error.totalInvalid":
    "Jumla ya madai lazima iwe kubwa kuliko sufuri.",
  "facility.onboarding.dashboard.title": "Kituo Changu",
  "facility.onboarding.dashboard.subtitle":
    "Dhibiti vituo vyako vilivyounganishwa na hali ya muunganisho",
  "facility.onboarding.dashboard.empty.title": "Hakuna kituo bado",
  "facility.onboarding.dashboard.empty.cta": "Jiunge na kituo chako cha kwanza",
  "facility.onboarding.dashboard.card.name": "Kituo",
  "facility.onboarding.dashboard.card.mfl": "Msimbo wa MFL",
  "facility.onboarding.dashboard.card.level": "Kiwango",
  "facility.onboarding.dashboard.card.adapter": "Kibanio",
  "facility.onboarding.dashboard.card.status": "Hali",
  "facility.onboarding.dashboard.card.view": "Tazama Maelezo",
  "facility.onboarding.dashboard.card.test": "Jaribu Muunganisho",
  "facility.onboarding.dashboard.card.region": "Mkoa",
  "facility.onboarding.dashboard.card.empanelment": "Hali ya Ushirikiano",
  "facility.onboarding.wizard.title": "Jiunge na Kituo",
  "facility.onboarding.wizard.step.identification":
    "Hatua ya 1: Utambulisho wa Kituo",
  "facility.onboarding.wizard.step.endpoints":
    "Hatua ya 2: Nukta za Muunganisho",
  "facility.onboarding.wizard.step.handshake":
    "Hatua ya 3: Kupima na Kuthibitisha",
  "facility.onboarding.wizard.mfl.label": "Msimbo wa MFL / FID",
  "facility.onboarding.wizard.mfl.placeholder":
    "Ingiza msimbo wa Orodha ya Vituo",
  "facility.onboarding.wizard.mfl.lookup": "Tafuta Kituo",
  "facility.onboarding.wizard.mfl.looking": "Inatafuta...",
  "facility.onboarding.wizard.mfl.found.name": "Jina la Kituo",
  "facility.onboarding.wizard.mfl.found.level": "Kiwango cha Kituo",
  "facility.onboarding.wizard.mfl.found.address": "Anwani",
  "facility.onboarding.wizard.mfl.notFound":
    "Kituo hakijapatikana kwenye Usajili wa HIE Kenya",
  "facility.onboarding.wizard.endpoints.webhook.label":
    "URL ya Webhook ya Utoaji",
  "facility.onboarding.wizard.endpoints.webhook.placeholder":
    "https://hmis.hospital.co.ke/api/v1/fhir-listener",
  "facility.onboarding.wizard.endpoints.hmisBaseUrl.label":
    "Nukta ya Msingi ya API ya HMIS",
  "facility.onboarding.wizard.endpoints.hmisBaseUrl.placeholder":
    "https://hmis.hospital.co.ke/api/v1",
  "facility.onboarding.wizard.endpoints.hmisApiKey.label":
    "Tokeni ya API ya HMIS",
  "facility.onboarding.wizard.endpoints.hmisApiKey.placeholder":
    "Ingiza tokeni ya API",
  "facility.onboarding.wizard.endpoints.adapterMode.label": "Hali ya Kibanio",
  "facility.onboarding.wizard.endpoints.adapterMode.directFhir":
    "API ya FHIR R4 Moja kwa Moja",
  "facility.onboarding.wizard.endpoints.adapterMode.directFhir.desc":
    "Kwa hospitali za kidijitali zenye OpenMRS, KeHMIS, au HMIS maalum",
  "facility.onboarding.wizard.endpoints.adapterMode.portalMode":
    "Hali ya Portal",
  "facility.onboarding.wizard.endpoints.adapterMode.portalMode.desc":
    "Kwa kliniki zisizo na API; maagizo na rufaa zinapatikana kwenye dashibodi",
  "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector":
    "Viunganishi Vilivyojengwa",
  "facility.onboarding.wizard.endpoints.adapterMode.prebuiltConnector.desc":
    "Chaguo za EMR maarufu za Kenya",
  "facility.onboarding.wizard.endpoints.connectorPreset.label":
    "Mtoa Huduma wa Programu",
  "facility.onboarding.wizard.endpoints.connectorPreset.openmrs": "OpenMRS",
  "facility.onboarding.wizard.endpoints.connectorPreset.kehmis": "KeHMIS",
  "facility.onboarding.wizard.endpoints.connectorPreset.smartApplications":
    "Smart Applications",
  "facility.onboarding.wizard.endpoints.connectorPreset.custom": "Maalum",
  "facility.onboarding.wizard.handshake.connect": "Unganisha Kituo",
  "facility.onboarding.wizard.handshake.connecting": "Inafanya ukaguzi...",
  "facility.onboarding.wizard.handshake.success":
    "Umeunganishwa kwenye Kituo cha Uendelezaji cha Phelp Health",
  "facility.onboarding.wizard.handshake.failure": "Muunganisho umeshindikana",
  "facility.onboarding.wizard.handshake.httpsInvalid":
    "Nukta lazima itumie HTTPS",
  "facility.onboarding.wizard.handshake.sslInvalid":
    "Uthibitisho wa cheti cha SSL umeshindikana",
  "facility.onboarding.wizard.handshake.responseTime": "Muda wa jibu",
  "facility.onboarding.wizard.handshake.httpStatus": "Hali ya HTTP",
  "facility.onboarding.wizard.security.badge":
    "Muunganisho wa HTTPS Uliothibitishwa na SSL",
  "facility.onboarding.wizard.back": "Rudi",
  "facility.onboarding.wizard.next": "Inayofuata",
  "facility.onboarding.wizard.prev": "Iliyotangulia",
  "facility.onboarding.detail.title": "Maelezo ya Kituo",
  "facility.onboarding.detail.endpoints": "Nukta za Muunganisho",
  "facility.onboarding.detail.endpoints.webhook": "URL ya Webhook",
  "facility.onboarding.detail.endpoints.hmisBaseUrl":
    "URL ya Msingi ya API ya HMIS",
  "facility.onboarding.detail.endpoints.hmisApiKey": "Ufunguo wa API ya HMIS",
  "facility.onboarding.detail.endpoints.adapterMode": "Hali ya Kibanio",
  "facility.onboarding.detail.endpoints.connectorPreset":
    "Kibanio Kilichochaguliwa",
  "facility.onboarding.detail.lastHandshake": "Ukaguzi wa Mwisho",
  "facility.onboarding.detail.status": "Hali ya Muunganisho",
  "facility.onboarding.detail.edit": "Hariri Nukta",
  "facility.onboarding.detail.test": "Jaribu Muunganisho",
  "facility.onboarding.detail.save": "Hifadhi Mabadiliko",
  "facility.onboarding.detail.testing": "Inajaribu muunganisho...",
  "facility.onboarding.detail.notFound": "Kituo hakijapatikana",
  "facility.onboarding.status.connected": "Umeunganishwa",
  "facility.onboarding.status.disconnected": "Haujaunganishwa",
  "facility.onboarding.status.unverified": "Haijathibitishwa",
  "facility.onboarding.wizard.subtitle":
    "Andika muunganisho wa kituo chako kwa hatua 3",
  "facility.onboarding.wizard.mfl_code": "Msimbo wa MFL / FID",
  "facility.onboarding.wizard.mfl_placeholder":
    "Ingiza msimbo wa Orodha ya Vituo",
  "facility.onboarding.wizard.lookup": "Tafuta Kituo",
  "facility.onboarding.wizard.environment": "Mazingira",
  "facility.onboarding.wizard.webhook_url": "URL ya Webhook ya Utoaji",
  "facility.onboarding.wizard.hmis_api_base": "Nukta ya Msingi ya API ya HMIS",
  "facility.onboarding.wizard.hmis_api_key": "Tokeni ya API ya HMIS",
  "facility.onboarding.wizard.adapter_mode": "Hali ya Kibanio",
  "facility.onboarding.wizard.adapter.direct_fhir":
    "API ya FHIR R4 Moja kwa Moja",
  "facility.onboarding.wizard.adapter.portal_mode": "Hali ya Portal",
  "facility.onboarding.wizard.adapter.prebuilt_connector":
    "Viunganishi Vilivyojengwa",
  "facility.onboarding.wizard.connector_preset": "Mtoa Huduma wa Programu",
  "facility.onboarding.wizard.connect_facility": "Unganisha Kituo",
  "facility.onboarding.wizard.status_connected":
    "Umeunganishwa kwenye Kituo cha Uendelezaji cha Phelp Health",
  "facility.onboarding.wizard.status_failed": "Muunganisho umeshindikana",
  "facility.onboarding.wizard.ssl_badge":
    "Muunganisho wa HTTPS Uliothibitishwa na SSL",
  "facility.onboarding.wizard.summary": "Muhtasari",
  "facility.onboarding.wizard.success_message":
    "Kituo kimeunganishwa kwa mafanikio",
  "facility.onboarding.wizard.error_message": "Imeshindwa kuunganisha kituo",
  "facility.onboarding.wizard.step.identification_help":
    "Ingiza msimbo wa MFL/FID wa kituo chako kupata maelezo rasmi",
  "facility.onboarding.wizard.step.endpoints_help":
    "Ingiza nukta za muunganisho na vitambulisho vyako",
  "facility.onboarding.wizard.step.handshake_help":
    "Thibitisha muunganisho wako kwa ukaguzi wa otomatiki",
  "facility.onboarding.wizard.field.facility": "Kituo",
  "facility.onboarding.wizard.field.region": "Mkoa",
  "facility.onboarding.wizard.field.keph_level": "Kiwango cha KEPH",
  "facility.onboarding.wizard.field.verified_at": "Imethibitishwa",
  "facility.onboarding.wizard.field.response_time": "Muda wa jibu",
  "facility.onboarding.detail.mfl_code_label": "Msimbo wa MFL",
  "facility.onboarding.detail.endpoints_title": "Nukta za Muunganisho",
  "facility.onboarding.detail.webhook_url_label": "URL ya Webhook",
  "facility.onboarding.detail.hmis_api_base_url_label":
    "URL ya Msingi ya API ya HMIS",
  "facility.onboarding.detail.hmis_api_key_label": "Ufunguo wa API ya HMIS",
  "facility.onboarding.detail.adapter_mode_label": "Hali ya Kibanio",
  "facility.onboarding.detail.adapter_mode.direct_fhir":
    "API ya FHIR R4 Moja kwa Moja",
  "facility.onboarding.detail.adapter_mode.portal_mode": "Hali ya Portal",
  "facility.onboarding.detail.adapter_mode.prebuilt_connector":
    "Viunganishi Vilivyojengwa",
  "facility.onboarding.detail.connector_preset_label":
    "Kibanio Kilichochaguliwa",
  "facility.onboarding.detail.connector_preset.openmrs": "OpenMRS",
  "facility.onboarding.detail.connector_preset.kehmis": "KeHMIS",
  "facility.onboarding.detail.connector_preset.smart_applications":
    "Smart Applications",
  "facility.onboarding.detail.connector_preset.custom": "Maalum",
  "facility.onboarding.detail.handshake_title": "Matokeo ya Ukaguzi wa Mwisho",
  "facility.onboarding.detail.test_connection_button": "Jaribu Muunganisho",
  "facility.onboarding.detail.ssl_validated": "SSL Imethibitishwa",
  "facility.onboarding.detail.last_handshake_label": "Ukaguzi wa Mwisho",
  "facility.onboarding.detail.http_status_label": "Hali ya HTTP",
  "facility.onboarding.detail.response_time_label": "Muda wa Jibu",
  "facility.onboarding.detail.reason_label": "Sababu",
  "facility.onboarding.detail.edit_title": "Hariri Nukta",
  "facility.onboarding.detail.edit_button": "Hariri Nukta",
  "facility.onboarding.detail.cancel_button": "Ghairi",
  "facility.onboarding.detail.save_button": "Hifadhi Mabadiliko",
  "facility.onboarding.detail.saving": "Inahifadhi...",
  "facility.onboarding.detail.save_success": "Nukta zimesasishwa kwa mafanikio",
  "facility.onboarding.detail.save_error": "Imeshindwa kusasisha nukta",
  "facility.onboarding.detail.test_error":
    "Jaribio la muunganisho limeshindikana",
  "facility.onboarding.detail.api_key_placeholder":
    "Ingiza ufunguo mpya wa API",
  "facility.onboarding.detail.api_key_hint":
    "Acha wazi kudumisha ufunguo wa sasa",
  "role.switch.facility": "Portal ya Kituo",
  "role.switch.emergency": "Skana ya Dharura",
  "emergency.scan.title": "Skana ya Mgonjwa wa Dharura",
  "emergency.scan.capture": "Piga Picha ya Mgonjwa",
  "emergency.scan.matching": "Inaendeleza kulinganisha uso...",
  "emergency.scan.confidence": "Kiwango cha usawa wa ulinganisho",
  "emergency.scan.noMatch":
    "Hakuna mgonjwa anayelingana. Tafadhali sajili mgonjwa kuendelea.",
  "emergency.scan.fastTrack": "Mwongoze mgonjwa haraka kwa huduma ya dharura",
  "emergency.criticalFile.fullName": "Jina Kamili",
  "emergency.criticalFile.crId": "Kitambulisho cha Rekodi Muhimu",
  "emergency.criticalFile.emergencyContacts": "Mitandao wa Dharura",
  "emergency.criticalFile.bloodType": "Aina ya Damu",
  "emergency.criticalFile.allergies": "Mizio",
  "emergency.criticalFile.chronicConditions": "Magonjwa ya Siku Nyingi",
  "emergency.criticalFile.preAuthorizations":
    "Matibabu Yaliyoidhinishwa Mapema",
  "emergency.criticalFile.nextOfKin": "Mtu wa Karibu Zaidi",
  "photo.upload.capture": "Piga Picha",
  "photo.upload.file": "Pakia Picha",
  "photo.upload.progress": "Inapakia picha...",
  "photo.upload.retake": "Piga Picha Tena",
  "photo.upload.success": "Picha imepakiwa kwa mafanikio",
  "biometric.verify": "Thibitisha Utambulisho",
  "biometric.verify_subtitle":
    "Uthibitisho wa utambulisho wa uso kupitia kamera",
  "biometric.patient_id": "Kitambulisho cha Mgonjwa",
  "biometric.practitioner_id": "PUID wa Mtoa Huduma",
  "biometric.facility_mfl": "Msimbo wa MFL wa Kituo",
  "biometric.capture_label": "Piga picha ya uso",
  "biometric.captured_image_alt": "Hakikisho la picha ya uso iliyopigwa",
  "biometric.captured_ready": "Picha imepigwa na iko tayari kwa uthibitisho.",
  "biometric.verifying": "Inathibitisha...",
  "biometric.result_title": "Matokeo ya uthibitisho",
  "biometric.result_idle_hint":
    "Piga picha na uwasilishe kuthibitisha utambulisho wa mgonjwa.",
  "biometric.pending": "Inathibitisha utambulisho...",
  "biometric.pending_hint":
    "Inalinganisha biometriki ya uso na rekodi ya mgonjwa.",
  "biometric.confirmed": "Utambulisho umethibitishwa kupitia utambuzi wa uso",
  "biometric.confirmed_hint":
    "Utambulisho wa mgonjwa umethibitishwa. Unaweza kuendelea na kitendo kilichoidhinishwa.",
  "biometric.failed": "Utambuzi wa uso umeshindwa kuthibitisha utambulisho",
  "biometric.failed_hint":
    "Picha iliyopigwa haikilingana na rekodi ya mgonjwa. Tafadhali jaribu tena na picha iliyo wazi zaidi.",
  "biometric.confidence": "Kiwango cha uhakika wa biometriki",
  "biometric.retry": "Jaribu Tena",
  "audit.facialLookup": "Utafutaji wa uso umefanyika kwa kutambua mgonjwa",
  "audit.biometricConfirm":
    "Uthibitisho wa utambulisho wa biometriki umerekodiwa",
  "compliance.shaConfig.title": "Usanidi wa SHA",
  "compliance.shaConfig.environment": "Mazingira",
  "compliance.shaConfig.sandbox": "Sandbox",
  "compliance.shaConfig.production": "Uzalishaji",
  "compliance.shaConfig.baseSettings": "Mipangilio ya Msingi",
  "compliance.shaConfig.baseUrl": "URL ya Msingi",
  "compliance.shaConfig.apiKey": "Ufunguo wa API",
  "compliance.shaConfig.secretKey": "Ufunguo wa Siri",
  "compliance.shaConfig.grantType": "Aina ya Ruhusa",
  "compliance.shaConfig.clientId": "Kitambulisho cha Mteja",
  "compliance.shaConfig.authEndpoint": "Mwisho wa Uthibitisho wa OAuth",
  "compliance.shaConfig.tokenRefreshInterval":
    "Muda wa Kusasisha Tokeni (sekunde)",
  "compliance.shaConfig.oauthScope": "Wigo wa OAuth",
  "compliance.shaConfig.endpoints": "URL za Mwisho",
  "compliance.shaConfig.eligibilityEndpoint": "Mwisho wa Ustahiki",
  "compliance.shaConfig.facilityEndpoint": "Mwisho wa Kituo",
  "compliance.shaConfig.benefitPackageEndpoint":
    "Mwisho wa Kifurushi cha Faida",
  "compliance.shaConfig.preAuthEndpoint": "Mwisho wa Idhini ya Awali",
  "compliance.shaConfig.claimSubmissionEndpoint": "Mwisho wa Kuwasilisha Dai",
  "compliance.shaConfig.claimStatusEndpoint": "Mwisho wa Hali ya Dai",
  "compliance.shaConfig.drugFormularyEndpoint": "Mwisho wa Orodha ya Dawa",
  "compliance.shaConfig.testConnection": "Jaribu Muunganisho",
  "compliance.shaConfig.connectionStatus": "Hali ya Muunganisho",
  "compliance.shaConfig.connected": "Umeunganishwa",
  "compliance.shaConfig.invalidCredentials": "Vitambulisho batili",
  "compliance.shaConfig.endpointUnreachable": "Mwisho haufikiki",
  "compliance.shaConfig.validationMode": "Hali ya Uthibitisho",
  "compliance.shaConfig.runValidation": "Endesha Uthibitisho",
  "compliance.shaConfig.eligibilityTtl": "Muda wa Kuhifadhi Ustahiki (saa)",
  "compliance.shaConfig.dataMapping": "Ulinganishaji wa Data",
  "compliance.shaConfig.hieConfigLink": "Funga Usanidi wa HIE",
  "compliance.shaConfig.dhaConfigLink": "Funga Usanidi wa DHA/AfyaLink",
  "compliance.shaConfig.save": "Hifadhi Usanidi",
  "compliance.shaConfig.saved": "Usanidi umehifadhiwa",
  "profile.eligibility.title": "Ustahiki wa SHA",
  "profile.eligibility.subtitle":
    "Hali ya bima yako ya Mamlaka ya Afya ya Jamii, iliyothibitishwa kwenye rejista ya SHA.",
  "profile.eligibility.shaNumber": "Namba ya Usajili wa SHA",
  "profile.eligibility.shaNumberPlaceholder": "mf. SHA-2024-00123",
  "profile.eligibility.shaNumberHelper":
    "Namba yako ya wanachama wa SHA kutoka kwa uthibitisho wa usajili.",
  "profile.eligibility.status.verified": "Imethibitishwa — Bima Hai",
  "profile.eligibility.status.inactive": "Haiwezi Kutumika",
  "profile.eligibility.status.pending": "Inasubiri Uthibitisho",
  "profile.eligibility.status.expired": "Imeisha Muda",
  "profile.eligibility.status.unknown": "Haijathibitishwa",
  "profile.eligibility.lastVerified": "Imethibitishwa {{when}}",
  "profile.eligibility.lastVerifiedNever": "Bado haijathibitishwa",
  "profile.eligibility.reverify": "Thibitisha Tena Sasa",
  "profile.eligibility.reverifying": "Inathibitisha…",
  "profile.eligibility.reverifySuccess":
    "Ustahiki umethibitishwa tena kwenye SHA",
  "profile.eligibility.reverifyError":
    "Imeshindwa kuthibitisha ustahiki tena. Tafadhali jaribu tena.",
  "profile.eligibility.noShaNumber":
    "Ongeza Namba ya Usajili wa SHA kuthibitisha ustahiki.",
  "profile.eligibility.coverLimit": "Kikomo cha bima",
  "profile.eligibility.coverRemaining": "Bima iliyobaki",
  "profile.eligibility.benefitPeriodEnd": "Kipindi cha faida kinakwisha",
  "developer.suite.title": "Kitengo cha Msanidi",
  "developer.suite.views.member": "Dashibodi ya Mwanachama",
  "developer.suite.views.hospital": "Mwonekano wa Hospitali",
  "developer.suite.views.doctor": "Mwonekano wa Daktari",
  "developer.suite.views.ambulance": "Upelekaji wa Ambulensi",
  "developer.suite.views.healthAgent": "Mwonekano wa Wakala wa Afya",
  "developer.suite.views.crowdfund": "Mwonekano wa Uchangishaji",
  "developer.suite.layout.2panes": "Dirisha 2",
  "developer.suite.layout.3panes": "Dirisha 3",
  "developer.suite.layout.4panes": "Dirisha 4",
  "developer.suite.pane.remove": "Ondoa Dirisha",
  "developer.suite.pane.replace": "Badilisha Dirisha",
  "developer.drawer.title": "Drova ya Msanidi",
  "developer.drawer.category.bug": "Hitilafu",
  "developer.drawer.category.flow": "Mtiririko wa Mtumiaji",
  "developer.drawer.category.enhancement": "Uboreshaji",
  "developer.drawer.category.integration": "Ujumuishaji",
  "developer.drawer.affectedView": "Mwonekano ulioathiriwa",
  "developer.drawer.description": "Maelezo",
  "developer.drawer.pushToCaffeine": "Tuma kwa Caffeine AI",
  "developer.drawer.history": "Historia",
  "developer.feedback.improve": "Boresha Ukurasa Huu",
  "developer.feedback.report": "Ripoti Hitilafu",
  "developer.feedback.category": "Kategoria",
  "developer.feedback.category.uiUx": "UI / UX",
  "developer.feedback.category.logicBug": "Hitilafu ya Mantiki",
  "developer.feedback.category.shaClaim": "Dai la SHA",
  "developer.feedback.category.speed": "Utendaji",
  "developer.feedback.category.other": "Nyingine",
  "developer.feedback.description": "Eleza kilichotokea",
  "developer.feedback.workflow": "Mtiririko wa Kazi",
  "developer.feedback.pageUrl": "URL ya Ukurasa",
  "developer.feedback.screenshot": "Ambatanisha picha",
  "developer.feedback.submit": "Wasilisha Maoni",
  "developer.feedback.myFeedback": "Maoni Yangu",
  "developer.hub.title": "Kituo cha Msanidi",
  "developer.hub.filters": "Chujio",
  "developer.hub.approve": "Idhinisha na Tuma kwa Caffeine AI",
  "developer.hub.dismiss": "Futa",
  "developer.hub.status.pending": "Inasubiri",
  "developer.hub.status.reviewed": "Imepitiwa",
  "developer.hub.status.approved": "Imeidhinishwa",
  "developer.hub.status.dismissed": "Imefutwa",
  "developer.addFeature.title": "Ongeza Kipengele",
  "developer.addFeature.compile": "Andaa Hoja",
  "developer.addFeature.copy": "Nakili Hoja",
  "developer.addFeature.drafts": "Rasmi",
  "developer.integrations.title": "Ujumuishaji",
  "developer.integrations.sha": "Madai ya SHA",
  "developer.integrations.ai": "Mtoa Huduma wa AI",
  "developer.integrations.hie": "Ubadilishanaji wa Taarifa za Afya",
  "developer.integrations.dha": "Dabiti ya DHA",
  "developer.integrations.mpesa": "M-Pesa Daraja",
  "developer.integrations.configured": "Imewekwa",
  "developer.integrations.notConfigured": "Haijawekwa",
  "developer.integrations.configure": "Sanidi",
  "developer.suite.aiStatus.title": "Hali ya Mtoa Huduma wa AI",
  "developer.suite.aiStatus.configured": "Imewekwa",
  "developer.suite.aiStatus.notConfigured": "Haijawekwa",
  "developer.suite.aiStatus.notConfiguredHint":
    "Weka ufunguo wa OpenAI API kwenye kichupo cha Ujumuishaji (Mtoa Huduma wa AI) ili kuwezesha majibu ya triage ya Dr. Love.",
  "developer.suite.superAdmin": "MSIMAMIZI MKUU",
  "developer.suite.developerNotes": "Maendeleo ya Noti",
  "developer.suite.improvementHub": "Kituo cha Maendeleo",
  "developer.suite.viewContext": "Muktadha wa Mtazamo",
  "developer.suite.viewContextPlaceholder": "Chagua Jukumu...",
  "developer.suite.tab.workspace": "Nafasi ya Kazi",
  "developer.suite.tab.addFeature": "Ongeza Kipengele",
  "developer.suite.tab.integrations": "Ujumuishaji",
  "developer.suite.tab.cache": "Hifadhi Muda",
  "developer.suite.tab.dataVault": "Hifadhi ya Data",
  "developer.toast.copied": "Hoja imekopwa kwenye clipboard",
  "greeting.welcomeBack": "Karibu tena",
  "greeting.welcomeBackName": "Karibu tena, {name}",
  "greeting.staff": "Mfanyakazi",
  "nav.resources": "Kituo cha Rasilimali",
  "seo.category.hospitalEmergency": "Hospitali na Dharura",
  "seo.category.shaFunding": "SHA na Ufadhili wa Afya",
  "seo.category.telemedicineTriage": "Tibabu ya Mtandao",
  "seo.category.pharmacyDiagnostics": "Duka la Dawa na Vipimo",
  "seo.category.patientGuide": "Mwongozo wa Mgonjwa",
  "seo.breadcrumb.home": "Nyumbani",
  "seo.breadcrumb.resources": "Rasilimali",
  "seo.breadcrumb.hospitals": "Hospitali",
  "seo.faq.title": "Maswali Yanayoulizwa Mara kwa Mara",
  "seo.directory.hospitalsIn": "Hospitali katika {region}",
  "seo.directory.ambulanceIn": "Huduma za Ambulansi katika {region}",
  "seo.resource.hero.title": "Kituo cha Rasilimali cha Phelp Health",
  "seo.resource.hero.subtitle":
    "Miongozo ya wagonjwa, Maswali ya Mara kwa Mara ya afya, na taarifa zinazoaminika kwa familia za Kenya katika Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, na Mkoa wa Pwani.",
  "seo.resource.hero.accent": "Elimu ya afya inayoaminika Kenya",
  "seo.resource.search.placeholder":
    "Tafuta miongozo ya wagonjwa na mada za afya...",
  "seo.resource.search.aria": "Tafuta nakala za kituo cha rasilimali",
  "seo.resource.categories.title": "Vinjali kwa Kategoria",
  "seo.resource.categories.subtitle":
    "Chunguza miongozo ya afya iliyopangwa kulingana na mada.",
  "seo.resource.guides.title": "Miongozo ya Hivi Karibuni ya Wagonjwa",
  "seo.resource.guides.subtitle":
    "Nakala mpya za afya zilizokaguliwa kukusaidia kufanya maamuzi sahihi.",
  "seo.resource.guides.viewAll": "Tazama miongozo yote",
  "seo.resource.guides.readMore": "Soma mwongozo",
  "seo.resource.guides.empty":
    "Hakuna mwongozo unaolingana na utafutaji wako. Jaribu neno lingine.",
  "seo.resource.faq.subtitle":
    "Majibu ya haraka kwa maswali ambayo wagonjwa wa Kenya huuliza zaidi.",
  "seo.resource.meta.description":
    "Vinjali Kituo cha Rasilimali cha Phelp Health kwa miongozo ya wagonjwa, Maswali ya Mara kwa Mara ya afya, na taariba za matibabu zinazoaminika zinazohusu hospitali, huduma za ambulansi, ufunikaji wa SHA, tiba ya mtandao, na maduka ya dawa nchini Kenya.",
  "seo.resource.meta.keywords":
    "Miongozo ya afya Kenya, rasilimali za wagonjwa, ufunikaji wa SHA Kenya, ambulansi Nairobi, hospitali Mombasa, tiba ya mtandao Kisumu, duka la dawa Nakuru, Maswali ya afya Kenya, hospitali Mkoa wa Pwani",
  "seo.resource.geo.placename": "Kenya",
  "nav.account": "Akaunti",
  "dispatch.status.title": "Ambulansi Yako",
  "dispatch.status.subtitle":
    "Hali ya moja kwa moja ya utumaji · inasasisha kila baada ya sekunde chache",
  "dispatch.status.estimatedArrival": "Muda uliokisiwa wa kuwasili",
  "dispatch.status.minutesShort": "dak",
  "dispatch.status.assignedAmbulance": "Ambulansi Iliyokabidhiwa",
  "dispatch.status.unitId": "Kitambulisho cha Kitengo",
  "dispatch.status.driver": "Dereva",
  "dispatch.status.plate": "Nambari ya usajili",
  "dispatch.status.attendant": "Mhudumu",
  "dispatch.status.callCrew": "Piga simu wafanyakazi:",
  "dispatch.status.callCrewUnit": "Kitengo",
  "dispatch.status.route": "Njia",
  "dispatch.status.pickup": "Eneo la kuchukua",
  "dispatch.status.destination": "Mahali pa kufika",
  "dispatch.status.nearestFacility": "Kituo kilicho karibu zaidi",
  "dispatch.status.hospitalId": "Hospitali #{id}",
  "dispatch.status.timeline": "Mstari wa Wakati wa Hali",
  "dispatch.status.notFound": "Utumaji haujapatikana",
  "dispatch.status.notFoundHint":
    "Hatukuweza kupata utumaji #{id}. Huenda umekwisha muda au umekabidhiwa upengine.",
  "dispatch.status.backHome": "Rudi nyumbani",
  "dispatch.status.updatesEveryFewSeconds":
    "Hali ya moja kwa moja ya utumaji · inasasisha kila baada ya sekunde chache",
  "dispatch.status.broadcasting": "Inatangaza",
  "dispatch.status.broadcastingDesc": "Tahadhari imetumwa kwa ambulansi karibu",
  "dispatch.status.autoAssigned": "Imekabidhiwa otomatiki",
  "dispatch.status.autoAssignedDesc":
    "Ambulansi imekabidhiwa otomatiki kesi yako",
  "dispatch.status.accepted": "Imekubaliwa",
  "dispatch.status.acceptedDesc": "Ambulansi imekabidhiwa kesi yako",
  "dispatch.status.enRoute": "Njiani",
  "dispatch.status.enRouteDesc":
    "Kitengo kinakuja kwenye eneo lako la kuchukua",
  "dispatch.status.onScene": "Kwenye eneo",
  "dispatch.status.onSceneDesc": "Wafanyakazi wamefika kwenye eneo lako",
  "dispatch.status.transporting": "Inasafirisha",
  "dispatch.status.transportingDesc":
    "Mgonjwa kwenye gari, kinakuenda hospitalini",
  "dispatch.status.completed": "Imekamilika",
  "dispatch.status.completedDesc": "Utumaji umekamilika — bili itafuata",
  "dispatch.status.canceled": "Umeghairiwa",
  "dispatch.status.canceledDesc": "Utumaji umeghairiwa",
  "dispatch.status.dispatched": "Imetumwa",
  "dispatch.status.waitingForAmbulanceLocation": "Inasubiri eneo la ambulansi",
  "dispatch.status.waitingForAmbulanceLocationHint":
    "Kifaa cha wafanyakazi kitashiriki nafasi yake mara kitengo kinapoanza kusafiri.",
  "dispatch.status.loadError": "Haikuweza kupakia utumaji wa moja kwa moja",
  "dispatch.status.loadErrorHint":
    "Tukuweza kufikia huduma ya ufuatiliaji wa moja kwa moja. Inajaribu tena otomatiki…",
  "dispatch.status.retry": "Jaribu tena sasa",
  "dispatch.map.title": "Ufuatiliaji wa Moja kwa Moja wa Ambulansi",
  "dispatch.map.subtitle": "Kitengo {unitId} · Utumaji #{dispatchId}",
  "dispatch.map.ambulanceMarker": "Eneo la sasa la ambulansi",
  "dispatch.map.pickupMarker": "Eneo la kuchukua",
  "dispatch.map.destinationMarker": "Mahali pa kufika",
  "dispatch.map.hospitalMarker": "Hospitali ya kufika",
  "dispatch.map.routeLabel": "Njia ya ambulansi",
  "dispatch.map.waitingForLocation": "Inasubiri eneo",
  "dispatch.map.waitingForLocationHint":
    "Inasubiri urekebishaji wa kwanza wa GPS kutoka kifaa hiki…",
  "dispatch.map.broadcastingLocation": "Inatangaza eneo la moja kwa moja",
  "dispatch.map.broadcastingLocationHint":
    "GPS ya kifaa inasasisha nafasi yako kwenye ramani.",
  "dispatch.map.locationDenied": "Ruhusa ya eneo imekataliwa",
  "dispatch.map.locationUnavailable": "Eneo hapatikani",
  "dispatch.map.locationError": "Kosa la eneo",
  "dispatch.map.locationErrorHint":
    "Wezesha ufikiaji wa eneo kutangaza nafasi yako ya moja kwa moja.",
  "dispatch.map.retryLocation": "Jaribu eneo tena",
  "dispatch.map.recenter": "Lenga tena",
  "dispatch.map.fitRoute": "Linganisha njia",
  "dispatch.map.onScene": "Kwenye eneo",
  "dispatch.map.onSceneHint": "Ambulansi imefika kwenye mahali pa kufika.",
  "dispatch.map.etaLabel": "Muda uliokisiwa wa kuwasili",
  "dispatch.map.statusLabel": "Hali",
  "dispatch.map.onItsWay": "Njiani",
  "dispatch.map.arrived": "Imefika",
  "dispatch.map.lastUpdate": "Sasisho la mwisho",
  "dispatch.map.patient": "Mgonjwa",
  "dispatch.map.crewVehicle": "Wafanyakazi na Gari",
  "dispatch.map.tripDetails": "Maelezo ya Safari",
  "dispatch.map.regPlate": "Nambari ya usajili",
  "dispatch.map.unitId": "Kitambulisho cha Kitengo",
  "dispatch.map.driver": "Dereva",
  "dispatch.map.attendant": "Mhudumu",
  "dispatch.map.destination": "Mahali pa kufika",
  "dispatch.map.nearestFacility": "Kituo kilicho karibu zaidi",
  "dispatch.map.hospitalId": "Hospitali #{id}",
  "dispatch.map.couldNotLoad": "Haikuweza kupakia utumaji",
  "dispatch.map.retry": "Jaribu tena",
  "dispatch.map.dispatchNotFound": "Utumaji haujapatikana.",
  "dispatch.map.liveTracking": "Ufuatiliaji wa Moja kwa Moja wa Ambulansi",
  "dispatch.map.unitDispatch": "Kitengo {unitId} · Utumaji #{dispatchId}",
  "dispatch.map.loadingMap": "Inapakia ramani…",
  "nav.staff.compliance.preauth.link": "Portal ya Idhini ya Awali",
  "nav.staff.compliance.eclaims.link": "Dashibodi ya Madai ya Kielektroniki",
  "nav.staff.compliance.checkin.link": "Kuandikisha Mgonjwa",
  "sha.progress.aria_label": "Maendeleo ya mtiririko",
  "sha.progress.optional": "hiari",
  "sha.icd11.placeholder": "Tafuta nambari au maelezo ya utambuzi wa ICD-11…",
  "sha.icd11.aria_label": "Kichagua utambuzi wa ICD-11",
  "sha.icd11.searching": "Inatafuta ICD-11…",
  "sha.icd11.no_results": "Hakuna nambari za ICD-11 zinazolingana",
  "sha.icd11.validated": "Nambari ya ICD-11 imethibitishwa",
  "sha.icd11.invalid": "Nambari ya ICD-11 si sahihi",
  "sha.scheme.shif": "SHIF",
  "sha.scheme.eccif": "ECCIF",
  "sha.scheme.pcif": "PCIF",
  "sha.scheme.phcf": "PHCF",
  "sha.scheme.pomf": "POMF",
  "sha.scheme.ecdf": "ECDF",
  "sha.scheme.unknown": "Mpango haijulikani",
  "sha.scheme.inactive": "haifanyi kazi",
  "sha.empanelment.empanelled": "Ameandikishwa",
  "sha.empanelment.pending": "Uandikishaji unaendelea",
  "sha.empanelment.contracted": "Ameingia mkataba",
  "sha.empanelment.suspended": "Amesimamishwa",
  "sha.facility.level2": "Kiwango 2",
  "sha.facility.level3": "Kiwango 3",
  "sha.facility.level4": "Kiwango 4",
  "sha.facility.level5": "Kiwango 5",
  "sha.facility.level6": "Kiwango 6",
  "sha.facility.level_unknown": "Kiwango haijulikani",
  "sha.tariff.not_mapped": "Hakuna ramani ya ada kwa huduma hii",
  "sha.tariff.inactive": "Ada haifanyi kazi",
  "sha.tariff.preauth_required": "Inahitaji idhini ya awali",
  "sha.icd11.mandatory.required":
    "Angalau msimbo mmoja wa utambuzi wa ICD-11 uliothibitishwa unahitajika kabla ya kuwasilisha.",
  "sha.icd11.mandatory.search":
    "Tafuta katalogi ya ICD-11 kwa msimbo au maelezo ili kuambatanisha utambuzi.",
  "sha.icd11.mandatory.select":
    "Chagua utambuzi kutoka kwa matokeo ya utafutaji wa ICD-11 ili kuambatanisha na tukio hili.",
  "sha.icd11.mandatory.validated":
    "Utambuzi wa ICD-11 umethibitishwa na kuambatanishwa.",
  "sha.icd11.mandatory.tariff": "Ramani ya ada ya SHA",
  "sha.query.title": "Utatuzi wa Maswali",
  "sha.query.open_count": "wazi",
  "sha.query.empty": "Hakuna maswali yaliyoletwa kwa dai hili.",
  "sha.query.raised_at": "Yaliyoletwa saa",
  "sha.query.response_placeholder": "Andika jibu lako kwa swali…",
  "sha.query.response_aria": "Jibu la swali",
  "sha.query.attach": "Ambata faili",
  "sha.query.files_attached": "faili zimeambatishwa",
  "sha.query.submit_response": "Wasilisha jibu",
  "sha.query.error_empty": "Jibu haliwezi kuwa wazi",
  "sha.query.error_submit": "Imeshindwa kuwasilisha jibu",
  "sha.query.resolved_section": "Maswali yaliyotatuliwa",
  "sha.query.response_label": "Jibu",
  "sha.query.rejectionReason": "Sababu ya kukataliwa",
  "sha.query.attachDocument": "Ambata hati inayounga mkono",
  "sha.query.resubmit": "Wasilisha tena",
  "sha.query.resubmitted": "Imewasilishwa tena",
  "sha.preauth.title": "Portal ya Idhini ya Awali",
  "sha.preauth.subtitle":
    "Wasilisha na ufuate idhini za awali za SHA kabla ya utoaji wa huduma",
  "sha.preauth.create": "Unda Idhini ya Awali",
  "sha.preauth.status.submitted": "Imewasilishwa",
  "sha.preauth.status.inreview": "Inakaguliwa",
  "sha.preauth.status.approved": "Imeidhinishwa",
  "sha.preauth.status.query": "Swali Limeinuliwa",
  "sha.preauth.alerts.status_change": "Hali ya idhini ya awali imesasishwa",
  "sha.preauth.columns.patient": "Mgonjwa",
  "sha.preauth.columns.procedure": "Taratibu",
  "sha.preauth.columns.icd11": "Msimbo wa ICD-11",
  "sha.preauth.columns.amount": "Kiasi Kinachoombwa",
  "sha.preauth.columns.status": "Hali",
  "sha.preauth.no_preauth_warning":
    "Taratibu hii inahitaji idhini ya awali. Wasilisha ombi la idhini ya awali kabla ya utoaji wa huduma.",
  "sha.eclaims.title": "Dashibodi ya Madai ya Kielektroniki",
  "sha.eclaims.subtitle":
    "Fuatilia hali ya madai, uamuzi, na utatuzi wa maswali",
  "sha.eclaims.stats.total_submitted": "Jumla ya Yaliyoombwa",
  "sha.eclaims.stats.total_approved_amount": "Jumla ya Kiasi Kimeidhinishwa",
  "sha.eclaims.stats.total_rejected": "Yaliyokataliwa / Yaliyoulizwa",
  "sha.eclaims.stats.total_disbursed": "Jumla ya Iliyotolewa",
  "sha.eclaims.columns.submitted": "Madai Yaliyoombwa",
  "sha.eclaims.columns.submitted_hint": "Inasubiri uamuzi",
  "sha.eclaims.columns.approved": "Kiasi Kimeidhinishwa",
  "sha.eclaims.columns.approved_hint": "Imekubaliwa na SHA",
  "sha.eclaims.columns.rejected": "Yaliyokataliwa / Yaliyoulizwa",
  "sha.eclaims.columns.rejected_hint": "Inahitaji utatuzi",
  "sha.eclaims.columns.disbursement": "Hali ya Malipo",
  "sha.eclaims.columns.disbursement_hint": "Imelipwa kwa kituo",
  "sha.eclaims.columns.status": "Hali",
  "sha.eclaims.column.empty": "Hakuna madai katika hatua hii",
  "sha.eclaims.card.patient": "Mgonjwa",
  "sha.eclaims.card.amount": "Kiasi",
  "sha.eclaims.card.view_detail": "Tazama maelezo",
  "sha.eclaims.detail.title": "Maelezo ya Dai",
  "sha.eclaims.detail.subtitle": "Imewasilishwa tarehe",
  "sha.eclaims.detail.close": "Funga",
  "sha.eclaims.detail.adjudication_title": "Mchanganuo wa Uamuzi",
  "sha.eclaims.detail.adjudication_subtitle":
    "Tathmini ya SHA kwa huduma zilizoombwa",
  "sha.eclaims.detail.timeline_title": "Mzunguko wa Dai",
  "sha.eclaims.detail.timeline_subtitle":
    "Matukio ya hali kutoka kuwasilishwa hadi kulipwa",
  "sha.eclaims.detail.total_billed": "Jumla ya Yaliyoombwa",
  "sha.eclaims.detail.sha_approved": "SHA Imeidhinisha",
  "sha.eclaims.detail.patient_copay": "Malipo ya Mgonjwa",
  "sha.eclaims.detail.funding_gap": "Pengo la Fedha",
  "sha.eclaims.detail.not_adjudicated": "Bado haijaamuliwa",
  "sha.eclaims.detail.no_timeline": "Hakuna matukio yaliyoandikwa",
  "sha.eclaims.loading": "Inapakia madai...",
  "sha.eclaims.error": "Imeshindwa kupakia madai. Tafadhali jaribu tena.",
  "sha.eclaims.empty_title": "Hakuna madai bado",
  "sha.eclaims.empty_body":
    "Madai ya SHA yaliyoombwa yataonekana hapa mara yakiundwa.",
  "sha.checkin.title": "Kuandikisha Mgonjwa",
  "sha.checkin.subtitle":
    "Thibitisha ustahili wa mgonjwa na umwandikishe kwa huduma zinazofunikwa na SHA",
  "sha.checkin.cr_id_lookup": "Utafutaji wa CR-ID / Nambari ya mwanachama",
  "sha.checkin.national_id":
    "Kitambulisho cha kitaifa au nambari ya mwanachama",
  "sha.checkin.benefit_package_phcf":
    "Mfuko wa Huduma za Afya za Msingi (PHCF/PCIF)",
  "sha.checkin.benefit_package_shif": "Mfuko wa Bima ya Afya ya Kijamii (SHIF)",
  "sha.checkin.benefit_package_eccif":
    "Mfuko wa Bima ya Dharura na Huduma Muhimu (ECCIF)",
  "sha.checkin.not_found":
    "Mteja hakupatikana kwenye daftari la SHA. Hakikisha kitambulisho na ujaribu tena.",
  "sha.checkin.verified": "Ustahili umethibitishwa",
  "sha.checkin.lookup_button": "Tafuta mteja",
  "sha.checkin.reverify": "Thibitisha ustahili tena",
  "sha.checkin.encounter_open": "Fungua tembeleo",
  "sha.progress.step_checkin": "Kuandikisha",
  "sha.progress.step_eligibility": "Ustahili",
  "sha.progress.step_crid_confirm": "Thibitisha CR-ID",
  "sha.progress.step_encounter": "Tembeleo",
  "sha.progress.step_facial_recognition": "Utambulisho wa Uso",
  "sha.progress.step_biometric_confirm": "Uthibitisho wa Biometric",
  "sha.checkin.operator_context_title": "Muktadha wa Mwendeshaji",
  "sha.checkin.operator_practitioner_id": "PUID wa Daktari",
  "sha.checkin.operator_facility_mfl": "Msimbo wa Kituo cha MFL",
  "sha.checkin.operator_practitioner_placeholder":
    "Ingiza kitambulisho cha kipekee cha daktari cha SHA",
  "sha.checkin.operator_facility_placeholder": "Ingiza msimbo wa MFL wa kituo",
  "sha.checkin.operator_required":
    "Muktadha wa mwendeshaji unahitajika kuendelea",
  "sha.checkin.facial_step_title": "Utambulisho wa Uso",
  "sha.checkin.facial_step_subtitle":
    "Piga picha ya uso wa mgonjwa kuthibitisha utambulisho",
  "sha.checkin.facial_step_instruction":
    "Mwekesha uso wa mgonjwa ndani ya fremu na piga picha",
  "sha.checkin.facial_matching": "Inalinganisha uso...",
  "sha.checkin.facial_matched": "Utambulisho umelingana",
  "sha.checkin.facial_matched_hint":
    "Utambulisho wa uso umefanikiwa. Endelea na uthibitisho wa biometric.",
  "sha.checkin.facial_no_match": "Hakuna usawa uliopatikana",
  "sha.checkin.facial_no_match_hint":
    "Utambulisho wa uso haukuweza kuthibitisha utambulisho wa mgonjwa. Jaribu kupiga picha tena.",
  "sha.checkin.facial_error": "Kosa la utambulisho wa uso",
  "sha.checkin.facial_confidence": "Kiwango cha uhakika",
  "sha.checkin.facial_retry": "Jaribu tena kupiga picha ya uso",
  "sha.checkin.facial_capture_alt": "Piga picha ya uso",
  "sha.checkin.biometric_step_title": "Uthibitisho wa Biometric",
  "sha.checkin.biometric_step_subtitle":
    "Thibitisha utambulisho wa mgonjwa kwa kupiga picha ya biometric",
  "sha.checkin.biometric_step_instruction":
    "Mwekesha uso wa mgonjwa ndani ya fremu na piga picha",
  "sha.checkin.biometric_verifying": "Inathibitisha biometric...",
  "sha.checkin.biometric_confirmed": "Utambulisho umethibitishwa",
  "sha.checkin.biometric_confirmed_hint":
    "Uthibitisho wa biometric umefanikiwa. Tembeleo sasa linaweza kufunguliwa.",
  "sha.checkin.biometric_failed": "Uthibitisho wa biometric umeshindwa",
  "sha.checkin.biometric_failed_hint":
    "Uthibitisho wa biometric haukuweza kuthibitisha utambulisho wa mgonjwa. Jaribu kupiga picha tena.",
  "sha.checkin.biometric_confidence": "Kiwango cha uhakika",
  "sha.checkin.biometric_retry": "Jaribu tena kupiga picha ya biometric",
  "sha.checkin.biometric_capture_alt": "Piga picha ya biometric",
  "sha.checkin.encounter_blocked": "Tembeleo kumezuiliwa",
  "sha.checkin.encounter_blocked_hint":
    "Kamilisha utambulisho wa uso na uthibitisho wa biometric kuendelea",
  "sha.checkin.proceed_to_biometric": "Endelea na uthibitisho wa biometric",
  "sha.checkin.proceed_to_encounter": "Fungua tembeleo",
  "sha.progress.admission.checkin": "Kuandikisha",
  "sha.progress.admission.eligibility": "Ustahili",
  "sha.progress.admission.crid": "Thibitisha CR-ID",
  "sha.progress.admission.encounter": "Tembeleo",
  "sha.progress.discharge.admission": "Kulazwa",
  "sha.progress.discharge.encounter": "Tembeleo la kliniki",
  "sha.progress.discharge.icd11": "Uwekaji lebo ICD-11",
  "sha.progress.discharge.preauth": "Idhini ya awali (inahitajika)",
  "sha.progress.discharge.fhir": "Uundaji wa kifurushi cha FHIR",
  "sha.progress.discharge.submit": "Uwasilishaji",
  "hospitalization.admission.progress_title": "Maendeleo ya kulazwa",
  "hospitalization.discharge.progress_title": "Maendeleo ya kutoka hospitalini",
  "hospitalization.discharge.title": "Toa mgonjwa hospitalini",
  "hospitalization.discharge.subtitle":
    "Ambatisha utambuzi wa ICD-11, anza idhini ya awali inapohitajika, unda kifurushi cha FHIR, na uwasilishe dai la SHA kabla ya kumtoa mgonjwa.",
  "hospitalization.discharge.icd11.label": "Misimbo ya utambuzi ICD-11",
  "hospitalization.discharge.icd11.placeholder":
    "Tafuta msimbo au neno la ICD-11…",
  "hospitalization.discharge.icd11.attached": "Imeambatishwa",
  "hospitalization.discharge.icd11.remove": "Ondoa",
  "hospitalization.discharge.preauth.required": "Idhini ya awali inahitajika",
  "hospitalization.discharge.preauth.not_required":
    "Idhini ya awali haihitajiki",
  "hospitalization.discharge.preauth.approved": "Idhini ya awali imeidhinishwa",
  "hospitalization.discharge.preauth.pending": "Idhini ya awali inasubiri",
  "hospitalization.discharge.preauth.declined": "Idhini ya awali imekataliwa",
  "hospitalization.discharge.preauth.trigger": "Anza idhini ya awali",
  "hospitalization.discharge.button": "Toa mgonjwa hospitalini",
  "hospitalization.discharge.button_disabled":
    "Ambatisha misimbo ya ICD-11 na idhinishe idhini ya awali (inapohitajika) kumtoa mgonjwa",
  "hospitalization.discharge.success":
    "Mgonjwa ametoa hospitalini na dai la SHA limewasilishwa",
  "hospitalization.discharge.fhir_generated": "Kifurushi cha FHIR kimeundwa",
  "hospitalization.discharge.fhir_summary": "Muhtasari wa kifurushi cha FHIR",
  "hospitalization.discharge.view_claim": "Tazama dai",
  "hospitalization.discharge.confirm.title": "Thibitisha kutoa hospitalini",
  "hospitalization.discharge.confirm.subtitle":
    "Kagua kifurushi cha FHIR kilichoundwa na uwasilishe dai la SHA kumtoa mgonjwa.",
  "hospitalization.discharge.confirm.bundle_summary": "Kifurushi cha FHIR",
  "hospitalization.discharge.confirm.diagnoses": "Utambuzi (ICD-11)",
  "hospitalization.discharge.confirm.interventions": "Vingilio",
  "hospitalization.discharge.confirm.total_claimed": "Jumla ya dai (KES)",
  "hospitalization.discharge.confirm.patient_owes": "Mgonjwa anadaiwa (KES)",
  "hospitalization.discharge.confirm.facility": "Kituo",
  "hospitalization.discharge.confirm.cancel": "Ghairi",
  "hospitalization.discharge.confirm.submit": "Wasilisha na utoe hospitalini",
  "hospitalization.discharge.confirm.submitting": "Inawasilisha…",
  "hospitalization.discharge.preauth.title": "Idhini ya awali",
  "hospitalization.discharge.progress.title": "Maendeleo ya kutoka hospitalini",
  "hospitalization.discharge.icd11.title": "Misimbo ya utambuzi ICD-11",
  "hospitalization.discharge.icd11.subtitle":
    "Tafuta na uambatishe misimbo ya utambuzi ICD-11 kwa uingizaji huu.",
  "hospitalization.discharge.icd11.search_placeholder":
    "Tafuta msimbo au neno la ICD-11…",
  "hospitalization.discharge.icd11.searching": "Inatafuta misimbo ya ICD-11…",
  "hospitalization.discharge.confirm.description":
    "Kagua muhtasari wa kutoka hospitalini na kifurushi cha FHIR kabla ya kuwasilisha dai la SHA.",
  "hospitalization.discharge.confirm.fhir_summary":
    "Muhtasari wa kifurushi cha FHIR",
  "hospitalization.discharge.confirm.fhir_pending":
    "Inaunda kifurushi cha FHIR…",
  "hospitalization.discharge.confirm.total_kes": "Jumla ya bili (KES)",
  "hospitalization.discharge.confirm.confirm": "Thibitisha na utoe hospitalini",
  "marketing.hub.title": "Huduma ya Masoko",
  "marketing.tab.generator": "Kizazi cha Machapisho",
  "marketing.tab.calendar": "Kalenda ya Maudhui",
  "marketing.tab.blog": "Meneja wa Blogu",
  "marketing.tab.integrations": "Unganishaji",
  "marketing.tab.ai-status": "Hali ya Mtoa Huduma wa AI",
  "marketing.generator.topic": "Mada",
  "marketing.generator.platforms": "Majukwaa",
  "marketing.generator.platform.twitter": "Twitter/X",
  "marketing.generator.platform.facebook": "Facebook",
  "marketing.generator.platform.linkedin": "LinkedIn",
  "marketing.generator.generate": "Tengeneza Chapisho",
  "marketing.generator.presets": "Mandhari ya Wiki",
  "marketing.generator.preset.monday": "Jumatatu: SHA & Bima",
  "marketing.generator.preset.wednesday": "Jumatano: Tiba ya Mbali & Dr. Love",
  "marketing.generator.preset.friday": "Ijumaa: Dharura & Ambulansi",
  "marketing.generator.preview": "Hakiki",
  "marketing.generator.charcount": "herufi",
  "marketing.generator.savetocalendar": "Hifadhi kwenye Kalenda",
  "marketing.generator.error.nokey":
    "Hakuna ufunguo wa OpenAI. Weka kwenye Mipangilio ya AI.",
  "marketing.generator.error.openai": "OpenAI imerudisha kosa",
  "marketing.calendar.title": "Kalenda ya Siku 30",
  "marketing.calendar.filter.platform": "Chuja kwa Jukwaa",
  "marketing.calendar.filter.status": "Chuja kwa Hali",
  "marketing.calendar.status.draft": "Rasimu",
  "marketing.calendar.status.scheduled": "Pangiliwa",
  "marketing.calendar.status.published": "Imechapishwa",
  "marketing.calendar.entry.detail": "Maelezo ya Ingizo",
  "marketing.calendar.entry.platform": "Jukwaa",
  "marketing.calendar.entry.scheduledDate": "Tarehe ya Kupanga",
  "marketing.calendar.entry.status": "Hali",
  "marketing.calendar.entry.postId": "Posti Iliyounganishwa",
  "marketing.calendar.entry.content": "Maudhui ya Posti",
  "marketing.calendar.entry.edit": "Hariri",
  "marketing.calendar.entry.save": "Hifadhi Mabadiliko",
  "marketing.calendar.entry.delete": "Futa",
  "marketing.calendar.entry.close": "Funga",
  "marketing.calendar.entry.deleteConfirm":
    "Futa ingizo hili la kalenda? Haliwezi kubatilishwa.",
  "marketing.calendar.platform.all": "Majukwaa Yote",
  "marketing.calendar.platform.twitter": "Twitter/X",
  "marketing.calendar.platform.facebook": "Facebook",
  "marketing.calendar.platform.linkedin": "LinkedIn",
  "marketing.calendar.status.all": "Hali Zote",
  "marketing.calendar.empty":
    "Hakuna ingizo la kalenda linaloendana na vichujio vya sasa.",
  "marketing.calendar.loading": "Inapakia ingizo la kalenda…",
  "marketing.calendar.error": "Imeshindwa kupakia ingizo la kalenda.",
  "marketing.calendar.retry": "Jaribu Tena",
  "marketing.calendar.legend": "Mfano",
  "marketing.blog.title": "Meneja wa Blogu",
  "marketing.blog.list.search": "Tafuta nakala",
  "marketing.blog.list.category": "Kategoria",
  "marketing.blog.editor.title": "Kichwa",
  "marketing.blog.editor.summary": "Muhtasari",
  "marketing.blog.editor.body": "Mwili",
  "marketing.blog.editor.publish": "Imechapishwa",
  "marketing.blog.editor.slug": "Slagi",
  "marketing.blog.editor.bilingual": "Lugha Mbili EN/SW",
  "marketing.blog.list.create": "Nakala Mpya",
  "marketing.blog.list.edit": "Hariri",
  "marketing.blog.list.delete": "Futa",
  "marketing.blog.list.empty":
    "Hakuna nakala bado. Unda nakala yako ya kwanza kuchapisha kwenye kituo cha rasilimali.",
  "marketing.blog.list.loading": "Inapakia nakala...",
  "marketing.blog.list.published": "Imechapishwa",
  "marketing.blog.list.draft": "Rasimu",
  "marketing.blog.list.updated": "Imesasishwa",
  "marketing.blog.list.all": "Kategoria zote",
  "marketing.blog.list.confirm_delete": "Futa nakala?",
  "marketing.blog.list.confirm_delete_desc":
    "Hii itaondoa nakala kabisa kutoka kituo cha rasilimali. Kitendo hiki hakiwezi kurekebishwa.",
  "marketing.blog.editor.new": "Nakala Mpya",
  "marketing.blog.editor.edit": "Hariri Nakala",
  "marketing.blog.editor.save": "Hifadhi Rasimu",
  "marketing.blog.editor.cancel": "Ghairi",
  "marketing.blog.editor.publish_btn": "Chapisha",
  "marketing.blog.editor.unpublish_btn": "Vua Chapisho",
  "marketing.blog.editor.slug_auto": "Otomatiki kutoka kichwa",
  "marketing.blog.editor.slug_manual": "Mkono",
  "marketing.blog.editor.slug_taken":
    "Slagi tayari inatumika na nakala nyingine",
  "marketing.blog.editor.lang.en": "Kiingereza",
  "marketing.blog.editor.lang.sw": "Kiswahili",
  "marketing.blog.editor.category": "Kategoria",
  "marketing.blog.editor.saved": "Nakala imehifadhiwa",
  "marketing.blog.editor.published":
    "Nakala imechapishwa kwenye kituo cha rasilimali",
  "marketing.blog.editor.unpublished": "Nakala imevuliwa chapisho",
  "marketing.blog.editor.deleted": "Nakala imefutwa",
  "marketing.blog.editor.delete_failed": "Imeshindwa kufuta nakala",
  "marketing.blog.editor.save_failed": "Imeshindwa kuhifadhi nakala",
  "marketing.blog.editor.publish_failed": "Imeshindwa kuchapisha nakala",
  "marketing.blog.category.hospitalEmergency": "Dharura ya Hospitali",
  "marketing.blog.category.shaFunding": "Ufadhili wa SHA",
  "marketing.blog.category.telemedicineTriage": "Triage ya Telemedicine",
  "marketing.blog.category.pharmacyDiagnostics": "Vipimo vya Duka la Dawa",
  "marketing.blog.category.patientGuide": "Mwongozo wa Mgonjwa",
  "marketing.integrations.title": "Unganishaji",
  "marketing.integrations.mpesa": "M-Pesa Daraja",
  "marketing.integrations.mpesa.consumerkey": "Ufunguo wa Mteja",
  "marketing.integrations.mpesa.consumersecret": "Siri ya Mteja",
  "marketing.integrations.mpesa.shortcode": "Kodi Fupi",
  "marketing.integrations.mpesa.passkey": "Ufunguo wa Pitisho",
  "marketing.integrations.mpesa.environment": "Mazingira",
  "marketing.integrations.mpesa.sandbox": "Sandbox",
  "marketing.integrations.mpesa.production": "Uzalishaji",
  "marketing.integrations.mpesa.teststk": "Jaribio la STK Push",
  "marketing.integrations.mpesa.phone": "Nambari ya Simu",
  "marketing.integrations.mpesa.amount": "Kiasi",
  "marketing.integrations.mpesa.transactions": "Historia ya Miamala",
  "marketing.integrations.buffer": "Buffer",
  "marketing.integrations.buffer.token": "Tokeni ya Ufikiaji",
  "marketing.integrations.buffer.push": "Sukuma kwa Buffer",
  "marketing.aistatus.title": "Hali ya Mtoa Huduma wa AI",
  "marketing.aistatus.mock": "Backend ya Mock (Kumbukumbu)",
  "marketing.aistatus.canister": "Canister Hai",
  "marketing.aistatus.keyconfigured": "Ufunguo wa OpenAI: Umewekwa",
  "marketing.aistatus.keynotconfigured": "Ufunguo wa OpenAI: Haujawekwa",
  "marketing.aistatus.guidance.mock":
    "Programu inatumia backend ya mock. Ufunguo wa OpenAI uko kwenye kumbukumbu tu na unafutika kila kikao. Toa canister halisi kwenye env.json kudumisha ufunguo kwenye vichupo na vifaa.",
  "marketing.aistatus.guidance.canister":
    "Programu imeunganishwa na canister hai. Ufunguo wa OpenAI unadumu kwenye hifadhi imara ya canister kwenye masasisho, vichupo, na vifaa.",
  "marketing.aistatus.link.settings": "Nenda kwenye Mipangilio ya AI",
  "marketing.integrations.daraja.consumerKey": "Ufunguo wa Mteja",
  "marketing.integrations.daraja.consumerSecret": "Siri ya Mteja",
  "marketing.integrations.daraja.shortcode": "Shortcode",
  "marketing.integrations.daraja.passkey": "Passkey",
  "marketing.integrations.daraja.environment": "Mazingira",
  "marketing.integrations.daraja.sandbox": "Sandbox",
  "marketing.integrations.daraja.production": "Production",
  "marketing.integrations.daraja.configured": "Imewekwa",
  "marketing.integrations.daraja.notConfigured": "Haijawekwa",
  "marketing.integrations.daraja.save": "Hifadhi",
  "marketing.integrations.daraja.clear": "Futa",
  "marketing.integrations.daraja.clearConfirm": "Futa vitambulisho?",
  "marketing.integrations.daraja.testStk": "Jaribu STK Push",
  "marketing.integrations.daraja.phone": "Nambari ya Simu",
  "marketing.integrations.daraja.amount": "Kiasi",
  "marketing.integrations.daraja.send": "Tuma",
  "marketing.integrations.daraja.result": "Matokeo",
  "marketing.integrations.daraja.transactions": "Historia ya Miamala",
  "marketing.integrations.daraja.noTransactions": "Hakuna miamala",
  "marketing.integrations.daraja.colTime": "Wakati",
  "marketing.integrations.daraja.colPhone": "Simu",
  "marketing.integrations.daraja.colAmount": "Kiasi",
  "marketing.integrations.daraja.colResult": "Matokeo",
  "marketing.integrations.daraja.colStatus": "Hali",
  "marketing.integrations.daraja.statusSuccess": "Imefanikiwa",
  "marketing.integrations.daraja.statusFailed": "Imeshindikana",
  "marketing.integrations.daraja.statusPending": "Inasubiri",
  "marketing.integrations.buffer.accessToken": "Token ya Ufikiaji",
  "marketing.integrations.buffer.configured": "Imewekwa",
  "marketing.integrations.buffer.notConfigured": "Haijawekwa",
  "marketing.integrations.buffer.save": "Hifadhi",
  "marketing.integrations.buffer.clear": "Futa",
  "marketing.integrations.buffer.clearConfirm": "Futa vitambulisho?",
  "marketing.integrations.buffer.pushToBuffer": "Sukuma kwa Buffer",
  "marketing.integrations.buffer.selectPost": "Chagua Posti",
  "marketing.integrations.buffer.result": "Matokeo",
  "marketing.integrations.buffer.success": "Imefanikiwa",
  "marketing.integrations.buffer.failed": "Imeshindikana",
  "share.title": "Shiriki",
  "share.whatsapp": "WhatsApp",
  "share.twitter": "X",
  "share.facebook": "Facebook",
  "marketing.calendar.filters": "Chuja",
  "marketing.calendar.platform": "Jukwaa",
  "marketing.calendar.all_platforms": "Majukwaa Yote",
  "marketing.calendar.status": "Hali",
  "marketing.calendar.all_statuses": "Hali Zote",
  "marketing.calendar.cancel": "Ghairi",
  "marketing.calendar.close": "Funga",
  "marketing.calendar.content_placeholder": "Andika maudhui...",
  "marketing.calendar.delete": "Futa",
  "marketing.calendar.delete_error": "Imeshindwa kufuta",
  "marketing.calendar.edit": "Hariri",
  "marketing.calendar.edit_entry": "Hariri Ingizo",
  "marketing.calendar.entry": "Ingizo",
  "marketing.calendar.next_window": "Inayofuata",
  "marketing.calendar.post_content": "Maudhui ya Chapisho",
  "marketing.calendar.post_id": "Kitambulisho cha Chapisho",
  "marketing.calendar.previous_window": "Iliyopita",
  "marketing.calendar.save": "Hifadhi",
  "marketing.calendar.save_error": "Imeshindwa kuhifadhi",
  "marketing.calendar.scheduled_date": "Tarehe ya Upangaji",
  "marketing.calendar.select_entry": "Chagua ingizo",
  "marketing.integrations.buffer.title": "Buffer",
  "marketing.integrations.buffer.description": "Panga chapisho kwa Buffer",
  "marketing.integrations.buffer.checking": "Inakagua...",
  "marketing.integrations.buffer.accessTokenPlaceholder":
    "Weka tokeni ya ufikiaji",
  "marketing.integrations.buffer.saving": "Inahifadhi...",
  "marketing.integrations.buffer.clearing": "Inafuta...",
  "marketing.integrations.buffer.saveErrorTitle": "Hitilafu ya kuhifadhi",
  "marketing.integrations.buffer.saveErrorDesc":
    "Imeshindwa kuhifadhi hati za Buffer",
  "marketing.integrations.buffer.saveSuccessTitle": "Imehifadhiwa",
  "marketing.integrations.buffer.saveSuccessDesc":
    "Hati za Buffer zimehifadhiwa",
  "marketing.integrations.buffer.clearErrorTitle": "Hitilafu ya kufuta",
  "marketing.integrations.buffer.clearErrorDesc": "Imeshindwa kufuta hati.",
  "marketing.integrations.buffer.clearSuccessTitle": "Imefutwa",
  "marketing.integrations.buffer.clearSuccessDesc": "Hati za Buffer zimefutwa.",
  "marketing.integrations.buffer.pushTitle": "Sukuma kwa Buffer",
  "marketing.integrations.buffer.selectPostPlaceholder": "Chagua chapisho",
  "marketing.integrations.buffer.noPosts": "Hakuna machapisho yaliyohifadhiwa",
  "marketing.integrations.buffer.pushing": "Inasukuma...",
  "marketing.integrations.buffer.pushResultTitle": "Matokeo ya kusukuma",
  "marketing.integrations.buffer.pushResultSuccess":
    "Imefanikiwa kusukuma kwa Buffer",
  "marketing.integrations.buffer.pushResultFailed":
    "Imeshindwa kusukuma kwa Buffer",
  "marketing.integrations.buffer.pushResultScheduled": "Imepangwa kwa Buffer",
  "marketing.integrations.daraja.title": "M-Pesa Daraja",
  "marketing.integrations.daraja.description":
    "Malipo ya M-Pesa Daraja STK Push",
  "marketing.integrations.daraja.checking": "Inakagua...",
  "marketing.integrations.daraja.consumerKeyPlaceholder":
    "Weka ufunguo wa mteja",
  "marketing.integrations.daraja.consumerSecretPlaceholder":
    "Weka siri ya mteja",
  "marketing.integrations.daraja.shortcodePlaceholder": "Weka kodi fupi",
  "marketing.integrations.daraja.passkeyPlaceholder": "Weka ufunguo wa pitisho",
  "marketing.integrations.daraja.saving": "Inahifadhi...",
  "marketing.integrations.daraja.clearing": "Inafuta...",
  "marketing.integrations.daraja.saveErrorTitle": "Hitilafu ya kuhifadhi",
  "marketing.integrations.daraja.saveErrorDesc":
    "Imeshindwa kuhifadhi hati za Daraja",
  "marketing.integrations.daraja.saveSuccessTitle": "Imehifadhiwa",
  "marketing.integrations.daraja.saveSuccessDesc":
    "Hati za Daraja zimehifadhiwa",
  "marketing.integrations.daraja.clearErrorTitle": "Hitilafu ya kufuta",
  "marketing.integrations.daraja.clearErrorDesc": "Imeshindwa kufuta hati.",
  "marketing.integrations.daraja.clearSuccessTitle": "Imefutwa",
  "marketing.integrations.daraja.clearSuccessDesc": "Hati za Daraja zimefutwa.",
  "marketing.integrations.daraja.stkTitle": "Jaribio la STK Push",
  "marketing.integrations.daraja.stkPhone": "Nambari ya simu",
  "marketing.integrations.daraja.stkPhonePlaceholder": "07XXXXXXXX",
  "marketing.integrations.daraja.stkAmount": "Kiasi",
  "marketing.integrations.daraja.stkAmountPlaceholder": "Weka kiasi",
  "marketing.integrations.daraja.stkAmountInvalid": "Kiasi si sahihi",
  "marketing.integrations.daraja.stkSending": "Inatuma STK Push...",
  "marketing.integrations.daraja.stkSend": "Tuma STK Push",
  "marketing.integrations.daraja.stkErrorTitle": "Hitilafu ya STK Push",
  "marketing.integrations.daraja.stkErrorDesc":
    "Weka nambari sahihi ya simu na kiasi.",
  "marketing.integrations.daraja.stkSuccessTitle": "STK Push Imefanikiwa",
  "marketing.integrations.daraja.stkSuccessDesc": "STK Push imetumwa",
  "marketing.integrations.daraja.stkResultTitle": "Matokeo ya STK Push",
  "marketing.integrations.daraja.historyTitle": "Historia ya Miamala",
  "marketing.integrations.daraja.colTimestamp": "Muda",
  "marketing.integrations.daraja.historyEmpty": "Hakuna miamala",
  "marketing.integrations.buffer.pushErrorTitle": "Hitilafu ya kusukuma",
  "marketing.integrations.buffer.pushErrorDesc":
    "Imeshindwa kusukuma kwa Buffer",
  "marketing.integrations.buffer.pushSuccessTitle": "Imesukumwa",
  "marketing.integrations.buffer.pushSuccessDesc":
    "Chapisho imesukumwa kwa Buffer",
  "retry.toast": "Inajaribu tena…",
  "admin.refreshCache": "Onyesha upya akiba",
  "admin.cacheRefreshed": "Akiba imeonyeshwa upya",
  "register.member.duplicatePhone.prompt":
    "Akaunti iliyo na nambari hii tayari ipo. Tafadhali ingia.",
  "register.member.error.alreadyExists":
    "Tayari una usajili wa mwanachama kwa akaunti hii. Tafadhali ingia badala ya kujiandikisha tena.",
  "register.member.error.unauthorized":
    "Lazima uingie kwa kutumia Internet Identity ili kujiandikisha kama mwanachama. Tumia kitufe cha kuingia hapo juu kujithibitisha, kisha wasilisha maelezo yako.",
  "register.member.signInRequiredTitle": "Kuingia kunahitajika",
  "register.member.signInRequiredDesc":
    "Usajili wa mwanachama hutumia Internet Identity kuthibitisha utambulisho wako na kuhifadhi kitambulisho chako kwa usalama. Ingia ili kuendelea.",
  "register.member.signInButton": "Ingia kwa Internet Identity",
  "register.member.actorNotReady": "Inaunganisha kwenye kikao chako salama…",
  "crowdfund.deficitAlert.title": "Onyo la Kasoro / Salio la Mfukoni",
  "crowdfund.deficitAlert.amount": "Kasoro ya mfukoni",
  "crowdfund.startCampaign.button": "Anzisha Kampeni ya Ufadhili",
  "crowdfund.startCampaign.loading": "Inaunda kampeni...",
  "crowdfund.startCampaign.success": "Kampeni imeundwa kwa mafanikio",
  "crowdfund.depositRequest.button": "Omba Amana ya Mgonjwa",
  "crowdfund.depositRequest.title": "Omba la Amana ya Mgonjwa",
  "crowdfund.depositRequest.lengthOfStay": "Makadirio ya Muda wa Kukaa (Usiku)",
  "crowdfund.depositRequest.surgicalIcu":
    "Makadirio ya Taratibu za Upasuaji / Huduma Mahututi",
  "crowdfund.depositRequest.auxiliaryServices":
    "Huduma Zaizi (CT, MRI, Ada za Wataalamu)",
  "crowdfund.depositRequest.outOfPocketGap":
    "Kipimo / Pengo la Bima la Mfukoni",
  "crowdfund.depositRequest.total": "Jumla ya Amana iliyokadirwa",
  "crowdfund.depositRequest.submit": "Wasilisha Omba la Amana",
  "crowdfund.depositRequest.cancel": "Ghairi",
  "crowdfund.privateInsurance.label":
    "Kiasi Kilichoidhinishwa cha Bima Binafsi",
  "crowdfund.privateInsurance.save": "Hifadhi",
  "crowdfund.stripe.donationLink": "Kiungo cha Mchango",
  "crowdfund.stripe.copyLink": "Nakili Kiungo",
  "crowdfund.stripe.copied": "Imenakiliwa!",
  "crowdfund.stripe.raised": "Imekusanywa",
  "crowdfund.stripe.goal": "Lengo",
  "crowdfund.stripe.configureNotice":
    "Sanidi Stripe kwa malipo ya kadi ya moja kwa moja",
  "crowdfund.banner.title": "Kampeni ya Ufadhili Inayoendelea",
  "crowdfund.banner.description": "Ushirikiano wa jamii kwa kasoro ya mfukoni",
  "doctor.workspace.title": "Nafasi ya Daktari",
  "doctor.workspace.subtitle":
    "Kumbukumbu za SOAP, dawa za elektroniki, na furushi la madai ya FHIR mahali pamoja",
  "doctor.workspace.queueTabs.inpatients": "Wagonjwa wa Kulazwa",
  "doctor.workspace.queueTabs.telemedicine": "Tiba Mbali",
  "doctor.workspace.queueTabs.emergency": "Dharura",
  "doctor.workspace.queueTabs.labRadiologyReview":
    "Ukaguzi wa Maabara na Radiolojia",
  "doctor.workspace.soapSections.subjective": "Kisomaji",
  "doctor.workspace.soapSections.objective": "Kipimaji",
  "doctor.workspace.soapSections.assessment": "Tathmini",
  "doctor.workspace.soapSections.plan": "Mpango",
  "doctor.workspace.eprescription.title": "Dawa za Elektroniki",
  "doctor.workspace.eprescription.drugName": "Jina la Dawa",
  "doctor.workspace.eprescription.dosage": "Kipimo",
  "doctor.workspace.eprescription.frequency": "Marudio",
  "doctor.workspace.eprescription.duration": "Muda",
  "doctor.workspace.eprescription.instructions": "Maelekezo",
  "doctor.workspace.eprescription.add": "Ongeza Dawa",
  "doctor.workspace.fhirPreview.title": "Muhtasari wa Furushi la FHIR R4",
  "doctor.workspace.fhirPreview.description":
    "Kagua furushi la JSON la HL7 FHIR R4 kabla ya kuwasilisha kwa SHA HIE",
  "doctor.workspace.fhirPreview.resourceCount": "Rasilimali",
  "doctor.workspace.fhirPreview.signatureStatus": "Hali ya Saini",
  "doctor.workspace.fhirPreview.fullySigned": "Imesainiwa kikamilifu",
  "doctor.workspace.fhirPreview.pendingSignatures": "Saini zinazosubiri",
  "doctor.workspace.actions.saveDraft": "Hifadisha Rasimu",
  "doctor.workspace.actions.signAndSubmit": "Saini na Wasilisha",
  "doctor.workspace.actions.previewBundle": "Kagua Furushi la FHIR",
  "doctor.workspace.actions.submitClaim": "Wasilisha Dai",
  "doctor.workspace.actions.cancel": "Ghairi",
  "doctor.workspace.statuses.draft": "Rasimu",
  "doctor.workspace.statuses.signed": "Imesainiwa",
  "doctor.workspace.statuses.amended": "Imerekebishwa",
  "doctor.workspace.statuses.pending": "Inasubiri",
  "doctor.workspace.statuses.active": "Inaendelea",
  "doctor.workspace.statuses.review": "Inakaguliwa",
  "doctor.workspace.statuses.completed": "Imekamilika",
  "doctor.workspace.statuses.escalated": "Imepandishwa",
  "soap.icd11Tagging.title": "Ulembeshaji wa Utambuzi wa ICD-11",
  "soap.icd11Tagging.description":
    "Leza tathmini kwa misimbo ya ICD-11 iliyopangwa",
  "soap.icd11Tagging.code": "Msimbo wa ICD-11",
  "soap.icd11Tagging.display": "Onyesho",
  "soap.icd11Tagging.primary": "Kuu",
  "soap.icd11Tagging.add": "Ongeza Lebo ya ICD-11",
  "soap.shaInterventionSelection.title":
    "Uteuzi wa Msimbo wa Uingiliaji wa SHA",
  "soap.shaInterventionSelection.description":
    "Chagua misimbo ya uingiliaji wa SHA kwa taratibu zilizofanywa",
  "soap.shaInterventionSelection.code": "Msimbo wa Uingiliaji",
  "soap.shaInterventionSelection.category": "Kategoria",
  "soap.shaInterventionSelection.add": "Ongeza Uingiliaji",
  "soap.signatureLabel": "Saini kama",
  "soap.previewLabel": "Kagua furushi la FHIR kabla ya kuwasilisha",
  "navigation.module.executiveDashboard": "Dashibodi ya Utendaji",
  "navigation.module.clinicalAuxiliarySuite": "Seti ya Kliniki na Msaada",
  "navigation.module.emergencyTelemedicineSync":
    "Dharura na Usawazishaji wa Tiba Mbali",
  "navigation.module.insuranceClaimsMouFinancialCenter":
    "Kituo cha Bima / Madai / MOU Fedha",
  "navigation.module.facilityBillingSettings": "Mipangilio ya Kituo na Uhasibu",
  "navigation.module.dhiIntegration": "Dashibodi ya SHA & Duka la Dawa",
  "dhi.dashboard.title": "Dashibodi ya SHA & Duka la Dawa",
  "dhi.dashboard.subtitle":
    "Madai yaliyounganishwa, duka la dawa, na idhini ya awali kati ya hazina za SHA",
  "dhi.role.doctor": "Daktari",
  "dhi.role.pharmacist": "Mfamasia",
  "dhi.role.billingManager": "Meneja wa Uhasibu",
  "dhi.header.patientContext": "Muktadha wa Mgonjwa",
  "dhi.header.patientName": "Mgonjwa",
  "dhi.header.crId": "Kitambulisho cha CR / Afya Yangu",
  "dhi.header.nationalId": "Kitambulisho cha Taifa / Pasipoti",
  "dhi.header.age": "Umri",
  "dhi.header.gender": "Jinsia",
  "dhi.header.shaStatus": "Usajili wa SHA",
  "dhi.header.fundCoverage": "Ufunikaji wa Hazina",
  "dhi.header.phcfActive": "PHCF Hai",
  "dhi.header.shifCovered": "SHIF Imefunikwa",
  "dhi.header.eccifPreAuthorized": "ECCIF Idhini ya Awali",
  "dhi.header.connectivity": "Uunganisho wa Mfumo",
  "dhi.header.dhaIsl": "DHA ISL",
  "dhi.header.shaGateway": "Lango la Madai ya SHA",
  "dhi.header.connected": "Imeunganishwa",
  "dhi.header.disconnected": "Imekatika",
  "dhi.header.latency": "Kuchelewa",
  "dhi.doctor.title": "Paneli ya Daktari",
  "dhi.doctor.icd11Search": "Utafutaji wa Uagizaji wa ICD-11",
  "dhi.doctor.icd11Placeholder": "Tafuta nambari au maelezo ya ICD-11…",
  "dhi.doctor.drugGrid": "Mistari ya Dawa",
  "dhi.doctor.drugName": "Jina la Dawa",
  "dhi.doctor.shaCode": "Nambari ya SHA",
  "dhi.doctor.dosage": "Kipimo",
  "dhi.doctor.frequency": "Marudio",
  "dhi.doctor.duration": "Muda",
  "dhi.doctor.route": "Njia",
  "dhi.doctor.addLine": "Ongeza Mstari",
  "dhi.doctor.removeLine": "Ondoa",
  "dhi.doctor.tariffCalculator": "Kikokotoo cha Ada",
  "dhi.doctor.shaMruPrice": "Bei ya SHA MRU",
  "dhi.doctor.facilityPrice": "Bei ya Kituo",
  "dhi.doctor.runningTotal": "Jumla inayoendelea (KES)",
  "dhi.doctor.preAuthRequired": "Idhini ya Awali Inahitajika",
  "dhi.doctor.requestPreAuth": "Omba Idhini ya Awali",
  "dhi.doctor.preAuthRequested": "Ombi la idhini ya awali limewasilishwa",
  "dhi.doctor.preAuthFailed": "Ombi la idhini ya Awali limefeli",
  "dhi.doctor.diagnosis": "Uagizaji Uliochaguliwa",
  "dhi.doctor.prescription": "Dawa",
  "dhi.pharmacy.title": "Ugawaji wa Dawa",
  "dhi.pharmacy.lookup": "Utafutaji wa Dawa",
  "dhi.pharmacy.qrScan": "Msimbo wa QR wa SHR",
  "dhi.pharmacy.crIdEntry": "Kitambulisho cha CR / Afya Yangu",
  "dhi.pharmacy.crIdPlaceholder":
    "Weka kitambulisho cha CR au nambari ya Afya Yangu…",
  "dhi.pharmacy.lookupButton": "Tafuta",
  "dhi.pharmacy.dispenseTable": "Uthibitisho wa Ugawaji",
  "dhi.pharmacy.itemDescription": "Maelezo ya Bidhaa",
  "dhi.pharmacy.prescribedQty": "Kiasi Kilichoagizwa",
  "dhi.pharmacy.dispensedQty": "Kiasi Kilichogawiwa",
  "dhi.pharmacy.unitPrice": "Bei ya Kipimo (KES)",
  "dhi.pharmacy.shaCoverage": "Ufunikaji wa SHA (KES)",
  "dhi.pharmacy.patientCopay": "Lipa ya Mgonjwa (KES)",
  "dhi.pharmacy.action": "Hatua",
  "dhi.pharmacy.dispense": "Gawa",
  "dhi.pharmacy.netShaClaim": "Dai la Jumla la SHA",
  "dhi.pharmacy.outOfPocket": "Lipa binafsi",
  "dhi.pharmacy.authenticate": "Thibitisha Mgonjwa",
  "dhi.pharmacy.biometric": "Alama za Utenzi",
  "dhi.pharmacy.mpesaOtp": "M-Pesa OTP",
  "dhi.pharmacy.guardian": "Mlezi",
  "dhi.pharmacy.payerOverride": "Kupuuza Mlipa",
  "dhi.pharmacy.verifying": "Inathibitisha…",
  "dhi.pharmacy.verified": "Imethibitishwa",
  "dhi.pharmacy.verificationFailed": "Uthibitisho umefeli",
  "dhi.pharmacy.receipt": "Risiti ya Kidijitali",
  "dhi.pharmacy.receiptId": "Nambari ya Risiti",
  "dhi.pharmacy.signature": "Saini Iliyoidhinishwa",
  "dhi.pharmacy.generatedAt": "Imetengenezwa",
  "dhi.pharmacy.done": "Imekamilika",
  "dhi.pharmacy.noPrescription":
    "Hakuna dawa iliyopakiwa. Soma msimbo wa QR au weka kitambulisho cha CR kuanza.",
  "dhi.claims.title": "Madai & Bili",
  "dhi.claims.fhirPreview": "Hakiki ya Kifurushi cha FHIR",
  "dhi.claims.validation": "Injini ya Uthibitisho",
  "dhi.claims.valid": "Sahihi",
  "dhi.claims.invalid": "Batili",
  "dhi.claims.ledger": "Daftari ya Kufuatilia Madai",
  "dhi.claims.claimId": "Kitambulisho cha Dai",
  "dhi.claims.submissionTimestamp": "Imewasilishwa",
  "dhi.claims.fundCategory": "Mfuko",
  "dhi.claims.claimValue": "Thamani (KES)",
  "dhi.claims.adjudicationStatus": "Hali",
  "dhi.claims.actions": "Vitendo",
  "dhi.claims.viewDetails": "Tazama Maelezo",
  "dhi.claims.resubmit": "Wasilisha Tena",
  "dhi.claims.resubmitting": "Inawasilisha tena…",
  "dhi.claims.resubmitted": "Dai limewasilishwa tena kwa mafanikio",
  "dhi.claims.resubmitFailed": "Uwasilishaji upya umefeli",
  "dhi.claims.demo": "Onyesho",
  "dhi.claims.section.patient": "Mgonjwa",
  "dhi.claims.section.encounter": "Mkutano",
  "dhi.claims.section.coverage": "Ufunikaji",
  "dhi.claims.section.medicationRequest": "Ombi la Dawa",
  "dhi.claims.section.medicationDispense": "Ugawaji wa Dawa",
  "dhi.claims.section.claim": "Dai",
  "dhi.claims.fullBundle": "Kifurushi Kamili",
  "dhi.claims.noClaims": "Hakuna madai kwenye daftari kwa sasa.",
  "dhi.claims.selectClaim":
    "Chagua dai kutoka daftari kuangalia kifurushi cha FHIR.",
  "dhi.claims.status.submitted": "Imewasilishwa",
  "dhi.claims.status.inReview": "Inapitiwa",
  "dhi.claims.status.approved": "Imeidhinishwa",
  "dhi.claims.status.flagged": "Imealama",
  "dhi.claims.status.disbursed": "Imelipwa",
  "dhi.claims.fund.phcf": "PHCF",
  "dhi.claims.fund.shif": "SHIF",
  "dhi.claims.fund.eccif": "ECCIF",
  "dataVault.tab.title": "Hifadhi ya Data",
  "dataVault.environment.label": "Mazingira",
  "dataVault.environment.localKenya": "Kenya ya Karani",
  "dataVault.environment.awsCapeTown": "AWS Cape Town",
  "dataVault.apiGatewayHealthUrl.helper":
    "Mwisho wa HTTPS ambao kitufe cha Test Connection kinapima. Hii ndio mwisho pekee ambao canister inalenga kwenye simu za nje.",
  "dataVault.apiGatewayHealthUrl.label": "URL ya Afya ya API Gateway",
  "dataVault.apiGatewayHealthUrl.placeholder":
    "https://api.phelp-health.com/v1/health",
  "dataVault.awsRegion.label": "Eneo la AWS",
  "dataVault.architectureCard.apiGatewayNote":
    "URL ya Afya ya API Gateway ndio mwisho pekee ambao kitufe cha Test Connection cha canister na simu za nje zinalenga.",
  "dataVault.architectureCard.databaseHostNote":
    "Sehemu ya Database Host ni kwa huduma zisizo za canister (Lambda/ECS/EC2) zinazounganisha kupitia TCP 5432 na sslmode=require. Canister yenyewe haifungui soketi ya TCP kwake.",
  "dataVault.architectureCard.dataResidencyNote":
    "Makazi ya data: nodi za subnet za ICP hazifungwi kijiografia. Itifaki ya tokenization (umri/jinsi/dalili/vimengo vinavyotoka kwenye canister tu) ndio njia ya kufuata sheria.",
  "dataVault.architectureCard.getPostOnly":
    "GET na POST tu — PUT/DELETE hazitumiki; shughuli za CRUD zinapaswa kuwekwa kwenye GET/POST.",
  "dataVault.architectureCard.headersStripped":
    "Vichwa vya majibu vinaondolewa — metadata yote iwe kwenye mwili wa JSON, sio kwenye vichwa.",
  "dataVault.architectureCard.httpsOnly":
    "Canister za Caffeine zinaweza kufanya simu za HTTPS nje tu — hak TCP ya moja kwa moja, hakuna port 5432.",
  "dataVault.architectureCard.title":
    "Muundo wa Muunganisho & Vikwazo vya Jukwaa",
  "dataVault.clientKey.label": "Ufunguo wa API wa Mteja",
  "dataVault.clientKey.placeholder":
    "Ingiza au tengeneza ufunguo wa API wa mteja",
  "dataVault.clientKey.reveal": "Onesha Ufunguo wa API",
  "dataVault.clientKey.hide": "Ficha Ufunguo wa API",
  "dataVault.generateKey.button": "Tengeneza Ufunguo",
  "dataVault.testConnection.button": "Jaribu Muunganisho",
  "dataVault.testConnection.success": "Jaribio la muunganisho limeweza",
  "dataVault.testConnection.failed": "Jaribio la muunganisho halikufaulu",
  "dataVault.testConnection.autoCorrected":
    "URL ya Afya ya Lango la API ilikuwa na hitilafu na imerekebishwa kiotomatiki. Inahifadhi URL iliyorekebishwa kabla ya kujaribu muunganisho.",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.title":
    "URL imerekebishwa kiotomatiki",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.body":
    "URL ya Afya ya Lango la API ilikuwa na hitilafu na imerekebishwa kiotomatiki. Hifadhi usanidi ili kuthibitisha URL iliyorekebishwa.",
  "dataVault.apiGatewayHealthUrl.autocorrectBanner.dismiss.ariaLabel":
    "Funga bendera ya uthibitisho wa marekebisho ya kiotomatiki",
  "dataVault.testConnection.testing": "Inajaribu muunganisho…",
  "dataVault.save.button": "Hifadhi Usanidi",
  "dataVault.saved.message": "Usanidi wa Hifadhi ya Data umehifadhiwa",
  "dataVault.rds.section.title": "Usanidi wa AWS RDS / Aurora",
  "dataVault.rds.section.description":
    "Injini na toleo la hifadhidata kwa mwisho wa AWS wa Hifadhi ya Data.",
  "dataVault.engine.label": "Injini ya Hifadhidata",
  "dataVault.engine.postgresql": "PostgreSQL",
  "dataVault.engine.auroraPostgresql": "Aurora PostgreSQL",
  "dataVault.engineVersion.label": "Toleo la Injini",
  "dataVault.engineVersion.17x":
    "17.x (Thabiti ya Hivi Karibuni - PostgreSQL 17)",
  "dataVault.engineVersion.17_4": "17.4 (PostgreSQL 17.4)",
  "dataVault.engineVersion.17_2": "17.2 (PostgreSQL 17.2)",
  "dataVault.engineVersion.17_0": "17.0 (PostgreSQL 17.0)",
  "dataVault.encryption.badge": "AES-256 Imewashwa",
  "dataVault.sslmode.warning":
    "sslmode imerekebishwa otomatiki kuwa require kwa muunganisho huu.",
  "dataVault.dbName.label": "Jina la Hifadhidata",
  "dataVault.dbName.placeholder": "Ingiza jina la hifadhidata",
  "dataVault.sessionTokenExpiry.label": "Muda wa Kumalizika wa Tokeni",
  "dataVault.sessionTokenExpiry.fifteen_minutes": "Dakika 15",
  "dataVault.sessionTokenExpiry.thirty_minutes": "Dakika 30",
  "dataVault.sessionTokenExpiry.one_hour": "Saa 1",
  "dataVault.sessionTokenExpiry.four_hours": "Masaa 4",
  "dataVault.sessionTokenExpiry.eight_hours": "Masaa 8",
  "dataVault.sessionTokenExpiry.twenty_four_hours": "Masaa 24",
  "dataVault.dataResidency.label": "Makazi ya Data",
  "dataVault.dataResidency.description":
    "Chagua mfumo wa kanuni unaotawala mahali ambapo data ya wagonjwa huhifadhiwa.",
  "dataVault.dataResidency.odpc":
    "ODPC (Sheria ya Ulinzi wa Data ya Kenya 2019)",
  "dataVault.dataResidency.popia": "POPIA (Afrika Kusini)",
  "dataVault.databaseHost.helper":
    "Jina la mwenyeji wa RDS/Aurora TCP. Hutumiwa na huduma zisizo za canister (Lambda/ECS/EC2) zinazounganisha kupitia port 5432 na sslmode=require. Canister yenyewe haifungui soketi ya TCP kwenye mwenyeji huyu.",
  "dataVault.databaseHost.label":
    "Mwenyeji wa Hifadhi ya Data / Mwisho wa Muunganisho",
  "dataVault.databaseHost.placeholder":
    "database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com",
  "dataVault.backupRegion.label": "Eneo la Akiba",
  "dataVault.backupRegion.placeholder": "Chagua eneo la akiba",
  "dataVault.backupRegion.warning":
    "Eneo la akiba ni kwa ajili ya kurejesha baa la maafa tu. Kurekebisha otomatiki hakujawashwa — usanidi upya unafanywa kwa mikono.",
  "dataVault.status.connected": "Imeunganishwa",
  "dataVault.status.disconnected": "Haijaunganishwa",
  "dataVault.status.notTested": "Haijarudiwa",
  "dataVault.status.connection": "Muunganisho",
  "dataVault.status.none": "Hakuna",
  "dataVault.status.primaryRegion": "Eneo Kuu",
  "dataVault.status.backupRegion": "Eneo la Akiba",
  "dataVault.status.encryption": "Fumbo",
  "dataVault.copy.button": "Nakili",
  "dataVault.copy.copied": "Imenakiliwa",
  "dataVault.copy.ariaLabel.databaseHost":
    "Nakili thamani ya Mwenyeji wa Hifadhi ya Data / Mwisho wa Muunganisho kwenye ubao wa kunakili",
  "dataVault.copy.ariaLabel.apiGatewayHealthUrl":
    "Nakili thamani ya URL ya Afya ya API Gateway kwenye ubao wa kunakili",
  "dataVault.copy.ariaLabel.clientApiKey":
    "Nakili thamani ya Ufunguo wa API wa Mteja aliyeonekwa kwenye ubao wa kunakili",
  "dataVault.databaseHost.hint":
    "Inakubali jina la mwenyeji wa RDS/Aurora tu — hakuna mpangilio wa http:// au https://, hakuna port. Mwenyeji huyu haupimiwi HTTP na canister; huduma zisizo za canister zinaounganisha kupitia TCP 5432 na sslmode=require.",
  "dataVault.databaseHost.autocorrectHint":
    "Imerekebishwa otomatiki: herufi batili zimeondolewa",
  "dataVault.apiGatewayHealthUrl.hint":
    "Inahitaji URL kamili ya https:// inayolenga mwisho wa afya wa HTTP mbele ya RDS (mfano: njia ya API Gateway /v1/health) — sio mwenyeji wa moja kwa moja wa RDS. Canister inapima URL hii kupitia HTTPS GET na kichwa cha X-App-Client-Key.",
  "dataVault.apiGatewayHealthUrl.autocorrectHint":
    "Imerekebishwa otomatiki: herufi batili zimeondolewa",
  "dataVault.apiGatewayHealthUrl.autocorrectDetail":
    "Imeondoa herufi {count} batili: {chars}",
  "dataVault.databaseHost.autocorrectDetail":
    "Imeondoa herufi {count} batili: {chars}",
  "dataVault.autocorrect.char.smartQuote": "nukuu mbovu",
  "dataVault.autocorrect.char.nonBreakingSpace": "nafasi isiyovunjika",
  "dataVault.autocorrect.char.zeroWidthSpace": "nafasi ya upana wa sifuri",
  "dataVault.autocorrect.char.zeroWidthNonJoiner": "kutopanga upana wa sifuri",
  "dataVault.autocorrect.char.zeroWidthJoiner": "kiunganishi upana wa sifuri",
  "dataVault.autocorrect.char.bom": "BOM",
  "dataVault.autocorrect.char.newline": "mstari mpya",
  "dataVault.autocorrect.char.carriageReturn": "kurudi kwenye mwanzo wa mstari",
  "dataVault.autocorrect.char.tab": "kichupo",
  "dataVault.autocorrect.char.angleBracket": "mabano ya pembe",
  "dataVault.autocorrect.char.backtick": "alama ya nyuma",
  "dataVault.autocorrect.char.pipe": "bombani",
  "dataVault.autocorrect.char.other": "herufi nyingine isiyo ya URI",
  "dataVault.autocorrect.char.markdown": "alama ya kiungo cha markdown",
  "dataVault.apiGatewayHealthUrl.error.empty":
    "URL ya Afya ya API Gateway haiwezi kuwa tupu. Ingiza URL kamili ya https://.",
  "dataVault.apiGatewayHealthUrl.error.https":
    "URL ya Afya ya API Gateway lazima ianze na https://. URL za http:// hazikubaliki.",
  "dataVault.apiGatewayHealthUrl.error.malformed":
    "URL ya Afya ya API Gateway si sahihi. Angalia muundo na ujaribu tena.",
  "dataVault.clientKey.helper":
    "Thamani ya X-App-Client-Key ambayo API Gateway inaamini kwenye Test Connection. Inahifadhiwa kwa fumbo la AES wakati wa kuhifadhi; onesha ufunguo kabla ya kunakili. Ufunguo mtupu unasababisha kosa la uthibitisho kwenye Test Connection.",
  "dataVault.clientKey.hint":
    "Kitufe cha Nakili kimezimwa wakati ufunguo umefichwa — onesha ufunguo kwanza ili nafasi ya kuonyesha isinakiliwe kwenye ubao wa kunakili.",
  "dataVault.testConnection.diagnosis.dns":
    "DNS au mtandao haufikiki — canister haiwezi kutambua au kufikia mwenyeji wa API Gateway. Angalia tahajia ya jina la mwenyeji, rekodi za DNS, na kwamba mwisho unafikika hadharani kutoka Internet Computer.",
  "dataVault.testConnection.diagnosis.non200":
    "Jibu lisilo 200 — API Gateway imejibu lakini haitoi hali ya afya. Mwisho unaweza kuwa amilifu lakini njia ya afya inarudisha kosa.",
  "dataVault.testConnection.diagnosis.emptyBody":
    "Mwili wa majibu umetupu — mwisho umerudisha hali lakini hakuna mwili. Vichwa vya majibu vinaondolewa na jukwaa, hivyo hali ya afya lazima irudishwe kwenye mwili wa JSON, sio kichwa. Sasisha njia ya afya kutoa JSON.",
  "dataVault.testConnection.diagnosis.auth":
    "401/403 — X-App-Client-Key batili au haipo. API Gateway imekata ombi kwa sababu ufunguo wa API wa mteja haupo, si sahihi, au bado haujasanidiwa. Tengeneza ufunguo kwenye Hifadhi ya Data na uhakikishe gateway inaamini.",
  "dataVault.testConnection.diagnosis.timeout":
    "Ombi limekata muda — API Gateway haijajibu ndani ya dirisha la simu la canister. Mwisho unaweza kuwa na mzigo mkubwa, unaanza baridi, au unazuia subnet ya canister. Jaribu tena, na uhakikishe njia ya afya inajibu haraka.",
  "dataVault.testConnection.diagnosis.generic":
    "Jaribio la muunganisho halikufaulu. Tazama msimbo wa hali na kipande cha mwili wa majibu chini kwa maelezo.",
  "dataVault.testConnection.diagnosis.statusCodeLabel": "Hali ya HTTP",
  "dataVault.testConnection.diagnosis.bodyLabel":
    "Mwili wa majibu (herufi ~200 za kwanza)",
  "dataVault.testConnection.diagnosis.diagnosisLabel": "Uchunguzi",
  "compliance.section.title": "Uzingatishaji na Utawala",
  "compliance.section.subtitle":
    "Mifumo ya kisheria na kanuni inayoongoza phelp.ai health agent",
  "compliance.dpa2019.title": "Sheria ya Ulinzi wa Data 2019",
  "compliance.dpa2019.summary":
    "Sheria ya Ulinzi wa Data ya Kenya inayotawala ukusanyaji, usindikaji, na uhifadhi wa data ya afya ya kibinafsi.",
  "compliance.digitalHealthAct2023.title": "Sheria ya Afya ya Kidijitali 2023",
  "compliance.digitalHealthAct2023.summary":
    "Mfumo wa mifumo ya afya ya kidijitali, viwango vya kubadilishana data, na utawala wa taarifa za afya nchini Kenya.",
  "compliance.shaPrivacy.title": "Notisi ya Faragha ya SHA",
  "compliance.shaPrivacy.summary":
    "Notisi ya faragha ya Mamlaka ya Afya ya Jamii inayohusu usimamizi wa data ya wafaidika chini ya mpango wa SHA.",
  "compliance.aiTriageGovernance.title": "Utawala wa Triage ya AI",
  "compliance.aiTriageGovernance.summary":
    "Sera ya utawala kwa msaidizi wa triage ya AI, ikiwa ni pamoja na utengenezaji wa tokeni, ridhaa, na kanuni za kuhamisha kesi za kliniki.",
  "compliance.apiLayerReference.title":
    "Safu ya API ya AWS af-south-1 — Maelezo ya Mwisho & Kumbukumbu ya IaC",
  "compliance.apiLayerReference.summary":
    "Maelezo ya mwisho, mahitaji ya usalama, na kigezo cha kumbukumbu ya Terraform cha safu ya API ya HTTPS ambayo Caffeine inaita af-south-1.",
  "compliance.viewDetails": "Tazama maelezo",
  "compliance.backToList": "Rudi kwenye nyaraka za uzingatishaji",
  "ambulance.tracking.push.errorTitle": "Imeshindikana kutuma eneo",
  "ambulance.tracking.push.errorHint":
    "Tatizo limetokea wakati wa kusasisha eneo lako. Tutajaribu tena kiotomatiki.",
  "ambulance.tracking.push.activeTitle": "Eneo linatumwa kwa wakati halisi",
  "ambulance.tracking.push.activeHint":
    "GPS ya kifaa inasasisha nafasi yako kwenye ramani.",
  "ambulance.tracking.push.nullLocation": "Hakuna eneo lililopokelewa bado.",
  "rider.portal.title": "Portal ya Dereva",
  "rider.queue.title": "Foleni ya Uwasilishaji",
  "rider.otp.handover": "Uthibitisho wa OTP",
  "patient.prescriptions.title": "Dawa Zangu",
  "patient.consultation.title": "Ushauri wa Telehealth",
  "patient.adherence.title": "Ufuasi wa Dawa",
  "systemHealth.title": "Ukaguzi wa Afya ya Mfumo",
  "systemHealth.runCheck": "Endesha Ukaguzi wa Afya ya Mfumo",
  "systemHealth.healthScore": "Alama ya Afya ya Mfumo",
  "systemHealth.issueLog.title": "Kumbukumbu ya Masuala",
  "systemHealth.issueLog.file": "Faili",
  "systemHealth.issueLog.component": "Kijenzi",
  "systemHealth.issueLog.error": "Kosa",
  "systemHealth.issueLog.impact": "Athari",
  "systemHealth.severity.critical": "MUHIMU SANA",
  "systemHealth.severity.warning": "ONYO",
  "systemHealth.severity.optional": "UBORESHAJI WA HIARI",
  "systemHealth.filter.all": "Yote",
  "systemHealth.filter.critical": "Muhimu Sana",
  "systemHealth.filter.warning": "Onyo",
  "systemHealth.filter.optional": "Hiari",
  "systemHealth.filter.category": "Kategoria",
  "systemHealth.repair.autoFixAll": "Rekebisha Kasoro Zote Otomatiki",
  "systemHealth.repair.repairIssue": "Rekebisha Tatizo",
  "systemHealth.repair.steps.1": "Kuchambua chanzo cha kosa...",
  "systemHealth.repair.steps.2":
    "Kutengeneza rekebishi la msimbo na wahandisi wa dharura...",
  "systemHealth.repair.steps.3": "Kukusanya upya ujenzi wa programu...",
  "systemHealth.repair.steps.4": "Kuendesha mtihani wa kurudia...",
  "systemHealth.repair.steps.5":
    "Mfumo umerekebishwa kwa mafanikio! Alama ya Afya imerejeshwa kwa 100%.",
  "systemHealth.repair.cancel": "Ghairi",
  "systemHealth.repair.close": "Funga",
  "systemHealth.repair.inProgress": "Rekebishi inaendelea...",
  "systemHealth.ledger.title": "Kumbukumbu ya Historia ya Matengenezo",
  "systemHealth.ledger.timestamp": "Muda",
  "systemHealth.ledger.issue": "Tatizo",
  "systemHealth.ledger.patch": "Rekebishi Lililotumika",
  "systemHealth.ledger.buildVersion": "Toleo la Ujenzi",
  "systemHealth.ledger.outcome": "Matokeo",
  "systemHealth.ledger.viewDiff": "Tazama Tofauti",
  "systemHealth.ledger.empty": "Hakuna historia ya matengenezo bado.",
  "systemHealth.rollback.title": "Rudisha kwa Toleo la Awali",
  "systemHealth.rollback.confirm":
    "Je, una uhakika unataka kurudisha kwa kituo cha ujenzi thabiti cha awali? Kitendo hiki kitarekodiwa katika kumbukumbu ya ukaguzi.",
  "systemHealth.rollback.confirmBtn": "Thibitisha Urejesho",
  "systemHealth.rollback.cancel": "Ghairi",
  "systemHealth.override.acknowledge": "Kubali",
  "systemHealth.override.wontFix": "Haitarekebishwa",
  "systemHealth.override.acknowledged": "Imekubaliwa",
  "systemHealth.emptyState":
    "Mifumo yote ni nzuri. Hakuna masuala yaliyogundulika.",
  "systemHealth.loading": "Inaendesha ukaguzi...",
  "systemHealth.noIssues": "Hakuna masuala yaliyopatikana",
  "nav.admin.systemHealth": "Afya ya Mfumo",
};

const dictionaries: Record<Locale, Dictionary> = {
  english,
  swahili,
};

export function translate(key: TranslationKey, locale: Locale): string {
  return dictionaries[locale][key] ?? dictionaries.english[key] ?? key;
}

export function toLanguageEnum(locale: Locale): Language {
  return locale === "swahili" ? Language.swahili : Language.english;
}

export function fromLanguageEnum(lang: Language): Locale {
  return lang === Language.swahili ? "swahili" : "english";
}
