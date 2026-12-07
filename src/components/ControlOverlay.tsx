import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Focus,
  Image as ImageIcon,
  Move,
  Orbit,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  getPartDefinition,
  SHOE_PARTS,
  type CameraPresetId,
  type ShoePartId,
  type ShoePartsState,
} from '../shoe/parts';
import type { GizmoMode } from './ShoeViewport';

interface ControlOverlayProps {
  partsState: ShoePartsState;
  selectedPartId: ShoePartId | null;
  explodeAmount: number;
  gizmoMode: GizmoMode;
  autoRotate: boolean;
  activeCameraPreset: CameraPresetId;
  onSelectPart: (id: ShoePartId | null) => void;
  onExplodeChange: (value: number) => void;
  onGizmoModeChange: (mode: GizmoMode) => void;
  onAutoRotateToggle: () => void;
  onCameraPreset: (id: CameraPresetId) => void;
  onToggleVisibility: (id: ShoePartId) => void;
  onIsolatePart: (id: ShoePartId) => void;
  onChangePartColor: (id: ShoePartId, hex: string) => void;
  onResetPart: (id: ShoePartId) => void;
  onResetAll: () => void;
}

export function ControlOverlay({
  partsState,
  selectedPartId,
  explodeAmount,
  gizmoMode,
  autoRotate,
  activeCameraPreset,
  onSelectPart,
  onExplodeChange,
  onGizmoModeChange,
  onAutoRotateToggle,
  onCameraPreset,
  onToggleVisibility,
  onIsolatePart,
  onChangePartColor,
  onResetPart,
  onResetAll,
}: ControlOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [refImgFailed, setRefImgFailed] = useState(false);

  const selectedDef = selectedPartId ? getPartDefinition(selectedPartId) : null;
  const selectedState = selectedPartId ? partsState[selectedPartId] : null;
  const isOnlySelectedVisible = selectedPartId
    ? SHOE_PARTS.every((p) => (p.id === selectedPartId ? partsState[p.id].visible : !partsState[p.id].visible))
    : false;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top Row: Minimal Title (Top-Left) + Optional Reference Card (Top-Right) */}
      <div className="flex items-start justify-between gap-4 p-4 sm:p-5">
        <div className="pointer-events-auto rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              StrideLab 3D
            </h1>
            <button
              type="button"
              onClick={() => setShowReference((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                showReference
                  ? 'border-[#1a2749] bg-[#1a2749] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reference Photo</span>
            </button>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Drag to orbit · Scroll to zoom · Click any shoe part to inspect or drag
          </p>
        </div>

        {showReference && (
          <div className="pointer-events-auto w-52 sm:w-64 rounded-xl border border-slate-200 bg-white p-2.5 shadow-md">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">Reference Sneaker</span>
              <button
                type="button"
                aria-label="Close Reference Photo"
                onClick={() => setShowReference(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {refImgFailed ? (
              <div className="flex h-32 items-center justify-center rounded-lg bg-slate-100 px-3 text-center text-xs text-slate-600">
                Navy &amp; Coral Knit Sneaker Reference
              </div>
            ) : (
              <img
                src="/assets/aistudio/OIP__24__0c45e0ab.webp"
                alt="Reference navy knit slip-on sneaker with coral collar and white outsole"
                referrerPolicy="no-referrer"
                onError={() => setRefImgFailed(true)}
                className="h-32 w-full rounded-lg bg-white object-contain"
              />
            )}
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Zero Center Occlusion) */}
      <div className="pointer-events-none flex flex-col items-center pb-4 sm:pb-5">
        <div
          className={`pointer-events-auto flex flex-col items-center transition-transform duration-200 ease-out ${
            dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
          }`}
          style={{ width: 'min(1040px, 95vw)' }}
        >
          {/* Collapse / Expand Handle */}
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-expanded={!dockCollapsed}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          {/* Main Dock Panel */}
          <div className="w-full rounded-2xl border border-slate-200 bg-white p-3 sm:p-3.5 shadow-lg">
            {/* Row 1: Camera Presets + Explode Slider + Auto-Spin + Reset */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Camera angle presets">
                {CAMERA_PRESETS.map((preset) => {
                  const active = activeCameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onCameraPreset(preset.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <span className="whitespace-nowrap">Explode Parts</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(explodeAmount * 100)}
                    onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                    aria-label="Explode shoe parts"
                    className="studio-slider w-24 sm:w-32"
                  />
                  <span className="font-mono-num w-9 text-right text-slate-600">
                    {Math.round(explodeAmount * 100)}%
                  </span>
                </label>

                <button
                  type="button"
                  onClick={onAutoRotateToggle}
                  aria-pressed={autoRotate}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    autoRotate
                      ? 'border-[#1a2749] bg-[#1a2749] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Auto-Spin
                </button>

                <button
                  type="button"
                  onClick={onResetAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset All</span>
                </button>
              </div>
            </div>

            {/* Row 2: All 9 Anatomical Shoe Parts Selector */}
            <div className="pt-2.5">
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Shoe parts"
              >
                {SHOE_PARTS.map((part) => {
                  const pState = partsState[part.id];
                  const isSelected = selectedPartId === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => onSelectPart(isSelected ? null : part.id)}
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'border-[#1a2749] bg-[#1a2749] text-white'
                          : pState.visible
                          ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                          : 'border-slate-200 bg-white text-slate-400 line-through'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-sm border border-black/15 shrink-0"
                        style={{ backgroundColor: pState.color }}
                        aria-hidden="true"
                      />
                      <span>{part.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Selected Part Mouse Controls & Finish Swatches */}
            {selectedDef && selectedState && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {selectedDef.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectPart(null)}
                      aria-label="Deselect part"
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 truncate">{selectedDef.materialNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Direct Mouse Gizmo Control for the Selected Part */}
                  <div
                    className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-0.5"
                    role="group"
                    aria-label="Mouse control mode for selected part"
                  >
                    <button
                      type="button"
                      onClick={() => onGizmoModeChange('orbit')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                        gizmoMode === 'orbit'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Orbit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGizmoModeChange('translate')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                        gizmoMode === 'translate'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Move className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Move Part</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGizmoModeChange('rotate')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                        gizmoMode === 'rotate'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rotate Part</span>
                    </button>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-1.5 px-1" role="group" aria-label="Part color finishes">
                    {selectedDef.swatches.map((sw) => {
                      const activeColor = selectedState.color.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          aria-label={`Set ${selectedDef.shortLabel} color to ${sw.name}`}
                          aria-pressed={activeColor}
                          onClick={() => onChangePartColor(selectedDef.id, sw.hex)}
                          className={`h-5 w-5 rounded-md border transition-transform ${
                            activeColor
                              ? 'scale-110 border-slate-900 ring-2 ring-[#1a2749]/30'
                              : 'border-slate-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                  </div>

                  {/* Hide / Isolate / Reset Part */}
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(selectedDef.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    {selectedState.visible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onIsolatePart(selectedDef.id)}
                    aria-pressed={isOnlySelectedVisible}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                      isOnlySelectedVisible
                        ? 'border-[#1a2749] bg-[#1a2749] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Focus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isOnlySelectedVisible ? 'Show All' : 'Isolate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onResetPart(selectedDef.id)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    Reset Part
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
