import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Download,
  Gift,
  KeyRound,
  Lock,
  PenTool,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Snowflake,
  Sparkles,
  SwitchCamera,
  Wand2,
  X,
} from 'lucide-react';
import { drawRoundedRectPath } from '../park/materials';
import { SoundEffectsEngine } from '../park/soundEffects';
import type { VrGiftConfig, VrGiftTheme, VrGiftType } from '../park/types';
import {
  normalizeCompactSecretMatch,
  type VrClueChainProgress,
  type VrGiftClaimRecord,
} from '../park/visitorStorage';
import { GIFT_TYPE_LABELS, VrGiftBoxCanvas } from './VrGiftBoxCanvas';

interface VrGiftScannerModalProps {
  isOpen: boolean;
  config: VrGiftConfig;
  sfxEnabled: boolean;
  visitorName: string;
  isAdminMode: boolean;
  existingClaim: VrGiftClaimRecord | null;
  clueProgress: VrClueChainProgress;
  onClaimRecorded: (config: VrGiftConfig) => void;
  onClose: () => void;
}

interface TextDetectorResult {
  rawValue?: string;
}

interface BrowserTextDetector {
  detect: (source: CanvasImageSource) => Promise<TextDetectorResult[]>;
}

const THEME_BADGES: Record<VrGiftTheme, { label: string; accent: string; ring: string }> = {
  'golden-star': {
    label: 'Golden Star Palette',
    accent: '#ffd166',
    ring: 'border-[#ffd166]/65 shadow-[0_0_48px_rgba(255,209,102,0.34)]',
  },
  'aurora-cyan': {
    label: 'Aurora Cyan Palette',
    accent: '#67e8f9',
    ring: 'border-[#67e8f9]/65 shadow-[0_0_48px_rgba(103,232,249,0.34)]',
  },
  'holly-ruby': {
    label: 'Holly Ruby Palette',
    accent: '#fb7185',
    ring: 'border-[#fb7185]/65 shadow-[0_0_48px_rgba(251,113,133,0.34)]',
  },
};

function detectHolidaySketchFromImageData(
  data: Uint8ClampedArray,
  size: number,
  mode: 'doodle' | 'camera',
): 'tree' | 'star' | null {
  // Sample ink/high-contrast pixels inside circular ROI
  const rowCounts = new Float32Array(size);
  const rowMinX = new Int16Array(size).fill(size);
  const rowMaxX = new Int16Array(size).fill(-1);
  let totalForeground = 0;

  // Estimate mean luminance inside center circle for camera adaptive contrast
  let lumSum = 0;
  let lumCount = 0;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR2 = (size * 0.42) * (size * 0.42);

  if (mode === 'camera') {
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > maxR2) continue;
        const idx = (y * size + x) * 4;
        lumSum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        lumCount++;
      }
    }
  }
  const avgLum = lumCount > 0 ? lumSum / lumCount : 140;

  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > maxR2) continue;
      const idx = (y * size + x) * 4;
      let isInk = false;
      if (mode === 'doodle') {
        isInk = data[idx + 3] > 60 && data[idx] + data[idx + 1] + data[idx + 2] > 180;
      } else {
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        isInk = lum < avgLum - 42;
      }
      if (isInk) {
        rowCounts[y] += 1;
        totalForeground += 1;
        if (x < rowMinX[y]) rowMinX[y] = x;
        if (x > rowMaxX[y]) rowMaxX[y] = x;
      }
    }
  }

  if (totalForeground < (mode === 'doodle' ? 95 : 180)) {
    return null;
  }

  let firstRow = -1;
  let lastRow = -1;
  for (let y = 4; y < size - 4; y++) {
    if (rowCounts[y] > 0) {
      if (firstRow === -1) firstRow = y;
      lastRow = y;
    }
  }
  const height = lastRow - firstRow;
  if (height < size * 0.24) return null;

  const bandWidth = (startFrac: number, endFrac: number) => {
    const r0 = Math.floor(firstRow + height * startFrac);
    const r1 = Math.floor(firstRow + height * endFrac);
    let maxSpan = 0;
    let sumSpan = 0;
    let count = 0;
    for (let r = r0; r <= r1; r++) {
      if (rowMaxX[r] >= rowMinX[r]) {
        const span = rowMaxX[r] - rowMinX[r];
        if (span > maxSpan) maxSpan = span;
        sumSpan += span;
        count++;
      }
    }
    return {
      maxSpan,
      avgSpan: count > 0 ? sumSpan / count : 0,
    };
  };

  const topBand = bandWidth(0.0, 0.25);
  const midUpperBand = bandWidth(0.28, 0.48);
  const lowerBand = bandWidth(0.62, 0.85);
  const trunkBand = bandWidth(0.86, 1.0);

  // Star: narrow top point, widest across upper-mid arms (~30-48%), narrower near waist/legs or flared two-leg bottom
  if (
    topBand.avgSpan < midUpperBand.maxSpan * 0.48 &&
    midUpperBand.maxSpan > size * 0.28 &&
    midUpperBand.maxSpan >= lowerBand.avgSpan * 1.15
  ) {
    return 'star';
  }

  // Christmas Tree: pointed top, wider lower foliage (~62-85%), optionally narrower trunk at very bottom
  if (
    topBand.avgSpan < lowerBand.avgSpan * 0.56 &&
    lowerBand.maxSpan > midUpperBand.avgSpan * 1.08 &&
    lowerBand.maxSpan > size * 0.24 &&
    (trunkBand.avgSpan < lowerBand.maxSpan * 0.72 || lowerBand.maxSpan > topBand.maxSpan * 1.45)
  ) {
    return 'tree';
  }

  return null;
}

function downloadVrGiftCardPng(params: {
  visitorName: string;
  giftTitle: string;
  giftMessage: string;
  giftType: VrGiftType;
  theme: VrGiftTheme;
  secretWord: string;
}): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const accentMap: Record<VrGiftTheme, string> = {
      'golden-star': '#ffd166',
      'aurora-cyan': '#67e8f9',
      'holly-ruby': '#fb7185',
    };
    const accent = accentMap[params.theme] || '#ffd166';

    // Nocturnal navy glass background
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 640);
    bgGrad.addColorStop(0, '#040816');
    bgGrad.addColorStop(0.5, '#0b1734');
    bgGrad.addColorStop(1, '#060c20');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 640);

    // Aurora radial glow accents
    const glowA = ctx.createRadialGradient(220, 140, 20, 220, 140, 420);
    glowA.addColorStop(0, 'rgba(103, 232, 249, 0.22)');
    glowA.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, 1080, 640);

    const glowB = ctx.createRadialGradient(840, 460, 20, 840, 460, 440);
    glowB.addColorStop(0, 'rgba(255, 209, 102, 0.2)');
    glowB.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = glowB;
    ctx.fillRect(0, 0, 1080, 640);

    // Soft snow stars
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 193) % 1040) + 20;
      const sy = ((i * 137) % 600) + 20;
      const sr = (i % 3) + 1.2;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 209, 102, 0.55)' : 'rgba(224, 242, 254, 0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner frosted glass card panel
    ctx.fillStyle = 'rgba(10, 18, 38, 0.78)';
    drawRoundedRectPath(ctx, 48, 48, 984, 544, 34);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, 66, 66, 948, 508, 24);
    ctx.stroke();

    // Header badge
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `CHRISTMAS PARK VR · ${GIFT_TYPE_LABELS[params.giftType].toUpperCase()}`,
      540,
      128,
    );

    // Presented To
    const cleanRecipient = params.visitorName.trim() || 'Holiday Explorer';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`PRESENTED TO ${cleanRecipient.toUpperCase()}`, 540, 174);

    // Gift Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 50px Georgia, serif';
    ctx.fillText(params.giftTitle.slice(0, 38), 540, 246);

    // Divider line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 282);
    ctx.lineTo(860, 282);
    ctx.stroke();

    // Word-wrapped Gift Message
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const words = params.giftMessage.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    for (const w of words) {
      const candidate = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(candidate).width > 780) {
        if (currentLine) lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = candidate;
      }
    }
    if (currentLine) lines.push(currentLine);
    lines.slice(0, 4).forEach((line, idx) => {
      ctx.fillText(line, 540, 338 + idx * 40);
    });

    // Secret Word Seal & Studio Credits
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRectPath(ctx, 350, 488, 380, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(`SECRET WORD: ${params.secretWord}`, 540, 515);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Created by Chamidu Harshana · xCHAMi STUDIO · 2027 Edition', 540, 558);

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = 'christmas-vr-gift-card.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

export const VrGiftScannerModal: React.FC<VrGiftScannerModalProps> = ({
  isOpen,
  config,
  sfxEnabled,
  visitorName,
  isAdminMode,
  existingClaim,
  clueProgress,
  onClaimRecorded,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doodleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sfxRef = useRef<SoundEffectsEngine | null>(null);
  const matchTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const lastScanTickRef = useRef<number>(0);
  const isDrawingRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [lensMode, setLensMode] = useState<'camera' | 'sketch'>('camera');
  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'denied' | 'unavailable'>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [supportsTextDetector, setSupportsTextDetector] = useState(false);
  const [detectedSnippet, setDetectedSnippet] = useState('');
  const [scanHint, setScanHint] = useState(
    'Hold your paper with the hidden park word inside the glowing circular lens.',
  );
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [ringShaking, setRingShaking] = useState(false);
  const [matchCelebrating, setMatchCelebrating] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [cameraRetryCounter, setCameraRetryCounter] = useState(0);
  const [activeClueStage, setActiveClueStage] = useState<number>(0);
  const [showClueDrawer, setShowClueDrawer] = useState(false);
  const [bonusSketch, setBonusSketch] = useState<'tree' | 'star' | null>(null);
  const [sketchSparkleTick, setSketchSparkleTick] = useState(0);
  const [cardSavedNotice, setCardSavedNotice] = useState(false);

  const targetCompact = normalizeCompactSecretMatch(config.secretWord);
  const themeMeta = THEME_BADGES[config.theme] || THEME_BADGES['golden-star'];
  const blockedByOneTimeClaim =
    config.claimMode === 'one-time' && Boolean(existingClaim) && !unlocked && !matchCelebrating;

  const clueChainStages = useMemo(
    () => [
      {
        id: 'clock',
        title: '1. Clock Tower',
        unlocked: clueProgress.clockTowerFound,
        hint: config.clueHints[0],
      },
      {
        id: 'cabins',
        title: '2. Forest Cabins',
        unlocked: clueProgress.cabinTrackFound,
        hint: config.clueHints[1],
      },
      {
        id: 'castle',
        title: '3. Grand Castle',
        unlocked: clueProgress.castleBookFound,
        hint: config.clueHints[2],
      },
    ],
    [clueProgress, config.clueHints],
  );

  const ensureSfx = useCallback(() => {
    if (!sfxEnabled) return null;
    if (!sfxRef.current) {
      sfxRef.current = new SoundEffectsEngine();
    }
    sfxRef.current.setEnabled(true);
    sfxRef.current.unlock();
    return sfxRef.current;
  }, [sfxEnabled]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const triggerBonusSketch = useCallback(
    (kind: 'tree' | 'star') => {
      setBonusSketch(kind);
      setSketchSparkleTick((n) => n + 1);
      ensureSfx()?.playBonusSketchSparkle();
      setScanHint(
        kind === 'star'
          ? 'Bonus Star Sketch recognized! Sparkles unlocked inside the lens!'
          : 'Bonus Christmas Tree Sketch recognized! Festive magic inside the lens!',
      );
    },
    [ensureSfx],
  );

  const triggerWrongWordFeedback = useCallback(
    (customMessage?: string) => {
      setWrongAttempts((prev) => {
        const nextCount = prev + 1;
        if (config.clueChainEnabled) {
          const hintIndex = (nextCount - 1) % 3;
          setActiveClueStage(hintIndex);
          setShowClueDrawer(true);
          const stageHint = config.clueHints[hintIndex];
          const extraFirstLetter =
            nextCount >= 3 && config.secretWord.length > 0
              ? ` (Starts with "${config.secretWord[0]}", ${config.secretWord.length} letters)`
              : '';
          setManualError(
            customMessage || `Not quite! ${stageHint}${extraFirstLetter}`,
          );
        } else {
          setManualError(
            customMessage ||
              'That word does not match the hidden park book yet — check the NW Pine Grove!',
          );
        }
        return nextCount;
      });

      setRingShaking(false);
      window.requestAnimationFrame(() => {
        setRingShaking(true);
      });
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      shakeTimerRef.current = window.setTimeout(() => {
        setRingShaking(false);
        shakeTimerRef.current = null;
      }, 500);

      ensureSfx()?.playWrongWordNudge();
    },
    [config.clueChainEnabled, config.clueHints, config.secretWord, ensureSfx],
  );

  const triggerRevealSuccess = useCallback(
    (matchedPreview?: string) => {
      if (unlocked || matchCelebrating) return;
      if (matchedPreview) {
        setDetectedSnippet(matchedPreview);
      }
      setManualError(null);
      setMatchCelebrating(true);
      setScanHint('Golden Match Confirmed! Opening your VR Gift Box...');
      ensureSfx()?.playVrWordMatchChime();

      if (matchTimerRef.current !== null) {
        window.clearTimeout(matchTimerRef.current);
      }
      matchTimerRef.current = window.setTimeout(() => {
        matchTimerRef.current = null;
        setMatchCelebrating(false);
        setUnlocked(true);
        stopCameraStream();
        onClaimRecorded(config);
        ensureSfx()?.playVrGiftRevealChime();
      }, 680);
    },
    [unlocked, matchCelebrating, ensureSfx, stopCameraStream, onClaimRecorded, config],
  );

  // Reset modal state whenever opened or closed
  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      if (matchTimerRef.current !== null) {
        window.clearTimeout(matchTimerRef.current);
        matchTimerRef.current = null;
      }
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
      setUnlocked(false);
      setMatchCelebrating(false);
      setRingShaking(false);
      setDetectedSnippet('');
      setManualInput('');
      setManualError(null);
      setWrongAttempts(0);
      setBonusSketch(null);
      setCardSavedNotice(false);
      setLensMode('camera');
      return;
    }

    setSupportsTextDetector(
      typeof window !== 'undefined' &&
        'TextDetector' in (window as unknown as Record<string, unknown>),
    );
    setScanHint('Hold your paper with the hidden park word inside the glowing circular lens.');
  }, [isOpen, stopCameraStream]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Clean up Web Audio SFX on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      if (matchTimerRef.current !== null) window.clearTimeout(matchTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      sfxRef.current?.dispose();
      sfxRef.current = null;
    };
  }, [stopCameraStream]);

  // Start / manage live circular camera stream while scanning
  useEffect(() => {
    if (!isOpen || unlocked || blockedByOneTimeClaim || lensMode !== 'camera') {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraStatus('starting');
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraStatus('unavailable');
      setCameraError(
        'Camera capture requires a secure HTTPS browser with camera access. Type the secret word below or use Sketch Pad / Simulate Match.',
      );
      return;
    }

    const startCamera = async () => {
      stopCameraStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 960 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const vid = videoRef.current;
        if (vid) {
          vid.srcObject = stream;
          await vid.play().catch(() => {});
        }
        setCameraStatus('active');
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus('denied');
          setCameraError(
            'Camera permission was declined. Allow access or enter the secret word below.',
          );
        } else {
          setCameraStatus('unavailable');
          setCameraError(
            'No live camera detected. Type the secret word below or test with Simulate Match.',
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, unlocked, blockedByOneTimeClaim, lensMode, facingMode, cameraRetryCounter, stopCameraStream]);

  // Run cropped center-lens OCR + Holiday Star/Tree Sketch check
  const runLensFrameDetection = useCallback(
    async (explicitTrigger = false) => {
      if (!isOpen || unlocked || matchCelebrating || cameraStatus !== 'active') return false;
      const vid = videoRef.current;
      if (!vid || vid.readyState < 2 || vid.videoWidth < 32 || vid.videoHeight < 32) {
        return false;
      }

      if (sfxEnabled) {
        const nowMs = Date.now();
        if (explicitTrigger || nowMs - lastScanTickRef.current >= 1200) {
          lastScanTickRef.current = nowMs;
          ensureSfx()?.playVrScanTick();
        }
      }

      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      const canvas = canvasRef.current;
      const side = Math.min(vid.videoWidth, vid.videoHeight);
      const sx = (vid.videoWidth - side) * 0.5;
      const sy = (vid.videoHeight - side) * 0.5;
      const targetSize = 512;
      if (canvas.width !== targetSize || canvas.height !== targetSize) {
        canvas.width = targetSize;
        canvas.height = targetSize;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(vid, sx, sy, side, side, 0, 0, targetSize, targetSize);

      // Lightweight 128x128 sketch silhouette pass on explicit check or periodic scan
      if (explicitTrigger) {
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = 128;
        smallCanvas.height = 128;
        const sCtx = smallCanvas.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(canvas, 0, 0, 128, 128);
          const sImg = sCtx.getImageData(0, 0, 128, 128);
          const sketchKind = detectHolidaySketchFromImageData(sImg.data, 128, 'camera');
          if (sketchKind) {
            triggerBonusSketch(sketchKind);
          }
        }
      }

      const TextDetectorCtor = (
        window as unknown as { TextDetector?: new () => BrowserTextDetector }
      ).TextDetector;

      if (!TextDetectorCtor) {
        if (explicitTrigger) {
          setScanHint(
            'Snapshot analyzed — automatic OCR is unsupported in this browser, so enter the secret word below!',
          );
        }
        return false;
      }

      const checkBlocks = (blocks: TextDetectorResult[]): string | null => {
        const joined = blocks
          .map((b) => b.rawValue || '')
          .join(' ')
          .trim();
        if (!joined) return null;
        setDetectedSnippet(joined.slice(0, 42));
        const normalized = normalizeCompactSecretMatch(joined);
        if (targetCompact && normalized.includes(targetCompact)) {
          return joined.slice(0, 32);
        }
        return null;
      };

      try {
        const detector = new TextDetectorCtor();
        const firstPass = await detector.detect(canvas);
        const match1 = checkBlocks(firstPass);
        if (match1) {
          triggerRevealSuccess(match1);
          return true;
        }

        if (explicitTrigger) {
          const img = ctx.getImageData(0, 0, targetSize, targetSize);
          const data = img.data;
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const high = lum > 135 ? 255 : 12;
            data[i] = high;
            data[i + 1] = high;
            data[i + 2] = high;
          }
          ctx.putImageData(img, 0, 0);
          const secondPass = await detector.detect(canvas);
          const match2 = checkBlocks(secondPass);
          if (match2) {
            triggerRevealSuccess(match2);
            return true;
          }
          triggerWrongWordFeedback(
            'No matching secret word seen yet — check your handwriting in bright light or type the word below.',
          );
        }
      } catch {
        if (explicitTrigger) {
          setScanHint(
            'Could not read text from camera frame — hold closer in good light or enter the word below.',
          );
        }
      }
      return false;
    },
    [
      isOpen,
      unlocked,
      matchCelebrating,
      cameraStatus,
      sfxEnabled,
      ensureSfx,
      targetCompact,
      triggerBonusSketch,
      triggerRevealSuccess,
      triggerWrongWordFeedback,
    ],
  );

  // Automatic background scan interval while live camera is active
  useEffect(() => {
    if (
      !isOpen ||
      unlocked ||
      matchCelebrating ||
      blockedByOneTimeClaim ||
      lensMode !== 'camera' ||
      cameraStatus !== 'active' ||
      !supportsTextDetector
    ) {
      return;
    }
    let active = true;
    const timer = window.setInterval(() => {
      if (!active) return;
      void runLensFrameDetection(false);
    }, 600);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [
    isOpen,
    unlocked,
    matchCelebrating,
    blockedByOneTimeClaim,
    lensMode,
    cameraStatus,
    supportsTextDetector,
    runLensFrameDetection,
  ]);

  // Interactive Sketch Pad drawing handlers
  const getDoodlePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = doodleCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  };

  const handleDoodleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    isDrawingRef.current = true;
    const pt = getDoodlePoint(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleDoodleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getDoodlePoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleDoodleEnd = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const kind = detectHolidaySketchFromImageData(img.data, canvas.width, 'doodle');
    if (kind) {
      triggerBonusSketch(kind);
    }
  };

  const handleClearDoodle = () => {
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setBonusSketch(null);
  };

  const handleAnalyzeDoodleExplicit = () => {
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const kind = detectHolidaySketchFromImageData(img.data, canvas.width, 'doodle');
    if (kind) {
      triggerBonusSketch(kind);
    } else {
      setScanHint('Draw a pointed ★ Star or triangular 🎄 Christmas Tree in the circle!');
      ensureSfx()?.playWrongWordNudge();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeCompactSecretMatch(manualInput);
    if (!cleaned) {
      triggerWrongWordFeedback('Enter the secret word you discovered inside Christmas Park.');
      return;
    }
    if (cleaned === targetCompact || cleaned.includes(targetCompact)) {
      triggerRevealSuccess(manualInput.trim().toUpperCase());
      return;
    }
    triggerWrongWordFeedback();
  };

  const handleDownloadCard = () => {
    const ok = downloadVrGiftCardPng({
      visitorName: existingClaim?.visitorName || visitorName,
      giftTitle: config.giftTitle,
      giftMessage: config.giftMessage,
      giftType: config.giftType,
      theme: config.theme,
      secretWord: config.secretWord,
    });
    if (ok) {
      setCardSavedNotice(true);
      window.setTimeout(() => setCardSavedNotice(false), 2600);
    }
  };

  if (!isOpen) return null;

  const showRevealView = unlocked || blockedByOneTimeClaim;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040711]/82 backdrop-blur-xl p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Enter the VR Gift Lens"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-lg rounded-[28px] p-5 sm:p-6 text-[#f8fafc]">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#ffd166]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
              <span>
                {blockedByOneTimeClaim
                  ? 'Gift Already Claimed (One-Time)'
                  : unlocked
                    ? 'VR Gift Unlocked'
                    : matchCelebrating
                      ? 'Golden Match Verified!'
                      : 'Circular VR Word Lens'}
              </span>
            </p>
            <h2 className="font-display mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
              {showRevealView ? config.giftTitle : 'Enter the VR Gift'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Enter the VR Gift"
            className="rf-control-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {showRevealView ? (
          <div className="space-y-4">
            <VrGiftBoxCanvas
              theme={config.theme}
              giftType={config.giftType}
              giftTitle={config.giftTitle}
            />

            {/* Sleek Gift Summary Card */}
            <div className="rounded-2xl border border-[#ffd166]/30 bg-gradient-to-b from-[#0b152d]/90 to-[#050a18]/92 p-4 text-center space-y-2.5 shadow-inner">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34d399]/40 bg-[#34d399]/14 px-3 py-1 text-[11px] font-semibold text-[#a7f3d0]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>{GIFT_TYPE_LABELS[config.giftType]}</span>
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-[#e0f2fe]">
                  For {existingClaim?.visitorName || visitorName.trim() || 'Holiday Explorer'}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#f8fafc]">
                {config.giftTitle}
              </h3>

              <p className="text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                {config.giftMessage}
              </p>

              {blockedByOneTimeClaim && existingClaim && (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-[#ffd166]/30 bg-[#ffd166]/10 px-3 py-1 text-[10px] font-medium text-[#fde68a]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>
                    One-time claim active · Claimed {new Date(existingClaim.claimedAt).toLocaleDateString()}
                    {isAdminMode ? ' (Admin: change Claim Mode in Console to replay)' : ''}
                  </span>
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="rf-control-btn inline-flex min-h-[42px] items-center gap-2 rounded-full border-[#67e8f9]/45 bg-[#67e8f9]/14 px-4 py-1.5 text-xs font-semibold text-[#e0f2fe]"
                >
                  <Download className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                  <span>{cardSavedNotice ? 'Saved PNG Card!' : 'Save / Download My VR Gift Card'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {config.claimMode === 'unlimited' ? (
                <button
                  type="button"
                  onClick={() => {
                    setUnlocked(false);
                    setDetectedSnippet('');
                    setManualInput('');
                    setManualError(null);
                    setWrongAttempts(0);
                    setCameraRetryCounter((c) => c + 1);
                  }}
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#e0f2fe]"
                >
                  <RotateCcw className="h-4 w-4 text-[#67e8f9]" aria-hidden="true" />
                  <span>Scan Again</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#94a3b8]">
                  Saved in your Holiday Keepsakes
                </span>
              )}

              <button
                type="button"
                onClick={onClose}
                className="rf-cta-luminous inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] px-6 py-2 text-xs sm:text-sm font-bold text-[#050a18]"
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Collect &amp; Close</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Circular Camera Lens / Sketch Pad Viewfinder */}
            <div className="flex flex-col items-center">
              <div
                className={`relative aspect-square w-60 sm:w-68 rounded-full border-2 p-1.5 bg-[#050a18]/85 transition-all duration-300 ${
                  ringShaking ? 'rf-ring-shake ' : ''
                }${
                  matchCelebrating
                    ? 'border-[#ffd166] shadow-[0_0_64px_rgba(255,209,102,0.75)] scale-[1.03]'
                    : bonusSketch
                      ? 'border-[#34d399] shadow-[0_0_52px_rgba(52,211,153,0.46)]'
                      : themeMeta.ring
                }`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-full bg-[#060c1d]">
                  {lensMode === 'camera' ? (
                    <>
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        autoPlay
                        className={`h-full w-full object-cover transition-opacity duration-300 ${
                          cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
                        } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                      />

                      {/* Camera Status / Permission Fallback inside Circle */}
                      {cameraStatus !== 'active' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
                          <Camera className="h-8 w-8 text-[#67e8f9] mb-2" aria-hidden="true" />
                          <p className="text-xs font-semibold text-[#f8fafc]">
                            {cameraStatus === 'starting'
                              ? 'Starting VR Camera...'
                              : cameraStatus === 'denied'
                                ? 'Camera Access Declined'
                                : 'Camera Unavailable'}
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-[#cbd5e1]">
                            {cameraError || 'Allow camera permission to show your paper word.'}
                          </p>
                          {cameraStatus !== 'starting' && (
                            <button
                              type="button"
                              onClick={() => setCameraRetryCounter((c) => c + 1)}
                              className="rf-control-btn mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold text-[#67e8f9]"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Retry Camera</span>
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="relative h-full w-full bg-[radial-gradient(circle_at_center,rgba(15,29,61,0.92),rgba(4,8,20,0.98))]">
                      <canvas
                        ref={doodleCanvasRef}
                        width={240}
                        height={240}
                        onPointerDown={handleDoodleDown}
                        onPointerMove={handleDoodleMove}
                        onPointerUp={handleDoodleEnd}
                        onPointerLeave={handleDoodleEnd}
                        className="h-full w-full cursor-crosshair touch-none"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center px-6">
                        <p className="text-[10px] font-medium text-[#bae6fd]/80">
                          Draw ★ Star or 🎄 Tree for Bonus Magic
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Frosted Inner Bevel & Perimeter Snowflakes -> Shifts Golden on Match */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-full transition-all duration-300 ${
                      matchCelebrating
                        ? 'shadow-[inset_0_0_32px_rgba(255,209,102,0.72)] border-2 border-[#ffd166]'
                        : 'shadow-[inset_0_0_26px_rgba(186,230,253,0.34)] border border-white/25'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-4 rounded-full border border-dashed transition-colors duration-300 ${
                      matchCelebrating ? 'border-[#ffd166]' : 'border-[#67e8f9]/48'
                    }`}
                  />

                  {/* Decorative Corner Snowflakes inside Lens */}
                  {[
                    'top-3 left-1/2 -translate-x-1/2',
                    'bottom-3 left-1/2 -translate-x-1/2',
                    'left-3 top-1/2 -translate-y-1/2',
                    'right-3 top-1/2 -translate-y-1/2',
                  ].map((pos, idx) => (
                    <Snowflake
                      key={idx}
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${pos} h-3.5 w-3.5 transition-colors duration-300 ${
                        matchCelebrating ? 'text-[#ffd166]' : 'text-[#bae6fd]/75'
                      }`}
                    />
                  ))}

                  {lensMode === 'camera' && cameraStatus === 'active' && !matchCelebrating && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-7 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#ffd166]/80 to-transparent"
                    />
                  )}

                  {/* Golden Match Celebration Overlay */}
                  {matchCelebrating && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#ffd166]/18 backdrop-blur-[2px]">
                      <Sparkles className="h-10 w-10 text-[#ffd166] animate-pulse" aria-hidden="true" />
                      <span className="mt-1.5 rounded-full bg-[#050a18]/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ffd166] border border-[#ffd166]/65">
                        Word Matched!
                      </span>
                    </div>
                  )}

                  {/* Bonus Star / Tree Sketch Celebration Sparkle Burst */}
                  {sketchSparkleTick > 0 && bonusSketch && !matchCelebrating && (
                    <div
                      key={sketchSparkleTick}
                      className="rf-sparkle-pop pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <div className="flex flex-col items-center gap-1 rounded-2xl bg-[#050a18]/78 px-3.5 py-2 border border-[#34d399]/60 shadow-lg">
                        <Sparkles className="h-6 w-6 text-[#ffd166]" aria-hidden="true" />
                        <span className="text-[11px] font-bold text-[#a7f3d0]">
                          {bonusSketch === 'star' ? '★ Star Bonus!' : '🎄 Tree Bonus!'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Camera / Sketch Pad Pill Controls */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setLensMode((m) => (m === 'camera' ? 'sketch' : 'camera'))}
                  className={`rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                    lensMode === 'sketch'
                      ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                      : 'text-[#e0f2fe]'
                  }`}
                >
                  {lensMode === 'camera' ? (
                    <>
                      <PenTool className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>Star/Tree Sketch</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                      <span>Back to Camera</span>
                    </>
                  )}
                </button>

                {lensMode === 'camera' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                      }
                      className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#e0f2fe]"
                    >
                      <SwitchCamera className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                      <span>{facingMode === 'environment' ? 'Rear' : 'Front'}</span>
                    </button>

                    {cameraStatus === 'active' && (
                      <button
                        type="button"
                        onClick={() => void runLensFrameDetection(true)}
                        className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffd166] to-[#f59e0b] px-4 text-xs font-bold text-[#050814]"
                      >
                        <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Check Word &amp; Sketch</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleAnalyzeDoodleExplicit}
                      className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#34d399] to-[#67e8f9] px-4 text-xs font-bold text-[#050814]"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Check Sketch</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearDoodle}
                      className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  </>
                )}
              </div>

              <p className="mt-2.5 text-center text-xs text-[#cbd5e1] px-2">{scanHint}</p>
              {detectedSnippet && (
                <p className="mt-1 font-mono-num text-[11px] text-[#67e8f9]">
                  Lens read: &ldquo;{detectedSnippet}&rdquo;
                </p>
              )}
            </div>

            {/* Multi-Stage Clue Chain Hints (Clock Tower -> Forest Cabins -> Grand Castle) */}
            {config.clueChainEnabled && (
              <div className="rounded-2xl border border-[#67e8f9]/25 bg-[#050a18]/65 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClueDrawer((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#67e8f9]"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
                    <span>3-Stage Park Clue Chain ({clueChainStages.filter((s) => s.unlocked).length}/3 Visited)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClueDrawer((v) => !v)}
                    className="text-[10px] font-medium text-[#94a3b8] hover:text-[#e0f2fe]"
                  >
                    {showClueDrawer ? 'Hide Clues' : 'Need a Hint?'}
                  </button>
                </div>

                {showClueDrawer && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-3 gap-1.5">
                      {clueChainStages.map((stage, idx) => (
                        <button
                          key={stage.id}
                          type="button"
                          onClick={() => setActiveClueStage(idx)}
                          className={`rounded-xl border px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                            activeClueStage === idx
                              ? 'border-[#ffd166]/65 bg-[#ffd166]/14 text-[#fde68a]'
                              : stage.unlocked
                                ? 'border-[#34d399]/40 bg-[#34d399]/10 text-[#a7f3d0]'
                                : 'border-white/12 bg-white/[0.03] text-[#94a3b8]'
                          }`}
                        >
                          {stage.unlocked ? '✓ ' : ''}
                          {stage.title}
                        </button>
                      ))}
                    </div>
                    <p className="rounded-xl border border-white/10 bg-[#040711]/70 px-3 py-2 text-[11px] leading-relaxed text-[#e0f2fe]">
                      {clueChainStages[activeClueStage]?.hint}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Paper-Word Entry + Friendly Wrong Word Hint + Demo Simulator */}
            <form
              onSubmit={handleManualSubmit}
              className="rounded-2xl border border-white/12 bg-[#050a18]/70 p-3.5 space-y-2.5"
            >
              <label
                htmlFor="vr-gift-manual-word"
                className="flex items-center gap-1.5 text-[11px] font-medium text-[#cbd5e1]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
                <span>Or type the secret word you found in the park</span>
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="vr-gift-manual-word"
                  type="text"
                  maxLength={24}
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value);
                    setManualError(null);
                  }}
                  placeholder="Enter secret word..."
                  className="rf-input min-h-[44px] flex-1 rounded-full border border-white/15 bg-[#040711]/85 px-4 py-2 text-xs sm:text-sm uppercase tracking-wider text-[#f8fafc] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#64748b]"
                />
                <button
                  type="submit"
                  className="rf-control-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-[#67e8f9]/45 bg-[#67e8f9]/14 px-5 py-2 text-xs font-semibold text-[#e0f2fe] whitespace-nowrap"
                >
                  <Gift className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
                  <span>Open VR Gift</span>
                </button>
              </div>

              {manualError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#fb7185]/35 bg-[#fb7185]/10 px-3 py-2 text-[11px] leading-snug text-[#fecdd3]"
                >
                  {manualError}
                  {wrongAttempts >= 2 && (
                    <span className="block mt-0.5 text-[#fde68a]">
                      Tip: Check Clue Chain above or try &ldquo;Simulate Word Match&rdquo; for demo preview.
                    </span>
                  )}
                </p>
              )}

              {/* Discreet Testing / Demo Simulate Word Match Trigger */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
                <span className="text-[10px] text-[#94a3b8]">
                  No paper nearby? Preview full 3D unbox flow:
                </span>
                <button
                  type="button"
                  onClick={() => triggerRevealSuccess(config.secretWord)}
                  className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-[#ffd166]/35 bg-[#ffd166]/10 px-3 py-1 text-[11px] font-semibold text-[#fde68a]"
                >
                  <Wand2 className="h-3 w-3 text-[#ffd166]" aria-hidden="true" />
                  <span>Simulate Word Match</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
