export type JerseyModelId =
  | "afonso"
  | "striker"
  | "apex"
  | "vortex"
  | "chevron"
  | "raglan"
  | "split"
  | "pulse"
  | "clean";

export type PatternId =
  | "none"
  | "pinstripes"
  | "dots"
  | "diagonal"
  | "hex"
  | "geo";

export type ColorZone =
  | "primary"
  | "secondary"
  | "sleeves"
  | "collar"
  | "cuffs"
  | "seams";

export type BuiltInEmblemId =
  | "forma"
  | "shield"
  | "star"
  | "crown"
  | "bolt"
  | "wings";

export type CameraPreset = "front" | "back" | "left" | "right";

export type LightingMode = "studio" | "stadium";

export type ImageBlendMode = "source-over" | "multiply" | "screen" | "overlay";

export interface JerseyColors {
  primary: string;
  secondary: string;
  sleeves: string;
  collar: string;
  cuffs: string;
  seams: string;
}

export interface JerseyImageLayer {
  id: string;
  name: string;
  kind: "emblem" | "upload";
  emblemId?: BuiltInEmblemId;
  uploadId?: string;
  visible: boolean;
  u: number;
  v: number;
  width: number;
  height: number;
  aspectRatio: number;
  lockAspect: boolean;
  rotation: number; // degrees -180..180
  opacity: number; // 0..1
  flipX: boolean;
  flipY: boolean;
  blendMode: ImageBlendMode;
  tint: string;
}

export interface PlacementAnchor {
  id: string;
  label: string;
  u: number;
  v: number;
  camera: CameraPreset;
}

export const PLACEMENT_ANCHORS: PlacementAnchor[] = [
  { id: "rightChest", label: "R. Chest", u: 0.145, v: 0.446, camera: "front" },
  { id: "leftChest", label: "L. Chest", u: 0.275, v: 0.446, camera: "front" },
  { id: "centerFront", label: "Center", u: 0.214, v: 0.355, camera: "front" },
  { id: "backUpper", label: "Back Top", u: 0.695, v: 0.525, camera: "back" },
  { id: "backCenter", label: "Back Mid", u: 0.695, v: 0.37, camera: "back" },
  { id: "leftSleeve", label: "L. Sleeve", u: 0.226, v: 0.835, camera: "left" },
  { id: "rightSleeve", label: "R. Sleeve", u: 0.683, v: 0.835, camera: "right" },
];

export interface JerseyConfig {
  model: JerseyModelId;
  colors: JerseyColors;
  pattern: {
    id: PatternId;
    color: string;
    opacity: number;
  };
  text: {
    playerName: string;
    playerNumber: string;
    frontText: string;
    color: string;
    outlineColor: string;
    hasOutline: boolean;
    nameScale: number;
    numberScale: number;
    frontScale: number;
  };
  layers: JerseyImageLayer[];
}

export interface JerseyModelDefinition {
  id: JerseyModelId;
  name: string;
  tagline: string;
  colors: JerseyColors;
  pattern: {
    id: PatternId;
    color: string;
    opacity: number;
  };
}

export const JERSEY_MODELS: JerseyModelDefinition[] = [
  {
    id: "afonso",
    name: "AFONSO",
    tagline: "Contrast side gussets & rib trim",
    colors: {
      primary: "#15171A",
      secondary: "#B8D61C",
      sleeves: "#15171A",
      collar: "#B8D61C",
      cuffs: "#15171A",
      seams: "#23262B",
    },
    pattern: {
      id: "pinstripes",
      color: "#FFFFFF",
      opacity: 0.14,
    },
  },
  {
    id: "striker",
    name: "STRIKER",
    tagline: "Classic vertical match stripes",
    colors: {
      primary: "#DC2626",
      secondary: "#14161A",
      sleeves: "#DC2626",
      collar: "#14161A",
      cuffs: "#14161A",
      seams: "#991B1B",
    },
    pattern: {
      id: "none",
      color: "#FFFFFF",
      opacity: 0.12,
    },
  },
  {
    id: "apex",
    name: "APEX",
    tagline: "Bold diagonal club sash",
    colors: {
      primary: "#FFFFFF",
      secondary: "#1D4ED8",
      sleeves: "#FFFFFF",
      collar: "#1D4ED8",
      cuffs: "#1D4ED8",
      seams: "#D4D8DF",
    },
    pattern: {
      id: "diagonal",
      color: "#1D4ED8",
      opacity: 0.08,
    },
  },
  {
    id: "vortex",
    name: "VORTEX",
    tagline: "Dynamic speed bands",
    colors: {
      primary: "#0F294A",
      secondary: "#0EA5E9",
      sleeves: "#0F294A",
      collar: "#0EA5E9",
      cuffs: "#0EA5E9",
      seams: "#0B1E38",
    },
    pattern: {
      id: "geo",
      color: "#38BDF8",
      opacity: 0.14,
    },
  },
  {
    id: "chevron",
    name: "CHEVRON",
    tagline: "Architectural chest V-stripe",
    colors: {
      primary: "#6D28D9",
      secondary: "#FACC15",
      sleeves: "#5B21B6",
      collar: "#FACC15",
      cuffs: "#FACC15",
      seams: "#4C1D95",
    },
    pattern: {
      id: "dots",
      color: "#FFFFFF",
      opacity: 0.1,
    },
  },
  {
    id: "raglan",
    name: "RAGLAN",
    tagline: "Two-tone contrast sleeves",
    colors: {
      primary: "#F8FAFC",
      secondary: "#15171A",
      sleeves: "#15171A",
      collar: "#F97316",
      cuffs: "#F97316",
      seams: "#CBD5E1",
    },
    pattern: {
      id: "hex",
      color: "#15171A",
      opacity: 0.07,
    },
  },
  {
    id: "split",
    name: "SPLIT",
    tagline: "Half-and-half heritage cut",
    colors: {
      primary: "#991B1B",
      secondary: "#15171A",
      sleeves: "#15171A",
      collar: "#FFFFFF",
      cuffs: "#FFFFFF",
      seams: "#450A0A",
    },
    pattern: {
      id: "none",
      color: "#FFFFFF",
      opacity: 0.1,
    },
  },
  {
    id: "pulse",
    name: "PULSE",
    tagline: "Horizontal stadium chest hoop",
    colors: {
      primary: "#14532D",
      secondary: "#B8D61C",
      sleeves: "#14532D",
      collar: "#B8D61C",
      cuffs: "#B8D61C",
      seams: "#0D3B20",
    },
    pattern: {
      id: "pinstripes",
      color: "#B8D61C",
      opacity: 0.12,
    },
  },
  {
    id: "clean",
    name: "BLANK",
    tagline: "Pure minimalist pro canvas",
    colors: {
      primary: "#1E293B",
      secondary: "#F97316",
      sleeves: "#1E293B",
      collar: "#F97316",
      cuffs: "#1E293B",
      seams: "#334155",
    },
    pattern: {
      id: "none",
      color: "#FFFFFF",
      opacity: 0.1,
    },
  },
];

export const COLOR_SWATCHES: { name: string; hex: string }[] = [
  { name: "Pitch Black", hex: "#15171A" },
  { name: "Slate Charcoal", hex: "#2A2F37" },
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Ice Grey", hex: "#CBD5E1" },
  { name: "Volt Lime", hex: "#B8D61C" },
  { name: "Blaze Orange", hex: "#F97316" },
  { name: "Crimson Red", hex: "#DC2626" },
  { name: "Burgundy", hex: "#881337" },
  { name: "Royal Blue", hex: "#1D4ED8" },
  { name: "Navy Deep", hex: "#0F294A" },
  { name: "Electric Sky", hex: "#0EA5E9" },
  { name: "Turf Green", hex: "#15803D" },
  { name: "Forest Pine", hex: "#14532D" },
  { name: "Mint", hex: "#10B981" },
  { name: "Sun Gold", hex: "#FACC15" },
  { name: "Amber", hex: "#D97706" },
  { name: "Ultra Violet", hex: "#6D28D9" },
  { name: "Magenta", hex: "#DB2777" },
];

export const QUICK_PALETTES: {
  name: string;
  colors: JerseyColors;
  patternColor: string;
}[] = [
  {
    name: "Volt Night",
    colors: {
      primary: "#15171A",
      secondary: "#B8D61C",
      sleeves: "#15171A",
      collar: "#B8D61C",
      cuffs: "#15171A",
      seams: "#23262B",
    },
    patternColor: "#FFFFFF",
  },
  {
    name: "Ivory Orange",
    colors: {
      primary: "#F8FAFC",
      secondary: "#F97316",
      sleeves: "#F8FAFC",
      collar: "#15171A",
      cuffs: "#F97316",
      seams: "#CBD5E1",
    },
    patternColor: "#15171A",
  },
  {
    name: "Midnight Sky",
    colors: {
      primary: "#0F294A",
      secondary: "#0EA5E9",
      sleeves: "#0F294A",
      collar: "#0EA5E9",
      cuffs: "#0EA5E9",
      seams: "#1E3A5F",
    },
    patternColor: "#38BDF8",
  },
  {
    name: "Milan Derby",
    colors: {
      primary: "#DC2626",
      secondary: "#15171A",
      sleeves: "#15171A",
      collar: "#15171A",
      cuffs: "#DC2626",
      seams: "#7F1D1D",
    },
    patternColor: "#15171A",
  },
  {
    name: "Emerald Gold",
    colors: {
      primary: "#14532D",
      secondary: "#FACC15",
      sleeves: "#14532D",
      collar: "#FACC15",
      cuffs: "#FACC15",
      seams: "#166534",
    },
    patternColor: "#FACC15",
  },
];

export const PATTERNS: {
  id: PatternId;
  name: string;
  description: string;
}[] = [
  { id: "none", name: "Solid", description: "Clean matte weave" },
  { id: "pinstripes", name: "Pinstripes", description: "Fine vertical ribs" },
  { id: "dots", name: "Micro Mesh", description: "Perforated dot fade" },
  { id: "diagonal", name: "Slash", description: "Angled speed lines" },
  { id: "hex", name: "Hexagon", description: "Tech honeycomb" },
  { id: "geo", name: "Topo Prism", description: "Faceted stadium geo" },
];

export const BUILT_IN_EMBLEMS: { id: BuiltInEmblemId; name: string }[] = [
  { id: "forma", name: "FORMA Mark" },
  { id: "shield", name: "Club Shield" },
  { id: "star", name: "Champ Star" },
  { id: "crown", name: "Royal Crown" },
  { id: "bolt", name: "Apex Bolt" },
  { id: "wings", name: "Aero Wings" },
];

export function createDefaultJerseyConfig(): JerseyConfig {
  const afonso = JERSEY_MODELS[0];
  return {
    model: afonso.id,
    colors: { ...afonso.colors },
    pattern: { ...afonso.pattern },
    text: {
      playerName: "",
      playerNumber: "",
      frontText: "",
      color: "#FFFFFF",
      outlineColor: "#15171A",
      hasOutline: false,
      nameScale: 1,
      numberScale: 1,
      frontScale: 1,
    },
    layers: [
      {
        id: "layer-default-forma",
        name: "FORMA Mark",
        kind: "emblem",
        emblemId: "forma",
        visible: true,
        u: 0.145,
        v: 0.446,
        width: 0.068,
        height: 0.032,
        aspectRatio: 2.1,
        lockAspect: true,
        rotation: 0,
        opacity: 1,
        flipX: false,
        flipY: false,
        blendMode: "source-over",
        tint: "#FFFFFF",
      },
    ],
  };
}
