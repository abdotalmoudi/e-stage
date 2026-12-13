import React from "react";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error, info) {
    console.error("E-STAGE ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-lavender-50 p-6 text-navy-950 dark:bg-navy-950 dark:text-lavender-50">
          <div className="estage-card max-w-lg space-y-4 p-8 text-center">
            <h1 className="font-display text-xl font-extrabold">
              Something went wrong
            </h1>
            <p className="rounded-xl bg-rose-50 p-3 font-mono text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              {this.state.errorMessage}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="estage-btn-primary"
              >
                Reload Page
              </button>
              <a
                href={OFFICIAL_SUPPORT_MAILTO}
                className="estage-btn-secondary"
              >
                {OFFICIAL_SUPPORT_EMAIL}
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
