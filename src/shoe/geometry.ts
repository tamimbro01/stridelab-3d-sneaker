import * as THREE from 'three';
import {
  SHOE_MIN_X,
  SHOE_LENGTH,
  collarRimYAt,
  soleBoundsAt,
  soleBottomYAt,
  soleThicknessAt,
  upperTopYAt,
} from './lastMath';
import { SHOE_PARTS, type ShoePartId } from './parts';
import type { ProceduralTextureSet } from './textures';

export interface ShoePartHandle {
  id: ShoePartId;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  primaryMaterials: THREE.MeshStandardMaterial[];
  baseColorHex: string;
  basePosition: THREE.Vector3;
}

export interface SneakerAssembly {
  root: THREE.Group;
  parts: Record<ShoePartId, ShoePartHandle>;
  interactableMeshes: THREE.Mesh[];
  dispose: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function collarHalfWidthFactor(t: number): number {
  if (t <= 0.025 || t >= 0.415) return 0;
  const u = (t - 0.025) / (0.415 - 0.025);
  return Math.sin(Math.pow(u, 0.78) * Math.PI) * 0.56;
}

/**
 * Builds a smooth lofted grid BufferGeometry from a callback (u, v) => Vector3.
 * Supports optional physical tri-planar-like UV projection for uniform knit texture.
 */
function buildSurfaceGrid(
  uSegs: number,
  vSegs: number,
  pointFn: (u: number, v: number) => THREE.Vector3,
  uvMode: 'parametric' | 'knit' = 'parametric',
  uvScaleU = 1,
  uvScaleV = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const p = pointFn(u, v);
      positions.push(p.x, p.y, p.z);
      if (uvMode === 'knit') {
        // Uniform physical coordinate mapping so knit diamond pores never stretch into vertical stripes
        const uCoord = p.x * 1.15 + p.z * 0.25;
        const vCoord = p.y * 1.35 + Math.abs(p.z) * 0.75;
        uvs.push(uCoord, vCoord);
      } else {
        uvs.push(u * uvScaleU, v * uvScaleV);
      }
    }
  }

  const stride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Evaluates a point on the dorsal instep surface (for tongue, eyestays, lace loops, bungee cords).
 */
function getInstepPoint(t: number, lateralFrac: number): THREE.Vector3 {
  const x = SHOE_MIN_X + t * SHOE_LENGTH;
  const { zLateral, zMedial } = soleBoundsAt(t);
  const zCenter = (zLateral + zMedial) * 0.5;
  const halfW = (zLateral - zMedial) * 0.5;
  const yTop = upperTopYAt(t);
  const soleTop = soleBottomYAt(t) + soleThicknessAt(t) + 0.01;

  // Match the exact cross-section exponent of the vamp upper (angle = lateralFrac * PI * 0.5)
  const angle = lateralFrac * (Math.PI * 0.5);
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  const z = zCenter + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * halfW;
  const y = soleTop + Math.pow(Math.max(0, cosA), 0.72) * (yTop - soleTop);
  return new THREE.Vector3(x, y, z);
}

/**
 * 1. Sculpted Segmented EVA Outsole with deeper flex-grooves & bottom traction pods
 */
function buildOutsoleGeometry(): THREE.BufferGeometry {
  const uSegs = 96;
  const vSegs = 28;

  return buildSurfaceGrid(
    uSegs,
    vSegs,
    (u, v) => {
      const t = u;
      const x = SHOE_MIN_X + t * SHOE_LENGTH;
      const { zLateral, zMedial } = soleBoundsAt(t);
      const zCenter = (zLateral + zMedial) * 0.5;
      const halfW = (zLateral - zMedial) * 0.5;

      const yBot = soleBottomYAt(t);
      const thick = soleThicknessAt(t);
      const yTop = yBot + thick;
      const yMid = (yBot + yTop) * 0.5;

      // 5 distinct sculpted flex-grooves along EVA sole walls & bottom
      const grooveCenters = [0.19, 0.35, 0.51, 0.67, 0.82];
      let grooveDepth = 0;
      for (const gc of grooveCenters) {
        const d = Math.abs(t - gc) / 0.028;
        if (d < 1) {
          grooveDepth = Math.max(grooveDepth, 0.5 * (1 + Math.cos(d * Math.PI)));
        }
      }

      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const p = 2.7;
      const superSin = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / p);
      const superCos = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / p);

      const wallFactor = 1.0 + (cosT > 0 ? 0.095 * cosT : -0.015);
      const grooveInset =
        grooveDepth * (0.048 * Math.pow(Math.abs(sinT), 1.2) + (cosT > 0.35 ? 0.022 : 0));

      const treadWave =
        cosT > 0.6 ? Math.sin(t * Math.PI * 18) * 0.007 * (cosT - 0.6) : 0;

      const z = zCenter + superSin * (halfW * wallFactor - grooveInset);
      const y =
        yMid -
        superCos * (thick * 0.5 - grooveDepth * (cosT > 0.25 ? 0.018 : 0)) +
        treadWave;

      const endTaper = smoothstep(0.0, 0.035, t) * smoothstep(1.0, 0.965, t);
      return new THREE.Vector3(
        x,
        yMid + (y - yMid) * (0.35 + 0.65 * endTaper),
        zCenter + (z - zCenter) * (0.28 + 0.72 * endTaper),
      );
    },
    'parametric',
    3,
    1,
  );
}

/**
 * 2. Dark Navy Midsole Rim / Welt Band
 */
function buildMidsoleRimGeometry(): THREE.BufferGeometry {
  const uSegs = 88;
  const vSegs = 12;

  return buildSurfaceGrid(uSegs, vSegs, (u, v) => {
    const theta = u * Math.PI * 2;
    const side: 1 | -1 = theta <= Math.PI ? 1 : -1;
    const tRaw = side === 1 ? theta / Math.PI : 2 - theta / Math.PI;
    const t = clamp01(tRaw);

    const x = SHOE_MIN_X + t * SHOE_LENGTH;
    const { zLateral, zMedial } = soleBoundsAt(t);
    const zCenter = (zLateral + zMedial) * 0.5;
    const zBase = side === 1 ? zLateral : zMedial;
    const ySoleTop = soleBottomYAt(t) + soleThicknessAt(t);

    const phi = (v - 0.5) * Math.PI;
    const bandHeight = 0.024;
    const rimBulge = Math.max(0, Math.cos(phi));

    return new THREE.Vector3(
      x * (1 + 0.008 * rimBulge),
      ySoleTop + 0.008 + Math.sin(phi) * bandHeight,
      zCenter + (zBase - zCenter) * (1 + 0.045 * rimBulge),
    );
  });
}

/**
 * 3. Engineered Knit Mesh Upper (Seamless throat junction + rounded toe box + uniform knit UVs)
 */
function buildUpperMeshGeometries(): THREE.BufferGeometry[] {
  const geometries: THREE.BufferGeometry[] = [];

  // A. Vamp & Toe Box (t from 0.405 to 1.0)
  const vampGeo = buildSurfaceGrid(
    48,
    30,
    (u, v) => {
      const t = 0.405 + u * 0.595;
      const x = SHOE_MIN_X + t * SHOE_LENGTH;
      const { zLateral, zMedial } = soleBoundsAt(t);
      const zCenter = (zLateral + zMedial) * 0.5;
      const halfW = (zLateral - zMedial) * 0.5;
      const ySole = soleBottomYAt(t) + soleThicknessAt(t) + 0.01;
      const yTop = upperTopYAt(t);

      const angle = (v - 0.5) * Math.PI;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);

      const z = zCenter + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * halfW;
      const y = ySole + Math.pow(Math.max(0, cosA), 0.72) * (yTop - ySole);

      return new THREE.Vector3(x, y, z);
    },
    'knit',
  );
  geometries.push(vampGeo);

  // B. Lateral & Medial Quarter Panels + Heel Counter Wrap (t from 0.01 to 0.44, seamlessly blending onto vamp cross-section)
  const quarterGeo = buildSurfaceGrid(
    60,
    24,
    (u, v) => {
      const distFromBack = Math.abs(u - 0.5) * 2;
      const sideSign = u < 0.5 ? 1 : -1;

      const t = Math.pow(distFromBack, 1.18) * 0.44;
      const xRaw = SHOE_MIN_X + t * SHOE_LENGTH;

      const { zLateral, zMedial } = soleBoundsAt(t);
      const zCenter = (zLateral + zMedial) * 0.5;
      const halfW = (zLateral - zMedial) * 0.5;

      const heelSweep =
        sideSign * Math.sin(Math.min(1, distFromBack / 0.1) * (Math.PI * 0.5));
      const sideBlend = distFromBack < 0.1 ? heelSweep : sideSign;

      const ySole = soleBottomYAt(t) + soleThicknessAt(t) - 0.004;
      const yRim = collarRimYAt(Math.min(t, 0.41));

      const rimPullIn = 0.18 + collarHalfWidthFactor(Math.min(t, 0.415)) * 0.7;
      const soleEdgeZ = zCenter + sideBlend * halfW * 1.02;
      const rimEdgeZ = zCenter + sideBlend * halfW * rimPullIn;

      const yQuarter = ySole + v * (yRim - ySole);
      const bellyCurve = Math.sin(v * Math.PI) * 0.022;
      const zQuarter =
        soleEdgeZ + (rimEdgeZ - soleEdgeZ) * Math.pow(v, 1.35) + sideBlend * bellyCurve;

      // Exact matching vamp cross-section at (t, v) so both sides seal with zero gap
      const vampAngle = (1 - v) * (Math.PI * 0.5) * sideBlend;
      const sinA = Math.sin(vampAngle);
      const cosA = Math.cos(vampAngle);
      const zVampMatch = zCenter + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * halfW;
      const yVampMatch = ySole + Math.pow(Math.max(0, cosA), 0.72) * (upperTopYAt(t) - ySole);

      const throatBlend = smoothstep(0.3, 0.408, t);
      const y = yQuarter + (yVampMatch - yQuarter) * throatBlend;
      const z = zQuarter + (zVampMatch - zQuarter) * throatBlend;

      const heelBackBias =
        (1 - smoothstep(0.0, 0.14, t)) * (-0.022 * Math.sin(v * Math.PI * 0.85) - 0.015 * (1 - v));

      return new THREE.Vector3(xRaw + heelBackBias, y, z);
    },
    'knit',
  );
  geometries.push(quarterGeo);

  return geometries;
}

/**
 * 4. Coral-Pink Padded Collar Cuff & Interior Wall Lining
 */
function buildCollarLiningGeometries(): THREE.BufferGeometry[] {
  const geometries: THREE.BufferGeometry[] = [];

  const lipPoints: THREE.Vector3[] = [];
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const distFromBack = Math.abs(u - 0.5) * 2;
    const t = 0.015 + Math.pow(distFromBack, 1.15) * 0.405;
    const sideSign: 1 | -1 = u < 0.5 ? 1 : -1;
    const { zLateral, zMedial } = soleBoundsAt(t);
    const zCenter = (zLateral + zMedial) * 0.5;
    const halfW = (zLateral - zMedial) * 0.5;

    let z: number;
    if (distFromBack < 0.14) {
      const ang = ((0.5 - u) / 0.14) * (Math.PI / 2);
      z = zCenter + Math.sin(ang) * halfW * 0.18;
    } else {
      z = zCenter + sideSign * halfW * (0.14 + collarHalfWidthFactor(Math.min(t, 0.415)) * 0.74);
    }

    const x = SHOE_MIN_X + t * SHOE_LENGTH + (1 - smoothstep(0.0, 0.1, t)) * 0.015;
    const y = collarRimYAt(Math.min(t, 0.41)) + 0.008 - smoothstep(0.37, 0.42, t) * 0.018;
    lipPoints.push(new THREE.Vector3(x, y, z));
  }
  const lipCurve = new THREE.CatmullRomCurve3(lipPoints);
  geometries.push(new THREE.TubeGeometry(lipCurve, 64, 0.034, 12, false));

  const innerWallGeo = buildSurfaceGrid(
    48,
    14,
    (u, v) => {
      const distFromBack = Math.abs(u - 0.5) * 2;
      const t = 0.02 + Math.pow(distFromBack, 1.15) * 0.4;
      const sideSign = u < 0.5 ? 1 : -1;
      const { zLateral, zMedial } = soleBoundsAt(t);
      const zCenter = (zLateral + zMedial) * 0.5;
      const halfW = (zLateral - zMedial) * 0.5;

      const sweep = distFromBack < 0.18 ? Math.sin(((0.5 - u) / 0.18) * (Math.PI / 2)) : sideSign;
      const yTop = collarRimYAt(Math.min(t, 0.41)) + 0.006;
      const yBottom = soleBottomYAt(t) + soleThicknessAt(t) + 0.02;
      const y = yTop - v * (yTop - yBottom);

      const topZ = zCenter + sweep * halfW * (0.14 + collarHalfWidthFactor(Math.min(t, 0.415)) * 0.72);
      const botZ = zCenter + sweep * halfW * 0.74;
      const z = topZ + (botZ - topZ) * v;

      const heelPillow = (1 - smoothstep(0.0, 0.12, t)) * Math.sin(v * Math.PI) * 0.04;
      const x = SHOE_MIN_X + t * SHOE_LENGTH + heelPillow;

      return new THREE.Vector3(x, y, z);
    },
    'parametric',
    2.0,
    1.0,
  );
  geometries.push(innerWallGeo);

  return geometries;
}

/**
 * 5. Contoured Memory Foam Insole
 */
function buildInsoleGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = 0.06 + (i / steps) * 0.88;
    const x = SHOE_MIN_X + t * SHOE_LENGTH;
    const { zLateral } = soleBoundsAt(t);
    const z = zLateral * 0.72;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = steps; i >= 0; i--) {
    const t = 0.06 + (i / steps) * 0.88;
    const x = SHOE_MIN_X + t * SHOE_LENGTH;
    const { zMedial } = soleBoundsAt(t);
    const z = zMedial * 0.72;
    shape.lineTo(x, z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = clamp01((x - SHOE_MIN_X) / SHOE_LENGTH);
    const baseSoleTop = soleBottomYAt(t) + soleThicknessAt(t) + 0.022;
    pos.setY(i, y + baseSoleTop);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 6. Tongue, Coral Edge Trim, Center Striped Pull Strap & Flush "SKECHERS" Badge
 */
function buildTongueParts(
  textures: ProceduralTextureSet,
  navyMat: THREE.MeshStandardMaterial,
  coralMat: THREE.MeshStandardMaterial,
) {
  const meshes: THREE.Mesh[] = [];

  // Curved knit tongue emerging gently above the collar throat & tucking cleanly inside both sides
  const tongueGeo = buildSurfaceGrid(
    22,
    16,
    (u, v) => {
      const t = 0.35 + u * 0.41;
      const lat = (v - 0.5) * 2;
      const p = getInstepPoint(t, lat * 0.36);
      const crestBoost = (1 - smoothstep(0.0, 0.42, u)) * 0.068 * (1 - lat * lat * 0.55);
      const sideTuck = Math.pow(Math.abs(lat), 2.2) * 0.028;
      p.y += crestBoost + 0.012 - sideTuck;
      return p;
    },
    'knit',
  );
  const tongueMesh = new THREE.Mesh(tongueGeo, navyMat);
  meshes.push(tongueMesh);

  // Coral inner piping along top edge of the tongue tucked into the collar seam
  const pipingPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const lat = -0.34 + (i / 14) * 0.68;
    const normLat = lat / 0.34;
    const t = 0.352 + Math.pow(Math.abs(normLat), 1.6) * 0.035;
    const p = getInstepPoint(t, lat);
    p.y += 0.075 * (1 - normLat * normLat * 0.6) - Math.pow(Math.abs(normLat), 2.2) * 0.022;
    p.x -= 0.01;
    pipingPts.push(p);
  }
  const pipingGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipingPts), 24, 0.013, 8, false);
  meshes.push(new THREE.Mesh(pipingGeo, coralMat));

  // Center Navy + Coral Striped Webbing Strap sitting proudly ON the tongue & vamp
  const strapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14203e'),
    map: textures.tongueStrapMap,
    roughness: 0.7,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const strapGeo = buildSurfaceGrid(28, 6, (u, v) => {
    const lat = (v - 0.5) * 0.14;
    if (u < 0.14) {
      const loopFrac = u / 0.14;
      const p = getInstepPoint(0.345 - Math.sin(loopFrac * Math.PI) * 0.015, lat);
      p.y += 0.092 + Math.sin(loopFrac * Math.PI) * 0.036;
      p.x -= Math.sin(loopFrac * Math.PI) * 0.018;
      return p;
    }
    const t = 0.345 + ((u - 0.14) / 0.86) * 0.435;
    const p = getInstepPoint(t, lat);
    const crestBoost = (1 - smoothstep(0.345, 0.48, t)) * 0.075;
    p.y += crestBoost + 0.03;
    return p;
  });

  const strapUv = strapGeo.attributes.uv;
  for (let i = 0; i < strapUv.count; i++) {
    const uVal = strapUv.getX(i);
    const vVal = strapUv.getY(i);
    strapUv.setXY(i, vVal, uVal);
  }
  strapUv.needsUpdate = true;
  meshes.push(new THREE.Mesh(strapGeo, strapMat));

  // Rubberized "SKECHERS" badge sitting flush on the upper tongue slope
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.tongueBadgeMap,
    roughness: 0.4,
    metalness: 0.12,
  });
  const badgeGeo = new THREE.BoxGeometry(0.095, 0.012, 0.21);
  const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);

  const pA = getInstepPoint(0.385, 0);
  const pB = getInstepPoint(0.445, 0);
  const mid = pA.clone().lerp(pB, 0.5);
  const tangentAngle = Math.atan2(pB.y - pA.y, pB.x - pA.x);

  badgeMesh.position.set(mid.x, mid.y + 0.068, mid.z);
  badgeMesh.rotation.z = tangentAngle - 0.15;
  meshes.push(badgeMesh);

  return { meshes, primaryMaterials: [tongueMesh.material as THREE.MeshStandardMaterial, strapMat] };
}

/**
 * 7. Eyestay Trim Strips & 5 Pairs of Visible Coral Lace Loops
 */
function buildEyestayAndLoops(
  eyestayMat: THREE.MeshStandardMaterial,
  coralLoopMat: THREE.MeshStandardMaterial,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];

  for (const side of [1, -1] as const) {
    // Matte navy synthetic eyestay overlay strips clearly proud of the vamp knit
    const stripGeo = buildSurfaceGrid(24, 6, (u, v) => {
      const t = 0.42 + u * 0.37;
      const latCenter = side * (0.44 - u * 0.06);
      const lat = latCenter + (v - 0.5) * side * 0.12;
      const p = getInstepPoint(t, lat);
      const crestBoost = (1 - smoothstep(0.42, 0.5, t)) * 0.025;
      p.y += crestBoost + 0.018;
      p.z += side * 0.008;
      return p;
    });
    meshes.push(new THREE.Mesh(stripGeo, eyestayMat));

    // 5 prominent coral-pink fabric lace loops protruding along the eyestay edge
    const loopStations = [0.46, 0.535, 0.61, 0.685, 0.76];
    for (const tLoop of loopStations) {
      const anchor = getInstepPoint(tLoop, side * 0.38);
      const loopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(anchor.x - 0.014, anchor.y + 0.014, anchor.z + side * 0.024),
        new THREE.Vector3(anchor.x, anchor.y + 0.042, anchor.z - side * 0.024),
        new THREE.Vector3(anchor.x + 0.014, anchor.y + 0.014, anchor.z + side * 0.024),
      ]);
      const loopGeo = new THREE.TubeGeometry(loopCurve, 12, 0.0105, 8, false);
      meshes.push(new THREE.Mesh(loopGeo, coralLoopMat));
    }
  }

  return meshes;
}

/**
 * 8. Bungee Criss-Cross Elastic Laces threading cleanly through the coral loops
 */
function buildBungeeLaces(bungeeMat: THREE.MeshStandardMaterial): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  const stations = [0.46, 0.535, 0.61, 0.685, 0.76];

  const getEyeletPos = (idx: number, side: 1 | -1) => {
    const t = stations[idx];
    const p = getInstepPoint(t, side * 0.36);
    p.y += 0.036 + (idx === 0 ? 0.018 : 0);
    return p;
  };

  // Bottom bar across toe-end eyelets
  {
    const pL = getEyeletPos(4, 1);
    const pR = getEyeletPos(4, -1);
    const pMid = getInstepPoint(stations[4], 0);
    pMid.y += 0.048;
    const barGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pL, pMid, pR]), 18, 0.011, 8, false);
    meshes.push(new THREE.Mesh(barGeo, bungeeMat));
  }

  // Criss-cross X segments
  for (let i = 0; i < stations.length - 1; i++) {
    const tMid = (stations[i] + stations[i + 1]) * 0.5;
    const midBridgeA = getInstepPoint(tMid, 0);
    midBridgeA.y += 0.048 + (i === 0 ? 0.016 : 0);
    const midBridgeB = midBridgeA.clone();
    midBridgeB.y += 0.012;

    const c1 = new THREE.CatmullRomCurve3([
      getEyeletPos(i, 1),
      midBridgeA,
      getEyeletPos(i + 1, -1),
    ]);
    meshes.push(new THREE.Mesh(new THREE.TubeGeometry(c1, 20, 0.0105, 8, false), bungeeMat));

    const c2 = new THREE.CatmullRomCurve3([
      getEyeletPos(i, -1),
      midBridgeB,
      getEyeletPos(i + 1, 1),
    ]);
    meshes.push(new THREE.Mesh(new THREE.TubeGeometry(c2, 20, 0.0105, 8, false), bungeeMat));
  }

  // Top lock bar
  {
    const pL = getEyeletPos(0, 1);
    const pR = getEyeletPos(0, -1);
    const pMid = getInstepPoint(stations[0], 0);
    pMid.y += 0.064;
    const topBarGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pL, pMid, pR]), 18, 0.011, 8, false);
    meshes.push(new THREE.Mesh(topBarGeo, bungeeMat));
  }

  return meshes;
}

/**
 * 9. Iconic Metallic Silver 'S' Logo with Coral Backing Outline
 */
function buildSideLogo(
  silverMat: THREE.MeshStandardMaterial,
  coralBackingMat: THREE.MeshStandardMaterial,
): THREE.Mesh[] {
  const sShape = new THREE.Shape();
  sShape.moveTo(-0.11, -0.065);
  sShape.lineTo(0.055, -0.065);
  sShape.quadraticCurveTo(0.115, -0.065, 0.12, -0.018);
  sShape.quadraticCurveTo(0.122, 0.022, 0.065, 0.025);
  sShape.lineTo(-0.042, 0.025);
  sShape.lineTo(-0.036, 0.042);
  sShape.lineTo(0.095, 0.042);
  sShape.lineTo(0.115, 0.072);
  sShape.lineTo(-0.045, 0.072);
  sShape.quadraticCurveTo(-0.105, 0.072, -0.108, 0.025);
  sShape.quadraticCurveTo(-0.11, -0.015, -0.052, -0.018);
  sShape.lineTo(0.055, -0.018);
  sShape.lineTo(0.048, -0.036);
  sShape.lineTo(-0.092, -0.036);
  sShape.closePath();

  const frontGeo = new THREE.ExtrudeGeometry(sShape, {
    depth: 0.013,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });

  const backGeo = new THREE.ExtrudeGeometry(sShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });

  const tLogo = 0.275;
  const xLogo = SHOE_MIN_X + tLogo * SHOE_LENGTH;
  const { zLateral } = soleBoundsAt(tLogo);
  const ySole = soleBottomYAt(tLogo) + soleThicknessAt(tLogo);
  const yLogo = ySole + 0.165;

  const frontMesh = new THREE.Mesh(frontGeo, silverMat);
  const backMesh = new THREE.Mesh(backGeo, coralBackingMat);

  const placeLogo = (mesh: THREE.Mesh, zExtra: number) => {
    mesh.position.set(xLogo, yLogo, zLateral * 0.91 + zExtra);
    mesh.rotation.y = 0.09;
    mesh.rotation.x = -0.16;
    mesh.rotation.z = 0.06;
  };
  placeLogo(backMesh, -0.004);
  placeLogo(frontMesh, 0.004);

  return [frontMesh, backMesh];
}

export function createSneakerAssembly(textures: ProceduralTextureSet): SneakerAssembly {
  const root = new THREE.Group();
  root.name = 'sneaker_root';

  const parts = {} as Record<ShoePartId, ShoePartHandle>;
  const interactableMeshes: THREE.Mesh[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const box = new THREE.Box3();
  const center = new THREE.Vector3();

  const registerPart = (
    id: ShoePartId,
    meshes: THREE.Mesh[],
    primaryMaterials: THREE.MeshStandardMaterial[],
  ) => {
    const def = SHOE_PARTS.find((p) => p.id === id)!;
    const group = new THREE.Group();
    group.name = `part_${id}`;

    box.makeEmpty();
    for (const m of meshes) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.partId = id;
      m.updateMatrixWorld(true);
      box.expandByObject(m);
      interactableMeshes.push(m);
      disposableGeometries.push(m.geometry);
    }

    box.getCenter(center);
    const basePosition = center.clone();

    for (const m of meshes) {
      m.position.sub(basePosition);
      group.add(m);
    }
    group.position.copy(basePosition);
    root.add(group);

    parts[id] = {
      id,
      group,
      meshes,
      primaryMaterials,
      baseColorHex: def.defaultColor,
      basePosition,
    };
  };

  const upperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#121e3b'),
    map: textures.knitColor,
    bumpMap: textures.knitBump,
    bumpScale: 0.022,
    roughness: 0.9,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  disposableMaterials.push(upperMat);

  const collarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f28489'),
    bumpMap: textures.collarBump,
    bumpScale: 0.008,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  disposableMaterials.push(collarMat);

  const outsoleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e5ea'),
    bumpMap: textures.foamBump,
    bumpScale: 0.01,
    roughness: 0.74,
    metalness: 0.02,
  });
  disposableMaterials.push(outsoleMat);

  const midsoleRimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#121d38'),
    roughness: 0.42,
    metalness: 0.08,
  });
  disposableMaterials.push(midsoleRimMat);

  const eyestayMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#111a33'),
    roughness: 0.34,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  disposableMaterials.push(eyestayMat);

  const loopCoralMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f28489'),
    roughness: 0.72,
    metalness: 0.03,
  });
  disposableMaterials.push(loopCoralMat);

  const bungeeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#485470'),
    map: textures.bungeeMap,
    roughness: 0.74,
    metalness: 0.05,
  });
  disposableMaterials.push(bungeeMat);

  const silverLogoMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d9dee6'),
    roughness: 0.2,
    metalness: 0.9,
  });
  disposableMaterials.push(silverLogoMat);

  const logoCoralBackingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ee7c82'),
    roughness: 0.48,
    metalness: 0.1,
  });
  disposableMaterials.push(logoCoralBackingMat);

  const insoleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ee7c82'),
    bumpMap: textures.collarBump,
    bumpScale: 0.006,
    roughness: 0.85,
    metalness: 0.02,
  });
  disposableMaterials.push(insoleMat);

  registerPart('outsole', [new THREE.Mesh(buildOutsoleGeometry(), outsoleMat)], [outsoleMat]);
  registerPart('midsole_rim', [new THREE.Mesh(buildMidsoleRimGeometry(), midsoleRimMat)], [midsoleRimMat]);

  const upperGeos = buildUpperMeshGeometries();
  registerPart(
    'upper_mesh',
    upperGeos.map((g) => new THREE.Mesh(g, upperMat)),
    [upperMat],
  );

  const collarGeos = buildCollarLiningGeometries();
  registerPart(
    'collar_lining',
    collarGeos.map((g) => new THREE.Mesh(g, collarMat)),
    [collarMat],
  );

  registerPart('insole', [new THREE.Mesh(buildInsoleGeometry(), insoleMat)], [insoleMat]);

  const tongueMat = upperMat.clone();
  disposableMaterials.push(tongueMat);
  const tongueResult = buildTongueParts(textures, tongueMat, collarMat);
  disposableMaterials.push(...tongueResult.primaryMaterials);
  registerPart('tongue_strap', tongueResult.meshes, tongueResult.primaryMaterials);

  const eyestayMeshes = buildEyestayAndLoops(eyestayMat, loopCoralMat);
  registerPart('eyestay_trim', eyestayMeshes, [eyestayMat]);

  const bungeeMeshes = buildBungeeLaces(bungeeMat);
  registerPart('bungee_laces', bungeeMeshes, [bungeeMat]);

  const logoMeshes = buildSideLogo(silverLogoMat, logoCoralBackingMat);
  registerPart('side_logo', logoMeshes, [silverLogoMat]);

  return {
    root,
    parts,
    interactableMeshes,
    dispose: () => {
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
    },
  };
}
