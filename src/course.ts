export type Mode = "normal" | "endless";
export type ObjectKind = "ball" | "wild" | "spike" | "gate" | "bumper" | "jump";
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
    speed: 5.4,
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
    speed: 5.8,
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
    speed: 6.1,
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
    speed: 6.7,
  },
];
export const ENDLESS_THEMES: readonly { sky: string; water: string }[] = [
  { sky: "#bdebf3", water: "#86d6e6" },
  { sky: "#c3eee2", water: "#77d7c2" },
  { sky: "#f5ddcf", water: "#efb898" },
  { sky: "#e0d9f5", water: "#b8a4e6" },
  { sky: "#b7cee9", water: "#799fc9" },
];
const COLORS = [
  "#ffad22",
  "#7cdf2b",
  "#1fc3a7",
  "#00d7e8",
  "#078deb",
  "#a24eee",
  "#f344be",
  "#8be72c",
  "#ffdc25",
  "#ff942b",
  "#8458eb",
  "#fa5188",
  "#45dacc",
];
export function colorOfRank(rank: number) {
  return COLORS[Math.max(0, rank - 1) % COLORS.length];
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
    const lane = variant === 2 ? 1.6 + Math.sin(row * 1.4) * 0.25 : 1.85;
    for (const x of [-lane, lane])
      add("ball", x, 7 + row * 4.7, baseRank + row);
  }
  add("spike", -2.4, 43, 0, 0.65);
  add("spike", 2.4, 43, 0, 0.65);
  let surfaces: Surface[];
  if (variant === 1 || variant === 5) {
    surfaces = [
      surface(start - 8, start + 48),
      surface(start + 48, start + 52, { h1: 1.1 }),
      surface(start + 56, start + 64, { width: 3.5, rails: false }),
      surface(start + 64, start + length + 3),
    ];
    add("jump", 0, 50.5, 0, 3.45);
    add("wild", 0, 61, baseRank + 7);
  } else if (variant === 4) {
    surfaces = [
      surface(start - 8, start + 47),
      surface(start + 47, start + 64, { width: 3.05, rails: false }),
      surface(start + 64, start + length + 3),
    ];
    add("wild", 0, 57, baseRank + 7);
  } else if (variant === 3) {
    surfaces = [
      surface(start - 8, start + 39),
      surface(start + 39, start + 66, { friction: 0.08 }),
      surface(start + 66, start + length + 3),
    ];
    add("spike", -1.7, 52, 0, 1.1);
    add("spike", 1.7, 61, 0, 1.1);
  } else {
    surfaces = [surface(start - 8, start + length + 3)];
    add("spike", 0, 52, 0, 0.85);
  }
  if (variant >= 2 && variant !== 3) {
    add("bumper", 0, 69, 0, 0.58, {
      travel: 2.45,
      frequency: 1.4 + variant * 0.12,
    });
    if (mode === "normal")
      add("bumper", 0, length - 19, 0, 0.62, { travel: 2.25, frequency: 1.9 });
  } else {
    add("gate", -2.8, 66, 0, 0.45);
    add("gate", 2.8, 66, 0, 0.45);
  }
  add("wild", 0, mode === "endless" ? 77 : length - 8, baseRank + 7);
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
