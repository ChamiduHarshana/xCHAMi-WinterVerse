import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';
import { buildSandboxedAdSrcDoc } from '../park/adBannerSandbox';

interface SkyAdFrameOverlayProps {
  frameRef: React.RefObject<HTMLDivElement | null>;
  visible: boolean;
  safeDirectLinkUrl: string;
  bannerHtml: string;
  pointerLocked?: boolean;
}

export const SkyAdFrameOverlay: React.FC<SkyAdFrameOverlayProps> = ({
  frameRef,
  visible,
  safeDirectLinkUrl,
  bannerHtml,
  pointerLocked = false,
}) => {
  const { t } = useWinterversePreferences();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [bannerFallbackActive, setBannerFallbackActive] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const trimmedBannerHtml = bannerHtml.trim();

  useEffect(() => {
    setBannerFallbackActive(false);
  }, [trimmedBannerHtml]);

  useEffect(() => {
    if (!trimmedBannerHtml || !visible) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: string } | null;
      if (data && data.type === 'xchami-ad-fallback') {
        setBannerFallbackActive(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [trimmedBannerHtml, visible]);

  const srcDoc = useMemo(
    () => (trimmedBannerHtml ? buildSandboxedAdSrcDoc(trimmedBannerHtml, 68) : ''),
    [trimmedBannerHtml],
  );

  if (!visible) return null;

  const showSandboxedBanner = Boolean(trimmedBannerHtml && !bannerFallbackActive);

  return (
    <aside
      ref={frameRef}
      id="park-sky-ad-frame"
      aria-label="3D Park Sky Sponsored Ad Frame"
      className={`absolute left-0 top-0 z-[15] w-[198px] sm:w-[244px] will-change-transform transition-opacity duration-200 select-none ${
        pointerLocked ? 'pointer-events-none opacity-80' : 'pointer-events-auto touch-manipulation'
      }`}
    >
      <div className="rf-glass-panel rounded-[20px] border border-[#7dd3fc]/32 bg-[#060b18]/72 p-2 sm:p-2.5 shadow-[0_12px_32px_rgba(3,6,16,0.58)] backdrop-blur-md">
        {/* Compact Sponsored Header */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate font-mono-num text-[9.5px] uppercase tracking-[0.12em] text-[#7dd3fc]">
            {t('skyAdKicker')}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sky ad window' : 'Minimize sky ad window'}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#cbd5e1] hover:bg-white/[0.14] hover:text-white transition-colors"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="mt-1.5 space-y-1.5">
            {showSandboxedBanner ? (
              <div className="rf-gel-well h-[68px] sm:h-[76px] w-full overflow-hidden rounded-[14px] border border-white/10 bg-[#040814]/60 flex items-center justify-center">
                <iframe
                  ref={iframeRef}
                  title="3D Park Sky Sponsored Banner"
                  sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="no-referrer"
                  srcDoc={srcDoc}
                  className="h-full w-full border-0 bg-transparent"
                />
              </div>
            ) : (
              <div className="rf-gel-well rounded-[14px] border border-white/10 px-2.5 py-2 space-y-1">
                <p className="text-[11px] font-semibold text-[#f8fafc] truncate">
                  {t('skyAdFallbackTitle')}
                </p>
                <p className="text-[10px] leading-snug text-[#cbd5e1] line-clamp-2">
                  {bannerFallbackActive ? t('homeAdBlockedFallback') : t('skyAdFallbackDesc')}
                </p>
              </div>
            )}

            {safeDirectLinkUrl ? (
              <a
                href={safeDirectLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rf-control-btn inline-flex min-h-[32px] w-full items-center justify-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-3 py-1 text-[10.5px] font-semibold text-[#e0f2fe] hover:bg-[#7dd3fc]/24 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="h-3 w-3 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                <span className="truncate">{t('skyAdCta')}</span>
              </a>
            ) : (
              !showSandboxedBanner && (
                <p className="text-center font-mono-num text-[9.5px] text-[#94a3b8]">
                  {t('skyAdStandby')}
                </p>
              )
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
