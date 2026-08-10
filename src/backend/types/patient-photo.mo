// Patient profile photo domain types.
//
// Models the photo metadata + facial embedding vector attached to a patient's
// primary CR-ID / Patient Profile record. The photo bytes themselves are
// stored off-chain via the platform object-storage extension
// (Storage.ExternalBlob); the backend persists only the reference plus the
// derived facial embedding vector used by the emergency facial lookup and
// biometric confirmation flows.
//
// Scope (MVP): capture + store + display only. Rich photo management
// (edit, delete, re-crop) and multi-photo galleries per patient are
// explicitly excluded by the build contract.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;

  /// Metadata for a stored patient profile photo. The `blob` is the
  /// object-storage reference (Storage.ExternalBlob = Blob) — the backend
  /// stores only this reference; the actual bytes live off-chain and are
  /// uploaded/downloaded by the frontend via the @caffeineai/object-storage
  /// npm package. `contentType` and `filename` are captured at upload time so
  /// the frontend can render the photo without inspecting the opaque proxy
  /// URL returned by `blob.getDirectURL()`.
  public type PhotoMetadata = {
    blob : Blob; // Storage.ExternalBlob (alias of Blob) — off-chain reference
    contentType : Text; // MIME type, e.g. "image/jpeg"
    filename : Text; // original filename for display / type detection
    capturedAt : Timestamp; // nanoseconds since epoch (Time.now())
  };

  /// A facial embedding vector attached to a patient profile photo. The
  /// vector is produced by the face-matching AI service (invoked via the
  /// http-outcalls extension) at photo-upload time and stored on the patient
  /// record so the emergency facial lookup and biometric confirmation flows
  /// can compare a captured face against registered patient photos without
  /// re-uploading the stored images.
  ///
  /// `vector` is a flat array of Float components (the dimensionality is
  /// determined by the face-matching AI service; the backend treats it as
  /// opaque). `generatedAt` records when the embedding was produced so the
  /// audit trail can correlate a lookup with the embedding version used.
  public type PhotoEmbedding = {
    vector : [Float];
    generatedAt : Timestamp;
  };

  /// Input payload for storing a patient profile photo. The frontend
  /// captures the photo (camera capture or file upload), uploads the bytes
  /// to object storage via ExternalBlob.fromBytes, and submits this payload
  /// so the backend persists the metadata + the derived embedding on the
  /// patient record keyed by PatientId.
  public type StorePhotoInput = {
    photo : PhotoMetadata;
    embedding : PhotoEmbedding;
  };
};
