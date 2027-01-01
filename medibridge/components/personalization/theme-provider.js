"use client";

import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_PREFERENCES, normalizePreferences, resolveTheme } from "./theme";

import { createClient } from "../../lib/supabase/client";
import { readSettings, saveSettings } from "../../lib/supabase/settings";

const ThemeContext = createContext(null);

function subscribeSystem(listener) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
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
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const owner = useRef(null);
  const revision = useRef(0);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    let client;
    try {
      client = createClient();
    } catch {
      return;
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      const id = session?.user.id ?? null;
      if (owner.current === id) return;
      owner.current = id;
      const current = ++revision.current;
      setPreferences(DEFAULT_PREFERENCES);
      if (id) {
        // Query after the auth callback releases its session lock.
        queueMicrotask(async () => {
          try {
            const row = await readSettings(id, "preferences");
            if (active && current === revision.current && row) setPreferences(normalizePreferences(row.preferences));
          } catch {
            // Keep the defaults when offline. Never write defaults on a failed read.
          }
        });
      }
    });
    return () => {
      subscription.unsubscribe();
      owner.current = null;
      active = false;
    };
  }, []);

  function updatePreferences(next, demo) {
    const value = normalizePreferences(next);
    const id = owner.current;
    const current = ++revision.current;
    setPreferences(value);
    if (demo || !id) return Promise.resolve(false);
    // Coalesce pending slider changes and serialize writes.
    const write = writes.current.then(async () => {
      if (revision.current !== current || owner.current !== id) return false;
      await saveSettings(id, { preferences: value });
      return true;
    });
    writes.current = write.catch(() => {});
    return write;
  }

  const systemDark = useSyncExternalStore(subscribeSystem, () => window.matchMedia("(prefers-color-scheme: dark)").matches, () => false);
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
