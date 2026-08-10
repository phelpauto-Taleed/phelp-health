import { useT } from "@/hooks/use-t";
import { withRetry } from "@/lib/retry-queue";
import { useCallback, useRef } from "react";
import { toast } from "sonner";

interface RetryToastOptions {
  maxRetries?: number;
}

interface RetryToastResult {
  wrapWithToast: <T>(
    fn: () => Promise<T>,
    options?: RetryToastOptions,
  ) => Promise<T>;
  dismissAll: () => void;
}

/**
 * useRetryToast
 *
 * Surfaces non-blocking "Retrying…" toasts during retry attempts via sonner.
 * On the first failure of a wrapped async function, a loading toast is shown
 * using the i18n key 'retry.toast'. The toast persists across retries, is
 * dismissed on success (with an optional brief success toast), and replaced
 * with a toast.error on final failure. The toast never blocks user
 * interaction with the app.
 *
 * Internally delegates retry/backoff logic to withRetry from '@/lib/retry-queue'.
 */
export function useRetryToast(): RetryToastResult {
  const t = useT();
  const toastIdsRef = useRef<string[]>([]);

  const dismissAll = useCallback(() => {
    for (const id of toastIdsRef.current) {
      toast.dismiss(id);
    }
    toastIdsRef.current = [];
  }, []);

  const wrapWithToast = useCallback(
    <T>(fn: () => Promise<T>, options?: RetryToastOptions): Promise<T> => {
      const maxRetries = options?.maxRetries;
      let loadingId: string | number | undefined;

      const trackId = (id: string | number) => {
        toastIdsRef.current.push(String(id));
      };

      const dismissLoading = () => {
        if (loadingId !== undefined) {
          toast.dismiss(loadingId);
          toastIdsRef.current = toastIdsRef.current.filter(
            (id) => id !== String(loadingId),
          );
          loadingId = undefined;
        }
      };

      // onRetry fires BEFORE each retry attempt (1-indexed). On the first
      // retry we surface a non-blocking loading toast that persists across
      // subsequent retries until success or final failure.
      const onRetry = (attempt: number) => {
        if (attempt === 1 && loadingId === undefined) {
          loadingId = toast.loading(t("retry.toast"));
          if (loadingId !== undefined) trackId(loadingId);
        }
      };

      return withRetry(fn, { maxRetries }, onRetry)
        .then((result) => {
          dismissLoading();
          return result;
        })
        .catch((error: unknown) => {
          dismissLoading();
          const message =
            error instanceof Error
              ? error.message
              : typeof error === "string"
                ? error
                : "Request failed";
          const errorId = toast.error(message);
          if (errorId !== undefined) trackId(errorId);
          throw error;
        });
    },
    [t],
  );

  return { wrapWithToast, dismissAll };
}

export default useRetryToast;
