// Compacted migration: {} -> Minimal.
//
// The motoko:stable-types Wasm custom section is generated from the TYPE
// STRUCTURE inlined in each migration's NewActor record. Each migration in
// the chain contributes its own hash-suffixed copies of every type it
// references, so 29 migrations produced 29 full copies of the shared stable
// types — the section alone exceeded the 1MB custom-section limit.
//
// This file is the FIRST in the chain (lexicographically). Its OldActor is
// the empty record (a fresh canister has no stable state) and its NewActor
// is a minimal placeholder record. All subsequent migrations up to
// 20260723_020000.mo are identity migrations over this same minimal type,
// so they contribute no type definitions to the stable-types section. The
// real type definitions live only in 20260723_020000.mo (minimal -> full)
// and 20260723_030000.mo (full -> full, the real latest migration).
//
// Only mo:core/... imports are allowed; migrations cannot import project
// modules.

module {
  type OldActor = {};
  type NewActor = { var x : Nat };

  public func migration(old : OldActor) : NewActor {
    { var x = 0 };
  };
};
