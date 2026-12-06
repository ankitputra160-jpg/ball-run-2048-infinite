import {
  STAGES,
  THEME_CHOICES,
  TRACK_STYLE_CHOICES,
  BALL_STYLE_CHOICES,
  CAMERA_CHOICES,
  TRACK_PATTERN_CHOICES,
  type Difficulty,
  type Mode,
  type ThemeMix,
  type TrackStyle,
  type BallStyle,
  type CameraView,
  type TrackPattern,
} from "./course";
export type OverlayFont = "neon" | "gold" | "bubble" | "arcade" | "glow";
export const OVERLAY_FONT_CHOICES: readonly {
  id: OverlayFont;
  name: string;
}[] = [
  { id: "neon", name: "Neon Pulse" },
  { id: "gold", name: "Golden Glow" },
  { id: "bubble", name: "Bubble Pop" },
  { id: "arcade", name: "Arcade Chrome" },
  { id: "glow", name: "Aurora Glow" },
];
export interface Progress {
  version: 2;
  stars: number[];
  bestRank: number;
  endlessDistance: number;
  endlessRank: number;
  mode: Mode;
  difficulty: Difficulty;
  stage: number;
  sound: boolean;
  bgm: boolean;
  volume: number;
  coreVolume: number;
  memeVolume: number;
  bgmVolume: number;
  ballSpeed: number;
  ballFace: boolean;
  eyes: boolean;
  reducedMotion: boolean;
  autoPilot: boolean;
  easyShield: boolean;
  cleanHud: boolean;
  themeMix: ThemeMix;
  trackStyle: TrackStyle;
  ballStyle: BallStyle;
  cameraView: CameraView;
  trackPattern: TrackPattern;
  overlayVisible: boolean;
  overlayText: string;
  overlayFont: OverlayFont;
  overlayX: number;
  overlayY: number;
  overlayScale: number;
  overlayOpacity: number;
}
function pick<T extends string>(
  value: unknown,
  options: readonly { id: T }[],
  fallback: T,
): T {
  return options.some((option) => option.id === value)
    ? (value as T)
    : fallback;
}
export function cleanProgress(value: unknown, reducedMotion = false): Progress {
  const data =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const finite = (key: string, defaultValue: number, max: number) =>
    typeof data[key] === "number" && Number.isFinite(data[key])
      ? Math.max(0, Math.min(max, data[key] as number))
      : defaultValue;
  const ranged = (
    key: string,
    defaultValue: number,
    min: number,
    max: number,
  ) => Math.max(min, Math.min(max, finite(key, defaultValue, max)));
  const stars = STAGES.map((_, i) =>
    Array.isArray(data.stars) && Number.isInteger(data.stars[i])
      ? Math.max(0, Math.min(3, data.stars[i]))
      : 0,
  );
  const stage = Math.floor(finite("stage", 0, STAGES.length - 1));
  const difficulty: Difficulty =
    data.difficulty === "hard" || data.difficulty === "extraHard"
      ? data.difficulty
      : "normal";
  const rawSpeed =
    typeof data.ballSpeed === "number" && Number.isFinite(data.ballSpeed)
      ? data.ballSpeed
      : 1.3;
  return {
    version: 2,
    stars,
    bestRank: Math.floor(finite("bestRank", 4, 1000000)),
    endlessDistance: finite("endlessDistance", 0, 1e12),
    endlessRank: Math.floor(finite("endlessRank", 4, 1000000)),
    mode: data.mode === "normal" ? "normal" : "endless",
    difficulty,
    stage: stage === 0 || stars[stage - 1] > 0 ? stage : 0,
    sound: typeof data.sound === "boolean" ? data.sound : true,
    bgm: typeof data.bgm === "boolean" ? data.bgm : true,
    volume: finite("volume", 0.7, 1),
    coreVolume: finite("coreVolume", 0.85, 1),
    memeVolume: finite("memeVolume", 0.7, 1),
    bgmVolume: finite("bgmVolume", 0.55, 1),
    ballSpeed: Math.max(0.7, Math.min(2.0, rawSpeed)),
    ballFace: typeof data.ballFace === "boolean" ? data.ballFace : true,
    eyes: data.eyes === true,
    reducedMotion:
      typeof data.reducedMotion === "boolean"
        ? data.reducedMotion
        : reducedMotion,
    autoPilot: data.autoPilot === true,
    easyShield: typeof data.easyShield === "boolean" ? data.easyShield : true,
    cleanHud: data.cleanHud === true,
    themeMix: pick(data.themeMix, THEME_CHOICES, "aqua"),
    trackStyle: pick(data.trackStyle, TRACK_STYLE_CHOICES, "classic"),
    ballStyle: pick(data.ballStyle, BALL_STYLE_CHOICES, "classic"),
    cameraView: pick(data.cameraView, CAMERA_CHOICES, "normal"),
    trackPattern: pick(data.trackPattern, TRACK_PATTERN_CHOICES, "classic"),
    overlayVisible: data.overlayVisible === true,
    overlayText:
      typeof data.overlayText === "string" ? data.overlayText.slice(0, 40) : "",
    overlayFont: pick(data.overlayFont, OVERLAY_FONT_CHOICES, "neon"),
    overlayX: ranged("overlayX", 0.5, 0.04, 0.96),
    overlayY: ranged("overlayY", 0.16, 0.04, 0.96),
    overlayScale: ranged("overlayScale", 1, 0.4, 2.5),
    overlayOpacity: ranged("overlayOpacity", 0.85, 0.2, 1),
  };
}
export function loadProgress(): Progress {
  try {
    const saved = localStorage.getItem("ball-run-2048-v2");
    if (saved)
      return cleanProgress(
        JSON.parse(saved),
        matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    const old = JSON.parse(localStorage.getItem("ball-run-2048") ?? "{}");
    return cleanProgress({
      bestRank:
        typeof old.best === "number" && old.best > 0 ? Math.log2(old.best) : 4,
      eyes: old.eyes,
      reducedMotion: old.reducedMotion,
    });
  } catch {
    return cleanProgress(
      null,
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }
}
export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem("ball-run-2048-v2", JSON.stringify(progress));
  } catch {
    /* Play remains available when browser storage is disabled. */
  }
}
export function unlocked(progress: Progress, index: number) {
  return index === 0 || progress.stars[index - 1] > 0;
}
