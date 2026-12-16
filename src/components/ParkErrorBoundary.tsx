import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

interface ParkErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onRecover?: () => void;
}

interface ParkErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  stackSummary: string;
}

export class ParkErrorBoundary extends React.Component<
  ParkErrorBoundaryProps,
  ParkErrorBoundaryState
> {
  constructor(props: ParkErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      stackSummary: '',
    };
  }

  static getDerivedStateFromError(error: Error): ParkErrorBoundaryState {
    const rawStack = typeof error?.stack === 'string' ? error.stack : '';
    const stackLines = rawStack
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join('\n');
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering hiccup',
      stackSummary: stackLines,
    };
  }

  componentDidMount() {
    if (typeof window !== 'undefined') {
      (window as Window & { __RF_APP_MOUNTED__?: boolean }).__RF_APP_MOUNTED__ = true;
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (typeof window !== 'undefined') {
      (window as Window & { __RF_APP_MOUNTED__?: boolean }).__RF_APP_MOUNTED__ = true;
    }
    const componentLines =
      typeof info?.componentStack === 'string'
        ? info.componentStack
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 3)
            .join('\n')
        : '';
    const rawStack =
      typeof error?.stack === 'string'
        ? error.stack
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 4)
            .join('\n')
        : '';
    const combined = [rawStack, componentLines ? `Component:\n${componentLines}` : '']
      .filter(Boolean)
      .join('\n');
    if (combined) {
      this.setState((prev) =>
        prev.stackSummary === combined ? prev : { ...prev, stackSummary: combined },
      );
    }
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '', stackSummary: '' });
    this.props.onRecover?.();
  };

  handleReloadPage = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleClearCachesAndReload = async () => {
    if (typeof window === 'undefined') return;
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.allSettled(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache cleanup errors in private mode
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/95 px-4 py-6 text-[#f8fafc] overflow-y-auto"
        >
          <div className="rf-glass-panel my-auto w-full max-w-md rounded-[28px] p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fbbf24]/35 bg-[#fbbf24]/15">
              <Sparkles className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {this.props.fallbackTitle || 'Christmas Park Needs a Quick Reset'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              A temporary graphics or browser hiccup occurred. Tap below to restore your winter stroll safely.
            </p>
            {(this.state.errorMessage || this.state.stackSummary) && (
              <div className="mt-3 max-h-32 overflow-y-auto rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left font-mono-num text-[11px] leading-relaxed text-[#94a3b8]">
                {this.state.errorMessage && (
                  <p className="font-semibold text-[#fca5a5] break-words">
                    {this.state.errorMessage}
                  </p>
                )}
                {this.state.stackSummary && (
                  <pre className="mt-1 whitespace-pre-wrap break-words text-[10px] text-[#94a3b8]/90">
                    {this.state.stackSummary}
                  </pre>
                )}
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleRecover}
                className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Christmas Park</span>
              </button>
              <button
                type="button"
                onClick={this.handleReloadPage}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs sm:text-sm font-medium text-[#e2e8f0] hover:bg-white/[0.12]"
              >
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={() => void this.handleClearCachesAndReload()}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-[#cbd5e1] hover:bg-white/[0.1]"
              >
                <span>Clear Cache &amp; Reload</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
