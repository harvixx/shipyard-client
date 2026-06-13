import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-black p-6 text-center">
          <div className="mb-6 rounded-full bg-red-500/10 p-4 text-red-500">
            <AlertTriangle className="h-12 w-12" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-white">Something went wrong</h1>
          <p className="mb-8 max-w-md text-zinc-400">
            The application encountered an unexpected error. We've been notified and are looking into it.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" />
            Reload Application
          </button>
          {import.meta.env.DEV && (
            <pre className="mt-8 max-w-2xl overflow-auto rounded-lg bg-zinc-900 p-4 text-left text-xs text-red-400">
              {this.state.error?.toString()}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
