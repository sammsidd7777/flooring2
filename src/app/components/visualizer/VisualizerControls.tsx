import { Eye, RotateCcw, RotateCw, Scan, Sparkles } from 'lucide-react';
import type { CarpetRenderParams, FitMode } from '../../../utils/perspectiveEngine';

interface VisualizerControlsProps {
  params: CarpetRenderParams;
  onChange: (patch: Partial<CarpetRenderParams>) => void;
  onVisualizeInMyRoom: () => void;
  onResetAll: () => void;
  onAutoDetectFloor: () => void;
  hasRoom: boolean;
  hasAutoMask: boolean;
  useAutoMask: boolean;
  onToggleAutoMask: (enabled: boolean) => void;
  detectionStatus: string | null;
}

export function VisualizerControls({
  params,
  onChange,
  onVisualizeInMyRoom,
  onResetAll,
  onAutoDetectFloor,
  hasRoom,
  hasAutoMask,
  useAutoMask,
  onToggleAutoMask,
  detectionStatus,
}: VisualizerControlsProps) {
  const setFitMode = (fitMode: FitMode) => onChange({ fitMode });

  return (
    <section
      className={`viz-controls${!hasRoom ? ' is-disabled' : ''}`}
      aria-label="Customize carpet placement and appearance"
    >
      <div className="viz-controls__header">
        <div>
          <p className="eyebrow">Step 03 &amp; 04 · Placement &amp; Customization</p>
          <h3>Refine Fit, Perspective &amp; Lighting</h3>
        </div>
        <div className="viz-controls__header-actions">
          <button
            type="button"
            className="button button--dark viz-visualize-button"
            onClick={onVisualizeInMyRoom}
            disabled={!hasRoom}
          >
            <Eye size={15} />
            Visualize in My Room
          </button>
          <button
            type="button"
            className="viz-chip-btn"
            onClick={onResetAll}
            disabled={!hasRoom}
          >
            <RotateCcw size={14} />
            Reset preview
          </button>
        </div>
      </div>

      {/* Placement Mode & Auto Floor Assist */}
      <div className="viz-controls__top-row">
        <div className="viz-segmented" role="group" aria-label="Carpet fit mode">
          <button
            type="button"
            className={params.fitMode === 'wall-to-wall' ? 'is-active' : ''}
            onClick={() => setFitMode('wall-to-wall')}
            disabled={!hasRoom}
          >
            Wall-to-Wall Fit
          </button>
          <button
            type="button"
            className={params.fitMode === 'area-rug' ? 'is-active' : ''}
            onClick={() => setFitMode('area-rug')}
            disabled={!hasRoom}
          >
            Area Rug Placement
          </button>
        </div>

        <div className="viz-detect-group">
          <button
            type="button"
            className="viz-chip-btn"
            onClick={onAutoDetectFloor}
            disabled={!hasRoom}
            title="Estimate floor area automatically using color and edge continuity"
          >
            <Scan size={14} />
            Auto-Detect Floor
          </button>

          {hasAutoMask && (
            <label className="viz-toggle-label">
              <input
                type="checkbox"
                checked={useAutoMask}
                onChange={(e) => onToggleAutoMask(e.target.checked)}
                disabled={!hasRoom}
              />
              <span>Occlusion mask</span>
            </label>
          )}
        </div>
      </div>

      {detectionStatus && (
        <p className="viz-detect-status" role="status">
          <Sparkles size={13} />
          <span>{detectionStatus}</span>
        </p>
      )}

      {/* Sliders Grid */}
      <div className="viz-sliders-grid">
        {params.fitMode === 'area-rug' && (
          <>
            <label className="viz-slider-field">
              <div className="viz-slider-field__top">
                <span>Rug Width</span>
                <strong>{Math.round(params.carpetWidth * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.0}
                step={0.01}
                value={params.carpetWidth}
                onChange={(e) => onChange({ carpetWidth: Number(e.target.value) })}
                disabled={!hasRoom}
              />
            </label>

            <label className="viz-slider-field">
              <div className="viz-slider-field__top">
                <span>Rug Length</span>
                <strong>{Math.round(params.carpetLength * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.0}
                step={0.01}
                value={params.carpetLength}
                onChange={(e) => onChange({ carpetLength: Number(e.target.value) })}
                disabled={!hasRoom}
              />
            </label>
          </>
        )}

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Pattern Scale</span>
            <strong>{params.textureScale.toFixed(2)}×</strong>
          </div>
          <input
            type="range"
            min={0.45}
            max={2.6}
            step={0.05}
            value={params.textureScale}
            onChange={(e) => onChange({ textureScale: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <div className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Rotate on Floor</span>
            <strong>{params.rotationDeg}°</strong>
          </div>
          <div className="viz-rotate-row">
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={params.rotationDeg}
              onChange={(e) => onChange({ rotationDeg: Number(e.target.value) })}
              disabled={!hasRoom}
              aria-label="Rotate carpet angle"
            />
            <button
              type="button"
              className="viz-mini-btn"
              onClick={() =>
                onChange({ rotationDeg: ((params.rotationDeg + 90 + 180) % 360) - 180 })
              }
              disabled={!hasRoom}
              title="Rotate 90 degrees"
            >
              <RotateCw size={13} /> 90°
            </button>
          </div>
        </div>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Horizontal Position</span>
            <strong>{Math.round(params.offsetX * 100)}%</strong>
          </div>
          <input
            type="range"
            min={-0.4}
            max={0.4}
            step={0.01}
            value={params.offsetX}
            onChange={(e) => onChange({ offsetX: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Depth / Vertical Position</span>
            <strong>{Math.round(params.offsetY * 100)}%</strong>
          </div>
          <input
            type="range"
            min={-0.4}
            max={0.4}
            step={0.01}
            value={params.offsetY}
            onChange={(e) => onChange({ offsetY: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Room Lighting &amp; Shadow Blend</span>
            <strong>{params.shadowBlend}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={params.shadowBlend}
            onChange={(e) => onChange({ shadowBlend: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Carpet Opacity</span>
            <strong>{params.opacity}%</strong>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            step={1}
            value={params.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Brightness</span>
            <strong>{params.brightness > 0 ? `+${params.brightness}` : params.brightness}</strong>
          </div>
          <input
            type="range"
            min={-35}
            max={35}
            step={1}
            value={params.brightness}
            onChange={(e) => onChange({ brightness: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>

        <label className="viz-slider-field">
          <div className="viz-slider-field__top">
            <span>Contrast</span>
            <strong>{params.contrast > 0 ? `+${params.contrast}` : params.contrast}</strong>
          </div>
          <input
            type="range"
            min={-35}
            max={35}
            step={1}
            value={params.contrast}
            onChange={(e) => onChange({ contrast: Number(e.target.value) })}
            disabled={!hasRoom}
          />
        </label>
      </div>
    </section>
  );
}
