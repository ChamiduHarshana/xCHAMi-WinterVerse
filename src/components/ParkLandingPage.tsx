import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  Coins,
  Compass,
  Download,
  Film,
  Footprints,
  Gauge,
  Gift,
  HeartHandshake,
  KeyRound,
  Keyboard,
  Lock,
  Mic,
  QrCode,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Ticket,
  TrainFront,
  Trees,
  UserCheck,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  ACCENT_COLOR_PRESETS,
  useWinterversePreferences,
} from '../context/WinterversePreferencesContext';
import {
  CHARACTER_PRESETS,
  HAT_SCARF_SWATCHES,
  PARK_CREATOR_INFO,
  type CharacterPersona,
  type CinemaTheaterConfig,
  type DirectLinkUnlockConfig,
  type DirectLinkUnlockProgress,
  type GraphicsQualityMode,
  type MovieTicketRecord,
  type ParkGreeting,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import type { DirectLinkVerificationPhase } from '../park/useDirectLinkUnlock';
import { HomeAdSlotCard, HomeDirectLinkUnlockCard } from './HomeDirectLinkUnlockCard';
import { HomeRotatingMovieCard } from './HomeRotatingMovieCard';
import { LandingSnowCanvas, ParkPreviewArtwork } from './ParkPreviewArtwork';
import { PWAInstallButton } from './PWAInstallButton';
import { QrInviteCard } from './QrInviteCard';

interface ParkLandingPageProps {
  persona: CharacterPersona;
  greeting: ParkGreeting | null;
  hasVisitedPark: boolean;
  visitorName: string;
  visitorPhone: string;
  visitorCount: number;
  qualityMode: GraphicsQualityMode;
  song: LocalSongState;
  isAdminMode?: boolean;
  timeCapsuleSealed?: boolean;
  coinsBalance: number;
  movieTicket: MovieTicketRecord | null;
  cinemaConfig: CinemaTheaterConfig;
  directLinkConfig: DirectLinkUnlockConfig;
  directLinkProgress: DirectLinkUnlockProgress;
  safeDirectLinkUrl: string;
  safeDirectLinkUrls?: [string, string, string];
  homeAdDirectLinkUrl?: string;
  directLinkVerificationPhase: DirectLinkVerificationPhase;
  directLinkCountdownSec: number;
  directLinkCountdownProgress: number;
  directLinkNoUrlNotice: boolean;
  directLinkAwaitingFallbackReady: boolean;
  isParkAccessUnlocked: boolean;
  onDirectLinkClick: () => void;
  onTriggerDirectLinkVerification: () => void;
  onCancelPendingDirectLink: () => void;
  onLockedParkAttempt?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenSettings?: () => void;
  onSelectPersona: (persona: CharacterPersona) => void;
  onSelectQualityMode: (mode: GraphicsQualityMode) => void;
  onEnterPark: (mode: 'enter' | 'quick') => void;
  onEditLogin: () => void;
  onExportVisitors: () => void;
  onOpenVrGiftScanner: () => void;
  onOpenTimeCapsule?: () => void;
  onOpenMovieTheater: (preferredMovieIndex?: 0 | 1 | 2) => void;
  onOpenVoiceNote?: () => void;
  onCopyBookmark?: () => void;
  onSecretEasterEggTrigger?: () => void;
  onRefreshApp?: () => void;
}

const LANTERN_SWATCHES = [
  { label: 'Holly Red', color: '#ff5a5f', hex: 0xff5a5f },
  { label: 'Glacier Blue', color: '#7dd3fc', hex: 0x7dd3fc },
  { label: 'Fairy Gold', color: '#fbbf24', hex: 0xfbbf24 },
  { label: 'Snow White', color: '#e0f2fe', hex: 0xe0f2fe },
  { label: 'Pine Emerald', color: '#34d399', hex: 0x34d399 },
];

const QUALITY_OPTIONS: { mode: GraphicsQualityMode; label: string }[] = [
  { mode: 'auto', label: 'Auto' },
  { mode: 'smooth', label: 'Performance' },
  { mode: 'ultra', label: 'Ultra' },
];

export const ParkLandingPage: React.FC<ParkLandingPageProps> = ({
  persona,
  greeting,
  hasVisitedPark,
  visitorName,
  visitorPhone,
  visitorCount,
  qualityMode,
  song,
  isAdminMode = false,
  timeCapsuleSealed = false,
  coinsBalance,
  movieTicket,
  cinemaConfig,
  directLinkConfig,
  directLinkProgress,
  safeDirectLinkUrl,
  safeDirectLinkUrls,
  homeAdDirectLinkUrl,
  directLinkVerificationPhase,
  directLinkCountdownSec,
  directLinkCountdownProgress,
  directLinkNoUrlNotice,
  directLinkAwaitingFallbackReady,
  isParkAccessUnlocked,
  onDirectLinkClick,
  onTriggerDirectLinkVerification,
  onCancelPendingDirectLink,
  onLockedParkAttempt,
  onOpenAdminPanel,
  onOpenSettings,
  onSelectPersona,
  onSelectQualityMode,
  onEnterPark,
  onEditLogin,
  onExportVisitors,
  onOpenVrGiftScanner,
  onOpenTimeCapsule,
  onOpenMovieTheater,
  onOpenVoiceNote,
  onCopyBookmark,
  onSecretEasterEggTrigger,
  onRefreshApp,
}) => {
  const {
    language,
    toggleLanguage,
    t,
    accentId,
    setAccentId,
    quietMode,
    toggleQuietMode,
  } = useWinterversePreferences();
  const [selectedPresetId, setSelectedPresetId] = useState(persona.id);
  const [draftSwatch, setDraftSwatch] = useState({
    color: persona.lanternColor,
    hex: persona.accentHex,
  });
  const [draftHatScarf, setDraftHatScarf] = useState({
    color: persona.hatScarfColor,
    hex: persona.hatScarfHex,
  });
  const [exportedNotice, setExportedNotice] = useState(false);
  const [bookmarkCopiedNotice, setBookmarkCopiedNotice] = useState(false);
  const [unlockHighlightPulse, setUnlockHighlightPulse] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [inviteSender, setInviteSender] = useState(visitorName.trim());
  const [inviteWish, setInviteWish] = useState('Wishing you peace, wonder & starlight in 2027!');
  const [inviteAccent, setInviteAccent] = useState(persona.hatScarfColor || '#fbbf24');
  const tapStreakRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const unlockHighlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (unlockHighlightTimerRef.current !== null) {
        window.clearTimeout(unlockHighlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (visitorName.trim()) {
      setInviteSender(visitorName.trim());
    }
  }, [visitorName]);

  useEffect(() => {
    setSelectedPresetId(persona.id);
    setDraftSwatch({ color: persona.lanternColor, hex: persona.accentHex });
    setDraftHatScarf({ color: persona.hatScarfColor, hex: persona.hatScarfHex });
  }, [persona]);

  useEffect(() => {
    if (!isQrModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsQrModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isQrModalOpen]);

  const activePreset =
    CHARACTER_PRESETS.find((p) => p.id === selectedPresetId) || CHARACTER_PRESETS[0];
  const cleanVisitorName = visitorName.trim();
  const displayVisitor = cleanVisitorName || 'Guest Explorer';

  const applyPreset = (preset: CharacterPersona) => {
    setSelectedPresetId(preset.id);
    setDraftSwatch({ color: preset.lanternColor, hex: preset.accentHex });
    setDraftHatScarf({ color: preset.hatScarfColor, hex: preset.hatScarfHex });
    onSelectPersona(preset);
  };

  const applySwatch = (sw: (typeof LANTERN_SWATCHES)[number]) => {
    setDraftSwatch({ color: sw.color, hex: sw.hex });
    onSelectPersona({
      ...activePreset,
      lanternColor: sw.color,
      accentHex: sw.hex,
      hatScarfColor: draftHatScarf.color,
      hatScarfHex: draftHatScarf.hex,
    });
  };

  const applyHatScarf = (sw: (typeof HAT_SCARF_SWATCHES)[number]) => {
    setDraftHatScarf({ color: sw.color, hex: sw.hex });
    onSelectPersona({
      ...activePreset,
      lanternColor: draftSwatch.color,
      accentHex: draftSwatch.hex,
      hatScarfColor: sw.color,
      hatScarfHex: sw.hex,
    });
  };

  const scrollToUnlockCard = () => {
    setUnlockHighlightPulse(true);
    if (unlockHighlightTimerRef.current !== null) {
      window.clearTimeout(unlockHighlightTimerRef.current);
    }
    unlockHighlightTimerRef.current = window.setTimeout(() => {
      setUnlockHighlightPulse(false);
    }, 2200);
    if (typeof document !== 'undefined') {
      document.getElementById('direct-link-unlock')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
    onLockedParkAttempt?.();
  };

  const handleEnter = (mode: 'enter' | 'quick') => {
    if (!isParkAccessUnlocked) {
      scrollToUnlockCard();
      return;
    }
    song.unlockPlay();
    onSelectPersona({
      ...activePreset,
      lanternColor: draftSwatch.color,
      accentHex: draftSwatch.hex,
      hatScarfColor: draftHatScarf.color,
      hatScarfHex: draftHatScarf.hex,
    });
    onEnterPark(mode);
  };

  const handleExportLog = () => {
    onExportVisitors();
    setExportedNotice(true);
    window.setTimeout(() => setExportedNotice(false), 2600);
  };

  const handleTitleTap = () => {
    const now = Date.now();
    if (now - tapStreakRef.current.lastAt > 1800) {
      tapStreakRef.current = { count: 1, lastAt: now };
      return;
    }
    const nextCount = tapStreakRef.current.count + 1;
    tapStreakRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= 5) {
      tapStreakRef.current = { count: 0, lastAt: 0 };
      onSecretEasterEggTrigger?.();
    }
  };

  const handleBookmarkClick = () => {
    onCopyBookmark?.();
    setBookmarkCopiedNotice(true);
    window.setTimeout(() => setBookmarkCopiedNotice(false), 2200);
  };

  const shareUrl = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('to');
      url.searchParams.delete('note');
      const cleanFrom = inviteSender.trim() || cleanVisitorName;
      if (cleanFrom) url.searchParams.set('from', cleanFrom.slice(0, 28));
      else url.searchParams.delete('from');
      if (inviteWish.trim()) url.searchParams.set('wish', inviteWish.trim().slice(0, 96));
      else url.searchParams.delete('wish');
      if (inviteAccent) url.searchParams.set('accent', inviteAccent);
      return url.toString();
    } catch {
      return '';
    }
  })();

  const whatsappText = [
    inviteSender.trim() || cleanVisitorName
      ? `${inviteSender.trim() || cleanVisitorName} invited you to Christmas Park VR ✨`
      : 'Come explore Christmas Park VR with me!',
    inviteWish.trim() ? `"${inviteWish.trim()}"` : '',
    shareUrl,
  ]
    .filter(Boolean)
    .join(' ');
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const resolvedUiQuality: GraphicsQualityMode =
    qualityMode === 'high' ? 'auto' : qualityMode;

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#030610] text-[#f8fafc] select-text">
      {/* Live Nocturnal Snowing & Bokeh Fairy Lights Backdrop */}
      <LandingSnowCanvas />

      {/* Clean 3-Zone Floating Obsidian-Glass Header */}
      <header
        className="sticky top-0 z-20"
        style={{
          paddingTop: 'max(0.65rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        <div className="rf-glass-pill rf-fairy-strand mx-auto flex min-h-[54px] max-w-6xl items-center justify-between gap-2 sm:gap-5 lg:gap-8 rounded-full px-3 sm:px-6 py-1.5">
          <a
            href="#park-home"
            className="min-w-0 truncate font-display text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-[#f8fafc]"
          >
            Christmas Park VR
          </a>

          <nav
            aria-label="Home sections"
            className="hidden md:flex items-center gap-4 lg:gap-7 text-sm font-medium text-[#cbd5e1]"
          >
            <a
              href="#park-home"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t('navOverview')}
            </a>
            <a
              href="#cinema-showcase"
              className="transition-colors hover:text-[#fde68a] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t('navCinema')}
            </a>
            <a
              href="#journey"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t('navJourney')}
            </a>
            <a
              href="#how-to-move"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t('navControls')}
            </a>
            <a
              href="#vr-gift-portal"
              className="transition-colors hover:text-[#ffd166] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t('navVrGift')}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              title={t('languageLabel')}
              aria-label={t('languageLabel')}
              className="rf-control-btn inline-flex min-h-[40px] items-center justify-center rounded-full px-2.5 sm:px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#e0f2fe] whitespace-nowrap shrink-0"
            >
              {language === 'en' ? 'සිං' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => onOpenMovieTheater()}
              title={`Golden Coins (${coinsBalance}) — Tickets are redeemed inside the 3D Movie Theater Hall`}
              aria-label={`Golden Coin Balance ${coinsBalance}. Enter 3D Movie Theater Hall`}
              className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/14 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#fde68a] whitespace-nowrap shrink-0"
            >
              <Coins className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <span className="font-mono-num">{coinsBalance}</span>
              <span className="hidden sm:inline font-medium text-[#fef08a]">Coins</span>
            </button>

            {isAdminMode && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                title="Open Admin Panel"
                aria-label="Open Admin Panel"
                className="rf-control-btn inline-flex min-h-[40px] min-w-[40px] sm:min-w-0 items-center justify-center gap-1.5 rounded-full border-[#ffd166]/50 bg-[#ffd166]/14 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#ffd166] whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('admin')}</span>
              </button>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                title="Account & Volume Settings"
                aria-label="Open Settings and Account"
                className="rf-control-btn inline-flex min-h-[40px] min-w-[40px] sm:min-w-0 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
              >
                <Settings className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('settings')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEditLogin}
              className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
              <span className="sm:hidden">{cleanVisitorName ? 'Pass' : t('signIn')}</span>
              <span className="hidden sm:inline">{cleanVisitorName ? t('switchPass') : t('signIn')}</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className="relative z-10 mx-auto w-full min-w-0 max-w-6xl overflow-x-hidden"
        style={{
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Personalized Magic Invite Strip (?from=...&wish=...&accent=...) */}
        {greeting && (greeting.recipient || greeting.sender || greeting.note || greeting.wish) && (
          <section aria-label="Personal park greeting" className="pt-5 sm:pt-7">
            <div
              className="rf-glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[24px] border px-4 sm:px-6 py-4"
              style={{
                borderColor: `${greeting.accent || '#fbbf24'}55`,
              }}
            >
              <div className="flex min-w-0 items-start sm:items-center gap-3.5">
                <HeartHandshake
                  className="h-5 w-5 shrink-0 mt-0.5 sm:mt-0"
                  style={{ color: greeting.accent || '#ffd166' }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-display text-lg sm:text-xl font-bold text-[#f8fafc] break-words">
                    {greeting.sender ? (
                      <>
                        Invited by{' '}
                        <span style={{ color: greeting.accent || '#ffd166' }}>
                          {greeting.sender}
                        </span>{' '}
                        ✨
                      </>
                    ) : greeting.recipient ? (
                      `Merry Christmas, ${greeting.recipient}!`
                    ) : (
                      'Merry Christmas!'
                    )}
                    {greeting.sender && greeting.recipient ? (
                      <span className="font-sans text-xs sm:text-sm font-normal text-[#cbd5e1]">
                        {' '}
                        · For {greeting.recipient}
                      </span>
                    ) : null}
                  </p>
                  {greeting.wish || greeting.note ? (
                    <p className="mt-0.5 text-xs sm:text-sm italic text-[#cbd5e1] break-words">
                      &ldquo;{greeting.wish || greeting.note}&rdquo;
                    </p>
                  ) : null}
                </div>
              </div>
              <span className="text-xs text-[#94a3b8] sm:whitespace-nowrap shrink-0">
                Pinned to 3D Glass Wish Wall
              </span>
            </div>
          </section>
        )}

        {/* Hero Section: Modern Festive Entry Showcase */}
        <section
          id="park-home"
          className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-5 sm:gap-6 lg:gap-7 pt-5 sm:pt-8 pb-6 sm:pb-10"
        >
          {/* Left Column: Hero Header, Primary Action & Quick Controls */}
          <div className="lg:col-span-6 min-w-0 flex flex-col justify-between gap-5 sm:gap-6">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7dd3fc]">
                <Sparkles className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                <span>Interactive 3D Winter World · 2027</span>
              </p>

              <p className="mt-3 text-sm sm:text-base font-medium text-[#e0f2fe] flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span>
                  Welcome,{' '}
                  <span className="font-semibold text-[#ffd166]">{displayVisitor}</span>!
                </span>
                {visitorPhone ? (
                  <span className="font-mono-num text-xs text-[#94a3b8]">
                    Pass {visitorPhone}
                  </span>
                ) : null}
              </p>

              <h1
                onClick={handleTitleTap}
                className="font-display mt-1.5 font-bold tracking-tight text-[#f8fafc] text-balance leading-[1.04] cursor-default"
                style={{ fontSize: 'clamp(2.15rem, 4.4vw, 3.85rem)' }}
              >
                Christmas Park VR
              </h1>

              <p className="mt-2 text-xs sm:text-sm font-medium text-[#94a3b8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Crafted by{' '}
                  <span className="text-[#e0f2fe]">{PARK_CREATOR_INFO.creatorName}</span>
                </span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-[#ffd166]">{PARK_CREATOR_INFO.studioName}</span>
              </p>

              <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-[#cbd5e1]">
                Explore a glowing midnight pine forest in first-person 3D—skate on moonlit ice, unlock the Castle &ldquo;SANTA&rdquo; secret, fly to the 2027 Aurora, and ride the wooden-cabin North Pole Express.
              </p>
            </div>

            {/* Primary Action + Spatial Mode Switcher Panel */}
            <div className="rf-glass-panel rf-spatial-card min-w-0 rounded-[28px] p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              {/* Primary Hero CTA */}
              <button
                type="button"
                onClick={() => handleEnter('enter')}
                className={`rf-cta-luminous flex min-h-[52px] w-full min-w-0 items-center justify-center gap-2.5 rounded-full px-5 py-3 text-sm sm:text-base font-bold ${
                  isParkAccessUnlocked
                    ? 'bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] text-[#030610]'
                    : 'bg-gradient-to-r from-[#ffd166]/90 via-[#f59e0b]/85 to-[#7dd3fc]/85 text-[#030610]'
                }`}
              >
                {isParkAccessUnlocked ? (
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {hasVisitedPark ? t('resumePark') : t('enterPark')}
                  {!isParkAccessUnlocked
                    ? ` (${directLinkProgress.adsCompleted}/3)`
                    : ''}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              {/* Quick Start & Invite Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleEnter('quick')}
                  className="rf-control-btn inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#ffd166] whitespace-nowrap"
                >
                  <Zap className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('quickStart')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(true)}
                  className="rf-control-btn inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#67e8f9] whitespace-nowrap"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('inviteQr')}</span>
                </button>
              </div>

              {/* Christmas Movie Theater Hall Entry (Tickets Redeemed Exclusively Inside Hall) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rf-gel-well flex min-h-[44px] min-w-0 items-center justify-between gap-2 rounded-full px-3.5 py-2 text-xs text-[#cbd5e1]">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {movieTicket?.status === 'unused' ? (
                      <Ticket className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
                    ) : (
                      <Coins className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate font-semibold text-[#fde68a]">
                      {movieTicket?.status === 'unused'
                        ? `Pass Ready · ${movieTicket.movieTitle || cinemaConfig.movieTitle}`
                        : movieTicket?.status === 'used'
                          ? `Used Pass · ${coinsBalance}/${cinemaConfig.ticketCoinCost} Coins`
                          : `${coinsBalance}/${cinemaConfig.ticketCoinCost} Coins · Buy Inside Hall`}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenMovieTheater()}
                  className="rf-cta-luminous inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-3.5 py-2 text-xs font-bold text-[#030610] whitespace-nowrap"
                >
                  <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {movieTicket?.status === 'unused'
                      ? 'Enter Movie Theater Hall'
                      : `Enter Movie Hall · ${cinemaConfig.ticketCoinCost} Coins`}
                  </span>
                </button>
              </div>

              {/* Sleek Gel Utility Controls */}
              <div className="rf-gel-divider" />
              <div className="space-y-3 pt-0.5">
                {/* Graphics Quality Segmented Control */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#cbd5e1]">
                    <Gauge className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
                    <span>{t('graphicsQuality')}</span>
                  </span>

                  <div
                    role="group"
                    aria-label="Graphics quality preset"
                    className="rf-gel-well grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-full p-1 w-full sm:w-auto"
                  >
                    {QUALITY_OPTIONS.map((opt) => {
                      const active = resolvedUiQuality === opt.mode;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => onSelectQualityMode(opt.mode)}
                          aria-pressed={active}
                          className={`min-h-[36px] rounded-full px-2.5 sm:px-3 text-[11px] font-semibold transition-all whitespace-nowrap text-center ${
                            active
                              ? 'bg-gradient-to-b from-[#bae6fd] to-[#67e8f9] text-[#050a18] shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.8),0_4px_12px_rgba(103,232,249,0.35)]'
                              : 'text-[#cbd5e1] hover:text-[#f8fafc]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Music, Export, Install, Voice Note, Bookmark & Quiet Mode Utility Grid */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-audio-toggle="true"
                    onClick={song.togglePlay}
                    aria-pressed={song.isPlaying}
                    className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-2 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                  >
                    {song.isPlaying ? (
                      <>
                        <span aria-hidden="true" className="rf-is-playing flex items-end gap-[2px] h-3.5 shrink-0">
                          <span className="rf-eq-bar rf-eq-1" />
                          <span className="rf-eq-bar rf-eq-2" />
                          <span className="rf-eq-bar rf-eq-3" />
                        </span>
                        <Volume2 className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t('musicOn')}</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-[#cbd5e1] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t('musicOff')}</span>
                      </>
                    )}
                  </button>

                  {onOpenVoiceNote && (
                    <button
                      type="button"
                      onClick={onOpenVoiceNote}
                      className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-cyan-100 whitespace-nowrap"
                    >
                      <Mic className="h-3.5 w-3.5 text-[var(--rf-accent)] shrink-0" aria-hidden="true" />
                      <span className="truncate">{t('voiceNote')}</span>
                    </button>
                  )}

                  {onCopyBookmark && (
                    <button
                      type="button"
                      onClick={handleBookmarkClick}
                      className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                    >
                      {bookmarkCopiedNotice ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
                          <span className="truncate text-[#a7f3d0]">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                          <span className="truncate">{t('bookmarkScene')}</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleQuietMode}
                    aria-pressed={quietMode}
                    title="Shortcut: Q"
                    className={`rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                      quietMode
                        ? 'border-emerald-300/55 bg-emerald-500/18 text-emerald-100'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    <VolumeX className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t('quietMode')}</span>
                  </button>

                  {onRefreshApp && (
                    <button
                      type="button"
                      onClick={onRefreshApp}
                      title={t('refreshExperience')}
                      className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#bae6fd] whitespace-nowrap"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[var(--rf-accent)] shrink-0" aria-hidden="true" />
                      <span className="truncate">{t('refreshApp')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleExportLog}
                    title="Download saved visitor records as christmas-park-visitors.json"
                    className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                  >
                    {exportedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
                        <span className="truncate text-[#a7f3d0]">Exported JSON</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          Export Log <span className="font-mono-num text-[#94a3b8]">({visitorCount})</span>
                        </span>
                      </>
                    )}
                  </button>

                  <PWAInstallButton variant="pill" className="min-w-0 w-full sm:w-auto" />

                  {onOpenTimeCapsule && (
                    <button
                      type="button"
                      onClick={onOpenTimeCapsule}
                      className="rf-control-btn inline-flex min-h-[42px] min-w-0 items-center justify-center sm:justify-start gap-1.5 rounded-full border-[#7dd3fc]/35 bg-[#7dd3fc]/10 px-3.5 py-2 text-xs font-medium text-[#bae6fd] whitespace-nowrap col-span-2 sm:col-span-1"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {timeCapsuleSealed ? '2027 Capsule Sealed' : '2027 Time Capsule'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3D Park Preview + Explorer Style Console */}
          <div className="lg:col-span-6 min-w-0 flex flex-col gap-4">
            <div className="flex-1 min-h-[240px] sm:min-h-[280px] min-w-0">
              <ParkPreviewArtwork />
            </div>

            {/* Compact Explorer Style & Color Accent Gel Strip */}
            <div className="rf-glass-panel rf-spatial-card min-w-0 rounded-[28px] p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#e0f2fe]">Explorer Style &amp; Accents</span>
                <span className="font-mono-num text-[11px] text-[#94a3b8]">
                  {activePreset.eyeHeight.toFixed(2)}m · {activePreset.walkSpeed.toFixed(1)} m/s
                </span>
              </div>

              <div className="rf-gel-well grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-[20px] p-1.5">
                {CHARACTER_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      aria-pressed={active}
                      className={`rf-gel-chip flex min-h-[48px] min-w-0 flex-row sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-2 sm:gap-0.5 rounded-[14px] px-3 py-2 text-left ${
                        active
                          ? 'border-[#67e8f9]/70 bg-[#67e8f9]/18 text-[#f8fafc] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.35),0_4px_14px_rgba(103,232,249,0.2)]'
                          : 'border-white/10 bg-white/[0.03] text-[#cbd5e1]'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight truncate max-w-full">
                        {preset.displayName}
                      </span>
                      <span className="text-[10.5px] text-[#94a3b8] truncate shrink-0 sm:shrink sm:max-w-full">
                        {preset.roleTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rf-gel-divider" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
                <div className="flex items-center justify-between sm:justify-start gap-2.5">
                  <span className="text-xs text-[#cbd5e1]">Lantern</span>
                  <div className="flex items-center gap-2">
                    {LANTERN_SWATCHES.map((sw) => {
                      const chosen = draftSwatch.hex === sw.hex;
                      return (
                        <button
                          key={sw.label}
                          type="button"
                          onClick={() => applySwatch(sw)}
                          aria-label={`Set lantern glow to ${sw.label}`}
                          title={sw.label}
                          className={`h-7 w-7 sm:h-6 sm:w-6 rounded-full border-2 shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_3px_10px_rgba(0,0,0,0.45)] transition-transform ${
                            chosen
                              ? 'scale-115 border-white ring-2 ring-[#7dd3fc]/45'
                              : 'border-white/25 opacity-85 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-2.5">
                  <span className="text-xs text-[#cbd5e1]">Scarf</span>
                  <div className="flex items-center gap-2">
                    {HAT_SCARF_SWATCHES.map((sw) => {
                      const chosen = draftHatScarf.hex === sw.hex;
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => applyHatScarf(sw)}
                          aria-label={`Set hat and scarf color to ${sw.label}`}
                          title={sw.label}
                          className={`h-7 w-7 sm:h-6 sm:w-6 rounded-full border-2 shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_3px_10px_rgba(0,0,0,0.45)] transition-transform ${
                            chosen
                              ? 'scale-115 border-white ring-2 ring-[#fbbf24]/45'
                              : 'border-white/25 opacity-85 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Glass UI Accent Color Personalization Swatches */}
              <div className="rf-gel-divider" />
              <div className="flex items-center justify-between gap-2.5 pt-0.5">
                <span className="text-xs text-[#cbd5e1]">{t('accentColorLabel')}</span>
                <div className="flex items-center gap-2">
                  {ACCENT_COLOR_PRESETS.map((preset) => {
                    const chosen = preset.id === accentId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAccentId(preset.id)}
                        aria-label={language === 'si' ? preset.labelSi : preset.label}
                        title={language === 'si' ? preset.labelSi : preset.label}
                        className={`h-7 w-7 sm:h-6 sm:w-6 rounded-full border-2 shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_3px_10px_rgba(0,0,0,0.45)] transition-transform ${
                          chosen
                            ? 'scale-115 border-white ring-2 ring-white/55'
                            : 'border-white/25 opacity-85 hover:opacity-100 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.color }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Gel / Jelly Glass 3-Step Direct Link -> Lifetime Park Unlock Card */}
          <HomeDirectLinkUnlockCard
            progress={directLinkProgress}
            requireUnlockForPark={directLinkConfig.requireUnlockForPark}
            safeDirectLinkUrl={safeDirectLinkUrl}
            safeDirectLinkUrls={safeDirectLinkUrls}
            verificationPhase={directLinkVerificationPhase}
            countdownSec={directLinkCountdownSec}
            countdownProgress={directLinkCountdownProgress}
            noUrlNotice={directLinkNoUrlNotice}
            awaitingFallbackReady={directLinkAwaitingFallbackReady}
            highlightPulse={unlockHighlightPulse}
            isAdminMode={isAdminMode}
            onDirectLinkClick={onDirectLinkClick}
            onTriggerReturnVerification={onTriggerDirectLinkVerification}
            onCancelPendingStep={onCancelPendingDirectLink}
            onEnterParkUnlocked={() => handleEnter('enter')}
          />

          {/* Gel / Jelly Glass Rotating 3-Movie Showcase Card */}
          <HomeRotatingMovieCard
            cinemaConfig={cinemaConfig}
            coinsBalance={coinsBalance}
            movieTicket={movieTicket}
            onOpenMovieTheater={onOpenMovieTheater}
            onEnterParkForTrain={() => handleEnter('enter')}
          />
        </section>

        {/* Modern Bento Journey Preview (5 Clean Icon-Led Cards) */}
        <section id="journey" className="py-6 sm:py-10">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#67e8f9]">
                Your Holiday Adventure
              </p>
              <h2 className="font-display mt-1 text-2xl sm:text-4xl font-bold tracking-tight text-[#f8fafc] text-balance">
                Five Magical Chapters Inside the Park
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#94a3b8] max-w-md">
              Designed for 60 FPS exploration from 360px phones to wide desktop displays with an unobstructed center view.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <article className="rf-glass-panel rf-spatial-card md:col-span-3 min-w-0 rounded-[26px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ffd166]/40 text-[#ffd166]">
                  <Trees className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8]">01 / Plaza</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                30+ Winter Attractions
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Ice Rink, Snowball Toss, Wish Wall, Clock Tower &amp; 8-Stamp Passport scattered around the glowing centerpiece tree.
              </p>
            </article>

            <article className="rf-glass-panel rf-spatial-card md:col-span-3 min-w-0 rounded-[26px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#fb7185]/45 text-[#fb7185]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8]">02 / Castle</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                Castle &ldquo;SANTA&rdquo; Quest
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Collect 5 hidden letters to unlock the Secret Castle Door, open your Giant Gift, and part the Gift Room roof.
              </p>
            </article>

            <article className="rf-glass-panel rf-spatial-card md:col-span-2 min-w-0 rounded-[26px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#67e8f9]/40 text-[#67e8f9]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8]">03 / Sky</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                2027 Aurora Sleigh Flight
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Soar above the clouds with Santa to &ldquo;Welcome to 2027&rdquo; and personalized creator holiday wishes.
              </p>
            </article>

            <article className="rf-glass-panel rf-spatial-card md:col-span-2 min-w-0 rounded-[26px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ffd166]/40 text-[#ffd166]">
                  <Star className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8]">04 / Summit</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                High-Sky Star &amp; Tree Crowning
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Grab the glowing Christmas Star in the upper night sky and levitate it smoothly onto the Giant Tree peak.
              </p>
            </article>

            <article className="rf-glass-panel rf-spatial-card md:col-span-2 min-w-0 rounded-[26px] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#34d399]/40 text-[#34d399]">
                  <TrainFront className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8]">05 / Express</span>
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                North Pole Express to Movie Hall
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Sit by the cozy wooden-cabin train window to ride straight to the Movie Hall platform and step off beside the entrance.
              </p>
            </article>
          </div>
        </section>

        {/* Controls at a Glance */}
        <section id="how-to-move" className="pt-2 pb-8 sm:pb-12">
          <div className="rf-glass-panel rf-spatial-card min-w-0 rounded-[26px] p-4 sm:p-6">
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#34d399]">
                  How to Move
                </p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc]">
                  Desktop &amp; Mobile Controls at a Glance
                </h2>
              </div>
              <span className="text-xs text-[#94a3b8]">
                Includes top compass &amp; mini-radar fast travel
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 border-t border-white/10 pt-4">
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#e0f2fe]">
                  <Keyboard className="h-4 w-4 text-[#67e8f9] shrink-0" aria-hidden="true" />
                  <span>Desktop Mouse &amp; Keyboard</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#cbd5e1]">
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/[0.06] pb-2">
                    <span>Walk / Strafe / Sprint</span>
                    <span className="font-mono-num text-xs text-[#ffd166] shrink-0">WASD · Arrows · Shift</span>
                  </li>
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/[0.06] pb-2">
                    <span>Interact / Snowball / Feed</span>
                    <span className="font-mono-num text-xs text-[#67e8f9] shrink-0">E · F · T · Click</span>
                  </li>
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span>Look &amp; Pure View</span>
                    <span className="font-mono-num text-xs text-[#34d399] shrink-0">Drag or Lock · Press H</span>
                  </li>
                </ul>
              </div>

              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#e0f2fe]">
                  <Smartphone className="h-4 w-4 text-[#ffd166] shrink-0" aria-hidden="true" />
                  <span>Mobile Touch &amp; Gyro VR</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#cbd5e1]">
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/[0.06] pb-2">
                    <span>Walk Around the Plaza</span>
                    <span className="font-mono-num text-xs text-[#ffd166] shrink-0">Bottom-Left Thumb Pad</span>
                  </li>
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/[0.06] pb-2">
                    <span>Look &amp; Window Toggle</span>
                    <span className="font-mono-num text-xs text-[#67e8f9] shrink-0">Touch Drag · Gyro VR</span>
                  </li>
                  <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span>Landmarks &amp; Actions</span>
                    <span className="font-mono-num text-xs text-[#34d399] shrink-0">Map Pill · Action Dock</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Home Feature: Enter the VR Gift Camera Lens */}
        <section id="vr-gift-portal" className="pb-8 sm:pb-12">
          <div className="rf-glass-panel rf-spatial-card relative overflow-hidden rounded-[28px] border-[#ffd166]/32 p-4 sm:p-7">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex min-w-0 items-start gap-3.5 sm:gap-4 max-w-2xl">
                <div className="rf-gel-orb relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#ffd166]/70 shadow-[0_0_28px_rgba(255,209,102,0.28)]">
                  <Camera className="h-5 w-5 sm:h-6 sm:w-6 text-[#ffd166]" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#67e8f9]">
                    <Sparkles className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {hasVisitedPark
                        ? 'Returned from the Park · VR Gift Ready'
                        : 'Hidden Park Clue & Circular Lens'}
                    </span>
                  </p>
                  <h2 className="font-display mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
                    Enter the VR Gift
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                    Discover the Secret Book tucked in the NW pine grove inside Christmas Park, write the secret word on paper, and hold it inside the circular camera lens to unwrap your 3D VR Gift Box.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenVrGiftScanner}
                className="rf-cta-luminous inline-flex min-h-[48px] w-full md:w-auto shrink-0 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#67e8f9] px-6 py-3 text-sm font-bold text-[#050a18] whitespace-nowrap"
              >
                <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Enter the VR Gift</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Dedicated Non-Overlapping Home Page Ad Container (above footer) */}
        <HomeAdSlotCard
          homeAdEnabled={directLinkConfig.homeAdEnabled}
          homeAdBannerHtml={directLinkConfig.homeAdBannerHtml}
          safeDirectLinkUrl={homeAdDirectLinkUrl || safeDirectLinkUrl}
          onDirectLinkClick={onDirectLinkClick}
        />

        {/* Quiet Safe-Area Footer */}
        <footer
          className="flex flex-col sm:flex-row items-center justify-between gap-3.5 border-t border-white/10 py-6 text-center sm:text-left text-xs text-[#94a3b8]"
          style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
        >
          <span className="min-w-0">
            Christmas Park VR · {PARK_CREATOR_INFO.creatorName} ({PARK_CREATOR_INFO.studioName})
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onEditLogin}
              className="rf-control-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium text-[#cbd5e1] whitespace-nowrap"
            >
              <Footprints className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
              <span>Entry Pass</span>
            </button>

            <button
              type="button"
              onClick={handleExportLog}
              title="Download saved visitor records as christmas-park-visitors.json"
              className="rf-control-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium text-[#e0f2fe] whitespace-nowrap"
            >
              {exportedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
                  <span className="text-[#a7f3d0]">Downloaded christmas-park-visitors.json</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                  <span>Export Visitor Log ({visitorCount})</span>
                </>
              )}
            </button>
          </div>
        </footer>
      </main>

      {/* Offline Magic Invite Link, QR Code & WhatsApp Modal */}
      {isQrModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsQrModalOpen(false);
          }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#030610]/82 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
          role="dialog"
          aria-modal="true"
          aria-label="Share Magic Christmas Park Invite"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-md rounded-[28px] p-5 sm:p-6 text-[#f8fafc] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-[10.5px] uppercase tracking-[0.16em] text-[#34d399]">Magic Invite · QR</p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                  Share Your 2027 Park Wish
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                aria-label="Close QR invite modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rf-gel-well space-y-2.5 rounded-[20px] p-3.5 text-xs">
              <div>
                <label className="mb-1 block text-[11px] text-[#cbd5e1]">Your Name</label>
                <input
                  type="text"
                  maxLength={28}
                  value={inviteSender}
                  onChange={(e) => setInviteSender(e.target.value)}
                  placeholder="Sender name"
                  className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050a18]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#cbd5e1]">
                  2027 Wish (Pinned to 3D Wish Wall)
                </label>
                <input
                  type="text"
                  maxLength={96}
                  value={inviteWish}
                  onChange={(e) => setInviteWish(e.target.value)}
                  placeholder="Wishing you magic and starlight in 2027!"
                  className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050a18]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-[#cbd5e1]">VIP Card Accent</span>
                <div className="flex items-center gap-1.5">
                  {HAT_SCARF_SWATCHES.map((sw) => {
                    const active = inviteAccent.toLowerCase() === sw.color.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setInviteAccent(sw.color)}
                        aria-label={`Set invite accent ${sw.label}`}
                        className={`h-5 w-5 rounded-full border-2 transition-transform ${
                          active ? 'scale-115 border-white' : 'border-transparent opacity-75'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <QrInviteCard
              shareUrl={shareUrl}
              whatsappHref={whatsappHref}
              title={
                inviteSender.trim() || cleanVisitorName
                  ? `Magic Invite from ${inviteSender.trim() || cleanVisitorName}`
                  : 'Christmas Park VR Invitation'
              }
              subtitle="Friends who open this link see your personal greeting & 2027 wish on the 3D Glass Wish Wall."
            />
          </div>
        </div>
      )}
    </div>
  );
};
