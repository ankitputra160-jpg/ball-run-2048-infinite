export type Mode = "normal" | "endless";
export type Difficulty = "normal" | "hard" | "extraHard";
export type ObjectKind =
  | "ball"
  | "wild"
  | "spike"
  | "spike_wall"
  | "glass"
  | "gate"
  | "bumper"
  | "jump";
export type TrackPattern = "classic" | "glass" | "spike" | "zigzag" | "all";
export type ThemeId = "aqua" | "neon" | "sunset" | "candy" | "galaxy";
export type ThemeMix = ThemeId | "mix2" | "mix3" | "mix4" | "all";
export type TrackStyle = "classic" | "neon" | "rainbow" | "ice" | "auto";
export type BallStyle = "classic" | "emoji";
export type CameraView = "normal" | "close" | "high";
export interface VisualTheme {
  id: ThemeId;
  name: string;
  sky: string;
  water: string;
  rail: string;
  tile: string;
  accent: string;
  glow: string;
}
export interface CourseObject {
  id: number;
  chunk: number;
  kind: ObjectKind;
  x: number;
  distance: number;
  rank: number;
  width: number;
  consumed: boolean;
  travel?: number;
  frequency?: number;
  phase?: number;
}
export interface Surface {
  start: number;
  end: number;
  x: number;
  width: number;
  h0: number;
  h1: number;
  rails: boolean;
  friction: number;
}
export interface Chunk {
  id: number;
  start: number;
  end: number;
  surfaces: Surface[];
  objects: CourseObject[];
}
export interface Stage {
  name: string;
  subtitle: string;
  sky: string;
  water: string;
  rail: string;
  tile: string;
  startRank: number;
  goalRank: number;
  length: number;
  speed: number;
}
export const STAGES: readonly Stage[] = [
  {
    name: "Aqua Run",
    subtitle: "Merge matching numbers and build momentum",
    sky: "#bdebf3",
    water: "#86d6e6",
    rail: "#a56bed",
    tile: "#d9ebee",
    startRank: 4,
    goalRank: 11,
    length: 82,
    speed: 5.8,
  },
  {
    name: "Mint Jump",
    subtitle: "Hit yellow launch pads to soar over gaps",
    sky: "#c3eee2",
    water: "#77d7c2",
    rail: "#54bda9",
    tile: "#d6eee7",
    startRank: 4,
    goalRank: 11,
    length: 100,
    speed: 6.2,
  },
  {
    name: "Sunset Slide",
    subtitle: "Weave past moving bumpers at high speed",
    sky: "#f5ddcf",
    water: "#efb898",
    rail: "#ed968f",
    tile: "#f3e4dc",
    startRank: 5,
    goalRank: 12,
    length: 108,
    speed: 6.5,
  },
  {
    name: "Lavender Bridge",
    subtitle: "Stay centered across narrow open bridges",
    sky: "#e0d9f5",
    water: "#b8a4e6",
    rail: "#9975d0",
    tile: "#e9e1f4",
    startRank: 6,
    goalRank: 13,
    length: 124,
    speed: 7.0,
  },
];
export const ENDLESS_THEMES: readonly { sky: string; water: string }[] = [
  { sky: "#bdebf3", water: "#86d6e6" },
  { sky: "#c3eee2", water: "#77d7c2" },
  { sky: "#f5ddcf", water: "#efb898" },
  { sky: "#e0d9f5", water: "#b8a4e6" },
  { sky: "#b7cee9", water: "#799fc9" },
];

export const THEMES: readonly VisualTheme[] = [
  {
    id: "aqua",
    name: "Aqua Classic",
    sky: "#bdebf3",
    water: "#86d6e6",
    rail: "#a56bed",
    tile: "#d9ebee",
    accent: "#8159d9",
    glow: "#7fe3dc",
  },
  {
    id: "neon",
    name: "Neon Cyber",
    sky: "#08041c",
    water: "#160b3d",
    rail: "#00f5ff",
    tile: "#1f0b3a",
    accent: "#ff2bd6",
    glow: "#00f5ff",
  },
  {
    id: "sunset",
    name: "Sunset Gold",
    sky: "#ffd7a8",
    water: "#ff9e64",
    rail: "#e85d55",
    tile: "#ffe3bd",
    accent: "#ff7a00",
    glow: "#ffd166",
  },
  {
    id: "candy",
    name: "Candy Pastel",
    sky: "#ffe4f3",
    water: "#ffb3d9",
    rail: "#e88bd0",
    tile: "#ffeaf6",
    accent: "#ff5fa2",
    glow: "#b8a6ff",
  },
  {
    id: "galaxy",
    name: "Dark Galaxy",
    sky: "#05051a",
    water: "#1b1440",
    rail: "#7b5cff",
    tile: "#1a1233",
    accent: "#b06cff",
    glow: "#78e0ff",
  },
];

export const THEME_CHOICES: readonly { id: ThemeMix; name: string }[] = [
  ...THEMES.map((theme) => ({ id: theme.id, name: theme.name })),
  { id: "mix2", name: "Mix 2 · Aqua + Neon" },
  { id: "mix3", name: "Mix 3 · Aqua + Neon + Sunset" },
  { id: "mix4", name: "Mix 4 · Add Candy" },
  { id: "all", name: "Mix All · Every Theme" },
];

export const TRACK_STYLE_CHOICES: readonly {
  id: TrackStyle;
  name: string;
}[] = [
  { id: "classic", name: "Classic Tile" },
  { id: "neon", name: "Neon Grid" },
  { id: "rainbow", name: "Rainbow Highway" },
  { id: "ice", name: "Crystal Ice" },
  { id: "auto", name: "Auto-Mix Tracks" },
];

export const BALL_STYLE_CHOICES: readonly {
  id: BallStyle;
  name: string;
}[] = [
  { id: "classic", name: "Classic Number Ball" },
  { id: "emoji", name: "3D Emoji Ball" },
];

export const CAMERA_CHOICES: readonly { id: CameraView; name: string }[] = [
  { id: "normal", name: "Normal View" },
  { id: "close", name: "Dynamic Close" },
  { id: "high", name: "High View" },
];

export const TRACK_PATTERN_CHOICES: readonly {
  id: TrackPattern;
  name: string;
}[] = [
  { id: "classic", name: "Classic Mix" },
  { id: "glass", name: "Glass Breaker" },
  { id: "spike", name: "Spike Jump Gauntlet" },
  { id: "zigzag", name: "Zig-Zag Slalom" },
  { id: "all", name: "Mix All Patterns" },
];

export const EMOJI_RANKS: readonly string[] = [
  "🐣",
  "🐥",
  "🐤",
  "🦊",
  "🐼",
  "🦁",
  "🐯",
  "🦄",
  "🐸",
  "🐙",
  "🐲",
  "👑",
  "🌟",
  "🚀",
  "🪐",
  "🦖",
  "🧿",
  "💎",
  "🔥",
  "🌈",
];

export function emojiOfRank(rank: number): string {
  const index = Math.max(0, Math.floor(rank) - 1) % EMOJI_RANKS.length;
  return EMOJI_RANKS[index];
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}
export function blendHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const mix = (x: number, y: number) =>
    Math.round(x + (y - x) * Math.max(0, Math.min(1, t)))
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}
export function themesForMix(mix: ThemeMix): ThemeId[] {
  if (mix === "mix2") return ["aqua", "neon"];
  if (mix === "mix3") return ["aqua", "neon", "sunset"];
  if (mix === "mix4") return ["aqua", "neon", "sunset", "candy"];
  if (mix === "all") return THEMES.map((theme) => theme.id);
  return [mix];
}
export function resolveTheme(mix: ThemeMix): VisualTheme {
  const ids = themesForMix(mix);
  const selected = ids
    .map((id) => THEMES.find((theme) => theme.id === id))
    .filter((theme): theme is VisualTheme => Boolean(theme));
  if (selected.length === 1) return selected[0];
  const average = (key: keyof Omit<VisualTheme, "id" | "name">) => {
    let color = selected[0][key];
    for (let i = 1; i < selected.length; i++)
      color = blendHex(color, selected[i][key], 1 / (i + 1));
    return color;
  };
  return {
    id: selected[0].id,
    name: mix === "all" ? "All Themes Mix" : `Theme Mix ${selected.length}`,
    sky: average("sky"),
    water: average("water"),
    rail: average("rail"),
    tile: average("tile"),
    accent: average("accent"),
    glow: average("glow"),
  };
}
const COLORS = [
  "#ff9f1c", // 2: vivid amber
  "#65dc26", // 4: electric lime
  "#00c49a", // 8: emerald teal
  "#00d2ff", // 16: neon cyan
  "#1d7afc", // 32: cobalt blue
  "#8b3dff", // 64: royal violet
  "#f72585", // 128: hot magenta
  "#aacc00", // 256: acid chartreuse
  "#ffd60a", // 512: pure gold
  "#ff5400", // 1024: blazing coral
  "#5e2bff", // 2048: electric indigo
  "#ff2a6d", // 4096: crimson rose
  "#05f2af", // 8192: hyper mint
  "#38bdf8", // 16K: ice sky
  "#ef233c", // 32K: scarlet red
  "#c77dff", // 64K: neon orchid
];
function hslToHex(h: number, s: number, l: number): string {
  const s1 = s / 100;
  const l1 = l / 100;
  const a = s1 * Math.min(l1, 1 - l1);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l1 - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
export function colorOfRank(rank: number): string {
  const idx = Math.max(0, rank - 1);
  if (idx < COLORS.length) return COLORS[idx];
  // Golden-angle hue stepping ensures every rank above 16 gets a distinct vibrant color
  const hue = (idx * 137.508 + 25) % 360;
  const sat = 82 + (idx % 3) * 6;
  const light = idx % 2 === 0 ? 52 : 58;
  return hslToHex(hue, sat, light);
}
export function radiusOfRank(rank: number) {
  return Math.min(1.25, 0.48 + Math.max(0, rank - 1) * 0.042);
}
export function formatRank(rank: number): string {
  if (rank <= 13) return String(2 ** rank);
  if (rank > 49) return `2^${rank}`;
  const value = 2 ** rank;
  const suffixes = ["", "K", "M", "B", "T"];
  const group = Math.min(4, Math.floor(Math.log10(value) / 3));
  return `${Number((value / 1000 ** group).toFixed(1))}${suffixes[group]}`;
}
function surface(
  start: number,
  end: number,
  options: Partial<Surface> = {},
): Surface {
  return {
    start,
    end,
    x: 0,
    width: 7.6,
    h0: 0,
    h1: 0,
    rails: true,
    friction: 0.65,
    ...options,
  };
}
export function createChunk(
  id: number,
  start: number,
  stageIndex: number,
  mode: Mode,
  baseRank: number,
  difficulty: Difficulty = "normal",
  pattern: TrackPattern = "classic",
): Chunk {
  const stage = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIndex))],
    length = mode === "endless" ? 88 : stage.length;
  const objects: CourseObject[] = [];
  const add = (
    kind: ObjectKind,
    x: number,
    d: number,
    rank = 0,
    width = 0.5,
    extra: Partial<CourseObject> = {},
  ) =>
    objects.push({
      id: id * 1000 + objects.length,
      chunk: id,
      kind,
      x,
      distance: start + d,
      rank,
      width,
      consumed: false,
      ...extra,
    });
  // Map 4 stages to their signature variants (0: Aqua, 1: Mint Jump, 2: Sunset Bumpers, 4: Lavender Bridge)
  const stageVariants = [0, 1, 2, 4];
  const variant =
    mode === "endless" ? id % 6 : (stageVariants[stageIndex] ?? 0);

  for (let row = 0; row < 7; row++) {
    const lane =
      difficulty === "extraHard"
        ? 1.55 + Math.sin(row * 1.9 + id) * 0.55
        : difficulty === "hard"
          ? 1.65 + Math.sin(row * 1.5) * 0.35
          : variant === 2
            ? 1.6 + Math.sin(row * 1.4) * 0.25
            : 1.85;
    for (const x of [-lane, lane])
      add("ball", x, 7 + row * 4.7, baseRank + row);
  }

  // Early zigzag spike hazards on Hard / Extra Hard
  if (difficulty === "hard") {
    const flip = id % 2 === 0 ? 1 : -1;
    add("spike", -1.95 * flip, 21, 0, 0.72);
    add("spike", 1.85 * flip, 30, 0, 0.72);
    add("spike", -2.35, 43, 0, 0.68);
    add("spike", 2.35, 43, 0, 0.68);
  } else if (difficulty === "extraHard") {
    const flip = id % 2 === 0 ? 1 : -1;
    add("spike", -1.55 * flip, 18, 0, 0.58);
    add("spike", 1.55 * flip, 28, 0, 0.58);
    add("spike", -2.35, 43, 0, 0.62);
    add("spike", 2.35, 43, 0, 0.62);
  } else {
    add("spike", -2.4, 43, 0, 0.65);
    add("spike", 2.4, 43, 0, 0.65);
  }

  let surfaces: Surface[];
  const bridgeNarrow =
    difficulty === "extraHard" ? 2.55 : difficulty === "hard" ? 2.8 : 3.05;
  const jumpBridgeWidth =
    difficulty === "extraHard" ? 2.75 : difficulty === "hard" ? 3.1 : 3.5;

  if (variant === 1 || variant === 5) {
    surfaces = [
      surface(start - 8, start + 48),
      surface(start + 48, start + 52, { h1: 1.1 }),
      surface(start + 56, start + 64, {
        width: jumpBridgeWidth,
        rails: false,
      }),
      surface(start + 64, start + length + 3),
    ];
    add("jump", 0, 50.5, 0, Math.min(3.45, jumpBridgeWidth));
    add("wild", 0, 61, baseRank + 7);
  } else if (variant === 4) {
    surfaces = [
      surface(start - 8, start + 47),
      surface(start + 47, start + 64, { width: bridgeNarrow, rails: false }),
      surface(start + 64, start + length + 3),
    ];
    add("wild", 0, 57, baseRank + 7);
  } else if (variant === 3 || (difficulty !== "normal" && variant === 0)) {
    const isIcy = variant === 3 || (difficulty === "extraHard" && id % 2 === 1);
    const icyFriction = difficulty === "extraHard" ? 0.1 : 0.08;
    surfaces = [
      surface(start - 8, start + 39),
      surface(start + 39, start + 66, {
        friction: isIcy ? icyFriction : 0.65,
      }),
      surface(start + 66, start + length + 3),
    ];
    if (difficulty === "extraHard") {
      add("spike", -1.55, 50, 0, 0.72);
      add("spike", 1.55, 61, 0, 0.72);
    } else if (difficulty === "hard") {
      add("spike", -1.65, 51, 0, 0.85);
      add("spike", 1.65, 60, 0, 0.85);
    } else {
      add("spike", -1.7, 52, 0, 1.1);
      add("spike", 1.7, 61, 0, 1.1);
    }
  } else {
    surfaces = [surface(start - 8, start + length + 3)];
    add("spike", 0, 52, 0, 0.85);
  }

  // Bumpers and gate gauntlets scaled by difficulty
  if (difficulty === "extraHard") {
    add("bumper", 0, 68, 0, 0.58, {
      travel: 2.35,
      frequency: 2.0 + variant * 0.12,
      phase: id * 1.3,
    });
    add("bumper", 0, 77, 0, 0.58, {
      travel: 2.35,
      frequency: 2.35 + variant * 0.1,
      phase: id * 1.3 + Math.PI,
    });
    if (variant !== 4 && variant !== 1 && variant !== 5) {
      add("gate", -2.25, 38, 0, 0.46);
      add("gate", 2.25, 38, 0, 0.46);
    }
  } else if (difficulty === "hard") {
    if (variant >= 2 && variant !== 3) {
      add("bumper", 0, 68, 0, 0.6, {
        travel: 2.5,
        frequency: 1.9 + variant * 0.12,
        phase: id,
      });
      add("bumper", 0, 75, 0, 0.58, {
        travel: 2.35,
        frequency: 2.25,
        phase: id + Math.PI,
      });
    } else {
      add("gate", -2.2, 66, 0, 0.48);
      add("gate", 2.2, 66, 0, 0.48);
      add("bumper", 0, 73, 0, 0.58, {
        travel: 2.4,
        frequency: 2.0,
        phase: id + 0.7,
      });
    }
  } else {
    if (variant >= 2 && variant !== 3) {
      add("bumper", 0, 69, 0, 0.58, {
        travel: 2.45,
        frequency: 1.4 + variant * 0.12,
      });
      if (mode === "normal")
        add("bumper", 0, length - 19, 0, 0.62, {
          travel: 2.25,
          frequency: 1.9,
        });
    } else {
      add("gate", -2.8, 66, 0, 0.45);
      add("gate", 2.8, 66, 0, 0.45);
    }
  }

  // Endless track patterns layer signature hazards and rewards on top of the
  // classic lane layout. Normal stages keep their curated classic design.
  if (mode === "endless") {
    const patternId: TrackPattern =
      pattern === "all"
        ? (["classic", "glass", "spike", "zigzag"] as const)[id % 4]
        : pattern;
    if (patternId === "glass") {
      for (const [x, d] of [
        [-2.25, 31],
        [2.25, 31],
        [-2.25, 66],
        [2.25, 66],
      ] as const)
        add("glass", x, d, 0, 1.2);
      add("ball", -2.25, 34.5, baseRank + 5);
      add("wild", 0, 35.5, baseRank + 7);
      add("ball", 2.25, 69.5, baseRank + 6);
    } else if (patternId === "spike") {
      // Keep both barriers on continuous floor so the jump never starts or
      // lands on a ramp, gap, or narrow bridge segment.
      add("spike_wall", 0, 26, 0, 3.55);
      add("spike_wall", 0, 40, 0, 3.55);
      add("wild", 0, 30, baseRank + 6);
      add("ball", -1.65, 44, baseRank + 6);
      add("ball", 1.65, 44, baseRank + 6);
    } else if (patternId === "zigzag") {
      const side = id % 2 === 0 ? 1 : -1;
      add("spike", -2.35 * side, 23, 0, 0.7);
      add("spike", 2.35 * side, 34, 0, 0.7);
      add("spike", -2.35 * side, 48, 0, 0.7);
      add("spike", 2.35 * side, 58, 0, 0.7);
      add("wild", side * 1.9, 28, baseRank + 6);
    }
  }

  add("wild", 0, mode === "endless" ? 79 : length - 8, baseRank + 7);
  if (mode === "normal" && length > 100) {
    add("ball", -1.6, length - 31, baseRank + 7);
    add("ball", 1.6, length - 31, baseRank + 7);
  }
  if (id > 0) surfaces[0].start = start;
  if (mode === "endless") surfaces[surfaces.length - 1].end = start + length;
  else {
    surfaces[surfaces.length - 1].end = start + length - 8;
    surfaces.push(
      surface(start + length - 8, start + length - 4, { h1: 0.4 }),
      surface(start + length - 4, start + length + 3, { h0: 0.4, h1: 0.4 }),
    );
  }
  return { id, start, end: start + length, surfaces, objects };
}
