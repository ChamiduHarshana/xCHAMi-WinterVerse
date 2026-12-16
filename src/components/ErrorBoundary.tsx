import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  stackSummary: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', stackSummary: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const stackLines =
      typeof error?.stack === 'string'
        ? error.stack
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 4)
            .join('\n')
        : '';
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
      stackSummary: stackLines,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen ambient-blooms text-[#F4F1EA] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full rounded-3xl glass-panel p-8 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Something went wrong
            </h1>
            <div className="max-h-32 overflow-y-auto rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left">
              <p className="text-sm text-[#fca5a5] break-words">{this.state.message}</p>
              {this.state.stackSummary && (
                <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[11px] text-[#9FB0A9]">
                  {this.state.stackSummary}
                </pre>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.assign('./')}
                className="px-5 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-full border border-white/20 bg-white/[0.08] text-[#F4F1EA] text-sm font-medium hover:bg-white/[0.14] transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
