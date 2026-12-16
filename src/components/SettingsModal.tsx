import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  Coins,
  Film,
  Globe,
  Headphones,
  Mic,
  Music,
  Palette,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Ticket,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACCENT_COLOR_PRESETS,
  GEL_GLASS_THEMES,
  useWinterversePreferences,
} from '../context/WinterversePreferencesContext';
import type {
  CharacterPersona,
  CinemaTheaterConfig,
  MovieTicketRecord,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { DEFAULT_AUDIO_VOLUME_PCT } from '../park/visitorStorage';

interface SettingsModalProps {
  isOpen: boolean;
  visitorName: string;
  visitorPhone: string;
  persona: CharacterPersona;
  coinsBalance: number;
  movieTicket: MovieTicketRecord | null;
  cinemaConfig: CinemaTheaterConfig;
  song: LocalSongState;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onEnterMovieHall: () => void;
  onEditLogin?: () => void;
  onOpenVoiceNote?: () => void;
  onRefreshApp?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  visitorName,
  visitorPhone,
  persona,
  coinsBalance,
  movieTicket,
  cinemaConfig,
  song,
  sfxEnabled,
  onToggleSfx,
  onEnterMovieHall,
  onEditLogin,
  onOpenVoiceNote,
  onRefreshApp,
  onClose,
}) => {
  const {
    language,
    setLanguage,
    t,
    accentId,
    setAccentId,
    glassThemeId,
    setGlassThemeId,
    showTelemetryPill,
    toggleTelemetryPill,
    quietMode,
    toggleQuietMode,
  } = useWinterversePreferences();
  const [lastNonZeroVol, setLastNonZeroVol] = useState<number>(() =>
    song.volumePct > 0 ? song.volumePct : DEFAULT_AUDIO_VOLUME_PCT,
  );

  useEffect(() => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
    }
  }, [song.volumePct]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displayVisitor = visitorName.trim() || 'Guest Explorer';
  const displayPhone = visitorPhone.trim() || 'Guest Pass · Local Browser';

  const handleToggleMute = () => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
      song.setVolumePct(0);
    } else {
      song.setVolumePct(lastNonZeroVol > 0 ? lastNonZeroVol : DEFAULT_AUDIO_VOLUME_PCT);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Park Settings and Account"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/84 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y select-text"
    >
      <div className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-[28px] border-[#7dd3fc]/26 p-4 sm:p-6 text-[#f8fafc] space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rf-gel-orb flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[#7dd3fc]/40 text-[#7dd3fc]">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] truncate">
                {t('settings')} &amp; {t('myAccount')}
              </h2>
              <p className="text-xs text-[#94a3b8] truncate">
                Your explorer pass, coins, movie ticket &amp; audio levels
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#cbd5e1] hover:text-[#f8fafc]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rf-gel-divider" />

        {/* Section 1: My Account */}
        <section className="rf-gel-well rounded-[22px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#f8fafc]">{t('myAccount')}</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-medium text-[#cbd5e1]">
              <span
                className="h-2 w-2 rounded-full border border-white/40"
                style={{ backgroundColor: persona.hatScarfColor }}
              />
              <span>{persona.displayName}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rf-spatial-card rounded-2xl px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Visitor Name</p>
              <p className="mt-0.5 font-semibold text-[#f8fafc] truncate">{displayVisitor}</p>
            </div>

            <div className="rf-spatial-card rounded-2xl px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Phone / Pass</p>
              <p className="mt-0.5 font-mono-num text-[11.5px] font-medium text-[#bae6fd] truncate">
                {displayPhone}
              </p>
            </div>

            <div className="rf-spatial-card rounded-2xl border-[#fbbf24]/28 bg-[#fbbf24]/[0.06] px-3 py-2.5">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#fde68a]">
                <Coins className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
                <span>Golden Coins</span>
              </p>
              <p className="mt-0.5 font-mono-num text-sm font-bold text-[#fde047]">
                {coinsBalance} {coinsBalance === 1 ? 'Coin' : 'Coins'}
              </p>
            </div>

            <div
              className={`rf-spatial-card rounded-2xl px-3 py-2.5 ${
                movieTicket?.status === 'used'
                  ? 'border-[#fb7185]/32 bg-[#fb7185]/[0.07]'
                  : 'border-[#34d399]/28 bg-[#34d399]/[0.06]'
              }`}
            >
              <p
                className={`flex items-center gap-1 text-[10px] uppercase tracking-wider ${
                  movieTicket?.status === 'used' ? 'text-[#fecdd3]' : 'text-[#a7f3d0]'
                }`}
              >
                <Ticket
                  className={`h-3 w-3 ${
                    movieTicket?.status === 'used' ? 'text-[#fb7185]' : 'text-[#34d399]'
                  }`}
                  aria-hidden="true"
                />
                <span>Movie Ticket</span>
              </p>
              <p className="mt-0.5 font-mono-num text-[11.5px] font-bold text-[#f8fafc] truncate">
                {movieTicket
                  ? movieTicket.status === 'used'
                    ? `Used · #${movieTicket.serialCode}`
                    : `Unused · #${movieTicket.serialCode}`
                  : 'Not Redeemed Yet'}
              </p>
            </div>
          </div>

          <div className="rf-gel-well flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Film className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <span className="truncate text-[#cbd5e1]">
                Featured:{' '}
                <strong className="font-semibold text-[#fde68a]">
                  {cinemaConfig.movieTitle}
                </strong>
              </span>
            </div>
            <span className="font-mono-num text-[10px] text-[#7dd3fc] shrink-0">
              Movie {(cinemaConfig.activeMovieIndex ?? 0) + 1}/3
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterMovieHall();
              }}
              className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/14 px-4 text-xs font-semibold text-[#fde68a]"
            >
              <Ticket className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span>
                {movieTicket?.status === 'unused'
                  ? 'Enter Movie Hall to Scan Pass'
                  : 'Enter 3D Movie Hall (Buy Ticket Inside)'}
              </span>
            </button>

            {onEditLogin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditLogin();
                }}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#e0f2fe]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>{visitorName.trim() ? 'Switch Explorer Pass' : 'Sign In / Save Pass'}</span>
              </button>
            )}
          </div>
        </section>

        {/* Section 2: Audio & Volume Control (Default = 50) */}
        <section className="rf-gel-well rounded-[22px] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Music className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#f8fafc]">{t('audioVolume')}</h3>
            </div>
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e0f2fe]">
              Volume · {song.volumePct}%
            </span>
          </div>

          <div className="rf-spatial-card space-y-2 rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#cbd5e1]">Background Music (./song.mp3)</span>
              <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                {song.isPlaying ? 'Playing' : 'Paused'}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={song.volumePct === 0 ? 'Unmute volume' : 'Mute volume'}
                className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#e0f2fe]"
              >
                {song.volumePct === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#ff5a5f]" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={song.volumePct}
                onChange={(e) => song.setVolumePct(Number(e.target.value))}
                aria-label="Master music volume"
                className="rf-slider flex-1"
                style={{ '--vol-fill': `${song.volumePct}%` } as React.CSSProperties}
              />

              <button
                type="button"
                onClick={() => song.setVolumePct(DEFAULT_AUDIO_VOLUME_PCT)}
                title="Reset volume to default (50)"
                className="rf-control-btn inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 font-mono-num text-[11px] font-semibold text-[#cbd5e1] hover:text-[#f8fafc]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>50</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-audio-toggle="true"
              onClick={song.togglePlay}
              aria-pressed={song.isPlaying}
              className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-4 text-xs font-semibold text-[#e0f2fe]"
            >
              {song.isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>{t('pauseMusic')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>{t('playMusic')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={song.toggleChillMode}
              aria-pressed={song.chillMode}
              className={`rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                song.chillMode
                  ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                  : 'text-[#cbd5e1]'
              }`}
            >
              <Headphones className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
              <span>Lo-Fi Chill: {song.chillMode ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              aria-pressed={sfxEnabled}
              className={`rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                sfxEnabled
                  ? 'border-[#fbbf24]/55 bg-[#fbbf24]/14 text-[#fde68a]'
                  : 'text-[#94a3b8]'
              }`}
            >
              {sfxEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
              )}
              <span>Park SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-[#94a3b8]">
            Background music pauses automatically when a movie plays inside the 3D Theater and resumes when paused or exited.
          </p>
        </section>

        {/* Section 3: Preferences & Experience (Language, Accent, Telemetry, Quiet & Voice) */}
        <section className="rf-gel-well rounded-[22px] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--rf-accent)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#f8fafc]">{t('preferencesTitle')}</h3>
            </div>
          </div>

          {/* Language Switcher (English / සිංහල) */}
          <div className="rf-spatial-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-[#e0f2fe]">
              <Globe className="h-3.5 w-3.5 text-[var(--rf-accent)]" aria-hidden="true" />
              <span>{t('languageLabel')}</span>
            </div>
            <div className="inline-flex rounded-full border border-white/15 bg-black/35 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  language === 'en'
                    ? 'bg-[var(--rf-accent)] text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('si')}
                className={`rounded-full px-3 py-1 font-medium transition-colors ${
                  language === 'si'
                    ? 'bg-[var(--rf-accent)] text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                සිංහල
              </button>
            </div>
          </div>

          {/* One-Click Gel Glass Preset Themes */}
          <div className="rf-spatial-card space-y-2 rounded-2xl px-3.5 py-2.5">
            <span className="block text-xs text-[#e0f2fe]">{t('glassThemeLabel')}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GEL_GLASS_THEMES.map((theme) => {
                const chosen = theme.id === glassThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setGlassThemeId(theme.id)}
                    aria-pressed={chosen}
                    className={`rf-gel-chip flex min-h-[46px] items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all ${
                      chosen
                        ? 'border-white/60 bg-white/[0.14] text-white shadow-[0_0_16px_var(--rf-accent-glow)]'
                        : 'border-white/10 text-slate-300'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/55 shadow-inner"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${theme.swatchTop} 10%, ${theme.swatchBot} 95%)`,
                      }}
                    >
                      {chosen && <Check className="h-3 w-3 text-slate-950 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold">
                        {language === 'si' ? theme.labelSi : theme.label}
                      </p>
                      <p className="truncate text-[9.5px] text-[#94a3b8]">
                        {language === 'si' ? theme.moodNoteSi : theme.moodNote}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Accent Color Picker */}
          <div className="rf-spatial-card space-y-2 rounded-2xl px-3.5 py-2.5">
            <span className="block text-xs text-[#e0f2fe]">{t('accentColorLabel')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ACCENT_COLOR_PRESETS.map((preset) => {
                const chosen = preset.id === accentId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAccentId(preset.id)}
                    aria-pressed={chosen}
                    className={`rf-gel-chip flex min-h-[38px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-medium ${
                      chosen
                        ? 'border-white/55 bg-white/[0.14] text-white'
                        : 'border-white/10 text-slate-300'
                    }`}
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/60"
                      style={{ backgroundColor: preset.color }}
                    >
                      {chosen && <Check className="h-2.5 w-2.5 text-slate-950 stroke-[3]" />}
                    </span>
                    <span className="truncate">
                      {language === 'si' ? preset.labelSi : preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live WebGL Telemetry Pill Toggle */}
          <div className="rf-spatial-card flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#e0f2fe]">
                <Activity className="h-3.5 w-3.5 text-[var(--rf-accent)]" aria-hidden="true" />
                <span>{t('telemetryLabel')}</span>
              </p>
              <p className="text-[11px] text-[#94a3b8]">{t('telemetryDesc')}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showTelemetryPill}
              onClick={toggleTelemetryPill}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                showTelemetryPill
                  ? 'border-cyan-300/60 bg-cyan-400/35'
                  : 'border-white/15 bg-slate-900/80'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showTelemetryPill ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Quick Quiet Mode & Local Voice Note */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleQuietMode}
              aria-pressed={quietMode}
              className={`rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                quietMode
                  ? 'border-emerald-300/55 bg-emerald-500/18 text-emerald-100'
                  : 'text-[#cbd5e1]'
              }`}
            >
              <VolumeX className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              <span>
                {t('quietMode')} (Q): {quietMode ? 'ON' : 'OFF'}
              </span>
            </button>

            {onOpenVoiceNote && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVoiceNote();
                }}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-cyan-100"
              >
                <Mic className="h-3.5 w-3.5 text-[var(--rf-accent)]" aria-hidden="true" />
                <span>{t('leaveVoiceNote')}</span>
              </button>
            )}

            {onRefreshApp && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRefreshApp();
                }}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#bae6fd]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[var(--rf-accent)]" aria-hidden="true" />
                <span>{t('refreshExperience')}</span>
              </button>
            )}
          </div>
        </section>

        {/* Footer */}
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rf-cta-luminous inline-flex min-h-[42px] items-center justify-center rounded-full bg-gradient-to-r from-[#7dd3fc] to-[#34d399] px-6 text-xs sm:text-sm font-bold text-[#050814]"
          >
            {t('done')}
          </button>
        </div>
      </div>
    </div>
  );
};
