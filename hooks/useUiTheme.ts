"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type UiThemePreference = "light" | "dark" | "system";
export type ResolvedUiTheme = "light" | "dark";

export type LightBackdropPresetId =
  | "pastel-aurora"
  | "soft-daylight"
  | "matcha-breeze"
  | "sakura-twilight"
  | "golden-sand"
  | "ocean-pearl";

export interface LightBackdropPreset {
  id: LightBackdropPresetId;
  name: string;
  subtitle: string;
  themeColor: string;
  previewGradient: string;
  swatches: readonly [string, string, string];
}

export const DEFAULT_LIGHT_BACKDROP: LightBackdropPresetId = "pastel-aurora";

export const LIGHT_BACKDROP_PRESETS: readonly LightBackdropPreset[] = [
  {
    id: "pastel-aurora",
    name: "Sương Màu Nước",
    subtitle: "Vàng kem · Hồng đào · Bạc hà dịu",
    themeColor: "#e2dad3",
    previewGradient:
      "radial-gradient(ellipse 76% 68% at 14% 12%, rgba(246, 227, 166, 0.9), transparent 68%), radial-gradient(ellipse 72% 72% at 92% 18%, rgba(102, 196, 190, 0.85), transparent 68%), radial-gradient(ellipse 76% 70% at 12% 92%, rgba(214, 128, 174, 0.8), transparent 68%), linear-gradient(128deg, #ece0be 0%, #eac3b0 36%, #e8dfd0 70%, #b5d9d2 100%)",
    swatches: ["#f2df9e", "#e49cb5", "#86ccc4"],
  },
  {
    id: "soft-daylight",
    name: "Sương Mai Xanh",
    subtitle: "Thiên thanh · Ngọc lam · Tím sương",
    themeColor: "#d3dde9",
    previewGradient:
      "radial-gradient(ellipse 74% 68% at 14% 14%, rgba(132, 184, 242, 0.82), transparent 68%), radial-gradient(ellipse 72% 70% at 90% 18%, rgba(110, 206, 196, 0.78), transparent 68%), radial-gradient(ellipse 76% 68% at 14% 92%, rgba(164, 152, 230, 0.72), transparent 68%), linear-gradient(130deg, #cdddf0 0%, #d8e0ef 48%, #c6e2e4 100%)",
    swatches: ["#8ab9ed", "#a99ce4", "#72cac2"],
  },
  {
    id: "matcha-breeze",
    name: "Trà Xanh Bạc Hà",
    subtitle: "Xanh trà · Ngọc bích · Kem yến mạch",
    themeColor: "#d7e2db",
    previewGradient:
      "radial-gradient(ellipse 76% 68% at 14% 12%, rgba(226, 232, 184, 0.88), transparent 68%), radial-gradient(ellipse 72% 70% at 92% 18%, rgba(114, 194, 170, 0.82), transparent 68%), radial-gradient(ellipse 74% 70% at 16% 92%, rgba(154, 208, 168, 0.76), transparent 68%), linear-gradient(128deg, #e1e6cb 0%, #d8e5d8 52%, #bddcd2 100%)",
    swatches: ["#dbe2b0", "#95cea4", "#76bfa9"],
  },
  {
    id: "sakura-twilight",
    name: "Hoa Anh Đào",
    subtitle: "Hồng phấn · Oải hương · Xanh mây",
    themeColor: "#e0d9e4",
    previewGradient:
      "radial-gradient(ellipse 76% 68% at 16% 12%, rgba(242, 184, 204, 0.86), transparent 68%), radial-gradient(ellipse 74% 70% at 90% 18%, rgba(154, 184, 232, 0.8), transparent 68%), radial-gradient(ellipse 76% 70% at 14% 92%, rgba(186, 152, 224, 0.78), transparent 68%), linear-gradient(128deg, #eed5e0 0%, #e1d6ea 50%, #cedaef 100%)",
    swatches: ["#efb2c8", "#ba98e0", "#9ab8e8"],
  },
  {
    id: "golden-sand",
    name: "Nắng Chiều Ấm",
    subtitle: "Hổ phách dịu · Cát ấm · Đào nhạt",
    themeColor: "#e4d9cd",
    previewGradient:
      "radial-gradient(ellipse 76% 68% at 14% 14%, rgba(244, 214, 154, 0.88), transparent 68%), radial-gradient(ellipse 74% 70% at 90% 20%, rgba(232, 172, 146, 0.8), transparent 68%), radial-gradient(ellipse 76% 68% at 14% 92%, rgba(226, 156, 158, 0.74), transparent 68%), linear-gradient(128deg, #efe0c2 0%, #ead2c0 52%, #e1d5c8 100%)",
    swatches: ["#f0d092", "#e6ab90", "#de9da0"],
  },
  {
    id: "ocean-pearl",
    name: "Ngọc Biển Dịu",
    subtitle: "Xanh ngọc · Biển nhạt · Bạc sương",
    themeColor: "#d3e0e3",
    previewGradient:
      "radial-gradient(ellipse 76% 68% at 16% 14%, rgba(164, 218, 228, 0.86), transparent 68%), radial-gradient(ellipse 74% 70% at 92% 18%, rgba(102, 192, 198, 0.84), transparent 68%), radial-gradient(ellipse 74% 68% at 14% 92%, rgba(138, 178, 224, 0.76), transparent 68%), linear-gradient(128deg, #d6e7ec 0%, #d4e3e8 50%, #c0dfe1 100%)",
    swatches: ["#9ed6e0", "#68bfc5", "#8ab2e0"],
  },
];

const LIGHT_BACKDROP_MAP: Record<LightBackdropPresetId, LightBackdropPreset> =
  Object.fromEntries(
    LIGHT_BACKDROP_PRESETS.map((preset) => [preset.id, preset])
  ) as Record<LightBackdropPresetId, LightBackdropPreset>;

const STORAGE_KEY = "nodeshell-ui-theme";
const CHANGE_EVENT = "nodeshell-ui-theme-change";
const BACKDROP_STORAGE_KEY = "nodeshell-ui-light-backdrop";
const BACKDROP_CHANGE_EVENT = "nodeshell-ui-light-backdrop-change";
const LIGHT_MEDIA_QUERY = "(prefers-color-scheme: light)";
const DARK_THEME_COLOR = "#0a0f1c";

function parsePreference(raw: string | null): UiThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "dark";
}

export function parseLightBackdrop(raw: string | null): LightBackdropPresetId {
  if (raw && raw in LIGHT_BACKDROP_MAP) {
    return raw as LightBackdropPresetId;
  }
  return DEFAULT_LIGHT_BACKDROP;
}

function getSystemTheme(): ResolvedUiTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "dark";
  }
  return window.matchMedia(LIGHT_MEDIA_QUERY).matches ? "light" : "dark";
}

function readStoredPreference(): UiThemePreference {
  if (typeof window === "undefined") {
    return "dark";
  }
  try {
    return parsePreference(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "dark";
  }
}

function readStoredLightBackdrop(): LightBackdropPresetId {
  if (typeof window === "undefined") {
    return DEFAULT_LIGHT_BACKDROP;
  }
  try {
    return parseLightBackdrop(window.localStorage.getItem(BACKDROP_STORAGE_KEY));
  } catch {
    return DEFAULT_LIGHT_BACKDROP;
  }
}

function resolveTheme(preference: UiThemePreference, systemTheme: ResolvedUiTheme): ResolvedUiTheme {
  return preference === "system" ? systemTheme : preference;
}

function applyThemeToDocument(
  resolved: ResolvedUiTheme,
  lightBackdrop: LightBackdropPresetId
): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.dataset.uiTheme = resolved;
  root.dataset.lightBackdrop = lightBackdrop;
  root.style.colorScheme = resolved;

  const themeColor =
    resolved === "light"
      ? LIGHT_BACKDROP_MAP[lightBackdrop].themeColor
      : DARK_THEME_COLOR;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", themeColor);
  }
}

function subscribePreference(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback();
    }
  };
  const onCustom = () => {
    callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onCustom);
  };
}

function subscribeLightBackdrop(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === BACKDROP_STORAGE_KEY) {
      callback();
    }
  };
  const onCustom = () => {
    callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(BACKDROP_CHANGE_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(BACKDROP_CHANGE_EVENT, onCustom);
  };
}

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(LIGHT_MEDIA_QUERY);
  const onChange = () => callback();
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }
  media.addListener(onChange);
  return () => media.removeListener(onChange);
}

const getServerPreferenceSnapshot = (): UiThemePreference => "dark";
const getServerSystemSnapshot = (): ResolvedUiTheme => "dark";
const getServerBackdropSnapshot = (): LightBackdropPresetId => DEFAULT_LIGHT_BACKDROP;

export function useUiTheme(): {
  preference: UiThemePreference;
  resolvedTheme: ResolvedUiTheme;
  lightBackdrop: LightBackdropPresetId;
  setPreference: (next: UiThemePreference) => void;
  setLightBackdrop: (next: LightBackdropPresetId) => void;
  toggleTheme: () => void;
} {
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredPreference,
    getServerPreferenceSnapshot
  );
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemTheme,
    getServerSystemSnapshot
  );
  const lightBackdrop = useSyncExternalStore(
    subscribeLightBackdrop,
    readStoredLightBackdrop,
    getServerBackdropSnapshot
  );

  const resolvedTheme = resolveTheme(preference, systemTheme);

  useEffect(() => {
    applyThemeToDocument(resolvedTheme, lightBackdrop);
  }, [resolvedTheme, lightBackdrop]);

  const setPreference = useCallback(
    (next: UiThemePreference) => {
      if (typeof window === "undefined") {
        return;
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage quota or private-mode errors
      }
      applyThemeToDocument(resolveTheme(next, getSystemTheme()), readStoredLightBackdrop());
      window.dispatchEvent(
        new CustomEvent(CHANGE_EVENT, { detail: { preference: next } })
      );
    },
    []
  );

  const setLightBackdrop = useCallback(
    (next: LightBackdropPresetId) => {
      if (typeof window === "undefined") {
        return;
      }
      const normalized = parseLightBackdrop(next);
      try {
        window.localStorage.setItem(BACKDROP_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage quota or private-mode errors
      }
      applyThemeToDocument(resolveTheme(readStoredPreference(), getSystemTheme()), normalized);
      window.dispatchEvent(
        new CustomEvent(BACKDROP_CHANGE_EVENT, { detail: { lightBackdrop: normalized } })
      );
    },
    []
  );

  const toggleTheme = useCallback(() => {
    const next: UiThemePreference = resolvedTheme === "dark" ? "light" : "dark";
    setPreference(next);
  }, [resolvedTheme, setPreference]);

  return {
    preference,
    resolvedTheme,
    lightBackdrop,
    setPreference,
    setLightBackdrop,
    toggleTheme,
  };
}
