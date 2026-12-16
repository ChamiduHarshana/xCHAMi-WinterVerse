import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Award,
  Candy,
  Compass,
  Crosshair,
  Film,
  Flame,
  Heart,
  Home,
  LogOut,
  Milk,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Skull,
  Star,
  Trees,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type { ForestQuestHUDProps } from './types';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ForestQuestHUD: React.FC<ForestQuestHUDProps> = ({
  telemetry,
  fps,
  resolvedQuality,
  coinsBalance,
  heroBadgeUnlocked,
  isAdminMode,
  isPaused,
  songIsPlaying,
  victorySummary,
  pointerLocked,
  eventToast,
  walkInputRef,
  chargeHoldRef,
  onSwitchMode,
  onTogglePause,
  onShootMilk,
  onDash,
  onJump,
  onCollectStar,
  onCoinRefillMilk,
  onReplayQuest,
  onReturnParkWithStar,
  onReturnHome,
  onOpenSettings,
  onOpenAdminPanel,
  onToggleSong,
  onTogglePointerLock,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const skipNextShootClickRef = useRef(false);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [damageFlashActive, setDamageFlashActive] = useState(false);
  const [healFlashActive, setHealFlashActive] = useState(false);

  useEffect(() => {
    if (telemetry.damageFlashKey <= 0) return;
    setDamageFlashActive(true);
    const id = window.setTimeout(() => setDamageFlashActive(false), 360);
    return () => window.clearTimeout(id);
  }, [telemetry.damageFlashKey]);

  useEffect(() => {
    if (telemetry.healFlashKey <= 0) return;
    setHealFlashActive(true);
    const id = window.setTimeout(() => setHealFlashActive(false), 680);
    return () => window.clearTimeout(id);
  }, [telemetry.healFlashKey]);

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setStickOffset({ x: 0, y: 0 });
    walkInputRef.current.moveX = 0;
    walkInputRef.current.moveY = 0;
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(20, rect.width * 0.35);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > 0.001 ? Math.min(maxR, dist) / dist : 0;
    const ox = dx * scale;
    const oy = dy * scale;
    const nx = ox / maxR;
    const ny = oy / maxR;
    walkInputRef.current.moveX = Math.abs(nx) < 0.08 ? 0 : nx;
    walkInputRef.current.moveY = Math.abs(ny) < 0.08 ? 0 : -ny;
    setStickOffset({ x: ox, y: oy });
  };

  const bossHpPct = Math.max(
    0,
    Math.min(100, Math.round((telemetry.bossHp / Math.max(1, telemetry.bossMaxHp)) * 100)),
  );
  const playerHpPct = Math.max(
    0,
    Math.min(100, Math.round((telemetry.playerHp / Math.max(1, telemetry.maxPlayerHp)) * 100)),
  );

  const starMarker = telemetry.compassMarkers.find((m) => m.kind === 'star');
  const bossMarker = telemetry.compassMarkers.find((m) => m.kind === 'boss');
  const crateMarker = telemetry.compassMarkers.find((m) => m.kind === 'crate');
  const candyMarker = telemetry.compassMarkers.find((m) => m.kind === 'candy');

  // 10 crisp gauge cells representing the 20-bottle magazine (2 bottles per cell)
  const bottleSegments = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const chargePct = Math.round(Math.min(1, Math.max(0, telemetry.chargeRatio)) * 100);
  const chargeReady = telemetry.chargeRatio >= 0.72;

  const hpLow = telemetry.playerHp <= 35;
  const hpMid = telemetry.playerHp > 35 && telemetry.playerHp <= 65;

  const difficultyLabel =
    telemetry.bossDifficulty === 'hardcore'
      ? 'Hard-Core'
      : telemetry.bossDifficulty === 'standard'
        ? 'Standard'
        : 'Arcade';

  const dirArrow = (deg: number) => (Math.abs(deg) < 20 ? '↑' : deg > 0 ? '→' : '←');
  const primaryMarker = starMarker || bossMarker;
  const dashPct = Math.round(Math.max(0, Math.min(1, telemetry.dashCooldownPct)) * 100);
  const maxMilk = Math.max(1, telemetry.maxMilkBottles || 20);

  return (
    <>
      {/* =================================================================== */}
      {/* ARCADE DAMAGE / LOW-HP / GREEN CANDY HEAL EDGE VIGNETTES            */}
      {/* =================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-200"
        style={{
          opacity: damageFlashActive ? 0.88 : telemetry.lowHpWarning && !telemetry.isDefeated ? 0.5 : 0,
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(225,29,72,0.5) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: healFlashActive ? 0.68 : 0,
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(16,185,129,0.36) 100%)',
        }}
      />

      {/* =================================================================== */}
      {/* STRICT TOP-AND-BOTTOM HUD SHELL (100% UNOBSTRUCTED CENTER VIEWPORT) */}
      {/* =================================================================== */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] px-2 sm:px-4 select-none">
        {/* ================================================================= */}
        {/* TOP HUD BAR: HP + 20 MILK BOTTLES + BOSS/STAR OBJECTIVE + PAUSE/EXIT */}
        {/* ================================================================= */}
        <header className="flex flex-col items-center gap-1.5 w-full">
          {/* Primary Top Row */}
          <div className="flex w-full items-center justify-between gap-1.5 sm:gap-2.5">
            {/* Top-Left: Survival HP Bar + 20-Bottle Milk Counter */}
            <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
              {/* Player HP Gauge */}
              <div
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2 sm:px-2.5 py-1 transition-colors ${
                  hpLow
                    ? 'border-[#fb7185]/70 bg-[#220812]/92 text-[#fecdd3]'
                    : healFlashActive
                      ? 'border-[#34d399]/75 bg-[#061e16]/92 text-[#a7f3d0]'
                      : hpMid
                        ? 'border-[#fbbf24]/50 bg-[#181205]/90 text-[#fde68a]'
                        : 'border-white/12 bg-[#040814]/88 text-[#e0f2fe]'
                }`}
                title="Survival Health — Collect Green Candies (+10 HP) to heal"
              >
                <Heart
                  className={`h-3.5 w-3.5 shrink-0 ${
                    hpLow
                      ? 'text-[#fb7185] fill-current'
                      : hpMid
                        ? 'text-[#fbbf24] fill-current'
                        : 'text-[#34d399] fill-current'
                  }`}
                  aria-hidden="true"
                />
                <div className="h-1.5 w-10 sm:w-16 overflow-hidden rounded-full bg-white/15">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      hpLow
                        ? 'bg-gradient-to-r from-[#f43f5e] to-[#fb7185]'
                        : hpMid
                          ? 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]'
                          : 'bg-gradient-to-r from-[#10b981] to-[#34d399]'
                    }`}
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-bold whitespace-nowrap">
                  {telemetry.playerHp}
                  <span className="hidden sm:inline text-white/45">/{telemetry.maxPlayerHp}</span>
                </span>
                {hpLow && !telemetry.isDefeated && (
                  <span className="hidden md:inline font-mono-num text-[9.5px] font-extrabold uppercase tracking-wider text-[#fda4af] whitespace-nowrap">
                    LOW
                  </span>
                )}
                {healFlashActive && (
                  <span className="font-mono-num text-[10px] font-extrabold text-[#6ee7b7] whitespace-nowrap">
                    +10
                  </span>
                )}
                {telemetry.nearCampfireHeal && !healFlashActive && (
                  <Flame className="h-3 w-3 text-[#fb923c] shrink-0" aria-hidden="true" />
                )}
              </div>

              {/* Milk Blaster 20-Bottle Gauge */}
              <div
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2 sm:px-2.5 py-1 transition-colors ${
                  telemetry.milkBottles === 0 && !telemetry.unlimitedMilk
                    ? 'border-[#fb7185]/65 bg-[#220812]/92 text-[#fecdd3]'
                    : telemetry.lowAmmoPulse
                      ? 'border-[#fbbf24]/65 bg-[#1b1205]/92 text-[#fde68a]'
                      : 'border-white/12 bg-[#040814]/88 text-[#f8fafc]'
                }`}
                title="Milk Blaster Loadout (20 starting Milk Bottles)"
              >
                <Milk className="h-3.5 w-3.5 text-[#e0f2fe] shrink-0" aria-hidden="true" />
                <div className="grid grid-cols-10 gap-[1.5px] sm:gap-[2px]" aria-hidden="true">
                  {bottleSegments.map((idx) => {
                    const segThreshold = (idx + 1) * (maxMilk / 10);
                    const prevThreshold = idx * (maxMilk / 10);
                    const full = telemetry.unlimitedMilk || telemetry.milkBottles >= segThreshold;
                    const half = !full && telemetry.milkBottles > prevThreshold;
                    return (
                      <span
                        key={idx}
                        className={`h-2.5 w-[2.5px] sm:w-[3.5px] rounded-[1px] transition-colors ${
                          full
                            ? 'bg-[#f8fafc]'
                            : half
                              ? 'bg-[#7dd3fc]/70'
                              : 'bg-white/15'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono-num text-[11px] font-bold text-[#e0f2fe] whitespace-nowrap">
                  {telemetry.unlimitedMilk ? '∞' : `${telemetry.milkBottles}/${maxMilk}`}
                </span>
              </div>
            </div>

            {/* Top-Right: Compact Coins / Audio / Admin / Pause / Exit */}
            <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#040814]/88 p-0.5 sm:p-1 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1 px-2 font-mono-num text-[11px] font-bold text-[#fde68a] whitespace-nowrap">
                ★ {coinsBalance}
              </span>

              {(telemetry.comboStreak > 0 || telemetry.score > 0) && (
                <span className="hidden lg:inline-flex items-center gap-1 border-l border-white/10 pl-2 pr-1 font-mono-num text-[11px] font-semibold text-[#e0f2fe] whitespace-nowrap">
                  <Zap className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
                  {telemetry.comboStreak > 0 ? `x${telemetry.comboStreak} · ` : ''}
                  {telemetry.score}
                </span>
              )}

              <button
                type="button"
                onClick={onToggleSong}
                aria-label={songIsPlaying ? 'Pause music' : 'Play music'}
                className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#e0f2fe] hover:bg-white/[0.12] transition-colors"
              >
                {songIsPlaying ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                )}
              </button>

              {isAdminMode && onOpenAdminPanel && (
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  aria-label="Open Admin Console"
                  className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-full border border-[#fbbf24]/45 bg-[#fbbf24]/16 px-2 text-[11px] font-semibold text-[#fde68a] whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={onTogglePause}
                aria-label={isPaused ? 'Resume Quest' : 'Pause Quest'}
                title="Pause / Menu (Esc or P)"
                className={`inline-flex h-7 sm:h-8 items-center gap-1 rounded-full border px-2 sm:px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  isPaused
                    ? 'border-[#fbbf24]/70 bg-[#fbbf24]/25 text-[#fde68a]'
                    : 'border-white/12 bg-white/[0.06] text-[#e0f2fe] hover:bg-white/[0.12]'
                }`}
              >
                {isPaused ? (
                  <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                type="button"
                onClick={onReturnHome}
                aria-label="Exit FrostBlitz"
                title="Exit to Home"
                className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2 sm:px-2.5 text-[11px] font-semibold text-[#e0f2fe] hover:bg-white/[0.12] whitespace-nowrap transition-colors"
              >
                <LogOut className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Slim Top Sub-Strip: Boss HP / Star Objective Indicator (Zero Center Clutter) */}
          {!victorySummary && !telemetry.isDefeated && (
            <div className="flex w-full max-w-xl flex-col items-center gap-1">
              {telemetry.bossEngaged ? (
                <div className="w-full rounded-[14px] border border-[#f43f5e]/38 bg-[#040814]/90 px-3 py-1.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#fecdd3] truncate">
                      ලොකු ඉඟුරුපාන් මල්ලි · Gingerbread Boss
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-[10px]">
                      <span
                        className={`font-bold uppercase whitespace-nowrap ${
                          telemetry.bossPhase === 'defeated'
                            ? 'text-[#a7f3d0]'
                            : telemetry.bossStaggered
                              ? 'text-[#e0f2fe]'
                              : telemetry.bossPhase === 'phase3'
                                ? 'text-[#e9d5ff]'
                                : telemetry.bossPhase === 'phase2'
                                  ? 'text-[#fda4af]'
                                  : 'text-[#fde68a]'
                        }`}
                      >
                        {telemetry.bossPhase === 'defeated'
                          ? 'Defeated'
                          : telemetry.bossStaggered
                            ? 'Soaked +35%'
                            : telemetry.bossPhase === 'phase3'
                              ? 'Phase 3'
                              : telemetry.bossPhase === 'phase2'
                                ? 'Phase 2'
                                : 'Phase 1'}
                      </span>
                      <span className="text-white/25" aria-hidden="true">·</span>
                      <span className="text-[#cbd5e1] whitespace-nowrap">
                        {telemetry.bossHp}/{telemetry.bossMaxHp} ({bossHpPct}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          telemetry.bossPhase === 'phase3'
                            ? 'bg-gradient-to-r from-[#f43f5e] via-[#c084fc] to-[#38bdf8]'
                            : telemetry.bossPhase === 'phase2'
                              ? 'bg-gradient-to-r from-[#fb7185] via-[#f43f5e] to-[#f59e0b]'
                              : 'bg-gradient-to-r from-[#f97316] to-[#fbbf24]'
                        }`}
                        style={{ width: `${bossHpPct}%` }}
                      />
                    </div>
                    {telemetry.bossPhase !== 'defeated' && (
                      <div className="flex items-center gap-1 shrink-0" title="Milk Soak Stagger Meter">
                        <div className="h-1.5 w-10 sm:w-14 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#38bdf8] transition-all duration-150"
                            style={{ width: `${telemetry.bossSoakPct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[9.5px] text-[#7dd3fc] whitespace-nowrap">
                          {telemetry.bossStaggered ? 'STUN' : `${telemetry.bossSoakPct}%`}
                        </span>
                      </div>
                    )}
                  </div>

                  {(telemetry.bossTelegraphWarning || eventToast) && (
                    <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-semibold text-[#fde047] truncate">
                      {telemetry.bossTelegraphWarning ? (
                        <>
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{telemetry.bossTelegraphWarning}</span>
                        </>
                      ) : (
                        <span className="text-[#bae6fd] truncate">{eventToast}</span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#fbbf24]/25 bg-[#040814]/88 px-3 py-1 text-[10.5px] sm:text-[11px] text-[#e0f2fe]">
                  <Compass className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" aria-hidden="true" />
                  {primaryMarker && (
                    <span className="inline-flex items-center gap-1 font-mono-num whitespace-nowrap shrink-0">
                      <Star className="h-3 w-3 text-[#fde047]" aria-hidden="true" />
                      <span className="font-semibold text-[#fde68a]">{primaryMarker.label}</span>
                      <span className="text-[#94a3b8]">
                        {primaryMarker.distanceM}m {dirArrow(primaryMarker.signedDeltaDeg)}
                      </span>
                    </span>
                  )}
                  <span className="text-white/20 shrink-0" aria-hidden="true">·</span>
                  <span className="truncate text-[#cbd5e1]">
                    {eventToast || telemetry.activeObjectiveText}
                  </span>
                  {candyMarker && telemetry.playerHp < telemetry.maxPlayerHp && (
                    <span className="hidden sm:inline-flex items-center gap-1 border-l border-white/15 pl-2 font-mono-num text-[#6ee7b7] font-semibold whitespace-nowrap shrink-0">
                      <Candy className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {candyMarker.distanceM}m {dirArrow(candyMarker.signedDeltaDeg)}
                      </span>
                    </span>
                  )}
                  {telemetry.lowAmmoPulse && crateMarker && (
                    <span className="hidden sm:inline-flex items-center gap-1 border-l border-white/15 pl-2 font-mono-num text-[#fde68a] font-semibold whitespace-nowrap shrink-0">
                      <Milk className="h-3 w-3" aria-hidden="true" />
                      <span>
                        Crate {crateMarker.distanceM}m {dirArrow(crateMarker.signedDeltaDeg)}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* ================================================================= */}
        {/* BOTTOM CONTROL ZONE: LEFT JOYSTICK + RIGHT FIRE / DASH / JUMP      */}
        {/* ================================================================= */}
        {!victorySummary && !isPaused && !telemetry.isDefeated ? (
          <footer className="flex w-full items-end justify-between gap-2 sm:gap-4">
            {/* Bottom-Left: Movement Joystick Pad */}
            <div className="pointer-events-auto flex flex-col items-start">
              <div
                ref={stickRef}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  stickPointerIdRef.current = e.pointerId;
                  setStickActive(true);
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  updateStick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (stickPointerIdRef.current !== e.pointerId) return;
                  e.preventDefault();
                  updateStick(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (stickPointerIdRef.current !== e.pointerId) return;
                  resetStick();
                }}
                onPointerCancel={resetStick}
                aria-label="Movement joystick"
                className={`relative flex h-[84px] w-[84px] sm:h-24 sm:w-24 items-center justify-center rounded-full border transition-colors touch-none ${
                  stickActive
                    ? 'border-[#7dd3fc]/70 bg-[#040814]/90'
                    : 'border-white/18 bg-[#040814]/82'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-full border border-white/8"
                />
                <div
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-white/40 bg-gradient-to-br from-[#e0f2fe]/80 to-[#38bdf8]/55 shadow-md"
                  style={{
                    transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
                  }}
                />
              </div>
            </div>

            {/* Bottom-Right: Claim Star / Refill + Jump + Dash + Fire Milk */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2">
              {telemetry.nearStarPickup && (
                <button
                  type="button"
                  onClick={onCollectStar}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#fde047] bg-gradient-to-r from-[#fde047] via-[#fbbf24] to-[#f59e0b] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-[#030610] shadow-[0_8px_24px_rgba(251,191,36,0.45)] whitespace-nowrap"
                >
                  <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Claim Christmas Star!</span>
                </button>
              )}

              {telemetry.milkBottles === 0 && !telemetry.unlimitedMilk && (
                <button
                  type="button"
                  onClick={onCoinRefillMilk}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#fbbf24]/70 bg-[#1e1404]/94 px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#fde68a] shadow-lg whitespace-nowrap active:scale-95"
                >
                  <Milk className="h-3.5 w-3.5 text-[#e0f2fe]" aria-hidden="true" />
                  <span>
                    {coinsBalance >= 3 ? 'Refill 10 Milk (3 Coins)' : 'Emergency Refill (+10 Milk)'}
                  </span>
                </button>
              )}

              <div className="flex items-end gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={onJump}
                  aria-label="Jump"
                  title="Jump (Space)"
                  className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/18 bg-[#040814]/88 text-[#e0f2fe] shadow-lg active:scale-95"
                >
                  <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onDash}
                  disabled={!telemetry.dashReady}
                  aria-label="Dash Evade"
                  title="Dash Evade with Invulnerability Frames (Shift or Right-Click)"
                  className={`relative inline-flex h-10 sm:h-12 items-center gap-1.5 overflow-hidden rounded-full border px-3 sm:px-3.5 text-[11px] sm:text-xs font-extrabold shadow-lg transition-transform active:scale-95 whitespace-nowrap ${
                    telemetry.isDashing
                      ? 'border-[#34d399] bg-[#0a2d24] text-[#a7f3d0]'
                      : telemetry.dashReady
                        ? 'border-[#7dd3fc]/65 bg-[#040814]/90 text-[#e0f2fe]'
                        : 'border-white/15 bg-[#040814]/84 text-[#94a3b8]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-[#38bdf8]/20 transition-all duration-100"
                    style={{ width: `${dashPct}%` }}
                  />
                  <Wind className="relative h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#7dd3fc]" aria-hidden="true" />
                  <span className="relative">{telemetry.dashReady ? 'Dash' : `${dashPct}%`}</span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    skipNextShootClickRef.current = true;
                    chargeHoldRef.current = true;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore
                    }
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    skipNextShootClickRef.current = true;
                    chargeHoldRef.current = false;
                  }}
                  onPointerCancel={() => {
                    skipNextShootClickRef.current = true;
                    chargeHoldRef.current = false;
                  }}
                  onClick={() => {
                    if (skipNextShootClickRef.current) {
                      skipNextShootClickRef.current = false;
                      return;
                    }
                    onShootMilk();
                  }}
                  title="Tap to Fire Milk · Hold to Charge Burst (or F / Click)"
                  className={`relative inline-flex min-h-[48px] sm:min-h-[54px] items-center gap-1.5 sm:gap-2 overflow-hidden rounded-full border px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-extrabold shadow-xl transition-transform active:scale-95 touch-none whitespace-nowrap ${
                    chargeReady
                      ? 'border-[#fde047] bg-gradient-to-r from-[#fde047] via-[#fbbf24] to-[#f97316] text-[#030610]'
                      : telemetry.milkBottles > 0 || telemetry.unlimitedMilk
                        ? 'border-[#e0f2fe]/70 bg-gradient-to-r from-[#f8fafc] via-[#e0f2fe] to-[#bae6fd] text-[#030610]'
                        : 'border-[#fb7185]/60 bg-[#2a0c18]/92 text-[#fecdd3]'
                  }`}
                >
                  {chargePct > 6 && !chargeReady && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#fbbf24]/35 transition-all duration-75"
                      style={{ width: `${chargePct}%` }}
                    />
                  )}
                  <Milk className="relative h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="relative">
                    {chargeReady
                      ? 'Burst!'
                      : chargePct > 12
                        ? `${chargePct}%`
                        : telemetry.milkBottles > 0 || telemetry.unlimitedMilk
                          ? 'Fire Milk'
                          : 'Empty!'}
                  </span>
                </button>
              </div>
            </div>
          </footer>
        ) : null}
      </div>

      {/* ===================================================================== */}
      {/* QUEST PAUSE MENU OVERLAY                                              */}
      {/* ===================================================================== */}
      {isPaused && !victorySummary && !telemetry.isDefeated && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FrostBlitz Pause Menu"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/86 backdrop-blur-md p-4"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-sm rounded-[24px] p-5 sm:p-6 text-[#f8fafc] space-y-4">
            <div className="text-center space-y-1">
              <p className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#7dd3fc]">
                FrostBlitz · Star Rush
              </p>
              <h2 className="font-display text-xl font-bold text-[#f8fafc]">Quest Paused</h2>
              <p className="text-xs text-[#94a3b8]">
                {telemetry.discoveredCount}/{telemetry.totalLandmarks} landmarks ·{' '}
                {telemetry.enemiesDefeated}/{telemetry.totalEnemies} foes ·{' '}
                {telemetry.greenCandiesCollected}/{telemetry.totalGreenCandies} candies ·{' '}
                {difficultyLabel}
              </p>
              <p className="font-mono-num text-[10.5px] text-[#7dd3fc]">
                {resolvedQuality.toUpperCase()} · {fps} FPS ·{' '}
                {telemetry.unlimitedMilk ? '∞' : `${telemetry.milkBottles}/${maxMilk}`} Milk
              </p>
            </div>

            {heroBadgeUnlocked && (
              <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#34d399]/30 bg-[#34d399]/10 px-3 py-1.5 text-[11px] font-semibold text-[#a7f3d0]">
                <Award className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                <span>Star Forest Champion Unlocked</span>
              </div>
            )}

            <div className="rounded-xl border border-white/10 bg-[#030610]/65 p-3 text-[11px] text-[#cbd5e1] space-y-1">
              <p>
                <span className="font-semibold text-[#e0f2fe]">Move:</span> WASD / Bottom-Left Pad
              </p>
              <p>
                <span className="font-semibold text-[#e0f2fe]">Orbit Camera:</span> Drag / Q &amp; E
                / ArrowLeft &amp; ArrowRight
              </p>
              <p>
                <span className="font-semibold text-[#7dd3fc]">Dash Evade (i-frames):</span> Shift
                or Right-Click
              </p>
              <p>
                <span className="font-semibold text-[#fde68a]">Milk Blaster (20):</span> Click / F /
                Hold Fire Milk to Charge Burst
              </p>
              <p>
                <span className="font-semibold text-[#6ee7b7]">Heal &amp; Star:</span> Collect Green
                Candies (+10 HP) · E to Claim Star
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="rf-cta-luminous inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] to-[#7dd3fc] px-4 py-2 text-sm font-extrabold text-[#030610]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume Quest</span>
              </button>

              <button
                type="button"
                onClick={onReplayQuest}
                className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#e0f2fe]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Play Again (Reset 20 Milk)</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onTogglePointerLock}
                  className={`rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                    pointerLocked ? 'border-[#34d399]/60 text-[#a7f3d0]' : 'text-[#cbd5e1]'
                  }`}
                >
                  <Crosshair className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>{pointerLocked ? 'FPS On' : 'FPS Look'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#cbd5e1]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>Settings</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchMode('park')}
                  className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#cbd5e1]"
                >
                  <Trees className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Park</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchMode('cinema')}
                  className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#cbd5e1]"
                >
                  <Film className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>Cinema</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#cbd5e1]"
                >
                  <Home className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Home</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DEFEATED (0 HP) OVERLAY WITH 1-TAP PLAY AGAIN                         */}
      {/* ===================================================================== */}
      {telemetry.isDefeated && !victorySummary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FrostBlitz Defeat"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0308]/88 backdrop-blur-md p-4"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[24px] border-[#fb7185]/35 p-5 sm:p-6 text-[#f8fafc] space-y-4">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#fb7185]/45 bg-[#fb7185]/14 text-[#fda4af]">
                <Skull className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#fda4af]">
                Frozen Out · 0 / {telemetry.maxPlayerHp} HP
              </p>
              <h2 className="font-display text-2xl font-bold text-[#f8fafc]">
                The Forest Overpowered You!
              </h2>
              <p className="text-xs leading-relaxed text-[#cbd5e1]">
                Use Dash (`Shift` / Right-Click) through red attack telegraphs and scoop Green
                Candies for +10 HP.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#030610]/65 p-3 text-center">
              <div>
                <div className="font-mono-num text-base font-bold text-[#6ee7b7]">
                  {telemetry.greenCandiesCollected}/{telemetry.totalGreenCandies}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Candies</div>
              </div>
              <div>
                <div className="font-mono-num text-base font-bold text-[#fda4af]">
                  {telemetry.enemiesDefeated}/{telemetry.totalEnemies}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Foes Cleared</div>
              </div>
              <div>
                <div className="font-mono-num text-base font-bold text-[#fde68a]">
                  {telemetry.score}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Score</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onReplayQuest}
                className="rf-cta-luminous inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] via-[#7dd3fc] to-[#fbbf24] px-4 py-2.5 text-sm font-extrabold text-[#030610] shadow-lg"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchMode('park')}
                  className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe]"
                >
                  <Trees className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>3D Park</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe]"
                >
                  <Home className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Home</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VICTORY MODAL                                                         */}
      {/* ===================================================================== */}
      {victorySummary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FrostBlitz Star Rush Victory"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/86 backdrop-blur-md p-4"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[24px] border-[#fbbf24]/35 p-5 sm:p-6 text-[#f8fafc] space-y-4">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#fbbf24]/45 bg-[#fbbf24]/14 text-[#fde047]">
                <Star className="h-7 w-7 fill-current" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#34d399]">
                Christmas Star Rescued
              </p>
              <h2 className="font-display text-2xl font-bold text-[#f8fafc]">
                ලොකු ඉඟුරුපාන් මල්ලි Defeated!
              </h2>
              <p className="text-xs leading-relaxed text-[#cbd5e1]">
                You cleared FrostBlitz: Star Rush on{' '}
                <span className="font-semibold text-[#fde68a]">
                  {victorySummary.bossDifficulty === 'hardcore'
                    ? 'Hard-Core'
                    : victorySummary.bossDifficulty === 'standard'
                      ? 'Standard'
                      : 'Arcade'}
                </span>{' '}
                and rescued the stolen Christmas Star!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#030610]/65 p-3 text-center">
              <div>
                <div className="font-mono-num text-base font-bold text-[#fde68a]">
                  +{victorySummary.coinsAwarded}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Coins</div>
              </div>
              <div>
                <div className="font-mono-num text-base font-bold text-[#7dd3fc]">
                  {formatTimer(victorySummary.completionTimeSec)}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Time</div>
              </div>
              <div>
                <div className="font-mono-num text-base font-bold text-[#a7f3d0]">
                  x{victorySummary.bestCombo}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Best Combo</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-bold text-[#fde047]">
                  {victorySummary.score}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Total Score</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-bold text-[#e0f2fe]">
                  {victorySummary.milkRemaining}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Milk Left</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-bold text-[#6ee7b7]">
                  {victorySummary.landmarksDiscovered}/{victorySummary.totalLandmarks}
                </div>
                <div className="text-[10px] text-[#94a3b8]">Landmarks</div>
              </div>
            </div>

            {victorySummary.newHeroBadge && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#34d399]/35 bg-[#34d399]/10 px-4 py-2 text-xs font-semibold text-[#a7f3d0]">
                <Award className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                <span>Unlocked Badge: Star Forest Champion</span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onReplayQuest}
                className="rf-cta-luminous inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] via-[#7dd3fc] to-[#fbbf24] px-4 py-2.5 text-sm font-extrabold text-[#030610] shadow-lg"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>

              <button
                type="button"
                onClick={onReturnParkWithStar}
                className="rf-control-btn inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/14 px-4 py-2 text-xs font-extrabold text-[#fde68a]"
              >
                <Star className="h-4 w-4 fill-current text-[#fbbf24]" aria-hidden="true" />
                <span>Crown Star in 3D Park</span>
              </button>

              <button
                type="button"
                onClick={onReturnHome}
                className="rf-control-btn inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe]"
              >
                <Home className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Return Home</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
