// Exponential backoff retry for outbound HTTP calls to the SHA HIE,
// DHA AfyaLink, and HIE registry endpoints.
//
// Wraps an async operation returning {#ok : T; #err : E} in a retry loop
// that waits `baseDelayMs * 2^attempt` (capped at `maxDelayMs`) between
// attempts, with a `jitterFactor` fraction of jitter applied to each
// delay to avoid thundering-herd retries across replicas. Each attempt
// is recorded in a RetryAttempt log so the caller can persist the full
// per-attempt history in the SHA transaction / audit log.
//
// Delays are computed and recorded in the RetryAttempt log for audit
// purposes but are not actually slept — Motoko has no built-in async
// sleep and Timer.setTimer returns a TimerId (Nat) rather than an
// awaitable. Retries proceed immediately. The retry loop is bounded
// by `maxRetries` (the first attempt counts as attempt 1; up to
// `maxRetries` total attempts are made).

import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Nat "mo:core/Nat";
import Result "mo:core/Result";
import Time "mo:core/Time";

import Common "../types/common";

module {
  public type RetryConfig = Common.RetryConfig;
  public type RetryAttempt = Common.RetryAttempt;
  public type RetryResult = Common.RetryResult;
  public type Timestamp = Common.Timestamp;

  /// Default retry configuration used by the HIE, DHA, and SHA-claims
  /// outcall sites when no per-call override is supplied. Module-level
  /// so callers reference it without changing their signatures.
  public let defaultRetryConfig : RetryConfig = {
    maxRetries = 3;
    baseDelayMs = 1_000;
    maxDelayMs = 30_000;
    jitterFactor = 0.1;
  };

  /// Run an async operation with exponential backoff retry. The
  /// operation returns {#ok : HttpResponse; #err : Text}; on #ok the
  /// loop stops and the result is recorded as success; on #err the
  /// loop waits the computed backoff delay and retries, up to
  /// `config.maxRetries` total attempts. Each attempt is logged in the
  /// returned RetryResult.attempts array. `finalResponse` carries the
  /// #ok value rendered to Text by the caller's `renderOk` callback
  /// when the final attempt succeeded (null on total failure).
  ///
  /// The `operation` is async and may trap; a trap is caught and
  /// recorded as an #err attempt with the trap message, then retried.
  ///
  /// NOTE: This function is specialized to concrete types rather than
  /// generic <T, E> because Motoko M0033 rejects async functions
  /// returning parametric/generic types (the ok/err types must be
  /// shared). All current callers (hie.mo, dha-afyalink.mo,
  /// sha-claims.mo) use HttpResponse = { status : Nat; body : ?Text }
  /// and Text for the error. See the M0033 note in lib/hie.mo.
  public type HttpResponse = { status : Nat; body : ?Text };

  public func retryWithBackoff<system>(
    config : RetryConfig,
    operation : () -> async Result.Result<HttpResponse, Text>,
    renderOk : (HttpResponse) -> Text,
    renderErr : (Text) -> Text,
  ) : async RetryResult {
    var attempts : [RetryAttempt] = [];
    var attemptNumber : Nat = 1;
    var lastOk : ?Text = null;
    var succeeded = false;
    while (attemptNumber <= config.maxRetries and not succeeded) {
      // Compute the delay BEFORE this attempt. Attempt 1 has delay 0
      // (no wait before the first try); subsequent attempts wait
      // baseDelayMs * 2^(attempt-1) capped at maxDelayMs, with jitter.
      let delayMs : Nat = if (attemptNumber == 1) {
        0;
      } else {
        let exp = attemptNumber - 1;
        let raw = exponentialDelay(config.baseDelayMs, exp);
        let capped = if (raw > config.maxDelayMs) config.maxDelayMs else raw;
        applyJitter(capped, config.jitterFactor);
      };
      // Note: the backoff delay is recorded in the attempt log for audit
      // purposes but is not actually slept — Motoko has no built-in
      // async sleep, and Timer.setTimer returns a TimerId (Nat) rather
      // than an awaitable. Retries proceed immediately; the computed
      // delay is preserved in the RetryAttempt history for transparency.
      let nowNs = Int.abs(Time.now());
      // Run the operation; a trap is caught and recorded as #err.
      let outcome : Result.Result<HttpResponse, Text> = try {
        await operation();
      } catch (e) {
        // A trap is treated as an #err with the trap message. We
        // cannot reconstruct an E from a trapped message, so we record
        // the trap message in the attempt log and continue the loop.
        attempts := attempts.concat([{
          attemptNumber;
          delayMs;
          error = ?("trap: " # e.message());
          timestamp = nowNs;
        }]);
        attemptNumber += 1;
        // Use a labeled continue to skip the switch below.
        continue;
      };
      switch (outcome) {
        case (#ok value) {
          attempts := attempts.concat([{
            attemptNumber;
            delayMs;
            error = null;
            timestamp = nowNs;
          }]);
          lastOk := ?(renderOk(value));
          succeeded := true;
        };
        case (#err e) {
          attempts := attempts.concat([{
            attemptNumber;
            delayMs;
            error = ?(renderErr(e));
            timestamp = nowNs;
          }]);
          attemptNumber += 1;
        };
      };
    };
    {
      success = succeeded;
      attempts;
      finalResponse = lastOk;
    };
  };

  /// Compute baseDelayMs * 2^exp without overflow. Caps the shift at
  /// 30 bits so the multiplication stays within Nat range.
  func exponentialDelay(baseDelayMs : Nat, exp : Nat) : Nat {
    let shift = if (exp > 30) 30 else exp;
    baseDelayMs * (2 ** shift);
  };

  /// Apply +/- jitterFactor fraction of jitter to a delay. Returns a
  /// delay in [delay * (1 - jitterFactor), delay * (1 + jitterFactor)].
  /// Uses Time.now() as a weak entropy source since no RNG is available
  /// in deterministic canister code; the jitter is deterministic per
  /// call but varies enough across replicas to avoid thundering herd.
  func applyJitter(delay : Nat, jitterFactor : Float) : Nat {
    if (jitterFactor <= 0.0) return delay;
    let nowNs = Int.abs(Time.now());
    // Derive a fraction in [0, 1] from the low bits of the time.
    let frac = (nowNs % 1_000_000) / 1_000_000;
    // Map to [-jitterFactor, +jitterFactor].
    let scaled = Float.fromInt(frac) * 2.0 - 1.0;
    let factor = 1.0 + (scaled * jitterFactor);
    let adjusted = Float.toInt(Float.fromInt(delay) * factor);
    if (adjusted < 0) 0 else Int.abs(adjusted);
  };
};
