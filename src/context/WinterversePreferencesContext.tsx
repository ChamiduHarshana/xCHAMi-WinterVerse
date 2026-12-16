import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translateUi, type AppLanguage, type UiTranslationKey } from '../park/i18n';

export type AccentPresetId = 'cyan' | 'emerald' | 'violet' | 'gold';

export type GelGlassThemeId = 'zen' | 'emerald' | 'aurora' | 'candy';

export interface AccentPresetOption {
  id: AccentPresetId;
  label: string;
  labelSi: string;
  color: string;
  soft: string;
  glow: string;
  borderStrong: string;
}

export interface GelGlassThemeOption {
  id: GelGlassThemeId;
  label: string;
  labelSi: string;
  moodNote: string;
  moodNoteSi: string;
  swatchTop: string;
  swatchBot: string;
  accentId: AccentPresetId;
  accentColor: string;
  accentSoft: string;
  accentGlow: string;
  borderStrong: string;
  glassTop: string;
  glassMid: string;
  glassBot: string;
  glassTint: string;
  glassAmbient: string;
  wellTop: string;
  wellBot: string;
  orbTop: string;
  orbBot: string;
  specularTint: string;
  bottomRim: string;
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

export const GEL_GLASS_THEMES: GelGlassThemeOption[] = [
  {
    id: 'aurora',
    label: 'Midnight Aurora',
    labelSi: 'මැදියම් අවුරෝරා',
    moodNote: 'Deep sapphire frost & crystal starlight glass',
    moodNoteSi: 'ගැඹුරු නිල් තාරකා වීදුරු',
    swatchTop: '#162d5c',
    swatchBot: '#67e8f9',
    accentId: 'cyan',
    accentColor: '#67e8f9',
    accentSoft: '#bae6fd',
    accentGlow: 'rgba(103, 232, 249, 0.36)',
    borderStrong: 'rgba(125, 211, 252, 0.56)',
    glassTop: 'rgba(16, 28, 58, 0.64)',
    glassMid: 'rgba(8, 14, 32, 0.76)',
    glassBot: 'rgba(4, 8, 20, 0.84)',
    glassTint: 'rgba(186, 230, 253, 0.06)',
    glassAmbient: 'rgba(6, 18, 46, 0.34)',
    wellTop: 'rgba(3, 7, 18, 0.64)',
    wellBot: 'rgba(9, 17, 38, 0.48)',
    orbTop: 'rgba(22, 38, 76, 0.72)',
    orbBot: 'rgba(7, 13, 30, 0.84)',
    specularTint: 'rgba(103, 232, 249, 0.12)',
    bottomRim: 'rgba(125, 211, 252, 0.16)',
  },
  {
    id: 'zen',
    label: 'Rainy Japanese Zen',
    labelSi: 'වැසි ජපන් සෙන්',
    moodNote: 'Slate mist & tranquil celadon glass glow',
    moodNoteSi: 'සන්සුන් වැසි පිනි වීදුරු',
    swatchTop: '#1d2d3a',
    swatchBot: '#5eead4',
    accentId: 'cyan',
    accentColor: '#5eead4',
    accentSoft: '#ccfbf1',
    accentGlow: 'rgba(94, 234, 212, 0.34)',
    borderStrong: 'rgba(94, 234, 212, 0.52)',
    glassTop: 'rgba(20, 32, 42, 0.68)',
    glassMid: 'rgba(11, 19, 27, 0.78)',
    glassBot: 'rgba(6, 11, 18, 0.86)',
    glassTint: 'rgba(94, 234, 212, 0.065)',
    glassAmbient: 'rgba(13, 38, 40, 0.36)',
    wellTop: 'rgba(5, 11, 16, 0.66)',
    wellBot: 'rgba(13, 24, 32, 0.50)',
    orbTop: 'rgba(26, 44, 56, 0.74)',
    orbBot: 'rgba(9, 16, 24, 0.84)',
    specularTint: 'rgba(94, 234, 212, 0.13)',
    bottomRim: 'rgba(153, 246, 228, 0.16)',
  },
  {
    id: 'emerald',
    label: 'Emerald Forest',
    labelSi: 'පයින් වනාන්තර',
    moodNote: 'Lush alpine evergreen & golden pine shimmer',
    moodNoteSi: 'හරිත පයින් වනාන්තර වීදුරු',
    swatchTop: '#0d3629',
    swatchBot: '#34d399',
    accentId: 'emerald',
    accentColor: '#34d399',
    accentSoft: '#a7f3d0',
    accentGlow: 'rgba(52, 211, 153, 0.36)',
    borderStrong: 'rgba(52, 211, 153, 0.56)',
    glassTop: 'rgba(10, 38, 30, 0.66)',
    glassMid: 'rgba(5, 21, 18, 0.78)',
    glassBot: 'rgba(3, 12, 11, 0.86)',
    glassTint: 'rgba(52, 211, 153, 0.075)',
    glassAmbient: 'rgba(6, 42, 28, 0.36)',
    wellTop: 'rgba(2, 11, 9, 0.66)',
    wellBot: 'rgba(8, 28, 22, 0.50)',
    orbTop: 'rgba(14, 50, 38, 0.74)',
    orbBot: 'rgba(5, 20, 16, 0.84)',
    specularTint: 'rgba(52, 211, 153, 0.14)',
    bottomRim: 'rgba(110, 231, 183, 0.18)',
  },
  {
    id: 'candy',
    label: 'Candy Frost',
    labelSi: 'කැන්ඩි හිම තුහින',
    moodNote: 'Winter berry dusk & frosted sugar-rose gel',
    moodNoteSi: 'රෝස-අයිස් හිම තුහින වීදුරු',
    swatchTop: '#351b47',
    swatchBot: '#f9a8d4',
    accentId: 'violet',
    accentColor: '#f472b6',
    accentSoft: '#fbcfe8',
    accentGlow: 'rgba(244, 114, 182, 0.36)',
    borderStrong: 'rgba(249, 168, 212, 0.56)',
    glassTop: 'rgba(40, 20, 56, 0.66)',
    glassMid: 'rgba(20, 11, 34, 0.78)',
    glassBot: 'rgba(10, 6, 20, 0.86)',
    glassTint: 'rgba(244, 114, 182, 0.075)',
    glassAmbient: 'rgba(52, 16, 58, 0.36)',
    wellTop: 'rgba(11, 5, 20, 0.66)',
    wellBot: 'rgba(28, 14, 42, 0.50)',
    orbTop: 'rgba(54, 26, 74, 0.74)',
    orbBot: 'rgba(18, 9, 30, 0.84)',
    specularTint: 'rgba(249, 168, 212, 0.14)',
    bottomRim: 'rgba(251, 207, 232, 0.18)',
  },
];

const LANG_STORAGE_KEY = 'xchami_winterverse_lang_v1';
const ACCENT_STORAGE_KEY = 'xchami_winterverse_accent_v1';
const GLASS_THEME_STORAGE_KEY = 'xchami_winterverse_glass_theme_v1';
const TELEMETRY_PILL_STORAGE_KEY = 'xchami_winterverse_telemetry_pill_v1';

function readStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'si' ? 'si' : 'en';
  } catch {
    return 'en';
  }
}

function readStoredAccent(): AccentPresetId | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    if (raw === 'emerald' || raw === 'violet' || raw === 'gold' || raw === 'cyan') {
      return raw;
    }
  } catch {
    // ignore
  }
  return null;
}

function readStoredGlassTheme(): GelGlassThemeId {
  if (typeof window === 'undefined') return 'aurora';
  try {
    const raw = window.localStorage.getItem(GLASS_THEME_STORAGE_KEY);
    if (raw === 'zen' || raw === 'emerald' || raw === 'aurora' || raw === 'candy') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'aurora';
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

  glassThemeId: GelGlassThemeId;
  activeGlassTheme: GelGlassThemeOption;
  setGlassThemeId: (id: GelGlassThemeId) => void;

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
  const [glassThemeId, setGlassThemeIdState] = useState<GelGlassThemeId>(readStoredGlassTheme);
  const [customAccentOverride, setCustomAccentOverride] = useState<AccentPresetId | null>(
    readStoredAccent,
  );
  const [showTelemetryPill, setShowTelemetryPillState] = useState<boolean>(readStoredTelemetryPill);
  const [quietMode, setQuietMode] = useState(false);
  const [retroWireframe, setRetroWireframe] = useState(false);

  const activeGlassTheme =
    GEL_GLASS_THEMES.find((item) => item.id === glassThemeId) || GEL_GLASS_THEMES[0];

  const accentId: AccentPresetId = customAccentOverride || activeGlassTheme.accentId;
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
    rootStyle.setProperty('--rf-glass-top', activeGlassTheme.glassTop);
    rootStyle.setProperty('--rf-glass-mid', activeGlassTheme.glassMid);
    rootStyle.setProperty('--rf-glass-bot', activeGlassTheme.glassBot);
    rootStyle.setProperty('--rf-glass-tint', activeGlassTheme.glassTint);
    rootStyle.setProperty('--rf-glass-ambient', activeGlassTheme.glassAmbient);
    rootStyle.setProperty('--rf-well-top', activeGlassTheme.wellTop);
    rootStyle.setProperty('--rf-well-bot', activeGlassTheme.wellBot);
    rootStyle.setProperty('--rf-orb-top', activeGlassTheme.orbTop);
    rootStyle.setProperty('--rf-orb-bot', activeGlassTheme.orbBot);
    rootStyle.setProperty('--rf-specular-tint', activeGlassTheme.specularTint);
    rootStyle.setProperty('--rf-bottom-rim', activeGlassTheme.bottomRim);

    const accentSource = customAccentOverride ? activeAccent : {
      color: activeGlassTheme.accentColor,
      soft: activeGlassTheme.accentSoft,
      glow: activeGlassTheme.accentGlow,
      borderStrong: activeGlassTheme.borderStrong,
    };

    rootStyle.setProperty('--rf-accent', accentSource.color);
    rootStyle.setProperty('--rf-accent-soft', accentSource.soft);
    rootStyle.setProperty('--rf-accent-glow', accentSource.glow);
    rootStyle.setProperty('--border-glass-strong', accentSource.borderStrong);
    rootStyle.setProperty('--ice-blue', accentSource.color);

    try {
      window.localStorage.setItem(GLASS_THEME_STORAGE_KEY, glassThemeId);
      if (customAccentOverride) {
        window.localStorage.setItem(ACCENT_STORAGE_KEY, customAccentOverride);
      } else {
        window.localStorage.removeItem(ACCENT_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [glassThemeId, activeGlassTheme, customAccentOverride, activeAccent]);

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
    setCustomAccentOverride(id);
  }, []);

  const setGlassThemeId = useCallback((id: GelGlassThemeId) => {
    setGlassThemeIdState(id);
    setCustomAccentOverride(null);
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
        glassThemeId,
        activeGlassTheme,
        setGlassThemeId,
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
      glassThemeId: 'aurora',
      activeGlassTheme: GEL_GLASS_THEMES[0],
      setGlassThemeId: () => {},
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
