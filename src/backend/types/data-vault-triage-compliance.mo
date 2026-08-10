// Data Vault, Triage Tokenization & Compliance Content domain types.
//
// This domain owns three additive capabilities required by the ODPC /
// DPA 2019 / Digital Health Act 2023 / SHA compliance build:
//
//   (1) Data Vault & API Hosting configuration — the Super Admin
//       "Data Vault & API Hosting Settings" 5th tab inside the existing
//       Developer Suite. Holds the environment selector (Local Kenya vs
//       AWS Cape Town), the primary API endpoint URL, the AWS region,
//       the non-editable AES-256 encryption badge text, and the
//       X-App-Client-Key (encrypted at rest via lib/aes-encryption.mo).
//       Persists across canister upgrades so settings survive reload and
//       are retrievable by Super Admins.
//
//   (2) Triage tokenization — the PII-stripped payload sent to external
//       AI endpoints. The backend automatically strips all PII (names,
//       national IDs, phone numbers) before any external AI outcall,
//       sending only tokenized Age, Gender, Symptoms, and Vital Signs.
//       Tokenization is enforced as the only behavior — no admin toggle,
//       no opt-out, no setting to disable it. Clinical consultation
//       notes and triage results are returned directly to the secure
//       backend vault, never exposed to external AI endpoints.
//
//   (3) Compliance & Regulation content — bilingual (EN/SW) compliance
//       documentation seeded/persisted in the backend so it is editable
//       and survives reloads. Rendered ABOVE the existing category grid
//       on the public Resource Center page (/resources). Each compliance
//       card is clickable into a detail view with the full regulatory
//       content, bilingual EN/SW via the existing i18n + pick() pattern.
//
// This module is purely additive — it does NOT modify the existing
// triage OpenAI key handling (lib/triage.mo, lib/ai-config.mo,
// tryAiDiagnosis empty-key check), the existing red-flag screening
// short-circuit, or the existing auth-credentials types. It only ADDS new
// types and new public functions.

import Common "common";
import SeoContentTypes "seo-content";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  // Re-export the bilingual text + FAQ item shapes from the SEO content
  // domain so compliance docs reuse the exact same bilingual pattern the
  // Resource Center already renders (i18n + pick()).
  public type BilingualText = SeoContentTypes.BilingualText;
  public type FaqItem = SeoContentTypes.FaqItem;

  // ---------------------------------------------------------------------------
  // (1) Data Vault & API Hosting configuration
  // ---------------------------------------------------------------------------

  /// Hosting environment selector for the Data Vault & API Hosting
  /// Settings tab. `#localKenya` selects the Localhost / On-Premise
  /// (Kenya) environment (default API endpoint
  /// `http://localhost:8000/api/v1`); `#awsCapeTown` selects the AWS
  /// Cape Town (af-south-1) environment (default API endpoint
  /// `https://api.phelphealth.co.ke`).
  public type DataVaultEnvironment = {
    #localKenya;
    #awsCapeTown;
  };

  /// Database engine selector for the AWS RDS / Aurora Configuration
  /// subsection of the Data Vault & API Hosting Settings tab.
  /// `#postgresql` selects a self-managed AWS RDS PostgreSQL instance;
  /// `#auroraPostgresql` selects an Amazon Aurora PostgreSQL-compatible
  /// cluster. Both target PostgreSQL 17.x as the default engine version.
  public type DataVaultEngine = {
    #postgresql;
    #auroraPostgresql;
  };

  /// The default engine version string shown when no version has been
  /// explicitly saved. Represents PostgreSQL 17.x (Latest Stable).
  public let defaultEngineVersion : Text = "17";

  /// Session token expiry selector for the Data Vault & API Hosting
  /// Settings tab. Governs how long an issued session token remains
  /// valid before the client must re-authenticate against the API
  /// gateway. `#twentyFourHours` is the conservative default for
  /// pre-existing configs (long-lived sessions, least friction).
  public type SessionTokenExpiry = {
    #fifteenMinutes;
    #thirtyMinutes;
    #oneHour;
    #fourHours;
    #eightHours;
    #twentyFourHours;
  };

  /// The default session token expiry applied to pre-existing configs
  /// during the migration that introduced this field. Represents the
  /// conservative 24-hour window.
  public let defaultSessionTokenExpiry : SessionTokenExpiry = #twentyFourHours;

  /// Data residency regime selector for the Data Vault & API Hosting
  /// Settings tab. `#odpc` selects the Kenya Office of the Data
  /// Protection Commissioner regime (data localized within Kenya);
  /// `popia` selects the South Africa Protection of Personal
  /// Information Act regime (data localized within South Africa).
  /// `null` means no explicit residency regime is enforced (the
  /// default for pre-existing configs).
  public type DataResidencyRegime = {
    #odpc;
    #popia;
  };

  /// AWS region selector for the backup region field on the Data Vault
  /// & API Hosting Settings tab. `#afSouth1` is AWS Cape Town
  /// (af-south-1 — the primary region already covered by the
  /// `#awsCapeTown` environment); `#euWest1` is AWS Ireland
  /// (eu-west-1); `#usEast1` is AWS N. Virginia (us-east-1). `null`
  /// means no backup region is configured (the default). NOTE: this
  /// contract only adds the field and its storage shape — automatic
  /// failover to the backup region is explicitly excluded by the
  /// build contract and is NOT implemented here.
  public type AwsRegion = {
    #afSouth1;
    #euWest1;
    #usEast1;
  };

  /// Result of the SSL mode validation on an incoming query connection
  /// string from the frontend token gateway. `upgraded` is true when the
  /// parser silently upgraded a missing or weak sslmode to `require`;
  /// `effectiveSslMode` is the sslmode value actually applied to the
  /// routed query (always `require`, `verify-ca`, or `verify-full`);
  /// `warning` is a non-blocking inline notice text surfaced to the
  /// frontend when an upgrade occurred (empty string when the original
  /// sslmode was already `require` or stricter and passed through
  /// unchanged). The validation NEVER blocks or rejects a query —
  /// auto-correction to `require` is the only enforcement action.
  public type SslValidationResult = {
    upgraded : Bool;
    effectiveSslMode : Text;
    warning : Text;
  };

  /// The persisted Data Vault & API Hosting configuration. Stored in a
  /// single mutable record so the lib/mixin can mutate it by reference
  /// (mirrors aiConfig / dhaSettings / stripeConfig). The
  /// `clientApiKey` is the X-App-Client-Key encrypted at rest via
  /// lib/aes-encryption.mo (EncryptedSecret — ciphertext + nonce +
  /// algorithm); the plaintext key NEVER leaves the canister. The
  /// `encryptionStandard` is the non-editable badge text shown in the
  /// Super Admin UI ("AES-256 Enabled"). `updatedAt` records the last
  /// save timestamp so the admin view can show when the config was last
  /// modified.
  ///
  /// `databaseHost` is the raw RDS / Aurora TCP hostname (e.g.
  /// `database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com`)
  /// used by downstream non-canister services to open a direct TCP
  /// connection to the database. It is stored verbatim with NO
  /// http/https scheme enforcement — it is a bare hostname (optionally
  /// with a `:port` suffix), distinct from `apiEndpointUrl` which is the
  /// HTTPS endpoint the canister's Test Connection button and
  /// routeTokenizedPayload target. The canister NEVER opens a TCP
  /// socket to `databaseHost` — it is a separate stored value surfaced
  /// to the frontend so downstream services can read it; the canister
  /// only ever pings `apiEndpointUrl` over HTTPS.
  public type DataVaultConfig = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    databaseHost : Text;
    awsRegion : Text;
    clientApiKey : ?Common.EncryptedSecret;
    encryptionStandard : Text;
    engine : DataVaultEngine;
    engineVersion : Text;
    dbName : Text;
    sessionTokenExpiry : SessionTokenExpiry;
    dataResidency : ?DataResidencyRegime;
    backupRegion : ?AwsRegion;
    updatedAt : ?Timestamp;
  };

  /// Result of the "Test API Gateway Connection" button. `success` is
  /// true when the ping to the configured backend URL returned a 2xx
  /// status; `statusCode` carries the HTTP status code (0 when the
  /// outcall threw before receiving a response); `message` is a
  /// human-readable status string the frontend renders as a Success /
  /// Failed badge.
  public type ConnectionTestResult = {
    success : Bool;
    statusCode : Nat;
    message : Text;
  };

  /// Read-back view of the Data Vault config returned to the Super Admin
  /// UI. The `clientApiKeyMasked` field shows only the last 4 characters
  /// of the stored key prefixed with `••••` (or the empty string when no
  /// key is set) so the admin can confirm a key is set without exposing
  /// the full secret; the full key lives only in the encrypted
  /// EncryptedSecret and is never returned in full. `hasClientApiKey`
  /// is the boolean presence flag for the badge. `databaseHost` is the
  /// raw RDS / Aurora TCP hostname surfaced verbatim so the frontend can
  /// hydrate both the `apiEndpointUrl` (HTTPS test target) and the
  /// `databaseHost` (raw TCP hostname for downstream services) fields.
  public type DataVaultConfigView = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    databaseHost : Text;
    awsRegion : Text;
    clientApiKeyMasked : Text;
    hasClientApiKey : Bool;
    encryptionStandard : Text;
    engine : DataVaultEngine;
    engineVersion : Text;
    dbName : Text;
    sessionTokenExpiry : SessionTokenExpiry;
    dataResidency : ?DataResidencyRegime;
    backupRegion : ?AwsRegion;
    updatedAt : ?Timestamp;
  };

  /// Save request for the Data Vault config. The admin supplies the
  /// environment, the primary API endpoint URL, the AWS region, and the
  /// optional plaintext X-App-Client-Key. An empty `clientApiKey` clears
  /// the stored key (the lib layer treats empty as "no key set"). The
  /// `encryptionStandard` is NOT settable — it is the non-editable badge
  /// text ("AES-256 Enabled") managed by the lib layer. `databaseHost`
  /// is the raw RDS / Aurora TCP hostname (no http/https scheme
  /// enforcement) persisted verbatim alongside `apiEndpointUrl` so Save
  /// & Apply persists both fields; the canister never opens a TCP
  /// socket to it.
  public type SetDataVaultConfigRequest = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    databaseHost : Text;
    awsRegion : Text;
    clientApiKey : Text;
    engine : DataVaultEngine;
    engineVersion : Text;
    dbName : Text;
    sessionTokenExpiry : SessionTokenExpiry;
    dataResidency : ?DataResidencyRegime;
    backupRegion : ?AwsRegion;
  };

  // ---------------------------------------------------------------------------
  // (2) Triage tokenization
  // ---------------------------------------------------------------------------

  /// The PII-stripped payload sent to external AI endpoints. The backend
  /// automatically strips all PII (names, national IDs, phone numbers)
  /// before any external AI outcall, sending only tokenized Age, Gender,
  /// Symptoms, and Vital Signs. `age` is the patient's age in years
  /// (derived from the patient record, never the raw date of birth or
  /// national ID); `gender` is the normalized gender text
  /// ("male" / "female" / "other"); `symptoms` is the free-text symptom
  /// description with all PII removed; `vitalSigns` is the optional
  /// vital-signs summary (temperature, heart rate, blood pressure) with
  /// no PII. Tokenization is enforced as the only behavior — no admin
  /// toggle, no opt-out, no setting to disable it.
  public type TokenizedTriagePayload = {
    age : ?Nat;
    gender : ?Text;
    symptoms : Text;
    vitalSigns : ?Text;
  };

  // ---------------------------------------------------------------------------
  // (3) Compliance & Regulation content
  // ---------------------------------------------------------------------------

  /// The compliance document category. Maps to the compliance cards
  /// rendered ABOVE the existing category grid on the public Resource
  /// Center page:
  ///   - #dpa2019 — Category A: Kenya Data Protection Act, 2019
  ///   - #digitalHealthAct2023 — Category B: Digital Health Act (2023)
  ///   - #shaPrivacy — Category C: Social Health Authority (SHA) Privacy
  ///   - #aiTriageGovernance — Category D: AI Triage Clinical Governance
  ///   - #apiLayerReference — Category E: AWS af-south-1 API Layer
  ///     compliance document (the API gateway / RDS / Aurora hosting
  ///     layer reference card)
  public type ComplianceDocCategory = {
    #dpa2019;
    #digitalHealthAct2023;
    #shaPrivacy;
    #aiTriageGovernance;
    #apiLayerReference;
  };

  /// A persisted compliance & regulation document. `id` is the stable
  /// Nat identifier; `slug` is the URL-safe identifier used in the
  /// detail route (e.g. /resources/compliance/<slug>). `title`,
  /// `summary`, and `body` are bilingual (EN/SW) so a single record
  /// serves both audiences. `category` maps to the four compliance
  /// cards. `faqItems` carries optional bilingual FAQ entries for the
  /// detail view. `createdAt` / `updatedAt` track the edit history so
  /// the admin can see when the content was last modified. Compliance
  /// content is seeded/persisted in the backend so it is editable and
  /// survives reloads.
  public type ComplianceDoc = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ComplianceDocCategory;
    faqItems : [FaqItem];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };
};
