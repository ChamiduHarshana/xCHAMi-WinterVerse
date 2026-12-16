import React from 'react';
import { Activity, RefreshCw, Sparkles, VolumeX, WifiOff, X } from 'lucide-react';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';
import type { ParkDiagnostics } from '../park/types';

interface GlobalExperienceOverlaysProps {
  diagnostics: ParkDiagnostics | null;
  viewStage: 'countdown' | 'login' | 'landing' | 'park';
  isCinemaFullscreen?: boolean;
  isOnline: boolean;
  networkSyncIssue: 'offline' | 'slow' | null;
  isRetryingSync: boolean;
  onRetrySync: () => void;
  onDismissSyncBanner: () => void;
}

export const GlobalExperienceOverlays: React.FC<GlobalExperienceOverlaysProps> = ({
  diagnostics,
  viewStage,
  isCinemaFullscreen = false,
  isOnline,
  networkSyncIssue,
  isRetryingSync,
  onRetrySync,
  onDismissSyncBanner,
}) => {
  const {
    t,
    showTelemetryPill,
    quietMode,
    setQuietMode,
    retroWireframe,
    setRetroWireframe,
  } = useWinterversePreferences();

  const showNetworkBanner = !isOnline || networkSyncIssue !== null;
  const isOfflineState = !isOnline || networkSyncIssue === 'offline';

  return (
    <>
      {/* Subtle Quiet Mode dimming scrim */}
      {quietMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-slate-950/24 transition-opacity duration-300"
        />
      )}

      {/* Retro Wireframe Easter Egg arcade-grid screen overlay */}
      {retroWireframe && (
        <div
          aria-hidden="true"
          className="rf-retro-wireframe-overlay pointer-events-none fixed inset-0 z-30"
        />
      )}

      {/* Offline / Slow Network Friendly Banner */}
      {showNetworkBanner && (
        <div className="pointer-events-none fixed inset-x-3 top-3 z-[65] flex justify-center">
          <div
            role="status"
            className="rf-glass-panel pointer-events-auto flex max-w-xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border-amber-300/35 px-3.5 py-2.5 text-xs shadow-xl"
          >
            <div className="flex items-center gap-2.5">
              <div className="rf-gel-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-amber-200">
                <WifiOff className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-amber-100">
                  {isOfflineState ? t('offlineTitle') : t('slowNetTitle')}
                </p>
                <p className="text-[11px] text-slate-300/85">{t('offlineDesc')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRetrySync}
                disabled={isRetryingSync}
                className="rf-control-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${isRetryingSync ? 'animate-spin' : ''}`} />
                <span>{isRetryingSync ? t('retryingSync') : t('retrySync')}</span>
              </button>
              <button
                type="button"
                onClick={onDismissSyncBanner}
                aria-label="Dismiss network notice"
                className="rf-control-btn flex h-7 w-7 items-center justify-center rounded-xl text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live WebGL Telemetry Pill (Off by default, toggleable in Settings) */}
      {showTelemetryPill && !isCinemaFullscreen && (
        <div
          className={`pointer-events-none fixed z-40 ${
            viewStage === 'park' ? 'left-3 top-[3.75rem]' : 'bottom-3.5 left-3.5'
          }`}
        >
          <div className="rf-glass-pill pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3 py-1.5 text-[11px] text-slate-100">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[var(--rf-accent)]" />
            {diagnostics ? (
              <div className="flex items-center gap-2 font-mono-num">
                <span>
                  <strong className="text-[var(--rf-accent)]">{diagnostics.fps}</strong>{' '}
                  {t('fpsLabel')}
                </span>
                <span className="text-white/25">·</span>
                <span>
                  {diagnostics.drawCalls} {t('drawsLabel')}
                </span>
                <span className="hidden sm:inline text-white/25">·</span>
                <span className="hidden sm:inline">
                  {(diagnostics.triangles / 1000).toFixed(1)}k {t('trisLabel')}
                </span>
                <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-cyan-100">
                  {diagnostics.qualityTier}
                </span>
              </div>
            ) : (
              <span className="font-mono-num text-slate-300">WebGL Ready · 60 FPS target</span>
            )}
          </div>
        </div>
      )}

      {/* Quick Exit Pills for Quiet Mode and Retro Wireframe Mode */}
      {(quietMode || retroWireframe) && !isCinemaFullscreen && (
        <div className="pointer-events-none fixed bottom-3.5 right-3.5 z-50 flex flex-wrap items-center justify-end gap-2">
          {retroWireframe && (
            <button
              type="button"
              onClick={() => setRetroWireframe(false)}
              className="rf-glass-pill pointer-events-auto flex items-center gap-1.5 rounded-2xl border-cyan-300/45 px-3 py-1.5 text-xs font-medium text-cyan-100 shadow-lg hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>
                {t('retroModeOn')} · {t('exitRetroMode')}
              </span>
            </button>
          )}
          {quietMode && (
            <button
              type="button"
              onClick={() => setQuietMode(false)}
              className="rf-glass-pill pointer-events-auto flex items-center gap-1.5 rounded-2xl border-emerald-300/40 px-3 py-1.5 text-xs font-medium text-emerald-100 shadow-lg hover:brightness-110"
            >
              <VolumeX className="h-3.5 w-3.5 text-emerald-300" />
              <span>
                {t('quietModeOn')} · {t('exitQuietMode')}
              </span>
            </button>
          )}
        </div>
      )}
    </>
  );
};
