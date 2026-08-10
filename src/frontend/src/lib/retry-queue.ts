/**
 * retry-queue.ts
 *
 * Generic request queue with exponential backoff for wrapping async actor
 * calls to external APIs (OpenAI triage, SHA e-claims, M-Pesa Daraja, Buffer,
 * KMHFL, etc.).
 *
 * Design goals:
 *  - Silent background retry with non-blocking toast (caller wires `onRetry`
 *    to a toast; the queue itself never blocks the UI thread).
 *  - Serialize external calls (concurrency cap = 1) so a surge of requests
 *    does not hammer rate-limited external APIs.
 *  - Generic: no backend, OpenAI, or canister-specific imports.
 *
 * OpenAI key handling is intentionally NOT touched here — this module is
 * agnostic to how the underlying actor obtains its credentials.
 */

/** Options for retrying a single async operation. */
export type RetryOptions = {
  /** Maximum number of retry attempts after the initial call. Default: 4. */
  maxRetries?: number;
  /** Base delay in ms for the first retry. Default: 1000. */
  baseDelayMs?: number;
  /** Upper bound for the computed backoff delay. Default: 8000. */
  maxDelayMs?: number;
  /** Predicate deciding whether a given error should trigger a retry.
   *  Defaults to retrying on every rejection. */
  shouldRetry?: (error: unknown) => boolean;
};

const DEFAULT_OPTIONS: Required<Omit<RetryOptions, "shouldRetry">> = {
  maxRetries: 4,
  baseDelayMs: 1000,
  maxDelayMs: 8000,
};

const DEFAULT_SHOULD_RETRY = (_error: unknown): boolean => true;

/** Resolve the effective options, applying defaults for omitted fields. */
function resolveOptions(options?: RetryOptions): Required<RetryOptions> {
  return {
    maxRetries: options?.maxRetries ?? DEFAULT_OPTIONS.maxRetries,
    baseDelayMs: options?.baseDelayMs ?? DEFAULT_OPTIONS.baseDelayMs,
    maxDelayMs: options?.maxDelayMs ?? DEFAULT_OPTIONS.maxDelayMs,
    shouldRetry: options?.shouldRetry ?? DEFAULT_SHOULD_RETRY,
  };
}

/** Compute the backoff delay for a given 1-indexed attempt number. */
function backoffDelay(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
): number {
  // attempt is 1-indexed: first retry uses baseDelayMs * 2^0 = baseDelayMs.
  const raw = baseDelayMs * 2 ** (attempt - 1);
  return Math.min(raw, maxDelayMs);
}

/** Promise-based sleep that survives both success and rejection cleanly. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute `fn` with exponential backoff retry.
 *
 * @param fn        The async operation to attempt.
 * @param options   Retry configuration (all fields optional).
 * @param onRetry   Optional callback invoked BEFORE each retry attempt,
 *                  receiving the 1-indexed retry number and the error that
 *                  caused the retry. Use this to surface a non-blocking toast
 *                  to the user without blocking the retry itself.
 *
 * The initial call is attempt 0. Retries are attempts 1..maxRetries.
 * After exhausting retries, the last error is rethrown.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: RetryOptions,
  onRetry?: (attempt: number, error: unknown) => void,
): Promise<T> {
  const opts = resolveOptions(options);

  let lastError: unknown;

  // Initial attempt (attempt 0) plus up to opts.maxRetries retries.
  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // No more retries left — rethrow the last error.
      if (attempt >= opts.maxRetries) {
        break;
      }

      // Caller-supplied predicate decides whether this error is retryable.
      if (!opts.shouldRetry(error)) {
        break;
      }

      // Notify caller BEFORE the retry so a toast can be shown without
      // blocking the actual retry attempt.
      if (onRetry) {
        try {
          onRetry(attempt + 1, error);
        } catch {
          // A throwing onRetry callback must never break the retry loop.
        }
      }

      // Exponential backoff: delay = min(baseDelayMs * 2^(attempt), maxDelayMs).
      // Here `attempt` is 0-indexed, so the first retry uses 2^0 = 1x base.
      const delay = backoffDelay(
        attempt + 1,
        opts.baseDelayMs,
        opts.maxDelayMs,
      );
      await sleep(delay);
    }
  }

  // Exhausted retries (or shouldRetry returned false) — surface last error.
  throw lastError;
}

/**
 * Serialized request queue for external API calls.
 *
 * Concurrency is capped at 1 by design: external APIs (OpenAI, SHA, M-Pesa,
 * Buffer, KMHFL) are rate-limited and often billed per call. Serializing
 * prevents a UI surge from triggering a burst of outcalls that would
 * exhaust quotas or trip rate limits.
 *
 * Each enqueued job is wrapped in `withRetry`, so transient failures are
 * retried with exponential backoff before the queue moves on to the next job.
 */
export class RetryQueue {
  /** FIFO queue of pending jobs awaiting execution. */
  private queue: Array<() => Promise<void>> = [];
  /** True while a job is currently executing. */
  private running = false;

  /**
   * Enqueue an async operation for serialized, retried execution.
   *
   * @param fn        The async operation to run.
   * @param options   Retry configuration forwarded to `withRetry`.
   * @param onRetry   Optional pre-retry callback (e.g. non-blocking toast).
   * @returns         A promise that resolves with the operation's result,
   *                  or rejects with the final error after retries are
   *                  exhausted.
   */
  enqueue<T>(
    fn: () => Promise<T>,
    options?: RetryOptions,
    onRetry?: (attempt: number, error: unknown) => void,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const job = async (): Promise<void> => {
        try {
          const result = await withRetry(fn, options, onRetry);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };

      this.queue.push(job);
      void this.run();
    });
  }

  /** Drain the queue one job at a time, preserving serialization. */
  private async run(): Promise<void> {
    if (this.running) {
      return; // A pump is already draining the queue.
    }
    this.running = true;

    try {
      while (this.queue.length > 0) {
        const job = this.queue.shift();
        if (!job) {
          break;
        }
        // Await each job so the next one only starts after this one settles
        // (success or failure). This enforces the concurrency cap of 1.
        await job();
      }
    } finally {
      this.running = false;
    }
  }
}
