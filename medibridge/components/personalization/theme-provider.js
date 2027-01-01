"use client";

import { createContext, Suspense, useContext, useLayoutEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_PREFERENCES, LEGACY_THEME_KEYS, normalizePreferences, resolveTheme, THEME_STORAGE_KEY } from "./theme";

const ThemeContext = createContext(null);
const CHANGE_EVENT = "medibridge-theme-change";
const SERVER_SNAPSHOT = JSON.stringify(DEFAULT_PREFERENCES);
let memoryFallback;

function getSnapshot() {
  if (memoryFallback !== undefined) return memoryFallback;
  try {
    for (const key of [THEME_STORAGE_KEY, ...LEGACY_THEME_KEYS]) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      try {
        const value = JSON.parse(raw);
        if (value && typeof value === "object" && !Array.isArray(value)) return raw;
      } catch { /* Ignore damaged preferences and try the next saved palette. */ }
    }
  } catch { /* Storage can be disabled; the in-memory theme still works. */ }
  return SERVER_SNAPSHOT;
}

function subscribe(listener) {
  const onStorage = (event) => {
    if (event.key !== null && ![THEME_STORAGE_KEY, ...LEGACY_THEME_KEYS].includes(event.key)) return;
    memoryFallback = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

function subscribeSystem(listener) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function updatePreferences(next) {
  const raw = JSON.stringify(normalizePreferences(next));
  let persisted = true;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, raw);
    memoryFallback = undefined;
  } catch {
    memoryFallback = raw;
    persisted = false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return persisted;
}

function ThemeStyles({ preferences, theme }) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";
  const tokenSnapshot = JSON.stringify(theme.tokens);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = !isLandingPage && theme.isDark ? "dark" : "light";
    root.style.colorScheme = !isLandingPage && theme.isDark ? "dark" : "light";
    for (const [name, value] of Object.entries(JSON.parse(tokenSnapshot))) {
      // Let the landing page use the original palette from globals.css.
      // Keep saved preferences intact so workspaces restore them on navigation.
      if (isLandingPage) root.style.removeProperty(`--color-${name}`);
      else root.style.setProperty(`--color-${name}`, value);
    }
    if (isLandingPage) {
      root.style.removeProperty("--ui-font-size");
      root.style.removeProperty("--content-font-size");
    } else {
      root.style.setProperty("--ui-font-size", `${preferences.uiSize}px`);
      root.style.setProperty("--content-font-size", `${preferences.contentSize}px`);
    }
    root.dataset.reduceMotion = String(preferences.reduceMotion);
  }, [isLandingPage, tokenSnapshot, theme.isDark, preferences.uiSize, preferences.contentSize, preferences.reduceMotion]);

  return null;
}

export default function ThemeProvider({ children }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const systemDark = useSyncExternalStore(subscribeSystem, () => window.matchMedia("(prefers-color-scheme: dark)").matches, () => false);
  const preferences = normalizePreferences(JSON.parse(raw));
  const theme = resolveTheme(preferences, systemDark);

  return (
    <ThemeContext.Provider value={{ preferences, theme, updatePreferences }}>
      <Suspense fallback={null}>
        <ThemeStyles preferences={preferences} theme={theme} />
      </Suspense>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("Personalization requires ThemeProvider.");
  return context;
}
