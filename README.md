<div align="center">

# StrideLab 3D — Interactive Knit Sneaker Studio

**A procedural Three.js 3D sneaker showcase with full mouse orbit, per-part transform gizmos, animated part callouts, exploded layer view, and finish customization.**

![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-1A2749?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)

</div>

---

## Visual Showcase

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/aistudio/OIP__24__0c45e0ab.webp" alt="Original Reference Sneaker" width="100%" />
      <br />
      <sub><b>Original Reference Photo</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/preview-3d.png" alt="Interactive 3D Sneaker in Three.js" width="100%" />
      <br />
      <sub><b>Three.js 3D Model + Part Callout</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/preview-exploded.png" alt="Exploded 9-Layer Anatomy View" width="100%" />
      <br />
      <sub><b>Exploded 9-Part Anatomy</b></sub>
    </td>
  </tr>
</table>

---

## Key Features

- **100% Procedural 3D Sneaker Geometry**: Sculpted anatomical shoe last with seamless lateral/medial quarter panels, diamond-knit mesh bump textures, plush coral padded collar, striped tongue webbing with badge, 5 pairs of coral lace loops, criss-cross bungee cords, brushed metallic `S` logo, navy midsole welt band, and segmented EVA outsole.
- **Full Mouse Control for Every Part**:
  - **Orbit / Zoom / Pan** smoothly around 360°.
  - **Hover & Click Selection** directly on any mesh of the shoe or via the bottom dock.
  - **Move & Rotate Gizmos (`TransformControls`)** to drag or rotate any individual part directly with the mouse.
  - **3D-Tracked Animated Word Callout** projecting smoothly above whichever part is clicked.
- **Exploded Layer View**: Smoothly separate all 9 anatomical sneaker layers vertically and radially with a single slider.
- **Live Material Customization**: Swap curated color finishes per part, hide/show or isolate individual layers, and compare side-by-side with the original reference photo.
- **Camera Angle Presets**: Instant smooth transitions to `3/4 Hero`, `Side`, `Top`, `Heel`, and `Sole` views.

---

## Controllable Shoe Parts

| # | Part Name | Description |
| :--- | :--- | :--- |
| 01 | **Engineered Knit Upper** | Breathable navy diamond-weave athletic mesh |
| 02 | **Coral Padded Collar** | Soft cushioned coral-pink textile cuff & heel pillow |
| 03 | **Tongue & Pull Webbing** | Navy & coral striped pull strap with rubberized badge |
| 04 | **Bungee Criss-Cross Laces** | Stretch elastic slip-on cords with mottled weave |
| 05 | **Eyestay Trim & Lace Loops** | Matte synthetic overlays with 10 coral ribbon loops |
| 06 | **Lateral Metallic S Logo** | Brushed silver S-emblem with coral backing contour |
| 07 | **Memory Foam Insole** | Contoured cushioned footbed inside the shoe cavity |
| 08 | **Navy Midsole Welt Band** | Sculpted dark navy perimeter trim above the outsole |
| 09 | **Segmented EVA Outsole** | Lightweight sculpted off-white flex-groove traction sole |

---

## Mouse Controls

| Action | Control |
| :--- | :--- |
| **Orbit 360°** | Left-click + drag on background |
| **Zoom In / Out** | Mouse scroll wheel |
| **Pan View** | Right-click + drag |
| **Select Part** | Left-click any part of the shoe |
| **Move / Rotate Part** | Select a part → choose **Move Part** or **Rotate Part** → drag 3D gizmo |

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build
```

Run unit tests for the shoe geometry math and part controls:

```bash
npx tsx --test src/shoe/parts.test.ts
```

---

## Project Structure

```text
├── public/assets/           # Reference sneaker photo & 3D preview captures
├── src/
│   ├── components/
│   │   ├── ShoeViewport.tsx     # Three.js scene, lighting, raycasting, TransformControls
│   │   └── ControlOverlay.tsx   # Collapsible bottom studio dock & reference toggle
│   ├── shoe/
│   │   ├── lastMath.ts          # Parametric shoe-last & rocker curve math
│   │   ├── geometry.ts          # 9-part procedural 3D sneaker mesh builder
│   │   ├── textures.ts          # Procedural CanvasTexture PBR & bump maps
│   │   ├── parts.ts             # Part definitions, swatches, camera presets & helpers
│   │   └── parts.test.ts        # Unit tests (node:test)
│   └── App.tsx
└── package.json
```
