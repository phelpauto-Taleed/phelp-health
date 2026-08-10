import { Button } from "@/components/ui/button";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Catches runtime render errors anywhere in the subtree and shows a friendly
 * recovery screen instead of a blank white page. Preserves the Clinical
 * Crimson theme via semantic design tokens.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught a render error:", error, info);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-3xl">
            <span aria-hidden="true">!</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Something went wrong loading the app
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Please refresh the page. If the problem persists, contact support.
          </p>
        </div>
        <Button
          type="button"
          variant="default"
          data-ocid="error_boundary.retry_button"
          onClick={() => window.location.reload()}
        >
          Refresh
        </Button>
        {this.state.error && (
          <pre className="mt-2 max-w-xl overflow-auto rounded-lg border border-border bg-muted/40 p-4 text-left text-xs text-muted-foreground">
            {this.state.error.message}
          </pre>
        )}
      </div>
    );
  }
}
