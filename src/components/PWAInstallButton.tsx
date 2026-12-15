import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../park/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'menu';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'pill',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`rf-control-btn flex min-h-[42px] items-center justify-between rounded-[14px] px-3 py-2 text-xs text-[#e0f2fe] w-full ${className}`}
        >
          <span className="inline-flex items-center gap-2">
            <Smartphone className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
            <span>{isIOS ? 'Add to Home Screen' : 'Install App (Full-Screen)'}</span>
          </span>
          <Download className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title={isIOS ? 'Add Christmas Park VR to iPhone/iPad Home Screen' : 'Install Christmas Park VR App'}
          className={`rf-control-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0 ${className}`}
        >
          <Download className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
          <span className="truncate">{isIOS ? 'Add App' : 'Install App'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Christmas Park VR to Home Screen"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/75 p-4 backdrop-blur-md"
        >
          <div className="rf-glass-panel rf-modal-enter w-full max-w-sm rounded-[24px] border border-white/15 p-5 text-[#f8fafc] shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7dd3fc]/15 text-[#7dd3fc]">
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f8fafc]">
                    Install on iPhone / iPad
                  </h3>
                  <p className="text-[11px] text-[#94a3b8]">Play full-screen from your Home Screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-[#cbd5e1]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-xs text-[#cbd5e1]">
              <li className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5">
                <Share className="h-4 w-4 shrink-0 text-[#7dd3fc]" aria-hidden="true" />
                <span>
                  1. Tap the <strong className="text-[#f8fafc]">Share</strong> icon in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5">
                <Download className="h-4 w-4 shrink-0 text-[#fbbf24]" aria-hidden="true" />
                <span>
                  2. Scroll down and tap <strong className="text-[#f8fafc]">Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-full bg-white/10 py-2.5 text-xs font-semibold text-[#f8fafc] hover:bg-white/15 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
