import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Mail, Share2, Sparkles, X } from 'lucide-react';

interface NorthPolePostOfficeModalProps {
  defaultSender: string;
  accentColor: string;
  niceCertified: boolean;
  onStampAudio?: () => void;
  onClose: () => void;
}

const WISH_SUGGESTIONS: string[] = [
  'Sending warm winter magic, bright starlight, and joyful wishes for 2027!',
  'May your holidays glow like aurora skies and bring endless peace to 2027.',
  'Warm cocoa, gentle snowfall, and brightest blessings to you and yours!',
];

export const NorthPolePostOfficeModal: React.FC<NorthPolePostOfficeModalProps> = ({
  defaultSender,
  accentColor,
  niceCertified,
  onStampAudio,
  onClose,
}) => {
  const [toName, setToName] = useState('');
  const [fromName, setFromName] = useState(defaultSender);
  const [message, setMessage] = useState(WISH_SUGGESTIONS[0]);
  const [cardStyle, setCardStyle] = useState<'gel-glass' | 'parchment'>('gel-glass');
  const [copiedWish, setCopiedWish] = useState(false);
  const [cardUrl, setCardUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 960;
    const h = 600;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cleanTo = toName.trim() || 'Dear Friend';
    const cleanFrom = fromName.trim() || 'A Winter Explorer';
    const cleanMsg = message.trim() || 'Wishing you a magical Christmas & a bright 2027!';
    const isGelGlass = cardStyle === 'gel-glass';

    if (isGelGlass) {
      // 1. Frosted Midnight Gel Glass Canvas Base
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#071127');
      bg.addColorStop(0.5, '#0b1b3a');
      bg.addColorStop(1, '#050b18');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft Aurora & Warm Specular Glow Blobs
      const glowLeft = ctx.createRadialGradient(180, 120, 10, 180, 120, 340);
      glowLeft.addColorStop(0, 'rgba(103, 232, 249, 0.24)');
      glowLeft.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = glowLeft;
      ctx.fillRect(0, 0, w, h);

      const glowRight = ctx.createRadialGradient(780, 440, 10, 780, 440, 340);
      glowRight.addColorStop(0, 'rgba(251, 191, 36, 0.2)');
      glowRight.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glowRight;
      ctx.fillRect(0, 0, w, h);

      // Subtle snowflakes sparkle
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 193) % (w - 40)) + 20;
        const sy = ((i * 127) % (h - 40)) + 20;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Frosted Gel Card Inner Plate
      ctx.fillStyle = 'rgba(255, 255, 255, 0.065)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(28, 28, w - 56, h - 56, 32);
      ctx.fill();
      ctx.stroke();

      // Top Gel Specular Rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, 31);
      ctx.lineTo(w - 64, 31);
      ctx.stroke();

      // Header
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('xCHAMi WinterVerse', 60, 88);

      ctx.fillStyle = '#67e8f9';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText('FESTIVE GREETING CARD · CHRISTMAS PARK VR 2027', 60, 118);

      // Divider rule
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(560, 150);
      ctx.lineTo(560, 520);
      ctx.stroke();

      // Stamp Box (Top Right)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(760, 58, 130, 150);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.strokeRect(766, 64, 118, 138);

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(825, 118, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#071127';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', 825, 128);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText('NORTH POLE', 825, 172);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('GEL EDITION', 825, 190);

      // Postmark Seal
      ctx.save();
      ctx.translate(735, 146);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NORTH POLE', 0, -14);
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText(niceCertified ? '100% NICE' : 'VERIFIED', 0, 4);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), 0, 22);
      ctx.restore();

      // Left Side Message
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'left';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText(`Dear ${cleanTo},`, 60, 190);

      ctx.font = '22px Georgia, serif';
      ctx.fillStyle = '#f1f5f9';
      const words = cleanMsg.split(/\s+/);
      let line = '';
      let y = 242;
      const maxW = 470;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, 60, y);
          line = word;
          y += 34;
          if (y > 430) break;
        } else {
          line = test;
        }
      }
      if (line && y <= 430) {
        ctx.fillText(line, 60, y);
      }

      // Sender Seal & Signature
      ctx.fillStyle = accentColor || '#67e8f9';
      ctx.beginPath();
      ctx.arc(74, 495, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText(`Warmly, ${cleanFrom}`, 96, 502);

      // Right Side Deliver To
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText('DELIVER TO:', 595, 290);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(cleanTo, 595, 324);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      for (const ly of [336, 392, 448]) {
        ctx.beginPath();
        ctx.moveTo(595, ly);
        ctx.lineTo(890, ly);
        ctx.stroke();
      }

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px Georgia, serif';
      ctx.fillText('xCHAMi STUDIO Express', 595, 382);
      ctx.fillText('Christmas Park VR · 2027', 595, 438);
    } else {
      // 1. Rich Midnight Parchment Card Base
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#fffaf0');
      bg.addColorStop(1, '#fef3c7');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Classic Airmail Diagonal Crimson/Evergreen Border Stripes
      const stripeW = 28;
      const band = 14;
      ctx.save();
      for (let x = -h; x < w + h; x += stripeW * 2) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + stripeW, 0);
        ctx.lineTo(x + stripeW - band, band);
        ctx.lineTo(x - band, band);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.moveTo(x + stripeW, 0);
        ctx.lineTo(x + stripeW * 2, 0);
        ctx.lineTo(x + stripeW * 2 - band, band);
        ctx.lineTo(x + stripeW - band, band);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(x, h - band);
        ctx.lineTo(x + stripeW, h - band);
        ctx.lineTo(x + stripeW - band, h);
        ctx.lineTo(x - band, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.moveTo(x + stripeW, h - band);
        ctx.lineTo(x + stripeW * 2, h - band);
        ctx.lineTo(x + stripeW * 2 - band, h);
        ctx.lineTo(x + stripeW - band, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Inner gold frame
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, w - 60, h - 60);

      // Left panel header
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('North Pole Express', 60, 88);

      ctx.fillStyle = '#b45309';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText('OFFICIAL HOLIDAY POSTCARD · CHRISTMAS PARK VR', 60, 118);

      // Center divider rule
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(560, 150);
      ctx.lineTo(560, 520);
      ctx.stroke();

      // Stamp Box (Top Right)
      ctx.fillStyle = '#0b1833';
      ctx.fillRect(760, 58, 130, 150);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(766, 64, 118, 138);

      // Stamp Snowflake & Star Emblem
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(825, 118, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1833';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 825, 128);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText('NORTH POLE', 825, 172);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('FIRST CLASS', 825, 190);

      // Circular Postmark Cancellation Seal overlapping left of stamp
      ctx.save();
      ctx.translate(735, 146);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(185, 28, 28, 0.84)';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NORTH POLE', 0, -14);
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText(niceCertified ? '100% NICE' : 'VERIFIED', 0, 4);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), 0, 22);
      ctx.restore();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText(`Dear ${cleanTo},`, 60, 190);

      ctx.font = '22px Georgia, serif';
      ctx.fillStyle = '#1e293b';
      const words = cleanMsg.split(/\s+/);
      let line = '';
      let y = 242;
      const maxW = 470;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, 60, y);
          line = word;
          y += 34;
          if (y > 430) break;
        } else {
          line = test;
        }
      }
      if (line && y <= 430) {
        ctx.fillText(line, 60, y);
      }

      // Sender signature & personal hat/scarf swatch wax seal dot
      ctx.fillStyle = accentColor || '#dc2626';
      ctx.beginPath();
      ctx.arc(74, 495, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText(`Warmly, ${cleanFrom}`, 96, 502);

      // Right Side: Address Lines
      ctx.fillStyle = '#475569';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText('DELIVER TO:', 595, 290);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(cleanTo, 595, 324);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 1.5;
      for (const ly of [336, 392, 448]) {
        ctx.beginPath();
        ctx.moveTo(595, ly);
        ctx.lineTo(890, ly);
        ctx.stroke();
      }

      ctx.fillStyle = '#334155';
      ctx.font = '18px Georgia, serif';
      ctx.fillText('xCHAMi STUDIO Express', 595, 382);
      ctx.fillText('Christmas Park VR · 2027', 595, 438);
    }

    try {
      setCardUrl(canvas.toDataURL('image/png'));
    } catch {
      setCardUrl('');
    }
  }, [toName, fromName, message, accentColor, niceCertified, cardStyle]);

  const handleDownload = () => {
    onStampAudio?.();
  };

  const handleShare = async () => {
    if (!cardUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      onStampAudio?.();
      const res = await fetch(cardUrl);
      const blob = await res.blob();
      const file = new File([blob], 'north-pole-holiday-card.png', { type: 'image/png' });
      await navigator.share({
        title: 'North Pole Express Holiday Card',
        text: `Holiday card stamped at Christmas Park VR`,
        files: [file],
      });
    } catch {
      // User canceled share
    }
  };

  const handleCopyGreetingText = async () => {
    const cleanTo = toName.trim() || 'Friend';
    const cleanFrom = fromName.trim() || 'A Winter Explorer';
    const cleanMsg = message.trim() || WISH_SUGGESTIONS[0];
    const fullText = `Dear ${cleanTo},\n${cleanMsg}\nWarmly, ${cleanFrom} · xCHAMi WinterVerse`;
    try {
      await navigator.clipboard?.writeText(fullText);
      onStampAudio?.();
      setCopiedWish(true);
      window.setTimeout(() => setCopiedWish(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/74 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
      role="dialog"
      aria-modal="true"
      aria-label="North Pole Post Office Holiday Card"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-2xl rounded-[28px] p-4 sm:p-6 text-[#f8fafc]">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rf-gel-orb flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ff5a5f]/45 shrink-0">
              <Mail className="h-5 w-5 text-[#ff5a5f]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono-num text-[11px] text-[#fbbf24]">North Pole Post Office</p>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                Stamped Holiday Letter Card
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Post Office"
            className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <div>
            <label htmlFor="po-to" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
              To Friend / Family
            </label>
            <input
              id="po-to"
              type="text"
              maxLength={28}
              value={toName}
              onChange={(e) => setToName(e.target.value)}
              placeholder="e.g. Sarah"
              className="rf-input w-full rounded-xl border border-white/18 bg-[#050814]/75 px-3 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
            />
          </div>
          <div>
            <label htmlFor="po-from" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
              From
            </label>
            <input
              id="po-from"
              type="text"
              maxLength={28}
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="Your name"
              className="rf-input w-full rounded-xl border border-white/18 bg-[#050814]/75 px-3 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
            />
          </div>
        </div>

        <div className="mb-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label htmlFor="po-msg" className="font-medium text-[#cbd5e1]">
              Holiday Wish / Note
            </label>
            <div className="flex items-center gap-1.5">
              <div className="rf-gel-well inline-flex rounded-full p-0.5" role="group" aria-label="Greeting Card Style">
                <button
                  type="button"
                  onClick={() => setCardStyle('gel-glass')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    cardStyle === 'gel-glass'
                      ? 'bg-[#67e8f9]/25 text-[#bae6fd]'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  Gel Glass
                </button>
                <button
                  type="button"
                  onClick={() => setCardStyle('parchment')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    cardStyle === 'parchment'
                      ? 'bg-[#fbbf24]/25 text-[#fde68a]'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  Classic
                </button>
              </div>
              <span className="font-mono-num text-[#94a3b8]">{message.length}/140</span>
            </div>
          </div>
          <textarea
            id="po-msg"
            rows={2}
            maxLength={140}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rf-input w-full rounded-xl border border-white/18 bg-[#050814]/75 px-3 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {WISH_SUGGESTIONS.map((wish, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setMessage(wish)}
                className="rf-control-btn rounded-full px-2.5 py-1 text-[10.5px] font-medium text-[#bae6fd]"
              >
                Wish Preset {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Live Rendered North Pole Stamped Card Preview */}
        <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#050814] shadow-lg">
          <canvas ref={canvasRef} className="block w-full h-auto" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#fde68a]">
            <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
            <span>{cardStyle === 'gel-glass' ? 'Gel Glass Card PNG' : 'Classic Postcard PNG'}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyGreetingText()}
              className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
            >
              {copiedWish ? (
                <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              )}
              <span>{copiedWish ? 'Copied Wish' : 'Copy Wish'}</span>
            </button>
            {canShare && (
              <button
                type="button"
                onClick={handleShare}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <Share2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                <span>Share</span>
              </button>
            )}
            {cardUrl && (
              <a
                href={cardUrl}
                download="north-pole-holiday-card.png"
                onClick={handleDownload}
                className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Card</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
