"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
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

export default function ThemeProvider({ children }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const systemDark = useSyncExternalStore(subscribeSystem, () => window.matchMedia("(prefers-color-scheme: dark)").matches, () => false);
  const preferences = normalizePreferences(JSON.parse(raw));
  const theme = resolveTheme(preferences, systemDark);
  const tokenSnapshot = JSON.stringify(theme.tokens);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme.isDark ? "dark" : "light";
    root.style.colorScheme = theme.isDark ? "dark" : "light";
    for (const [name, value] of Object.entries(JSON.parse(tokenSnapshot))) {
      root.style.setProperty(`--color-${name}`, value);
    }
    root.style.setProperty("--ui-font-size", `${preferences.uiSize}px`);
    root.style.setProperty("--content-font-size", `${preferences.contentSize}px`);
    root.dataset.reduceMotion = String(preferences.reduceMotion);
  }, [tokenSnapshot, theme.isDark, preferences.uiSize, preferences.contentSize, preferences.reduceMotion]);

  return (
    <ThemeContext.Provider value={{ preferences, theme, updatePreferences }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("Personalization requires ThemeProvider.");
  return context;
}
