import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createSneakerAssembly, type SneakerAssembly } from '../shoe/geometry';
import {
  computePartTargetOffset,
  getCameraPreset,
  getPartDefinition,
  SHOE_PARTS,
  type CameraPresetId,
  type ShoePartId,
  type ShoePartsState,
  type Vec3Tuple,
} from '../shoe/parts';
import { createShoeTextures } from '../shoe/textures';

export type GizmoMode = 'orbit' | 'translate' | 'rotate';

interface ShoeViewportProps {
  partsState: ShoePartsState;
  selectedPartId: ShoePartId | null;
  explodeAmount: number;
  gizmoMode: GizmoMode;
  autoRotate: boolean;
  cameraPresetRequest: { id: CameraPresetId; seq: number };
  onSelectPart: (partId: ShoePartId | null) => void;
  onUpdatePartTransform: (partId: ShoePartId, offset: Vec3Tuple, rotation: Vec3Tuple) => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _emissiveSelect = new THREE.Color('#2d5bff');
const _emissiveHover = new THREE.Color('#4776ff');
const _emissiveZero = new THREE.Color('#000000');

export function ShoeViewport({
  partsState,
  selectedPartId,
  explodeAmount,
  gizmoMode,
  autoRotate,
  cameraPresetRequest,
  onSelectPart,
  onUpdatePartTransform,
}: ShoeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPart, setHoveredPart] = useState<{ id: ShoePartId; x: number; y: number } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs so React UI updates never tear down WebGLRenderer or reset camera
  const partsStateRef = useRef(partsState);
  const selectedPartRef = useRef(selectedPartId);
  const explodeRef = useRef(explodeAmount);
  const gizmoModeRef = useRef(gizmoMode);
  const autoRotateRef = useRef(autoRotate);
  const hoveredPartIdRef = useRef<ShoePartId | null>(null);

  const onSelectPartRef = useRef(onSelectPart);
  const onUpdatePartTransformRef = useRef(onUpdatePartTransform);

  partsStateRef.current = partsState;
  selectedPartRef.current = selectedPartId;
  explodeRef.current = explodeAmount;
  gizmoModeRef.current = gizmoMode;
  autoRotateRef.current = autoRotate;
  onSelectPartRef.current = onSelectPart;
  onUpdatePartTransformRef.current = onUpdatePartTransform;

  const requestRenderRef = useRef<(() => void) | null>(null);
  const syncSelectionGizmoRef = useRef<(() => void) | null>(null);
  const triggerCameraPresetRef = useRef<((id: CameraPresetId) => void) | null>(null);

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0xeff2f6;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.038);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const initialPreset = getCameraPreset('hero');
    camera.position.set(initialPreset.position.x, initialPreset.position.y, initialPreset.position.z);

    // Mandatory studio environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm/Cool 3-point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xd4d9e2, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.85);
    keyLight.position.set(3.4, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.9);
    rimLight.position.set(-4.0, 3.0, -3.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xffffff, 2.2, 3.6, 2.2);
      topSoftbox.position.set(0.4, 3.4, 1.8);
      topSoftbox.lookAt(0, 0.4, 0);
      scene.add(topSoftbox);
    }

    // Procedural Textures & 9-Part Sneaker Assembly
    const textures = createShoeTextures(renderer.capabilities.getMaxAnisotropy());
    const assembly: SneakerAssembly = createSneakerAssembly(textures);
    scene.add(assembly.root);

    // Grounding studio pedestal & soft radial contact shadow
    const shadowGeo = new THREE.PlaneGeometry(3.5, 1.85);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.set(0.03, 0.004, 0);
    scene.add(contactShadow);

    const floorGeo = new THREE.CircleGeometry(14, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.92,
      metalness: 0.0,
    });
    const studioFloor = new THREE.Mesh(floorGeo, floorMat);
    studioFloor.position.y = -0.016;
    studioFloor.receiveShadow = !isSoftwareGl;
    scene.add(studioFloor);

    // Subtle studio ring hairline beneath shoe
    const ringGeo = new THREE.RingGeometry(1.78, 1.8, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const studioRing = new THREE.Mesh(ringGeo, ringMat);
    studioRing.position.y = -0.008;
    scene.add(studioRing);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(initialPreset.target.x, initialPreset.target.y, initialPreset.target.z);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.4;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.3;
    controls.update();

    // TransformControls for mouse dragging / rotating individual shoe parts
    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setSize(0.68);
    transformControls.setSpace('local');
    const transformHelper = transformControls.getHelper();
    scene.add(transformHelper);

    let isGizmoDragging = false;
    let cameraAnimating = false;
    _camGoalPos.copy(camera.position);
    _camGoalTarget.copy(controls.target);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced on-demand render loop with software-WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyPartVisuals(delta: number): boolean {
      let needsAnotherFrame = false;
      const state = partsStateRef.current;
      const explode = explodeRef.current;
      const selected = selectedPartRef.current;
      const hovered = hoveredPartIdRef.current;

      for (const def of SHOE_PARTS) {
        const handle = assembly.parts[def.id];
        const partState = state[def.id];
        handle.group.visible = partState.visible;

        // Sync color swatches onto primary materials
        for (const mat of handle.primaryMaterials) {
          if (def.id === 'tongue_strap') {
            // Only tint the knit tongue mesh (first material), keep strap graphic crisp
            if (mat === handle.primaryMaterials[0]) {
              mat.color.set(partState.color);
            }
          } else {
            mat.color.set(partState.color);
          }
        }

        // Highlight selected or hovered part cleanly
        const isSel = selected === def.id;
        const isHov = hovered === def.id;
        const targetEmissive = isSel ? _emissiveSelect : isHov ? _emissiveHover : _emissiveZero;
        const targetEmissiveIntensity = isSel ? 0.28 : isHov ? 0.18 : 0;

        for (const m of handle.meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive) {
            mat.emissive.copy(targetEmissive);
            mat.emissiveIntensity = targetEmissiveIntensity;
          }
        }

        // Skip damped position overwrite while user is actively dragging this part's gizmo
        if (isGizmoDragging && isSel) {
          continue;
        }

        const off = computePartTargetOffset(def, explode, partState.offset);
        _targetPos.set(
          handle.basePosition.x + off.x,
          handle.basePosition.y + off.y,
          handle.basePosition.z + off.z,
        );

        const distSq = handle.group.position.distanceToSquared(_targetPos);
        if (distSq > 1e-6) {
          const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-12 * delta);
          handle.group.position.lerp(_targetPos, alpha);
          if (handle.group.position.distanceToSquared(_targetPos) > 1e-5) {
            needsAnotherFrame = true;
          } else {
            handle.group.position.copy(_targetPos);
          }
        }

        const rxDiff = Math.abs(handle.group.rotation.x - partState.rotation.x);
        const ryDiff = Math.abs(handle.group.rotation.y - partState.rotation.y);
        const rzDiff = Math.abs(handle.group.rotation.z - partState.rotation.z);
        if (rxDiff + ryDiff + rzDiff > 1e-4) {
          const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-12 * delta);
          handle.group.rotation.x = THREE.MathUtils.lerp(handle.group.rotation.x, partState.rotation.x, alpha);
          handle.group.rotation.y = THREE.MathUtils.lerp(handle.group.rotation.y, partState.rotation.y, alpha);
          handle.group.rotation.z = THREE.MathUtils.lerp(handle.group.rotation.z, partState.rotation.z, alpha);
          if (!isSoftwareGl) needsAnotherFrame = true;
        }
      }

      // Fade contact shadow gently when shoe explodes
      shadowMat.opacity = 0.62 * (1 - explode * 0.55);

      return needsAnotherFrame;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        let more = applyPartVisuals(delta);

        if (cameraAnimating) {
          const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-8.5 * delta);
          camera.position.lerp(_camGoalPos, alpha);
          controls.target.lerp(_camGoalTarget, alpha);
          if (
            camera.position.distanceToSquared(_camGoalPos) < 1e-4 &&
            controls.target.distanceToSquared(_camGoalTarget) < 1e-4
          ) {
            camera.position.copy(_camGoalPos);
            controls.target.copy(_camGoalTarget);
            cameraAnimating = false;
          } else {
            more = true;
          }
        }

        const shouldAutoRotate =
          autoRotateRef.current && !isSoftwareGl && !isGizmoDragging && gizmoModeRef.current === 'orbit';
        controls.autoRotate = shouldAutoRotate;

        const controlsChanged = controls.update();
        if (shouldAutoRotate || controlsChanged) {
          more = true;
        }

        renderer.render(scene, camera);

        // Update 3D-anchored animated part name callout directly via DOM ref (zero React re-renders)
        const calloutEl = calloutRef.current;
        const activeId = selectedPartRef.current;
        if (calloutEl && activeId) {
          const handle = assembly.parts[activeId];
          if (handle && handle.group.visible) {
            _vec3.copy(handle.group.position);
            _vec3.y += 0.24;
            _vec3.project(camera);
            const cw = container?.clientWidth || window.innerWidth;
            const ch = container?.clientHeight || window.innerHeight;
            const sx = ((_vec3.x + 1) * 0.5) * cw;
            const sy = ((-_vec3.y + 1) * 0.5) * ch;
            const clampedX = Math.max(115, Math.min(cw - 115, sx));
            const clampedY = Math.max(88, Math.min(ch - 210, sy));
            calloutEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
            calloutEl.style.opacity = _vec3.z <= 1 ? '1' : '0';
          } else {
            calloutEl.style.opacity = '0';
          }
        }

        const done = () => {
          renderBusy = false;
          if (renderDirty || more) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    const syncSelectionGizmo = () => {
      const sel = selectedPartRef.current;
      const mode = gizmoModeRef.current;
      if (sel && mode !== 'orbit') {
        const handle = assembly.parts[sel];
        if (handle.group.visible) {
          transformControls.setMode(mode);
          transformControls.attach(handle.group);
          requestRender();
          return;
        }
      }
      transformControls.detach();
      requestRender();
    };
    syncSelectionGizmoRef.current = syncSelectionGizmo;

    triggerCameraPresetRef.current = (id: CameraPresetId) => {
      const preset = getCameraPreset(id);
      _camGoalPos.set(preset.position.x, preset.position.y, preset.position.z);
      _camGoalTarget.set(preset.target.x, preset.target.y, preset.target.z);
      cameraAnimating = true;
      requestRender();
    };

    controls.addEventListener('start', () => {
      cameraAnimating = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    transformControls.addEventListener('dragging-changed', (event) => {
      isGizmoDragging = Boolean(event.value);
      controls.enabled = !isGizmoDragging;
      if (!isGizmoDragging && selectedPartRef.current) {
        const id = selectedPartRef.current;
        const handle = assembly.parts[id];
        const def = getPartDefinition(id);
        const exp = explodeRef.current;
        const newOffset: Vec3Tuple = {
          x: Number((handle.group.position.x - handle.basePosition.x - def.explodeVector.x * exp).toFixed(3)),
          y: Number((handle.group.position.y - handle.basePosition.y - def.explodeVector.y * exp).toFixed(3)),
          z: Number((handle.group.position.z - handle.basePosition.z - def.explodeVector.z * exp).toFixed(3)),
        };
        const newRot: Vec3Tuple = {
          x: Number(handle.group.rotation.x.toFixed(3)),
          y: Number(handle.group.rotation.y.toFixed(3)),
          z: Number(handle.group.rotation.z.toFixed(3)),
        };
        onUpdatePartTransformRef.current(id, newOffset, newRot);
      }
      requestRender();
    });

    transformControls.addEventListener('change', () => {
      requestRender();
    });

    // Raycasting for mouse hover & click-to-select every part
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTime = 0;

    const getIntersectedPart = (clientX: number, clientY: number): ShoePartId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        assembly.interactableMeshes.filter((m) => m.parent?.visible !== false),
        false,
      );
      if (hits.length > 0) {
        return (hits[0].object.userData.partId as ShoePartId) ?? null;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isGizmoDragging) return;
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const hitPart = getIntersectedPart(e.clientX, e.clientY);
      if (hitPart !== hoveredPartIdRef.current) {
        hoveredPartIdRef.current = hitPart;
        requestRender();
      }
      if (hitPart) {
        const rect = renderer.domElement.getBoundingClientRect();
        setHoveredPart({
          id: hitPart,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredPart(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (isGizmoDragging) return;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 5) return; // Was an orbit/pan drag, not a click
      // Ignore if clicking gizmo axis
      if (transformControls.axis !== null) return;

      const hitPart = getIntersectedPart(e.clientX, e.clientY);
      onSelectPartRef.current(hitPart);
    };

    const handlePointerLeave = () => {
      if (hoveredPartIdRef.current !== null) {
        hoveredPartIdRef.current = null;
        setHoveredPart(null);
        requestRender();
      }
    };

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was paused. Reload to restore.');
    };

    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointermove', handlePointerMove);
    dom.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('pointerleave', handlePointerLeave);
    dom.addEventListener('webglcontextlost', handleContextLost);
    dom.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize);

    // Initial render
    applyPartVisuals(0.016);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('pointerleave', handlePointerLeave);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      dom.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      transformControls.dispose();
      assembly.dispose();
      textures.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  // Re-render & sync gizmo whenever React state changes
  useEffect(() => {
    syncSelectionGizmoRef.current?.();
  }, [selectedPartId, gizmoMode, partsState]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [partsState, explodeAmount, autoRotate, selectedPartId]);

  useEffect(() => {
    if (cameraPresetRequest.seq > 0) {
      triggerCameraPresetRef.current?.(cameraPresetRequest.id);
    }
  }, [cameraPresetRequest]);

  const hoveredDef = hoveredPart ? getPartDefinition(hoveredPart.id) : null;
  const selectedDef = selectedPartId ? getPartDefinition(selectedPartId) : null;
  const selectedWords = selectedDef ? selectedDef.name.split(' ') : [];

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#eff2f6]"
      data-testid="shoe-viewport"
      data-selected-part={selectedPartId ?? 'none'}
      data-gizmo-mode={gizmoMode}
      data-explode={explodeAmount.toFixed(2)}
    >
      {/* Dedicated empty Three.js mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* 3D-tracked Animated Word Reveal when clicking any shoe part */}
      <div
        ref={calloutRef}
        className="pointer-events-none absolute top-0 left-0 z-10 will-change-transform"
        style={{ opacity: selectedDef ? 1 : 0 }}
      >
        <AnimatePresence mode="wait">
          {selectedDef && (
            <motion.div
              key={selectedDef.id}
              data-testid="selected-part-callout"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              <div className="rounded-xl border border-slate-300/90 bg-white/95 px-3.5 py-2 shadow-md">
                <div className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm font-bold tracking-tight text-slate-900">
                  {selectedWords.map((word, idx) => (
                    <motion.span
                      key={`${selectedDef.id}-${idx}-${word}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: idx * 0.055,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </div>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.32, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-1 h-0.5 w-full origin-left rounded-full bg-[#1a2749]"
                />
              </div>
              <motion.div
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.22, delay: 0.05 }}
                className="h-4 w-px origin-top bg-[#1a2749]/60"
              />
              <span className="h-1.5 w-1.5 rounded-full bg-[#1a2749]" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hovered part subtle floating label (never steals mouse input) */}
      {hoveredPart && hoveredDef && hoveredPart.id !== selectedPartId && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-slate-300/90 bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-900 shadow-sm"
          style={{
            left: Math.min(window.innerWidth - 180, hoveredPart.x + 14),
            top: Math.max(16, hoveredPart.y - 34),
          }}
        >
          {hoveredDef.name}
        </div>
      )}

      {/* Graceful fallback if WebGL fails */}
      {webglError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#eff2f6] p-6 text-center">
          <img
            src="/assets/aistudio/OIP__24__0c45e0ab.webp"
            alt="Navy and coral athletic knit sneaker reference"
            className="mb-4 max-h-56 rounded-xl object-contain shadow-sm"
          />
          <p className="text-sm font-medium text-slate-800">{webglError}</p>
        </div>
      )}
    </div>
  );
}
