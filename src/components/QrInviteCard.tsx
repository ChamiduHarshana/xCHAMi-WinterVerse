import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, MessageCircle, QrCode } from 'lucide-react';
import { generateQrMatrix, renderQrToPngDataUrl } from '../park/qrCode';

interface QrInviteCardProps {
  shareUrl: string;
  whatsappHref: string;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const QrInviteCard: React.FC<QrInviteCardProps> = ({
  shareUrl,
  whatsappHref,
  title = 'Scan or Share Park Invite',
  subtitle = 'Offline scannable QR code & instant WhatsApp invitation',
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  const effectiveUrl = useMemo(() => {
    if (shareUrl && shareUrl.trim().length > 0) return shareUrl.trim();
    if (typeof window !== 'undefined') return window.location.href;
    return 'https://christmas-park.local';
  }, [shareUrl]);

  const qrMatrix = useMemo(() => generateQrMatrix(effectiveUrl), [effectiveUrl]);
  const qrPngUrl = useMemo(() => renderQrToPngDataUrl(effectiveUrl, 8, 3), [effectiveUrl]);

  const svgPath = useMemo(() => {
    const n = qrMatrix.length;
    const parts: string[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qrMatrix[r][c]) {
          parts.push(`M${c + 2},${r + 2}h1v1h-1z`);
        }
      }
    }
    return parts.join('');
  }, [qrMatrix]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const viewSize = qrMatrix.length + 4;

  return (
    <div
      className={`rounded-2xl border border-white/14 bg-white/[0.04] ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex flex-col sm:flex-row items-center gap-3.5">
        <div
          className={`shrink-0 rounded-2xl bg-white p-2 shadow-[0_10px_28px_rgba(0,0,0,0.45)] ${
            compact ? 'h-[108px] w-[108px]' : 'h-[132px] w-[132px]'
          }`}
          aria-label="Scannable QR code for this Christmas Park invitation"
        >
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="h-full w-full block"
            shapeRendering="crispEdges"
            role="img"
            aria-label="Invitation QR Code"
          >
            <rect x="0" y="0" width={viewSize} height={viewSize} fill="#ffffff" />
            <path d={svgPath} fill="#050814" />
          </svg>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e0f2fe]">
            <QrCode className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
            <span>{title}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#94a3b8]">{subtitle}</p>

          <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/18 px-3 py-1 text-[11px] font-semibold text-[#a7f3d0] whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-[#e0f2fe] whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span className="text-[#a7f3d0]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            {qrPngUrl && (
              <a
                href={qrPngUrl}
                download="christmas-park-invite-qr.png"
                className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-[#fde68a] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span>QR PNG</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
