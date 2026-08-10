// Facility import domain types.
//
// Models the result of a bulk facility import (CSV / spreadsheet upload
// of hospitals, pharmacies, or ambulances). The lib layer parses the
// uploaded rows, creates / updates facility records, and returns an
// ImportResult summarizing the total rows, succeeded, failed, and a
// per-row error list so the admin UI can surface a detailed import
// report. This domain owns only the result types — the actual facility
// storage lives in the hospitalization / pharmacy / ambulance domains.

module {
  /// One error from a bulk facility import. `rowIndex` is the 1-based
  /// row number in the source spreadsheet; `message` is the
  /// human-readable error reason; `rowData` is the raw row content (CSV
  /// line or JSON object text) for debugging.
  public type ImportRowError = {
    rowIndex : Nat;
    message : Text;
    rowData : Text;
  };

  /// Result of a bulk facility import. `totalRows` is the total number
  /// of data rows parsed; `succeeded` is the number of rows that
  /// created / updated a facility record; `failed` is the number of
  /// rows that errored; `errors` is the per-row error list (one entry
  /// per failed row).
  public type ImportResult = {
    totalRows : Nat;
    succeeded : Nat;
    failed : Nat;
    errors : [ImportRowError];
  };
};
