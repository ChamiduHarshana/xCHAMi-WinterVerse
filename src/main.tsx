import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ParkErrorBoundary } from './components/ParkErrorBoundary';
import { WinterversePreferencesProvider } from './context/WinterversePreferencesContext';
import './index.css';

interface BootGuardWindow extends Window {
  __RF_APP_MOUNTED__?: boolean;
  __RF_SHOW_BOOT_FALLBACK__?: (summary: string, detail?: string) => void;
}

function getOrCreateRootElement(): HTMLElement {
  let rootEl = document.getElementById('root');
  if (!rootEl) {
    rootEl = document.createElement('div');
    rootEl.id = 'root';
    document.body.appendChild(rootEl);
  }
  return rootEl;
}

function mountApplication() {
  const win = window as BootGuardWindow;
  const rootEl = getOrCreateRootElement();

  try {
    const root = createRoot(rootEl);
    root.render(
      <ParkErrorBoundary
        fallbackTitle="Christmas Park VR Recovered Safely"
        onRecover={() => {
          window.location.reload();
        }}
      >
        <WinterversePreferencesProvider>
          <App />
        </WinterversePreferencesProvider>
      </ParkErrorBoundary>,
    );
    win.__RF_APP_MOUNTED__ = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err || 'Unknown mount error');
    if (win.__RF_SHOW_BOOT_FALLBACK__) {
      win.__RF_APP_MOUNTED__ = false;
      win.__RF_SHOW_BOOT_FALLBACK__('Unable to Mount Christmas Park VR', message);
    } else {
      rootEl.innerHTML =
        '<div role="alert" style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050a18;color:#f8fafc;padding:24px;text-align:center;font-family:system-ui,sans-serif;"><div><h1 style="margin:0 0 8px;font-size:20px;">Christmas Park VR Needs a Reload</h1><p style="margin:0 0 16px;font-size:13px;color:#cbd5e1;">' +
        message.replace(/</g, '&lt;') +
        '</p><button onclick="window.location.reload()" style="cursor:pointer;border:none;border-radius:999px;padding:10px 20px;font-weight:600;background:#fbbf24;color:#050814;">Reload Page</button></div></div>';
    }
  }
}

if (typeof window !== 'undefined') {
  const win = window as BootGuardWindow;

  window.addEventListener('error', (event) => {
    const msg = event?.message || '';
    if (/ResizeObserver/i.test(msg)) return;
    const rootEl = document.getElementById('root');
    if (!rootEl || rootEl.childElementCount === 0) {
      win.__RF_APP_MOUNTED__ = false;
      win.__RF_SHOW_BOOT_FALLBACK__?.(
        'Recovered From Runtime Error',
        msg || 'Unexpected error prevented the interface from displaying.',
      );
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const msg = reason instanceof Error ? reason.message : String(reason || '');
    if (/AbortError|NotAllowedError/i.test(msg)) return;
    const rootEl = document.getElementById('root');
    if (!rootEl || rootEl.childElementCount === 0) {
      win.__RF_APP_MOUNTED__ = false;
      win.__RF_SHOW_BOOT_FALLBACK__?.(
        'Recovered From Async Error',
        msg || 'Unexpected async error prevented the interface from displaying.',
      );
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountApplication, { once: true });
  } else {
    mountApplication();
  }

  if ('serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
          // Ignore service worker registration errors in restricted previews
        });
      });
    } else {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => {
            reg.unregister().catch(() => {});
          });
        })
        .catch(() => {});
    }
  }
}
