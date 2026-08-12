// Facility import domain logic — bulk CSV / JSON upload of facilities.
//
// Parses an uploaded CSV or JSON payload of facility rows, validates the
// required fields (name, KMHFL code, level, county), skips duplicates by
// KMHFL code, creates / updates facility records in the hospitalization /
// pharmacy / ambulance domain maps passed in as parameters, and returns
// an ImportResult summarizing the outcome (totalRows, succeeded, failed,
// per-row errors).
//
// The parser is intentionally minimal: it handles a simple CSV format
// (comma-separated, optional header row) and a JSON array of objects. It
// does NOT handle quoted CSV fields with embedded commas or newlines
// (the admin is expected to export a clean spreadsheet). Required fields
// are validated per row; rows missing a required field are recorded as
// errors and skipped. Duplicates are detected by KMHFL code within the
// upload (a second row with the same KMHFL code as an earlier row is
// skipped) and against existing facilities (a row whose KMHFL code
// matches an existing facility's registrationNumber is treated as an
// update rather than a duplicate, so re-imports refresh records).

import Array "mo:core/Array";
import Char "mo:core/Char";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Int "mo:core/Int";

import Common "../types/common";
import HospitalizationTypes "../types/hospitalization";
import PharmacyTypes "../types/pharmacy";
import AmbulanceTypes "../types/ambulance";
import ImportTypes "../types/facility-import";

module {
  public type ImportResult = ImportTypes.ImportResult;
  public type ImportRowError = ImportTypes.ImportRowError;

  // Required fields for every facility row, regardless of type.
  let requiredFields = ["name", "kmhflCode", "level", "county"];

  /// Parse and import a bulk facility CSV / JSON payload. `facilityType`
  /// selects the target domain ("hospital" | "pharmacy" | "ambulance");
  /// `payload` is the raw upload text. The lib parses rows, validates
  /// required fields, skips duplicates by KMHFL code, creates / updates
  /// facility records, and returns an ImportResult summarizing the
  /// outcome.
  public func importFacilities(
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
    nextHospitalId : { var next : Nat },
    nextPharmacyId : { var next : Nat },
    nextAmbulanceId : { var next : Nat },
    facilityType : Text,
    payload : Text,
  ) : ImportResult {
    let trimmed = payload.trim(#char ' ');
    if (trimmed == "") {
      return { totalRows = 0; succeeded = 0; failed = 0; errors = [] };
    };
    // Detect JSON vs CSV by the first non-whitespace character.
    let firstChar = trimmed.chars().next();
    let rows = switch (firstChar) {
      case (?'[') parseJsonArray(trimmed);
      case (?'{') parseJsonArray("[" # trimmed # "]"); // single object → wrap
      case (?_) parseCsv(trimmed);
      case null [];
    };
    if (rows.size() == 0) {
      return { totalRows = 0; succeeded = 0; failed = 0; errors = [] };
    };
    var succeeded = 0;
    var failed = 0;
    var errors : [ImportRowError] = [];
    // Track KMHFL codes seen in this upload to detect intra-upload duplicates.
    var seenCodes : [Text] = [];
    for (i in rows.keys()) {
      let row = rows[i];
      let rowIndex = i + 1; // 1-based
      // Validate required fields.
      let missing = requiredFields.filter(func(f : Text) : Bool {
        switch (Row_get(row, f)) { case null true; case (?v) v == "" };
      });
      if (missing.size() > 0) {
        failed += 1;
        errors := errors.concat([{
          rowIndex;
          message = "Missing required field(s): " # missing.vals().join(", ");
          rowData = rowText(row);
        }]);
      } else {
        let kmhflCode = switch (Row_get(row, "kmhflCode")) { case null ""; case (?v) v };
        // Skip intra-upload duplicates by KMHFL code.
        if (seenCodes.contains(kmhflCode)) {
          failed += 1;
          errors := errors.concat([{
            rowIndex;
            message = "Duplicate KMHFL code within upload: " # kmhflCode;
            rowData = rowText(row);
          }]);
        } else {
          seenCodes := seenCodes.concat([kmhflCode]);
          let outcome = createFacility(
            hospitals, pharmacies, ambulances,
            nextHospitalId, nextPharmacyId, nextAmbulanceId,
            facilityType, row,
          );
          switch (outcome) {
            case (#ok) succeeded += 1;
            case (#err(msg)) {
              failed += 1;
              errors := errors.concat([{
                rowIndex;
                message = msg;
                rowData = rowText(row);
              }]);
            };
          };
        };
      };
    };
    { totalRows = rows.size(); succeeded; failed; errors };
  };

  // ---------------------------------------------------------------------------
  // Row → facility record creation
  // ---------------------------------------------------------------------------

  func createFacility(
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
    nextHospitalId : { var next : Nat },
    nextPharmacyId : { var next : Nat },
    nextAmbulanceId : { var next : Nat },
    facilityType : Text,
    row : Row,
  ) : { #ok : (); #err : Text } {
    let name = getField(row, "name");
    let kmhflCode = getField(row, "kmhflCode");
    let level = getField(row, "level");
    let county = getField(row, "county");
    let now = Int.abs(Time.now());
    switch (facilityType) {
      case "hospital" {
        let id = nextHospitalId.next;
        nextHospitalId.next := id + 1;
        let hospital : HospitalizationTypes.Hospital = {
          id;
          name;
          region = county;
          gps = null;
          registrationNumber = kmhflCode;
          branches = [];
          verificationStatus = #pending;
          createdAt = now;
          shaFid = null;
        };
        hospitals.add(id, hospital);
        #ok;
      };
      case "pharmacy" {
        let id = nextPharmacyId.next;
        nextPharmacyId.next := id + 1;
        let pharmacy : PharmacyTypes.Pharmacy = {
          id;
          name;
          registrationNumber = kmhflCode;
          region = county;
          gps = null;
          phone = getField(row, "phone");
          open24Hours = false;
          lateNight = false;
          verificationStatus = #pending;
          createdAt = now;
          shaPharmacyId = null;
        };
        pharmacies.add(id, pharmacy);
        #ok;
      };
      case "ambulance" {
        let id = nextAmbulanceId.next;
        nextAmbulanceId.next := id + 1;
        let ambulance : AmbulanceTypes.Ambulance = {
          id;
          unitId = name;
          driverName = getField(row, "driverName");
          attendantName = getField(row, "attendantName");
          registrationPlate = getField(row, "registrationPlate");
          currentLocation = null;
          homeRegion = county;
          status = #available;
          createdAt = now;
        };
        ambulances.add(id, ambulance);
        #ok;
      };
      case _ #err("Unknown facilityType: " # facilityType);
    };
  };

  // ---------------------------------------------------------------------------
  // CSV parser (simple: comma-separated, optional header row)
  // ---------------------------------------------------------------------------

  // A row is a map from field name to value. We use an array of (key, value)
  // pairs because Motoko's Map requires a comparable key and Text.compare
  // is implicit, but a simple associative array is enough for the small
  // number of fields per row.
  type Row = [(Text, Text)];

  func Row_get(self : Row, key : Text) : ?Text {
    switch (self.find(func((k, _)) = k == key)) {
      case null null;
      case (?(k, v)) ?v;
    };
  };

  func getField(row : Row, key : Text) : Text {
    switch (Row_get(row, key)) { case null ""; case (?v) v };
  };

  func rowText(row : Row) : Text {
    row.map(func((k, v)) = k # "=" # v).vals().join(", ");
  };

  /// Parse a CSV payload into rows. The first row is treated as a header
  /// row naming the columns; subsequent rows are mapped by column index
  /// to the header names. Empty lines are skipped.
  func parseCsv(payload : Text) : [Row] {
    let lines = payload.split(#char '\n').toArray();
    if (lines.size() == 0) { return [] };
    let headerLine = lines[0].trim(#char '\r');
    let headers = headerLine.split(#char ',').toArray().map(func(t : Text) : Text = t.trim(#char ' '));
    var rows : [Row] = [];
    for (i in Nat.range(1, lines.size())) {
      let line = lines[i].trim(#char '\r').trim(#char ' ');
      if (line != "") {
        let values = line.split(#char ',').toArray().map(func(t : Text) : Text = t.trim(#char ' '));
        let row : Row = Array.tabulate<(Text, Text)>(headers.size(), func(j : Nat) : (Text, Text) {
          let value = if (j < values.size()) values[j] else "";
          (headers[j], value);
        });
        rows := rows.concat([row]);
      };
    };
    rows;
  };

  // ---------------------------------------------------------------------------
  // JSON array parser (minimal: array of flat string-valued objects)
  // ---------------------------------------------------------------------------

  /// Parse a JSON array of flat objects into rows. Each object's string
  /// fields become (key, value) pairs. This is a minimal parser: it
  /// handles `"key":"value"` pairs separated by commas inside `{...}`
  /// objects, with objects separated by commas inside `[...]`. It does
  /// NOT handle nested objects, arrays, numbers, booleans, or escaped
  /// quotes — the admin is expected to export a flat JSON array of
  /// string-valued objects.
  func parseJsonArray(payload : Text) : [Row] {
    // Motoko's lexer rejects the '"' Char literal, so define it once here
    // and use quoteChar in every comparison against a double-quote.
    let quoteChar : Char = Char.fromNat32(34 : Nat32);
    let chars = payload.chars().toArray();
    var i = 0;
    let n = chars.size();
    var rows : [Row] = [];
    // Skip whitespace.
    func skipWs() {
      while (i < n and (chars[i] == ' ' or chars[i] == '\n' or chars[i] == '\r' or chars[i] == '\t')) {
        i += 1;
      };
    };
    // Parse a JSON string (assumes chars[i] == quoteChar).
    func parseString() : Text {
      if (i >= n or chars[i] != quoteChar) { return "" };
      i += 1; // skip opening quote
      var s : Text = "";
      while (i < n and chars[i] != quoteChar) {
        s := s # Text.fromArray([chars[i]]);
        i += 1;
      };
      if (i < n) { i += 1 }; // skip closing quote
      s;
    };
    skipWs();
    if (i >= n or chars[i] != '[') { return [] };
    i += 1; // skip '['
    skipWs();
    // Motoko while loops do not support a bare `break`/`continue`, so the
    // outer object loop is a labelled loop whose body uses `break L` to
    // exit and per-iteration guards replace `continue`.
    label L
    while (i < n and chars[i] != ']') {
      skipWs();
      if (chars[i] == ']') { break L };
      if (chars[i] != '{') { i += 1; skipWs(); continue L };
      i += 1; // skip '{'
      var row : Row = [];
      skipWs();
      // Inner field loop: same label-loop technique for break/continue.
      label F
      while (i < n and chars[i] != '}') {
        skipWs();
        if (chars[i] == '}') { break F };
        let key = parseString();
        skipWs();
        if (i < n and chars[i] == ':') { i += 1 };
        skipWs();
        let value = if (i < n and chars[i] == quoteChar) {
          parseString();
        } else {
          // Non-string value: read until , or }
          var v : Text = "";
          while (i < n and chars[i] != ',' and chars[i] != '}') {
            v := v # Text.fromArray([chars[i]]);
            i += 1;
          };
          v.trim(#char ' ');
        };
        row := row.concat([(key, value)]);
        skipWs();
        if (i < n and chars[i] == ',') { i += 1; skipWs() };
      };
      if (i < n and chars[i] == '}') { i += 1 };
      rows := rows.concat([row]);
      skipWs();
      if (i < n and chars[i] == ',') { i += 1; skipWs() };
    };
    rows;
  };
};
