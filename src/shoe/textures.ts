import * as THREE from 'three';

export interface ProceduralTextureSet {
  knitColor: THREE.CanvasTexture;
  knitBump: THREE.CanvasTexture;
  collarBump: THREE.CanvasTexture;
  tongueStrapMap: THREE.CanvasTexture;
  tongueBadgeMap: THREE.CanvasTexture;
  bungeeMap: THREE.CanvasTexture;
  foamBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D canvas context for procedural texture');
  }
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createShoeTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Engineered diamond-knit athletic mesh (neutral modulation so material.color tints cleanly)
  const knitSize = 256;
  const [knitColorCanvas, kColCtx] = makeCanvas(knitSize, knitSize);
  const [knitBumpCanvas, kBmpCtx] = makeCanvas(knitSize, knitSize);

  kColCtx.fillStyle = '#d8d8d8';
  kColCtx.fillRect(0, 0, knitSize, knitSize);
  kBmpCtx.fillStyle = '#787878';
  kBmpCtx.fillRect(0, 0, knitSize, knitSize);

  const cellW = 16;
  const cellH = 16;
  for (let row = -1; row <= knitSize / cellH + 1; row++) {
    for (let col = -1; col <= knitSize / cellW + 1; col++) {
      const cx = col * cellW + (row % 2 === 0 ? 0 : cellW * 0.5);
      const cy = row * cellH;

      // Recessed dark breathable mesh pore
      kColCtx.fillStyle = '#383838';
      kColCtx.beginPath();
      kColCtx.ellipse(cx, cy, cellW * 0.25, cellH * 0.22, 0, 0, Math.PI * 2);
      kColCtx.fill();

      kBmpCtx.fillStyle = '#121212';
      kBmpCtx.beginPath();
      kBmpCtx.ellipse(cx, cy, cellW * 0.27, cellH * 0.24, 0, 0, Math.PI * 2);
      kBmpCtx.fill();

      // Raised interlocking knit yarn threads around the pore
      kColCtx.strokeStyle = '#ffffff';
      kColCtx.lineWidth = 2.4;
      kColCtx.beginPath();
      kColCtx.moveTo(cx - cellW * 0.46, cy);
      kColCtx.quadraticCurveTo(cx, cy - cellH * 0.45, cx + cellW * 0.46, cy);
      kColCtx.stroke();

      kColCtx.strokeStyle = '#e8e8e8';
      kColCtx.lineWidth = 2.1;
      kColCtx.beginPath();
      kColCtx.moveTo(cx - cellW * 0.46, cy + cellH * 0.14);
      kColCtx.quadraticCurveTo(cx, cy + cellH * 0.48, cx + cellW * 0.46, cy + cellH * 0.14);
      kColCtx.stroke();

      kBmpCtx.strokeStyle = '#ffffff';
      kBmpCtx.lineWidth = 2.8;
      kBmpCtx.beginPath();
      kBmpCtx.moveTo(cx - cellW * 0.46, cy);
      kBmpCtx.quadraticCurveTo(cx, cy - cellH * 0.45, cx + cellW * 0.46, cy);
      kBmpCtx.stroke();

      kBmpCtx.strokeStyle = '#e0e0e0';
      kBmpCtx.lineWidth = 2.3;
      kBmpCtx.beginPath();
      kBmpCtx.moveTo(cx - cellW * 0.46, cy + cellH * 0.14);
      kBmpCtx.quadraticCurveTo(cx, cy + cellH * 0.48, cx + cellW * 0.46, cy + cellH * 0.14);
      kBmpCtx.stroke();
    }
  }

  const knitColor = configureTexture(new THREE.CanvasTexture(knitColorCanvas), maxAnisotropy, true, 6, 6);
  const knitBump = configureTexture(new THREE.CanvasTexture(knitBumpCanvas), maxAnisotropy, false, 6, 6);

  // 2. Soft collar lining micro-jersey bump
  const collarSize = 128;
  const [collarCanvas, collarCtx] = makeCanvas(collarSize, collarSize);
  collarCtx.fillStyle = '#808080';
  collarCtx.fillRect(0, 0, collarSize, collarSize);
  for (let y = 0; y < collarSize; y += 4) {
    for (let x = 0; x < collarSize; x += 4) {
      const v = 118 + ((x + y) % 8 === 0 ? 32 : -18);
      collarCtx.fillStyle = `rgb(${v},${v},${v})`;
      collarCtx.fillRect(x, y, 2, 3);
    }
  }
  const collarBump = configureTexture(new THREE.CanvasTexture(collarCanvas), maxAnisotropy, false, 14, 6);

  // 3. Navy & coral striped tongue pull webbing
  const [strapCanvas, strapCtx] = makeCanvas(128, 256);
  strapCtx.fillStyle = '#ffffff'; // Multiplied by material color (navy)
  strapCtx.fillRect(0, 0, 128, 256);
  // Subtle ribbed webbing texture
  for (let y = 0; y < 256; y += 4) {
    strapCtx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.06)';
    strapCtx.fillRect(0, y, 128, 2);
  }
  // Center coral-pink stripe with thin darker edge seams
  strapCtx.fillStyle = '#252b3b';
  strapCtx.fillRect(46, 0, 36, 256);
  strapCtx.fillStyle = '#f49094';
  strapCtx.fillRect(51, 0, 26, 256);
  // Center stitch highlight
  strapCtx.fillStyle = '#f9b2b5';
  for (let y = 2; y < 256; y += 10) {
    strapCtx.fillRect(63, y, 2, 5);
  }
  const tongueStrapMap = configureTexture(new THREE.CanvasTexture(strapCanvas), maxAnisotropy, true, 1, 1);

  // 4. Rubberized "SKECHERS" tongue badge
  const [badgeCanvas, badgeCtx] = makeCanvas(256, 96);
  badgeCtx.fillStyle = '#182440';
  badgeCtx.fillRect(0, 0, 256, 96);
  badgeCtx.strokeStyle = '#334673';
  badgeCtx.lineWidth = 4;
  badgeCtx.strokeRect(8, 8, 240, 80);
  badgeCtx.fillStyle = '#e7ecf5';
  badgeCtx.font = '700 32px "Plus Jakarta Sans", Arial, sans-serif';
  badgeCtx.textAlign = 'center';
  badgeCtx.textBaseline = 'middle';
  badgeCtx.fillText('SKECHERS', 128, 50);
  const tongueBadgeMap = configureTexture(new THREE.CanvasTexture(badgeCanvas), maxAnisotropy, true, 1, 1);
  tongueBadgeMap.wrapS = THREE.ClampToEdgeWrapping;
  tongueBadgeMap.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Mottled heather bungee cord texture
  const [bungeeCanvas, bungeeCtx] = makeCanvas(128, 128);
  bungeeCtx.fillStyle = '#bfc6d4';
  bungeeCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 160; i++) {
    const x = (i * 23) % 128;
    const y = (i * 37) % 128;
    bungeeCtx.fillStyle = i % 3 === 0 ? '#ffffff' : '#6c758a';
    bungeeCtx.beginPath();
    bungeeCtx.ellipse(x, y, 6, 3, Math.PI / 4, 0, Math.PI * 2);
    bungeeCtx.fill();
  }
  const bungeeMap = configureTexture(new THREE.CanvasTexture(bungeeCanvas), maxAnisotropy, true, 14, 2);

  // 6. EVA foam outsole micro-grain bump
  const [foamCanvas, foamCtx] = makeCanvas(256, 256);
  foamCtx.fillStyle = '#808080';
  foamCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const shade = 112 + (i % 33);
    foamCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    foamCtx.fillRect(x, y, 2, 2);
  }
  const foamBump = configureTexture(new THREE.CanvasTexture(foamCanvas), maxAnisotropy, false, 6, 3);

  // 7. Soft radial contact shadow under the sneaker
  const [shadowCanvas, shadowCtx] = makeCanvas(256, 256);
  shadowCtx.clearRect(0, 0, 256, 256);
  const grad = shadowCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.52)');
  grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(0.8, 'rgba(15, 23, 42, 0.06)');
  grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  shadowCtx.fillStyle = grad;
  shadowCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  return {
    knitColor,
    knitBump,
    collarBump,
    tongueStrapMap,
    tongueBadgeMap,
    bungeeMap,
    foamBump,
    contactShadowMap,
    dispose: () => {
      knitColor.dispose();
      knitBump.dispose();
      collarBump.dispose();
      tongueStrapMap.dispose();
      tongueBadgeMap.dispose();
      bungeeMap.dispose();
      foamBump.dispose();
      contactShadowMap.dispose();
    },
  };
}
