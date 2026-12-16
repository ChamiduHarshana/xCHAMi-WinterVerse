import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translateUi, type AppLanguage, type UiTranslationKey } from '../park/i18n';

export type AccentPresetId = 'cyan' | 'emerald' | 'violet' | 'gold';

export interface AccentPresetOption {
  id: AccentPresetId;
  label: string;
  labelSi: string;
  color: string;
  soft: string;
  glow: string;
  borderStrong: string;
}

export const ACCENT_COLOR_PRESETS: AccentPresetOption[] = [
  {
    id: 'cyan',
    label: 'Ice Cyan',
    labelSi: 'අයිස් නිල්',
    color: '#67e8f9',
    soft: '#bae6fd',
    glow: 'rgba(103, 232, 249, 0.36)',
    borderStrong: 'rgba(125, 211, 252, 0.56)',
  },
  {
    id: 'emerald',
    label: 'Aurora Emerald',
    labelSi: 'අවුරෝරා කොළ',
    color: '#34d399',
    soft: '#a7f3d0',
    glow: 'rgba(52, 211, 153, 0.36)',
    borderStrong: 'rgba(52, 211, 153, 0.56)',
  },
  {
    id: 'violet',
    label: 'Velvet Violet',
    labelSi: 'දම් පැහැය',
    color: '#c4b5fd',
    soft: '#ede9fe',
    glow: 'rgba(196, 181, 253, 0.38)',
    borderStrong: 'rgba(196, 181, 253, 0.58)',
  },
  {
    id: 'gold',
    label: 'Warm Gold',
    labelSi: 'රන්වන් පැහැය',
    color: '#ffd166',
    soft: '#fef08a',
    glow: 'rgba(255, 209, 102, 0.40)',
    borderStrong: 'rgba(251, 191, 36, 0.60)',
  },
];

const LANG_STORAGE_KEY = 'xchami_winterverse_lang_v1';
const ACCENT_STORAGE_KEY = 'xchami_winterverse_accent_v1';
const TELEMETRY_PILL_STORAGE_KEY = 'xchami_winterverse_telemetry_pill_v1';

function readStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'si' ? 'si' : 'en';
  } catch {
    return 'en';
  }
}

function readStoredAccent(): AccentPresetId {
  if (typeof window === 'undefined') return 'cyan';
  try {
    const raw = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    if (raw === 'emerald' || raw === 'violet' || raw === 'gold' || raw === 'cyan') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'cyan';
}

function readStoredTelemetryPill(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TELEMETRY_PILL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

interface WinterversePreferencesValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: UiTranslationKey) => string;

  accentId: AccentPresetId;
  activeAccent: AccentPresetOption;
  setAccentId: (id: AccentPresetId) => void;

  showTelemetryPill: boolean;
  setShowTelemetryPill: (show: boolean) => void;
  toggleTelemetryPill: () => void;

  quietMode: boolean;
  setQuietMode: (quiet: boolean) => void;
  toggleQuietMode: () => void;

  retroWireframe: boolean;
  setRetroWireframe: (active: boolean) => void;
  toggleRetroWireframe: () => void;
}

const WinterversePreferencesContext = createContext<WinterversePreferencesValue | null>(null);

export const WinterversePreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<AppLanguage>(readStoredLanguage);
  const [accentId, setAccentIdState] = useState<AccentPresetId>(readStoredAccent);
  const [showTelemetryPill, setShowTelemetryPillState] = useState<boolean>(readStoredTelemetryPill);
  const [quietMode, setQuietMode] = useState(false);
  const [retroWireframe, setRetroWireframe] = useState(false);

  const activeAccent =
    ACCENT_COLOR_PRESETS.find((item) => item.id === accentId) || ACCENT_COLOR_PRESETS[0];

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--rf-accent', activeAccent.color);
    rootStyle.setProperty('--rf-accent-soft', activeAccent.soft);
    rootStyle.setProperty('--rf-accent-glow', activeAccent.glow);
    rootStyle.setProperty('--border-glass-strong', activeAccent.borderStrong);
    rootStyle.setProperty('--ice-blue', activeAccent.color);
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accentId);
    } catch {
      // ignore
    }
  }, [accentId, activeAccent]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TELEMETRY_PILL_STORAGE_KEY, showTelemetryPill ? '1' : '0');
    } catch {
      // ignore
    }
  }, [showTelemetryPill]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (quietMode) {
      document.documentElement.setAttribute('data-quiet-mode', 'true');
    } else {
      document.documentElement.removeAttribute('data-quiet-mode');
    }
  }, [quietMode]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'si' : 'en'));
  }, []);

  const t = useCallback(
    (key: UiTranslationKey) => translateUi(language, key),
    [language],
  );

  const setAccentId = useCallback((id: AccentPresetId) => {
    setAccentIdState(id);
  }, []);

  const setShowTelemetryPill = useCallback((show: boolean) => {
    setShowTelemetryPillState(show);
  }, []);

  const toggleTelemetryPill = useCallback(() => {
    setShowTelemetryPillState((prev) => !prev);
  }, []);

  const toggleQuietMode = useCallback(() => {
    setQuietMode((prev) => !prev);
  }, []);

  const toggleRetroWireframe = useCallback(() => {
    setRetroWireframe((prev) => !prev);
  }, []);

  return (
    <WinterversePreferencesContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        accentId,
        activeAccent,
        setAccentId,
        showTelemetryPill,
        setShowTelemetryPill,
        toggleTelemetryPill,
        quietMode,
        setQuietMode,
        toggleQuietMode,
        retroWireframe,
        setRetroWireframe,
        toggleRetroWireframe,
      }}
    >
      {children}
    </WinterversePreferencesContext.Provider>
  );
};

export function useWinterversePreferences(): WinterversePreferencesValue {
  const ctx = useContext(WinterversePreferencesContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      toggleLanguage: () => {},
      t: (key) => translateUi('en', key),
      accentId: 'cyan',
      activeAccent: ACCENT_COLOR_PRESETS[0],
      setAccentId: () => {},
      showTelemetryPill: false,
      setShowTelemetryPill: () => {},
      toggleTelemetryPill: () => {},
      quietMode: false,
      setQuietMode: () => {},
      toggleQuietMode: () => {},
      retroWireframe: false,
      setRetroWireframe: () => {},
      toggleRetroWireframe: () => {},
    };
  }
  return ctx;
}
