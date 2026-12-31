import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application render error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070B14] text-[#F4F7FC] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#0F182B] border border-white/12 p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5B951]">
              The English Junction
            </p>
            <h1 className="mt-2 font-heading text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#9FB0CC] leading-relaxed">
              The page ran into an unexpected error while loading. Please reload to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#4B7BFF] hover:bg-[#5E8BFF] text-white text-sm font-semibold px-5 py-2.5 transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
