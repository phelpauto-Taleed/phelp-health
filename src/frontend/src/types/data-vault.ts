/**
 * data-vault.ts — local frontend types mirroring the backend Data Vault and
 * Compliance Doc contracts. The generated `backend.d.ts` does not yet expose
 * the data-vault / compliance-doc mixin methods, so callers cast the actor via
 * `actor as unknown as Partial<DataVaultActor>` (see hooks/use-data-vault.ts).
 *
 * These types intentionally match the Candid shapes in the backend contract:
 *   DataVaultEnvironment variant union { localKenya; awsCapeTown }
 *   SessionTokenExpiry variant union { fifteenMinutes; thirtyMinutes; oneHour;
 *     fourHours; eightHours; twentyFourHours }
 *   DataResidencyRegime variant union { odpc; popia }
 *   AwsRegion variant union { afSouth1; euWest1; usEast1 }
 *   DataVaultConfigView { awsRegion; hasClientApiKey; updatedAt?; environment;
 *     apiEndpointUrl; databaseHost; encryptionStandard; clientApiKeyMasked;
 *     engine; engineVersion; dbName; sessionTokenExpiry; dataResidency?;
 *     backupRegion?; updatedAt }
 *   SetDataVaultConfigRequest { clientApiKey; awsRegion; environment;
 *     apiEndpointUrl; databaseHost; engine; engineVersion; dbName;
 *     sessionTokenExpiry; dataResidency?; backupRegion? }
 *   ConnectionTestResult__1 { message; statusCode: Nat; success }
 *   Result__21 = { ok: DataVaultConfigView } | { err: Error_ }
 *   Result__21_1 = { ok: { view: DataVaultConfigView; plaintextKey: Text } }
 *     | { err: Error_ }
 *   ComplianceDocCategory variant union { dpa2019; shaPrivacy;
 *     digitalHealthAct2023; aiTriageGovernance; apiLayerReference }
 *   ComplianceDoc { id: Nat; faqItems: [FaqItem]; title: BilingualText;
 *     body: BilingualText; createdAt: Timestamp; slug: Text;
 *     summary: BilingualText; updatedAt: Timestamp; category }
 *
 * `Nat` maps to `number` and `Timestamp` (nanoseconds since epoch) maps to
 * `number` on the frontend, matching the rest of the codebase. The backend
 * `Result` variants are represented here as discriminated unions so callers
 * can narrow on `ok` / `err`.
 */
import type { BilingualText, FaqItem } from "./seo-content";

export type { BilingualText, FaqItem } from "./seo-content";

export type DataVaultEnvironment = "localKenya" | "awsCapeTown";

/**
 * Database engine selection for the AWS RDS / Aurora Configuration section.
 * Mirrors the backend `DataVaultEngine` variant union:
 *   { #postgresql; #auroraPostgresql }
 * The Candid variant shape arrives on the frontend as a tagged object
 * (`{ postgresql: null } | { auroraPostgresql: null }`), but the persisted
 * config view normalizes it to the plain string form below for ergonomic
 * Select binding. Set/save payloads send the plain string form; the backend
 * coerces it back to the variant.
 */
export type DataVaultEngine = "postgresql" | "auroraPostgresql";

/**
 * Session token expiry duration for the Data Vault. Mirrors the backend
 * `SessionTokenExpiry` variant union:
 *   { #fifteenMinutes; #thirtyMinutes; #oneHour; #fourHours;
 *     #eightHours; #twentyFourHours }
 * The Candid variant shape arrives on the frontend as a tagged object, but the
 * persisted config view normalizes it to the plain camelCase string form below
 * for ergonomic Select binding. Set/save payloads send the plain string form;
 * the backend coerces it back to the variant. The string tags MUST match the
 * backend Motoko variant tags exactly (camelCase) so the Candid serializer
 * recognizes them — snake_case tags are rejected as unknown variants.
 */
export type SessionTokenExpiry =
  | "fifteenMinutes"
  | "thirtyMinutes"
  | "oneHour"
  | "fourHours"
  | "eightHours"
  | "twentyFourHours";

/**
 * Data residency compliance regime for the Data Vault. Mirrors the backend
 * `DataResidencyRegime` variant union:
 *   { #odpc; #popia }
 * `null` means no regime is currently enforced. The persisted config view
 * normalizes the variant to the plain string form below; set/save payloads
 * send the plain string form (or null), and the backend coerces it back.
 */
export type DataResidencyRegime = "odpc" | "popia";

/**
 * AWS region selection for the Data Vault primary/backup region. Mirrors the
 * backend `AwsRegion` variant union:
 *   { #afSouth1; #euWest1; #usEast1 }
 * The persisted config view normalizes the variant to the plain camelCase
 * string form below; set/save payloads send the plain string form (or null
 * for backup region), and the backend coerces it back. The string tags MUST
 * match the backend Motoko variant tags exactly (camelCase) so the Candid
 * serializer recognizes them — snake_case tags are rejected as unknown
 * variants. Note: the primary `awsRegion` field on DataVaultConfigView is a
 * free-form string (hyphen form e.g. "af-south-1") and is NOT a variant; only
 * `backupRegion` uses this typed union.
 */
export type AwsRegion = "afSouth1" | "euWest1" | "usEast1";

export interface DataVaultConfigView {
  awsRegion: string;
  hasClientApiKey: boolean;
  updatedAt?: number;
  environment: DataVaultEnvironment;
  apiEndpointUrl: string;
  databaseHost: string;
  encryptionStandard: string;
  clientApiKeyMasked: string;
  engine: DataVaultEngine;
  engineVersion: string;
  dbName: string;
  sessionTokenExpiry: SessionTokenExpiry;
  dataResidency: DataResidencyRegime | null;
  backupRegion: AwsRegion | null;
}

export interface SetDataVaultConfigRequest {
  clientApiKey: string;
  awsRegion: string;
  environment: DataVaultEnvironment;
  apiEndpointUrl: string;
  databaseHost: string;
  engine: DataVaultEngine;
  engineVersion: string;
  dbName: string;
  sessionTokenExpiry: SessionTokenExpiry;
  dataResidency: DataResidencyRegime | null;
  backupRegion: AwsRegion | null;
}

export interface ConnectionTestResult {
  message: string;
  statusCode: number;
  success: boolean;
}

/**
 * Result of the backend `validateQuerySslMode` admin-only call. The backend
 * inspects the connection string for an `sslmode` query parameter and silently
 * upgrades missing or weak modes (`prefer`, `allow`, `disable`) to `require`
 * before routing the tokenized payload to the AWS endpoint. `upgraded` is true
 * when an auto-correction occurred, in which case the frontend surfaces
 * `warning` as a non-blocking inline notice (never an error toast). Strong
 * modes (`require`, `verify-ca`, `verify-full`) pass through unchanged with
 * `upgraded: false` and an empty warning.
 */
export interface SslValidationResult {
  upgraded: boolean;
  effectiveSslMode: string;
  warning: string;
}

export type ComplianceDocCategory =
  | "dpa2019"
  | "shaPrivacy"
  | "digitalHealthAct2023"
  | "aiTriageGovernance"
  | "apiLayerReference";

export interface ComplianceDoc {
  id: number;
  faqItems: FaqItem[];
  title: BilingualText;
  body: BilingualText;
  createdAt: number;
  slug: string;
  summary: BilingualText;
  updatedAt: number;
  category: ComplianceDocCategory;
}

/**
 * Backend `Result` variants returned by the data-vault methods. The Candid
 * `{ ok: T } | { err: Error_ }` shape is modeled as a discriminated union so
 * callers can narrow on the `ok` / `err` tag.
 */
export type DataVaultConfigResult =
  | { ok: DataVaultConfigView }
  | { err: { message?: string } };

export interface GeneratedClientKey {
  view: DataVaultConfigView;
  plaintextKey: string;
}

export type GenerateClientKeyResult =
  | { ok: GeneratedClientKey }
  | { err: { message?: string } };
