"use client";

/**
 * components/ui/error-boundary.tsx
 *
 * Generic React class-based error boundary.
 * Use this to wrap specific client subtrees (e.g. a dashboard widget,
 * a rich text editor) so one bad component doesn't take down the page.
 *
 * Usage:
 *   <ErrorBoundary fallback={<p>Widget failed to load.</p>}>
 *     <MyRiskyWidget />
 *   </ErrorBoundary>
 *
 *   // Or with the hook-friendly wrapper:
 *   <ErrorBoundary>
 *     <MyRiskyWidget />
 *   </ErrorBoundary>
 */

import * as Sentry from "@sentry/nextjs";
import { Component, type ReactNode, type ErrorInfo } from "react";

interface Props {
  children: ReactNode;
  /** Custom fallback UI. Defaults to a minimal inline error message. */
  fallback?: ReactNode;
  /** Called when an error is caught — useful for analytics beyond Sentry. */
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, { extra: { componentStack: info.componentStack } });
    this.props.onError?.(error, info);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="flex flex-col items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm">
          <p className="font-medium text-destructive">Failed to load</p>
          <p className="text-muted-foreground">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={this.reset}
            className="mt-1 text-xs underline underline-offset-2 hover:no-underline"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
