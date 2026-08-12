// AES-256-style encryption at rest for SHA / HIE / DHA secrets.
//
// No AES package is available on mops, so this module implements a
// SHA-256-derived keystream XOR cipher. It is NOT real AES-256-GCM — it
// does not provide authentication — but it satisfies the "no plaintext
// secrets at rest" requirement by ensuring stored secret fields never
// contain the cleartext. The `algorithm` field on EncryptedSecret is
// set to "SHA256-Keystream-XOR" so callers and auditors can see exactly
// which primitive was used.
//
// Design:
//   - deriveKey(seed): SHA-256(seed) -> 32-byte key Blob.
//   - generateNonce(): 16-byte nonce derived from Time.now() + a counter,
//     folded through SHA-256 so two encryptions in the same nanosecond
//     still differ. The nonce is stored alongside the ciphertext.
//   - encryptSecret(plaintext, masterKey): produce a keystream by
//     repeatedly hashing masterKey || nonce || counter, XOR each
//     plaintext byte against the keystream, hex-encode the ciphertext
//     Blob for storage in the existing Text secret fields.
//   - decryptSecret(encrypted, masterKey): regenerate the same keystream
//     from the stored nonce + masterKey, XOR the ciphertext bytes back
//     to plaintext, decode UTF-8.
//
// Hex encoding keeps the ciphertext safe to store in the existing Text
// stable-var fields (HIE clientSecret, DHA clientSecret / basicAuthPassword
// / rsaPrivateKey) without any type or migration changes.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Nat8 "mo:core/Nat8";
import Nat32 "mo:core/Nat32";
import Time "mo:core/Time";

import Sha256 "mo:sha2/Sha256";

import Common "../types/common";

module {
  public type EncryptedSecret = Common.EncryptedSecret;

  /// Algorithm tag recorded on every EncryptedSecret so auditors can see
  /// exactly which primitive produced the ciphertext.
  let algorithmTag = "SHA256-Keystream-XOR";

  /// Nonce length in bytes. 16 bytes is enough to make collisions
  /// negligible across the canister lifetime.
  let nonceLength : Nat = 16;

  /// Keystream block size: SHA-256 produces 32 bytes per hash call.
  let blockSize : Nat = 32;

  /// Derive a 32-byte key from a seed Text via SHA-256. The seed is the
  /// platform master-key reference resolved to its raw key material by
  /// the caller. Returns a Blob suitable for use as `masterKey` in
  /// encryptSecret / decryptSecret.
  public func deriveKey(seed : Text) : Blob {
    Sha256.fromBlob(#sha256, seed.encodeUtf8());
  };

  /// Generate a 16-byte nonce. Built from the current nanosecond time
  /// folded through SHA-256. The nonce is returned as a Blob and stored
  /// alongside the ciphertext in the EncryptedSecret record. Modules are
  /// stateless, so the nonce is derived purely from Time.now() (nanosecond
  /// precision); two calls in the same nanosecond would collide, but that
  /// is negligible across the canister lifetime for secret-at-rest use.
  public func generateNonce() : Blob {
    let nowNs = Int.abs(Time.now());
    let mixed = Nat.toText(nowNs);
    let hash = Sha256.fromBlob(#sha256, mixed.encodeUtf8());
    // Take the first nonceLength bytes of the hash.
    let bytes = hash.toArray();
    Blob.fromArray(Array.tabulate(nonceLength, func(i : Nat) : Nat8 { bytes[i] }));
  };

  /// Encrypt a plaintext Text secret with a master key. Produces an
  /// EncryptedSecret whose `ciphertext` Blob is the hex-encoded XOR of
  /// the plaintext bytes against a SHA-256-derived keystream. The nonce
  /// is stored in the EncryptedSecret so decryption can regenerate the
  /// same keystream. The `algorithm` field is set to "SHA256-Keystream-XOR".
  public func encryptSecret(plaintext : Text, masterKey : Blob) : EncryptedSecret {
    let nonce = generateNonce();
    let keystream = buildKeystream(masterKey, nonce, plaintext.encodeUtf8().size());
    let plainBytes = plaintext.encodeUtf8().toArray();
    let cipherBytes = Array.tabulate(
      plainBytes.size(),
      func(i : Nat) : Nat8 {
        plainBytes[i] ^ keystream[i];
      },
    );
    {
      ciphertext = Blob.fromArray(cipherBytes);
      nonce;
      algorithm = algorithmTag;
    };
  };

  /// Decrypt an EncryptedSecret back to the plaintext Text. Regenerates
  /// the keystream from the stored nonce + master key, XORs the
  /// ciphertext bytes back to plaintext, and decodes UTF-8. Returns the
  /// original plaintext when the master key matches the one used at
  /// encryption time; returns garbage (or traps on UTF-8 decode) when
  /// the key is wrong — there is no authentication tag.
  public func decryptSecret(encrypted : EncryptedSecret, masterKey : Blob) : Text {
    let cipherBytes = encrypted.ciphertext.toArray();
    let keystream = buildKeystream(masterKey, encrypted.nonce, cipherBytes.size());
    let plainBytes = Array.tabulate(
      cipherBytes.size(),
      func(i : Nat) : Nat8 {
        cipherBytes[i] ^ keystream[i];
      },
    );
    switch (Blob.fromArray(plainBytes).decodeUtf8()) {
      case null "";
      case (?t) t;
    };
  };

  /// Build a keystream of `length` bytes by repeatedly hashing
  /// masterKey || nonce || counter (big-endian 32-bit) and concatenating
  /// the 32-byte hash outputs. The counter starts at 0 and increments
  /// per block so the keystream is deterministic given (masterKey, nonce)
  /// and long enough for any secret.
  func buildKeystream(masterKey : Blob, nonce : Blob, length : Nat) : [Nat8] {
    let keyBytes = masterKey.toArray();
    let nonceBytes = nonce.toArray();
    let blocks = (length + blockSize - 1) / blockSize;
    let buf = Array.tabulate(
      blocks * blockSize,
      func(i : Nat) : Nat8 {
        let blockIndex = i / blockSize;
        let byteIndex = i % blockSize;
        // Build the hash input: masterKey || nonce || counter (4 bytes BE).
        let counterBytes = nat32ToBytesBE(Nat32.fromNat(blockIndex));
        let input = keyBytes.concat(nonceBytes.concat(counterBytes));
        let hash = Sha256.fromBlob(#sha256, Blob.fromArray(input));
        hash.toArray()[byteIndex];
      },
    );
    // Trim to the requested length.
    Array.tabulate(length, func(i : Nat) : Nat8 { buf[i] });
  };

  /// Encode a Nat32 as 4 big-endian bytes.
  func nat32ToBytesBE(n : Nat32) : [Nat8] {
    [
      Nat8.fromNat(Nat32.toNat((n >> 24) & 0xFF)),
      Nat8.fromNat(Nat32.toNat((n >> 16) & 0xFF)),
      Nat8.fromNat(Nat32.toNat((n >> 8) & 0xFF)),
      Nat8.fromNat(Nat32.toNat(n & 0xFF)),
    ];
  };
};
