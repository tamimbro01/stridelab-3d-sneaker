import { useCallback, useState } from 'react';
import { ControlOverlay } from './components/ControlOverlay';
import { ShoeViewport, type GizmoMode } from './components/ShoeViewport';
import {
  clampOffset,
  createInitialPartsState,
  isolatePart,
  resetSinglePart,
  togglePartVisibility,
  type CameraPresetId,
  type ShoePartId,
  type ShoePartsState,
  type Vec3Tuple,
} from './shoe/parts';

export default function App() {
  const [partsState, setPartsState] = useState<ShoePartsState>(() => createInitialPartsState());
  const [selectedPartId, setSelectedPartId] = useState<ShoePartId | null>(null);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('orbit');
  const [autoRotate, setAutoRotate] = useState(false);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    id: CameraPresetId;
    seq: number;
  }>({ id: 'hero', seq: 0 });

  const handleSelectPart = useCallback((partId: ShoePartId | null) => {
    setSelectedPartId(partId);
    if (!partId) {
      setGizmoMode('orbit');
    }
  }, []);

  const handleUpdatePartTransform = useCallback(
    (partId: ShoePartId, offset: Vec3Tuple, rotation: Vec3Tuple) => {
      const clamped = clampOffset(offset, 2.2);
      setPartsState((prev) => ({
        ...prev,
        [partId]: {
          ...prev[partId],
          offset: clamped,
          rotation,
        },
      }));
    },
    [],
  );

  const handleCameraPreset = useCallback((id: CameraPresetId) => {
    setCameraPresetRequest((prev) => ({ id, seq: prev.seq + 1 }));
  }, []);

  const handleToggleVisibility = useCallback((id: ShoePartId) => {
    setPartsState((prev) => togglePartVisibility(prev, id));
  }, []);

  const handleIsolatePart = useCallback((id: ShoePartId) => {
    setPartsState((prev) => isolatePart(prev, id));
  }, []);

  const handleChangePartColor = useCallback((id: ShoePartId, hex: string) => {
    setPartsState((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        color: hex,
      },
    }));
  }, []);

  const handleResetPart = useCallback((id: ShoePartId) => {
    setPartsState((prev) => resetSinglePart(prev, id));
  }, []);

  const handleResetAll = useCallback(() => {
    setPartsState(createInitialPartsState());
    setSelectedPartId(null);
    setExplodeAmount(0);
    setGizmoMode('orbit');
    setAutoRotate(false);
    setCameraPresetRequest((prev) => ({ id: 'hero', seq: prev.seq + 1 }));
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#eff2f6]">
      <ShoeViewport
        partsState={partsState}
        selectedPartId={selectedPartId}
        explodeAmount={explodeAmount}
        gizmoMode={gizmoMode}
        autoRotate={autoRotate}
        cameraPresetRequest={cameraPresetRequest}
        onSelectPart={handleSelectPart}
        onUpdatePartTransform={handleUpdatePartTransform}
      />

      <ControlOverlay
        partsState={partsState}
        selectedPartId={selectedPartId}
        explodeAmount={explodeAmount}
        gizmoMode={gizmoMode}
        autoRotate={autoRotate}
        activeCameraPreset={cameraPresetRequest.id}
        onSelectPart={handleSelectPart}
        onExplodeChange={setExplodeAmount}
        onGizmoModeChange={setGizmoMode}
        onAutoRotateToggle={() => setAutoRotate((v) => !v)}
        onCameraPreset={handleCameraPreset}
        onToggleVisibility={handleToggleVisibility}
        onIsolatePart={handleIsolatePart}
        onChangePartColor={handleChangePartColor}
        onResetPart={handleResetPart}
        onResetAll={handleResetAll}
      />
    </main>
  );
}
