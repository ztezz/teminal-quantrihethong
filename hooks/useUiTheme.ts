"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type UiThemePreference = "light" | "dark" | "system";
export type ResolvedUiTheme = "light" | "dark";

const STORAGE_KEY = "nodeshell-ui-theme";
const CHANGE_EVENT = "nodeshell-ui-theme-change";
const LIGHT_MEDIA_QUERY = "(prefers-color-scheme: light)";
const LIGHT_THEME_COLOR = "#d2dce9";
const DARK_THEME_COLOR = "#0a0f1c";

function parsePreference(raw: string | null): UiThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "dark";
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

function resolveTheme(preference: UiThemePreference, systemTheme: ResolvedUiTheme): ResolvedUiTheme {
  return preference === "system" ? systemTheme : preference;
}

function applyThemeToDocument(resolved: ResolvedUiTheme): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.dataset.uiTheme = resolved;
  root.style.colorScheme = resolved;

  const themeColor = resolved === "light" ? LIGHT_THEME_COLOR : DARK_THEME_COLOR;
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

export function useUiTheme(): {
  preference: UiThemePreference;
  resolvedTheme: ResolvedUiTheme;
  setPreference: (next: UiThemePreference) => void;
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

  const resolvedTheme = resolveTheme(preference, systemTheme);

  useEffect(() => {
    applyThemeToDocument(resolvedTheme);
  }, [resolvedTheme]);

  const setPreference = useCallback((next: UiThemePreference) => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or private-mode errors
    }
    applyThemeToDocument(resolveTheme(next, getSystemTheme()));
    window.dispatchEvent(
      new CustomEvent(CHANGE_EVENT, { detail: { preference: next } })
    );
  }, []);

  const toggleTheme = useCallback(() => {
    const next: UiThemePreference = resolvedTheme === "dark" ? "light" : "dark";
    setPreference(next);
  }, [resolvedTheme, setPreference]);

  return {
    preference,
    resolvedTheme,
    setPreference,
    toggleTheme,
  };
}
