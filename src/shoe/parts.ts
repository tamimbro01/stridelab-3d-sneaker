export type ShoePartId =
  | 'upper_mesh'
  | 'collar_lining'
  | 'outsole'
  | 'midsole_rim'
  | 'bungee_laces'
  | 'tongue_strap'
  | 'eyestay_trim'
  | 'side_logo'
  | 'insole';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface ShoePartDefinition {
  id: ShoePartId;
  name: string;
  shortLabel: string;
  materialNote: string;
  defaultColor: string;
  explodeVector: Vec3Tuple;
  swatches: ColorSwatch[];
}

export interface PartControlState {
  visible: boolean;
  offset: Vec3Tuple;
  rotation: Vec3Tuple;
  color: string;
}

export type ShoePartsState = Record<ShoePartId, PartControlState>;

export type CameraPresetId = 'hero' | 'lateral' | 'top' | 'heel' | 'sole';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export const SHOE_PARTS: ShoePartDefinition[] = [
  {
    id: 'upper_mesh',
    name: 'Engineered Knit Upper',
    shortLabel: 'Knit Upper',
    materialNote: 'Breathable navy diamond-weave athletic mesh',
    defaultColor: '#121e3b',
    explodeVector: { x: 0, y: 0.48, z: 0 },
    swatches: [
      { name: 'Midnight Navy', hex: '#121e3b' },
      { name: 'Charcoal Slate', hex: '#2e3540' },
      { name: 'Deep Burgundy', hex: '#4f1e2e' },
      { name: 'Forest Pine', hex: '#1d3c34' },
    ],
  },
  {
    id: 'collar_lining',
    name: 'Coral Padded Collar',
    shortLabel: 'Collar Lining',
    materialNote: 'Soft cushioned coral-pink textile cuff & heel pillow',
    defaultColor: '#f28489',
    explodeVector: { x: -0.26, y: 0.72, z: 0 },
    swatches: [
      { name: 'Coral Pink', hex: '#f28489' },
      { name: 'Sky Ice', hex: '#7eb8d6' },
      { name: 'Warm Sand', hex: '#d9bfa9' },
      { name: 'Mint Foam', hex: '#7cc7b0' },
    ],
  },
  {
    id: 'tongue_strap',
    name: 'Tongue & Pull Webbing',
    shortLabel: 'Tongue Strap',
    materialNote: 'Navy & coral striped pull strap with rubberized badge',
    defaultColor: '#14203e',
    explodeVector: { x: 0.04, y: 0.84, z: 0 },
    swatches: [
      { name: 'Deep Navy', hex: '#14203e' },
      { name: 'Obsidian', hex: '#1f232b' },
      { name: 'Cobalt', hex: '#25427a' },
      { name: 'Coral Accent', hex: '#e8787e' },
    ],
  },
  {
    id: 'bungee_laces',
    name: 'Bungee Criss-Cross Laces',
    shortLabel: 'Bungee Laces',
    materialNote: 'Stretch elastic slip-on cords with mottled weave',
    defaultColor: '#485470',
    explodeVector: { x: 0.12, y: 0.78, z: 0.12 },
    swatches: [
      { name: 'Navy Heather', hex: '#485470' },
      { name: 'Coral Cord', hex: '#f28489' },
      { name: 'Silver Grey', hex: '#a6b0bf' },
      { name: 'Jet Black', hex: '#1d222b' },
    ],
  },
  {
    id: 'eyestay_trim',
    name: 'Eyestay Trim & Lace Loops',
    shortLabel: 'Eyestay & Loops',
    materialNote: 'Matte synthetic overlays with coral ribbon loops',
    defaultColor: '#111a33',
    explodeVector: { x: 0.1, y: 0.64, z: 0.18 },
    swatches: [
      { name: 'Navy Matte', hex: '#111a33' },
      { name: 'Graphite', hex: '#323946' },
      { name: 'Deep Plum', hex: '#3b243d' },
      { name: 'Steel Blue', hex: '#28456c' },
    ],
  },
  {
    id: 'side_logo',
    name: 'Lateral Metallic S Logo',
    shortLabel: 'Side Logo',
    materialNote: 'Brushed silver S-emblem with coral backing contour',
    defaultColor: '#d9dee6',
    explodeVector: { x: 0, y: 0.44, z: 0.55 },
    swatches: [
      { name: 'Brushed Silver', hex: '#d9dee6' },
      { name: 'Champagne Gold', hex: '#e0c692' },
      { name: 'Rose Chrome', hex: '#f0b6ba' },
      { name: 'Gunmetal', hex: '#717b8a' },
    ],
  },
  {
    id: 'insole',
    name: 'Memory Foam Insole',
    shortLabel: 'Insole',
    materialNote: 'Contoured cushioned footbed inside the shoe cavity',
    defaultColor: '#ee7c82',
    explodeVector: { x: 0, y: 0.28, z: 0 },
    swatches: [
      { name: 'Coral Foam', hex: '#ee7c82' },
      { name: 'Slate Grey', hex: '#636c7a' },
      { name: 'Cream', hex: '#eae4db' },
      { name: 'Navy', hex: '#213157' },
    ],
  },
  {
    id: 'midsole_rim',
    name: 'Navy Midsole Welt Band',
    shortLabel: 'Midsole Rim',
    materialNote: 'Sculpted dark navy perimeter trim above the outsole',
    defaultColor: '#121d38',
    explodeVector: { x: 0, y: 0.14, z: 0 },
    swatches: [
      { name: 'Navy Welt', hex: '#121d38' },
      { name: 'Coral Stripe', hex: '#e8787e' },
      { name: 'Slate Band', hex: '#3d4554' },
      { name: 'Chalk White', hex: '#eceef2' },
    ],
  },
  {
    id: 'outsole',
    name: 'Segmented EVA Outsole',
    shortLabel: 'Foam Outsole',
    materialNote: 'Lightweight sculpted off-white flex-groove traction sole',
    defaultColor: '#e2e5ea',
    explodeVector: { x: 0, y: 0, z: 0 },
    swatches: [
      { name: 'Cloud Off-White', hex: '#e2e5ea' },
      { name: 'Warm Chalk', hex: '#ede8df' },
      { name: 'Cool Ash', hex: '#cfd4dc' },
      { name: 'Charcoal Sole', hex: '#292e36' },
    ],
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'hero',
    label: '3/4 Hero',
    position: { x: 1.45, y: 1.25, z: 3.15 },
    target: { x: 0.02, y: 0.36, z: 0.0 },
  },
  {
    id: 'lateral',
    label: 'Side',
    position: { x: 0.02, y: 0.55, z: 3.55 },
    target: { x: 0.02, y: 0.36, z: 0.0 },
  },
  {
    id: 'top',
    label: 'Top',
    position: { x: 0.15, y: 3.45, z: 0.72 },
    target: { x: 0.02, y: 0.32, z: 0.0 },
  },
  {
    id: 'heel',
    label: 'Heel',
    position: { x: -3.15, y: 1.05, z: 1.55 },
    target: { x: -0.1, y: 0.38, z: 0.0 },
  },
  {
    id: 'sole',
    label: 'Sole',
    position: { x: 0.35, y: -1.85, z: 2.75 },
    target: { x: 0.02, y: 0.2, z: 0.0 },
  },
];

export function createInitialPartsState(): ShoePartsState {
  const state = {} as ShoePartsState;
  for (const part of SHOE_PARTS) {
    state[part.id] = {
      visible: true,
      offset: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      color: part.defaultColor,
    };
  }
  return state;
}

export function getPartDefinition(id: ShoePartId): ShoePartDefinition {
  const found = SHOE_PARTS.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Unknown shoe part: ${id}`);
  }
  return found;
}

export function computePartTargetOffset(
  part: ShoePartDefinition,
  explodeAmount: number,
  customOffset: Vec3Tuple,
): Vec3Tuple {
  const clampedExplode = Math.max(0, Math.min(1, explodeAmount));
  return {
    x: part.explodeVector.x * clampedExplode + customOffset.x,
    y: part.explodeVector.y * clampedExplode + customOffset.y,
    z: part.explodeVector.z * clampedExplode + customOffset.z,
  };
}

export function clampOffset(offset: Vec3Tuple, maxRange = 2.0): Vec3Tuple {
  const clampAxis = (v: number) => Math.max(-maxRange, Math.min(maxRange, v));
  return {
    x: clampAxis(offset.x),
    y: clampAxis(offset.y),
    z: clampAxis(offset.z),
  };
}

export function togglePartVisibility(state: ShoePartsState, id: ShoePartId): ShoePartsState {
  return {
    ...state,
    [id]: {
      ...state[id],
      visible: !state[id].visible,
    },
  };
}

export function isolatePart(state: ShoePartsState, id: ShoePartId): ShoePartsState {
  const onlyThisVisible = SHOE_PARTS.every((p) =>
    p.id === id ? state[p.id].visible : !state[p.id].visible,
  );
  const next = { ...state };
  for (const part of SHOE_PARTS) {
    next[part.id] = {
      ...state[part.id],
      visible: onlyThisVisible ? true : part.id === id,
    };
  }
  return next;
}

export function resetSinglePart(state: ShoePartsState, id: ShoePartId): ShoePartsState {
  const def = getPartDefinition(id);
  return {
    ...state,
    [id]: {
      visible: true,
      offset: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      color: def.defaultColor,
    },
  };
}

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0];
}
