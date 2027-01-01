export const THEME_STORAGE_KEY = "medibridge-personalization";
export const LEGACY_THEME_KEYS = [
  "medibridge-personalization-patient",
  "medibridge-demo-personalization-patient",
  "medibridge-personalization-doctor",
  "medibridge-demo-personalization-doctor",
];

export const LIGHT_PRESETS = [
  { name: "Cloud", background: "#f8fafc", foreground: "#14233b", accent: "#56cbf9", counterpart: "Midnight" },
  { name: "Mint Leaf", background: "#f4fbf8", foreground: "#17362f", accent: "#81f4e1", counterpart: "Night Forest" },
  { name: "Lavender", background: "#faf8fd", foreground: "#352a50", accent: "#a99be8", counterpart: "Plum" },
  { name: "Ocean", background: "#f3f9fb", foreground: "#15384a", accent: "#55b9d1", counterpart: "Deep Ocean" },
  { name: "Warm Sand", background: "#fbf8f2", foreground: "#49382b", accent: "#dfb96f", counterpart: "Charcoal" },
  { name: "Rose", background: "#fff8fa", foreground: "#51283a", accent: "#ff729f", counterpart: "Night Rose" },
  { name: "Forest", background: "#f5faf5", foreground: "#254331", accent: "#75b798", counterpart: "Night Forest" },
  { name: "Slate", background: "#f7f8fa", foreground: "#263241", accent: "#7ea2bd", counterpart: "Charcoal" },
];

export const DARK_PRESETS = [
  { name: "Midnight", background: "#101827", foreground: "#edf4ff", accent: "#56cbf9", counterpart: "Cloud" },
  { name: "Deep Ocean", background: "#10242d", foreground: "#edfafa", accent: "#55c8cf", counterpart: "Ocean" },
  { name: "Night Forest", background: "#142419", foreground: "#effaf1", accent: "#81d3a6", counterpart: "Mint Leaf" },
  { name: "Plum", background: "#241a2d", foreground: "#faf0ff", accent: "#c7a4e8", counterpart: "Lavender" },
  { name: "Charcoal", background: "#1f2429", foreground: "#f5f7f8", accent: "#a8c4d8", counterpart: "Slate" },
  { name: "Night Rose", background: "#2b1b24", foreground: "#fff2f7", accent: "#ff82aa", counterpart: "Rose" },
];

export const DEFAULT_PREFERENCES = {
  mode: "system", presetName: "Cloud", ...LIGHT_PRESETS[0],
  uiSize: 14, contentSize: 16, reduceMotion: false,
};

const isColor = (value) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const channels = (hex) => [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));

export function mix(first, second, amount) {
  const other = channels(second);
  return `#${channels(first).map((value, index) => Math.round(value * (1 - amount) + other[index] * amount).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(color) {
  return channels(color).reduce((total, value, index) => {
    const channel = value / 255;
    return total + (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index];
  }, 0);
}

export function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function readableText(preferred, backgrounds, fallback = "#000000") {
  if (backgrounds.every((background) => contrast(preferred, background) >= 4.5)) return preferred;
  return [fallback, "#14233b", "#ffffff", "#000000"].sort((a, b) =>
    Math.min(...backgrounds.map((background) => contrast(b, background))) -
    Math.min(...backgrounds.map((background) => contrast(a, background))))[0];
}

export function normalizePreferences(value) {
  const saved = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    mode: ["light", "dark", "system"].includes(saved.mode) ? saved.mode : "system",
    presetName: saved.presetName === "" || [...LIGHT_PRESETS, ...DARK_PRESETS].some((preset) => preset.name === saved.presetName) ? saved.presetName : "Cloud",
    background: isColor(saved.background) ? saved.background : DEFAULT_PREFERENCES.background,
    foreground: isColor(saved.foreground) ? saved.foreground : DEFAULT_PREFERENCES.foreground,
    accent: isColor(saved.accent) ? saved.accent : DEFAULT_PREFERENCES.accent,
    uiSize: clamp(saved.uiSize, 12, 18, 14),
    contentSize: clamp(saved.contentSize, 14, 20, 16),
    reduceMotion: saved.reduceMotion === true,
  };
}

export function resolveTheme(preferences, systemDark = false) {
  const settings = normalizePreferences(preferences);
  const dark = settings.mode === "dark" || (settings.mode === "system" && systemDark);
  const presets = dark ? DARK_PRESETS : LIGHT_PRESETS;
  const selected = [...LIGHT_PRESETS, ...DARK_PRESETS].find((preset) => preset.name === settings.presetName);
  const preset = presets.find((item) => item.name === selected?.name || item.name === selected?.counterpart);
  // A custom palette keeps its chosen colors. Its actual background determines
  // the surface treatment; named palettes always follow the selected color mode.
  const palette = selected ? preset ?? presets[0] : settings;
  const isDark = selected ? dark : luminance(palette.background) < 0.18;
  const { background, accent } = palette;
  const foreground = readableText(palette.foreground, [background]);
  const readableSurface = (color) => contrast(foreground, color) >= 4.5 ? color : background;
  const surface = readableSurface(mix(background, "#ffffff", isDark ? 0.04 : 0.55));
  const mist = readableSurface(mix(background, accent, isDark ? 0.1 : 0.12));
  const soft = {
    "mint-soft": readableSurface(mix(background, "#81f4e1", 0.12)),
    "rose-soft": readableSurface(mix(background, "#ff729f", 0.12)),
    "lavender-soft": readableSurface(mix(background, "#a99be8", 0.12)),
    "neutral-soft": readableSurface(mix(background, foreground, 0.06)),
  };
  const surfaces = [background, surface, mist, ...Object.values(soft)];
  const muted = readableText(mix(foreground, background, 0.25), surfaces, foreground);
  const onAccent = readableText("#14233b", [accent]);
  const hover = mix(accent, "#ffffff", 0.14);
  const accentHover = contrast(onAccent, hover) >= 4.5 ? hover : accent;
  const deep = readableText(isDark ? accent : mix(accent, "#000000", 0.55), surfaces, foreground);
  return {
    ...settings, presetName: selected ? palette.name : "", background, foreground, accent, isDark,
    adjusted: foreground.toLowerCase() !== palette.foreground.toLowerCase(),
    tokens: {
      "paper": background, "surface": surface, "ink": foreground, "muted": muted,
      "sky": accent, "on-accent": onAccent, "accent-hover": accentHover,
      "mist": mist, "line": mix(background, foreground, 0.28), "deep": deep,
      ...soft,
      "alert": "#fff6df", "danger": readableText(isDark ? "#ff9bbe" : "#a72d59", surfaces, foreground),
    },
  };
}
