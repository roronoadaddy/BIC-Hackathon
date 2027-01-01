"use client";

import { useState } from "react";
import { Button, card } from "../ui/primitives";
import Icon from "../ui/icon";
import { DARK_PRESETS, DEFAULT_PREFERENCES, LIGHT_PRESETS } from "./theme";
import { useTheme } from "./theme-provider";

export default function PersonalizationPanel({ demo = false }) {
  const { preferences, theme, updatePreferences } = useTheme();
  const [feedback, setFeedback] = useState("");
  const { mode, uiSize, contentSize, reduceMotion } = preferences;
  const { presetName, background, foreground, accent, isDark: resolvedDark } = theme;
  const presets = resolvedDark ? DARK_PRESETS : LIGHT_PRESETS;

  async function update(next) {
    setFeedback("Applying…");
    try {
      const saved = await updatePreferences(next, demo);
      setFeedback(saved ? "Saved to your account." : "Preview only. Changes last until reload.");
    } catch {
      setFeedback("Unable to save. Check your connection and try again.");
    }
  }

  function setColor(key, value) {
    update({ ...preferences, presetName: "", background, foreground, accent, [key]: value });
  }

  function choosePreset(preset) {
    update({ ...preferences, ...preset, presetName: preset.name });
  }

  function chooseMode(nextMode) {
    update({ ...preferences, mode: nextMode, presetName: preferences.presetName || "Cloud" });
  }

  function save() {
    update(preferences);
  }

  function reset() {
    update(DEFAULT_PREFERENCES);
  }

  return (
    <div className="personalization-content grid gap-5 xl:grid-cols-[1fr_280px]">
      <div className="grid gap-5">
        <section className={`${card} p-5 sm:p-6`}>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-mist"><Icon name="sun" size={20} /></span>
            <div>
              <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">Appearance</p>
              <h2 className="mt-1 text-xl font-extrabold">Color mode</h2>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              ["light", "Light"],
              ["dark", "Dark"],
              ["system", "System"],
            ].map(([value, label]) => (
              <button
                aria-pressed={mode === value}
                className={`min-h-12 rounded-xl border px-3 text-sm font-extrabold ${mode === value ? "border-ink bg-mist" : "border-line bg-white hover:bg-paper"}`}
                key={value}
                onClick={() => chooseMode(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className={`${card} p-5 sm:p-6`}>
          <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">Theme presets</p>
          <h2 className="mt-1 text-xl font-extrabold">{resolvedDark ? "Dark themes" : "Light themes"}</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {presets.map((preset) => (
              <button
                aria-label={`Use ${preset.name} theme`}
                aria-pressed={presetName === preset.name}
                className={`group rounded-xl border p-2 text-left ${presetName === preset.name ? "border-ink ring-2 ring-mist" : "border-line hover:border-[#5ba6bf]"}`}
                key={preset.name}
                onClick={() => choosePreset(preset)}
                type="button"
              >
                <span className="grid h-20 grid-cols-[1fr_34px] overflow-hidden rounded-lg border border-line" style={{ background: preset.background }}>
                  <span className="p-3">
                    <span className="block h-2 w-12 rounded-full" style={{ background: preset.foreground }} />
                    <span className="mt-2 block h-2 w-16 rounded-full opacity-50" style={{ background: preset.foreground }} />
                  </span>
                  <span className="m-2 rounded-md" style={{ background: preset.accent }} />
                </span>
                <span className="mt-2 block px-1 font-extrabold">{preset.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={`${card} p-5 sm:p-6`}>
          <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">Custom theme</p>
          <h2 className="mt-1 text-xl font-extrabold">Create your own</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              ["Background", background, "background"],
              ["Foreground", foreground, "foreground"],
              ["Accent", accent, "accent"],
            ].map(([label, value, key]) => (
              <label className="grid gap-2 font-bold" key={label}>
                {label}
                <span className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-white px-3">
                  <input
                    aria-label={`${label} color`}
                    className="size-8 cursor-pointer rounded-lg border-0 bg-transparent"
                    onChange={(event) => setColor(key, event.target.value)}
                    type="color"
                    value={value}
                  />
                  <span className="text-sm uppercase text-muted">{value}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Text colors are adjusted automatically when needed to keep your theme readable.</p>
          {theme.adjusted && <p className="mt-2 text-sm font-bold" role="status">Foreground adjusted for readable contrast.</p>}
        </section>

        <section className={`${card} p-5 sm:p-6`}>
          <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">Advanced</p>
          <h2 className="mt-1 text-xl font-extrabold">Typography and motion</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 font-bold">
              Interface font size: {uiSize}px
              <input className="accent-deep" max="18" min="12" onChange={(event) => update({ ...preferences, uiSize: Number(event.target.value) })} type="range" value={uiSize} />
            </label>
            <label className="grid gap-2 font-bold">
              Content font size: {contentSize}px
              <input className="accent-deep" max="20" min="14" onChange={(event) => update({ ...preferences, contentSize: Number(event.target.value) })} type="range" value={contentSize} />
            </label>
          </div>
          <label className="mt-5 flex min-h-12 items-center gap-3 font-bold">
            <input checked={reduceMotion} onChange={(event) => update({ ...preferences, reduceMotion: event.target.checked })} type="checkbox" />
            Reduce motion
          </label>
        </section>
      </div>

      <aside className="h-fit xl:sticky xl:top-24">
        <section className={`${card} p-5`}>
          <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">Preview</p>
          <div className="mt-4 rounded-2xl border border-line p-4" style={{ background, color: foreground }}>
            <p className="text-xs font-bold" style={{ color: theme.tokens.muted }}>Interface preview</p>
            <p className="mt-2 font-extrabold" style={{ fontSize: uiSize }}>Clear and comfortable</p>
            <p className="mt-2 leading-relaxed" style={{ fontSize: contentSize }}>This is how longer MediBridge content will look.</p>
            <span className="mt-4 inline-flex rounded-lg px-3 py-2 text-sm font-extrabold" style={{ background: accent, color: theme.tokens["on-accent"] }}>Accent</span>
          </div>
          <p className="mt-3 text-sm text-muted">{demo ? "Demo changes are temporary." : "Changes save automatically to your account."}</p>
          {feedback && <p className="mt-3 text-sm font-bold" role="status">{feedback}</p>}
          <div className="mt-4 grid gap-2">
            <Button className="w-full" onClick={save} type="button">{demo ? "Apply demo theme" : "Save preferences"}</Button>
            <Button className="w-full" kind="outline" onClick={reset} type="button">Reset</Button>
          </div>
        </section>
      </aside>
    </div>
  );
}
