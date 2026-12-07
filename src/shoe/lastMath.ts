export interface CrossSection {
  x: number;
  zLateral: number; // +Z side (outer)
  zMedial: number; // -Z side (inner, negative)
  soleBottomY: number;
  soleTopY: number;
  upperTopY: number;
  collarOpen: number;
}

export const SHOE_LENGTH = 2.64;
export const SHOE_MIN_X = -1.3;
export const SHOE_MAX_X = SHOE_MIN_X + SHOE_LENGTH;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Rounded footprint envelope at heel (t=0) and toe (t=1).
 * Uses a broad cosine-like cap at the toe so the toe box stays rounded, never pointed.
 */
export function footprintEnvelope(t: number): number {
  const u = clamp01(t);
  const heelCap = Math.sqrt(Math.max(0.015, smoothstep(0.0, 0.14, u)));
  const toeProgress = clamp01((1.0 - u) / 0.22);
  const toeCap = u > 0.78 ? Math.pow(Math.sin(toeProgress * (Math.PI / 2)), 0.55) : 1.0;
  return Math.max(0.04, heelCap * toeCap);
}

/**
 * Computes lateral (+Z) and medial (-Z) half-widths at normalized station t in [0, 1].
 */
export function soleBoundsAt(t: number): { zLateral: number; zMedial: number } {
  const u = clamp01(t);
  const env = footprintEnvelope(u);

  const latBase =
    0.34 +
    0.03 * Math.sin(u * Math.PI) +
    0.115 * Math.exp(-Math.pow((u - 0.68) / 0.2, 2)) -
    0.015 * Math.exp(-Math.pow((u - 0.34) / 0.12, 2));

  const medBase =
    0.325 -
    0.095 * Math.exp(-Math.pow((u - 0.37) / 0.14, 2)) +
    0.105 * Math.exp(-Math.pow((u - 0.71) / 0.19, 2));

  const toeShift = -0.035 * smoothstep(0.68, 0.96, u) * (1 - smoothstep(0.95, 1.0, u));

  return {
    zLateral: Math.max(0.02, latBase * env + toeShift),
    zMedial: -Math.max(0.02, medBase * env - toeShift),
  };
}

/**
 * Bottom sole rocker curve (Y=0 flat ground contact across midfoot/ball,
 * subtle heel bevel and smooth athletic toe spring).
 */
export function soleBottomYAt(t: number): number {
  const u = clamp01(t);
  const heelBevel = 0.055 * Math.pow(1 - smoothstep(0.0, 0.14, u), 1.6);
  const toeSpring = 0.145 * Math.pow(smoothstep(0.68, 1.0, u), 1.8);
  return heelBevel + toeSpring;
}

/**
 * Outsole + midsole foam thickness along shoe length.
 */
export function soleThicknessAt(t: number): number {
  const u = clamp01(t);
  const heelStack = 0.255;
  const midfootStack = 0.205;
  const forefootStack = 0.155;
  const tipStack = 0.115;

  const heelToMid = heelStack + (midfootStack - heelStack) * smoothstep(0.05, 0.42, u);
  const midToFore = heelToMid + (forefootStack - midfootStack) * smoothstep(0.42, 0.78, u);
  return midToFore + (tipStack - forefootStack) * smoothstep(0.8, 1.0, u);
}

/**
 * Collar opening factor: 1 inside ankle opening, 0 on closed vamp/toe.
 */
export function collarOpeningAt(t: number): number {
  const u = clamp01(t);
  const backStart = smoothstep(0.02, 0.08, u);
  const frontEnd = 1 - smoothstep(0.36, 0.44, u);
  return backStart * frontEnd;
}

/**
 * Smooth, continuous collar-rim & vamp dorsal height profile along t in [0, 1].
 * Matches seamlessly at the throat junction (t = 0.41) with zero vertical step!
 */
export function collarRimYAt(t: number): number {
  const u = clamp01(t / 0.41);
  // Heel tab crest (0.76) -> smooth U-scoop down to 0.54 at t=0.20 -> meets vamp throat at 0.67
  const heelPeak = 0.76;
  const frontMeet = 0.675;
  const dip = 0.535;
  const baseLine = heelPeak + (frontMeet - heelPeak) * smoothstep(0.0, 1.0, u);
  const scoop = Math.sin(Math.pow(u, 0.85) * Math.PI);
  return baseLine - (baseLine - dip) * scoop * 0.92;
}

export function upperTopYAt(t: number): number {
  const u = clamp01(t);
  const soleTop = soleBottomYAt(u) + soleThicknessAt(u);

  if (u <= 0.41) {
    // Behind throat, tongue rises gently above collar; for quarter rim use collarRimYAt
    return Math.max(soleTop + 0.04, collarRimYAt(u) + 0.08 * smoothstep(0.28, 0.41, u));
  }

  // Vamp starts at EXACT throat height (0.675 at u=0.41) and slopes smoothly into a plump toe box
  const v = clamp01((u - 0.41) / 0.59);
  const throatY = 0.675;
  const toeStart = soleBottomYAt(0.95) + soleThicknessAt(0.95) + 0.14;
  // Smooth arch over instep & rounded front toe drop
  const slopeY = throatY + (toeStart - throatY) * Math.pow(smoothstep(0.0, 0.9, v), 0.95);
  const toeRoundDrop = smoothstep(0.86, 1.0, v) * (toeStart - (soleTop + 0.035));
  return Math.max(soleTop + 0.025, slopeY - toeRoundDrop);
}

export function getCrossSectionAt(t: number): CrossSection {
  const u = clamp01(t);
  const { zLateral, zMedial } = soleBoundsAt(u);
  const soleBottomY = soleBottomYAt(u);
  const soleTopY = soleBottomY + soleThicknessAt(u);
  const upperTopY = upperTopYAt(u);
  return {
    x: SHOE_MIN_X + u * SHOE_LENGTH,
    zLateral,
    zMedial,
    soleBottomY,
    soleTopY,
    upperTopY,
    collarOpen: collarOpeningAt(u),
  };
}
