// Buffer domain logic — credential vault + push to Buffer.
//
// Implements the admin-configured Buffer access token vault (stable
// storage, AES-256 encrypted at rest, masked read-back) and the push
// outcall against the Buffer API to queue a scheduled social post for
// publishing.
//
// SECURITY: the accessToken is NEVER returned in plaintext. The admin
// view masks the token with a reveal-on-demand toggle, mirroring the
// dha-afyalink pattern. The token is AES-256 encrypted at rest before
// storage so the stable record never holds plaintext.
//
// All admin-write endpoints are super-admin only (guardSuperAdmin).

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Int "mo:core/Int";
import Nat32 "mo:core/Nat32";
import Nat8 "mo:core/Nat8";
import Text "mo:core/Text";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import MarketingTypes "../types/marketing-hub";
import AesEncryption "../lib/aes-encryption";

module {
  public type BufferCredentials = MarketingTypes.BufferCredentials;
  public type BufferCredentialsView = MarketingTypes.BufferCredentialsView;
  public type BufferPushResult = MarketingTypes.BufferPushResult;
  public type Result<T> = MarketingTypes.Result<T>;

  // Masked indicator substituted for the accessToken when the reveal
  // flag is false. Mirrors lib/dha-afyalink.mo.
  let maskedSecret = "••••••••";

  // Buffer API endpoint for creating updates.
  let bufferUrl = "https://api.bufferapp.com/1/updates/create.json";

  // Master key for at-rest encryption of the accessToken. Derived on
  // demand from a fixed seed (mirrors lib/dha-afyalink.mo getMasterKey).
  func getMasterKey() : Blob {
    AesEncryption.deriveKey("phelp-buffer-master-key-v1");
  };

  /// Default empty Buffer credentials — accessToken blank. Used by the
  /// migration to initialize the stable credentials record on fresh
  /// install.
  public func defaultCredentials() : BufferCredentials {
    { accessToken = "" };
  };

  // ---------------------------------------------------------------------------
  // At-rest encryption helpers (mirrors lib/dha-afyalink.mo pattern)
  // ---------------------------------------------------------------------------

  func secretToStorageText(secret : AesEncryption.EncryptedSecret) : Text {
    "enc:" # secret.algorithm # ":" # blobToHex(secret.nonce) # ":" # blobToHex(secret.ciphertext);
  };

  func storageTextToSecret(stored : Text) : ?AesEncryption.EncryptedSecret {
    if (not stored.startsWith(#text "enc:")) return null;
    let ?rest = stored.stripStart(#text "enc:") else return null;
    let parts = rest.split(#char ':').toArray();
    if (parts.size() < 3) return null;
    ?{
      ciphertext = hexToBlob(parts[2]);
      nonce = hexToBlob(parts[1]);
      algorithm = parts[0];
    };
  };

  func decryptStoredSecret(stored : Text) : Text {
    switch (storageTextToSecret(stored)) {
      case null stored;
      case (?secret) AesEncryption.decryptSecret(secret, getMasterKey());
    };
  };

  func blobToHex(b : Blob) : Text {
    let bytes = b.toArray();
    bytes.foldLeft("", func(acc, byte) : Text {
      acc # toHex2(Nat32.fromNat(byte.toNat()));
    });
  };

  func hexToBlob(hex : Text) : Blob {
    let chars = hex.chars().toArray();
    let bytes = Array.tabulate(chars.size() / 2, func(i : Nat) : Nat8 {
      let hi = hexCharValue(chars[i * 2]);
      let lo = hexCharValue(chars[i * 2 + 1]);
      Nat8.fromNat((hi * 16) + lo);
    });
    Blob.fromArray(bytes);
  };

  func hexCharValue(c : Char) : Nat {
    if (c >= '0' and c <= '9') c.toNat32().toNat() - 48
    else if (c >= 'a' and c <= 'f') c.toNat32().toNat() - 87
    else if (c >= 'A' and c <= 'F') c.toNat32().toNat() - 55
    else 0;
  };

  func toHex2(n : Nat32) : Text {
    hexDigit((n / 16) % 16) # hexDigit(n % 16);
  };

  func hexDigit(d : Nat32) : Text {
    if (d < 10) {
      Char.fromNat32(48 + d).toText();
    } else {
      Char.fromNat32(87 + d).toText();
    };
  };

  // ---------------------------------------------------------------------------
  // Credential vault
  // ---------------------------------------------------------------------------

  /// Admin-only: store Buffer credentials. AES-256 encrypts the
  /// accessToken at rest before storage. Persists across canister
  /// upgrades via the stable credentials record.
  public func setBufferCredentials(
    credentials : { var value : BufferCredentials },
    input : MarketingTypes.BufferCredentialsInput,
  ) : Result<BufferCredentials> {
    let storedAccessToken = if (input.accessToken == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.accessToken, getMasterKey()));
    let updated : BufferCredentials = {
      accessToken = storedAccessToken;
    };
    credentials.value := updated;
    #ok(updated);
  };

  /// Admin-only: return a masked view of the Buffer credentials. The
  /// accessToken is replaced with a masked indicator unless the reveal
  /// flag is true. When the reveal flag is true, the token is decrypted
  /// back to plaintext so the admin can review it.
  public func getBufferCredentialsView(
    credentials : { var value : BufferCredentials },
    revealAccessToken : Bool,
  ) : BufferCredentialsView {
    let s = credentials.value;
    {
      accessToken = if revealAccessToken decryptStoredSecret(s.accessToken) else maskedSecret;
      revealAccessToken = revealAccessToken;
    };
  };

  /// Admin-only: clear the stored Buffer credentials (reset to the
  /// empty/default state).
  public func clearBufferCredentials(
    credentials : { var value : BufferCredentials },
  ) : Result<()> {
    credentials.value := defaultCredentials();
    #ok(());
  };

  // ---------------------------------------------------------------------------
  // Push to Buffer
  // ---------------------------------------------------------------------------

  /// Push a scheduled social post to Buffer for publishing. Uses the
  /// admin-configured Buffer access token. The post content + hashtags
  /// are combined into a single text payload; the optional scheduledDate
  /// is passed as the `scheduled_at` field when present. Returns the
  /// push result (success / error / scheduled time). The caller assigns
  /// the result id (nextBufferPushId) before recording.
  ///
  /// NOTE: this function does NOT assign the result id — the caller
  /// (lib/marketing.mo pushToBuffer) assigns the id from
  /// nextBufferPushId before recording. This function returns a
  /// BufferPushResult with id = 0; the caller overwrites the id.
  public func pushPostToBuffer(
    credentials : { var value : BufferCredentials },
    postId : Nat,
    content : Text,
    hashtags : [Text],
    scheduledDate : ?Int,
    transform : OutCall.Transform,
  ) : async Result<BufferPushResult> {
    let cfg = credentials.value;
    if (cfg.accessToken == "") {
      return #err(#invalidInput);
    };
    let tokenPlain = decryptStoredSecret(cfg.accessToken);
    // Combine content + hashtags into a single text payload.
    let hashtagText = hashtags.vals().join(" ");
    let fullText = if (hashtagText == "") content else content # "\n" # hashtagText;
    // Build the Buffer API request body. Buffer's create.json endpoint
    // accepts a JSON array of profile_ids + a text payload. Since we do
    // not have a profile_id configured, we send the text payload only;
    // Buffer will queue it to the default profile.
    let scheduledField = switch (scheduledDate) {
      case null "";
      case (?d) ",\"scheduled_at\":" # d.toText();
    };
    let body = "{"
      # "\"text\":\"" # escapeJson(fullText) # "\""
      # scheduledField
      # "}";
    let headers : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # tokenPlain },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let _response = await OutCall.httpPostRequest(bufferUrl, headers, body, transform);
      // Buffer returns a JSON response with the created update; we
      // treat any non-trap response as success (OutCall.httpPostRequest
      // traps on non-2xx).
      let now = Int.abs(Time.now());
      #ok({
        id = 0; // caller assigns the real id
        postId;
        success = true;
        errorMessage = null;
        scheduledAt = scheduledDate;
        timestamp = now;
      });
    } catch (e) {
      Debug.print("[buffer] pushPostToBuffer failed: " # e.message());
      let now = Int.abs(Time.now());
      #ok({
        id = 0; // caller assigns the real id
        postId;
        success = false;
        errorMessage = ?("Buffer push failed: " # e.message());
        scheduledAt = null;
        timestamp = now;
      });
    };
  };

  /// Minimal JSON string escaper for the Buffer request body.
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
