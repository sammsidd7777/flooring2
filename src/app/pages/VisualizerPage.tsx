import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Sparkles } from 'lucide-react';
import {
  CARPET_SWATCH_QUADS,
  carpetCatalog,
  type CarpetItem,
  type CarpetSpaceCategory,
  type SampleRoomPreset,
} from '../../data/carpetCatalog';
import {
  defaultFloorQuad,
  detectFloorRegion,
  loadCarpetTexture,
  loadOptimizedRoomFromFile,
  loadOptimizedRoomFromUrl,
  paintBrushStroke,
  rasterizePolygonMask,
  type CarpetRenderParams,
  type FloorQuad,
  type Point2D,
  type RoomImageBuffer,
} from '../../utils/perspectiveEngine';
import {
  RoomCanvasStage,
  type BrushAction,
  type StageMode,
} from '../components/visualizer/RoomCanvasStage';
import { CarpetCollectionPanel } from '../components/visualizer/CarpetCollectionPanel';
import { VisualizerControls } from '../components/visualizer/VisualizerControls';
import { SaveEnquireBar } from '../components/visualizer/SaveEnquireBar';

const INITIAL_RENDER_PARAMS: CarpetRenderParams = {
  fitMode: 'wall-to-wall',
  carpetWidth: 0.72,
  carpetLength: 0.74,
  offsetX: 0,
  offsetY: 0,
  rotationDeg: 0,
  textureScale: 1.35,
  shadowBlend: 78,
  opacity: 100,
  brightness: 0,
  contrast: 0,
  quality: 'high',
};

function cloneQuad(q: FloorQuad): FloorQuad {
  return q.map((p) => ({ x: p.x, y: p.y })) as FloorQuad;
}

export function VisualizerPage() {
  const [searchParams] = useSearchParams();
  const initialCarpetId = Number(searchParams.get('carpet'));
  const initialCarpet =
    carpetCatalog.find((c) => c.id === initialCarpetId) ?? carpetCatalog[0];

  const [room, setRoom] = useState<RoomImageBuffer | null>(null);
  const [roomMeta, setRoomMeta] = useState<{ name: string; isSample: boolean } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoadingRoom, setIsLoadingRoom] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CarpetSpaceCategory>('All Carpets');
  const [selectedCarpetId, setSelectedCarpetId] = useState<number>(initialCarpet.id);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(0);
  const [carpetTexture, setCarpetTexture] = useState<ImageData | null>(null);
  const [isLoadingCarpet, setIsLoadingCarpet] = useState(false);

  const [quad, setQuad] = useState<FloorQuad>(defaultFloorQuad);
  const [defaultPresetQuad, setDefaultPresetQuad] = useState<FloorQuad>(defaultFloorQuad);
  const quadHistoryRef = useRef<FloorQuad[]>([]);
  const quadFutureRef = useRef<FloorQuad[]>([]);
  const [canUndoQuad, setCanUndoQuad] = useState(false);
  const [canRedoQuad, setCanRedoQuad] = useState(false);

  const [polygonPoints, setPolygonPoints] = useState<Point2D[]>([]);
  const [polygonActive, setPolygonActive] = useState(false);
  const [polygonMask, setPolygonMask] = useState<Uint8Array | null>(null);

  const [autoFloorMask, setAutoFloorMask] = useState<Uint8Array | null>(null);
  const [useAutoFloorMask, setUseAutoFloorMask] = useState(false);
  const [detectionMessage, setDetectionMessage] = useState<string | null>(null);

  const [brushMask, setBrushMask] = useState<Uint8Array | null>(null);
  const [brushAction, setBrushAction] = useState<BrushAction>('keep-furniture');
  const [brushSize, setBrushSize] = useState(28);
  const brushHistoryRef = useRef<Uint8Array[]>([]);
  const [canUndoBrush, setCanUndoBrush] = useState(false);

  const [stageMode, setStageMode] = useState<StageMode>('corners');
  const [renderParams, setRenderParams] = useState<CarpetRenderParams>(() => ({
    ...INITIAL_RENDER_PARAMS,
    fitMode: initialCarpet.defaultFitMode,
  }));
  const [isDownloading, setIsDownloading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureCacheRef = useRef<Map<string, ImageData>>(new Map());

  const selectedCarpet = useMemo(
    () => carpetCatalog.find((item) => item.id === selectedCarpetId) ?? carpetCatalog[0],
    [selectedCarpetId],
  );

  const activeTextureUrl =
    selectedCarpet.images[selectedVariantIndex] ?? selectedCarpet.images[0];

  const syncQuadHistoryFlags = useCallback(() => {
    setCanUndoQuad(quadHistoryRef.current.length > 0);
    setCanRedoQuad(quadFutureRef.current.length > 0);
  }, []);

  const pushQuadSnapshot = useCallback(
    (snapshot: FloorQuad) => {
      quadHistoryRef.current = [...quadHistoryRef.current.slice(-24), cloneQuad(snapshot)];
      quadFutureRef.current = [];
      syncQuadHistoryFlags();
    },
    [syncQuadHistoryFlags],
  );

  const handleUndoQuad = () => {
    const history = quadHistoryRef.current;
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    quadHistoryRef.current = history.slice(0, -1);
    quadFutureRef.current = [...quadFutureRef.current, cloneQuad(quad)];
    setQuad(prev);
    syncQuadHistoryFlags();
  };

  const handleRedoQuad = () => {
    const future = quadFutureRef.current;
    if (future.length === 0) return;
    const next = future[future.length - 1];
    quadFutureRef.current = future.slice(0, -1);
    quadHistoryRef.current = [...quadHistoryRef.current, cloneQuad(quad)];
    setQuad(next);
    syncQuadHistoryFlags();
  };

  // Load, rectify pure carpet swatch, and cache texture
  useEffect(() => {
    let cancelled = false;
    const cached = textureCacheRef.current.get(activeTextureUrl);
    if (cached) {
      setCarpetTexture(cached);
      return;
    }

    setIsLoadingCarpet(true);
    const swatchQuad = CARPET_SWATCH_QUADS[activeTextureUrl];
    loadCarpetTexture(activeTextureUrl, swatchQuad)
      .then((textureData) => {
        if (cancelled) return;
        textureCacheRef.current.set(activeTextureUrl, textureData);
        setCarpetTexture(textureData);
      })
      .catch(() => {
        if (!cancelled) {
          setUploadError('Could not load the selected carpet texture. Please try another finish.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingCarpet(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTextureUrl]);

  const initializeRoomSession = useCallback(
    (loaded: RoomImageBuffer, name: string, isSample: boolean, fallbackQuad?: FloorQuad) => {
      const baseQuad = fallbackQuad ?? defaultFloorQuad();
      setRoom(loaded);
      setRoomMeta({ name, isSample });
      setDefaultPresetQuad(baseQuad);
      quadHistoryRef.current = [];
      quadFutureRef.current = [];
      syncQuadHistoryFlags();
      setPolygonPoints([]);
      setPolygonActive(false);
      setPolygonMask(null);
      setBrushMask(null);
      brushHistoryRef.current = [];
      setCanUndoBrush(false);
      setStageMode('corners');
      setUploadError(null);

      const detection = detectFloorRegion(loaded);
      if (detection.confidence === 'good' || (!isSample && detection.confidence === 'moderate')) {
        setAutoFloorMask(detection.mask);
        setUseAutoFloorMask(true);
        setQuad(isSample && fallbackQuad ? fallbackQuad : detection.suggestedQuad);
        setDetectionMessage(
          `Color & edge floor scan matched ~${Math.round(detection.coverageRatio * 100)}% of the frame. Adjust any of the 4 corners or confirm floor selection.`,
        );
      } else {
        setAutoFloorMask(detection.mask);
        setUseAutoFloorMask(false);
        setQuad(baseQuad);
        setDetectionMessage(
          isSample
            ? 'Sample perspective aligned. Adjust corners or click Confirm Floor & Preview.'
            : 'Floor boundary has mixed lighting or textures — drag the 4 corners or use Tap Floor to detect.',
        );
      }
    },
    [syncQuadHistoryFlags],
  );

  const handleUploadFile = async (file: File) => {
    setUploadError(null);
    setIsLoadingRoom(true);
    try {
      const loaded = await loadOptimizedRoomFromFile(file);
      initializeRoomSession(loaded, file.name, false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not process this image. Please try another file.',
      );
    } finally {
      setIsLoadingRoom(false);
    }
  };

  const handleSelectSampleRoom = async (preset: SampleRoomPreset) => {
    setUploadError(null);
    setIsLoadingRoom(true);
    try {
      const loaded = await loadOptimizedRoomFromUrl(preset.src);
      initializeRoomSession(loaded, preset.label, true, preset.suggestedQuad);
    } catch {
      setUploadError('Could not load sample room image. Please try uploading your own photo.');
    } finally {
      setIsLoadingRoom(false);
    }
  };

  const handleRemoveRoom = () => {
    setRoom(null);
    setRoomMeta(null);
    quadHistoryRef.current = [];
    quadFutureRef.current = [];
    syncQuadHistoryFlags();
    setAutoFloorMask(null);
    setUseAutoFloorMask(false);
    setPolygonPoints([]);
    setPolygonActive(false);
    setPolygonMask(null);
    setBrushMask(null);
    brushHistoryRef.current = [];
    setCanUndoBrush(false);
    setDetectionMessage(null);
    setUploadError(null);
  };

  const handleAutoDetectFloor = () => {
    if (!room) return;
    const detection = detectFloorRegion(room);
    setAutoFloorMask(detection.mask);

    if (detection.confidence === 'low') {
      setUseAutoFloorMask(false);
      setDetectionMessage(
        'Automatic scan could not cleanly separate the floor. Switch to "Tap Floor to Detect" and click directly on your floor, or adjust the 4 corners.',
      );
      return;
    }

    pushQuadSnapshot(quad);
    setUseAutoFloorMask(true);
    setQuad(detection.suggestedQuad);
    setDetectionMessage(
      `Detected floor region (~${Math.round(detection.coverageRatio * 100)}% area, ${detection.confidence} match). Drag corners or toggle occlusion mask to fine-tune.`,
    );
  };

  const handleTapFloorDetect = (point: Point2D) => {
    if (!room) return;
    const detection = detectFloorRegion(room, point);
    setAutoFloorMask(detection.mask);
    if (detection.confidence === 'low') {
      setUseAutoFloorMask(false);
      setDetectionMessage(
        'That spot had limited color continuity. Try tapping an open, well-lit area of the floor or adjust the 4 corners.',
      );
    } else {
      pushQuadSnapshot(quad);
      setUseAutoFloorMask(true);
      setQuad(detection.suggestedQuad);
      setDetectionMessage(
        `Floor sampled (~${Math.round(detection.coverageRatio * 100)}% area). Edit corners or click Confirm Floor & Preview.`,
      );
    }
  };

  const handlePolygonApply = (points: Point2D[]) => {
    if (!room || points.length < 3) return;
    const mask = rasterizePolygonMask(points, room.width, room.height);
    setPolygonMask(mask);
    setPolygonActive(true);
  };

  const handlePolygonClear = () => {
    setPolygonPoints([]);
    setPolygonActive(false);
    setPolygonMask(null);
  };

  const handleBrushStart = () => {
    if (!room) return;
    const current = brushMask ?? new Uint8Array(room.width * room.height).fill(255);
    brushHistoryRef.current = [...brushHistoryRef.current.slice(-14), new Uint8Array(current)];
    setCanUndoBrush(true);
    if (!brushMask) {
      setBrushMask(current);
    }
  };

  const handleBrushPaint = (from: Point2D, to: Point2D) => {
    if (!room) return;
    setBrushMask((prev) => {
      const next = prev ? new Uint8Array(prev) : new Uint8Array(room.width * room.height).fill(255);
      paintBrushStroke(
        next,
        room.width,
        room.height,
        from,
        to,
        brushSize,
        brushAction === 'keep-furniture' ? 0 : 255,
      );
      return next;
    });
  };

  const handleBrushUndo = () => {
    const history = brushHistoryRef.current;
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    brushHistoryRef.current = history.slice(0, -1);
    setBrushMask(previous);
    setCanUndoBrush(brushHistoryRef.current.length > 0);
  };

  const handleSelectCarpet = (carpet: CarpetItem, variantIndex = 0) => {
    setSelectedCarpetId(carpet.id);
    setSelectedVariantIndex(variantIndex);
    setRenderParams((prev) => ({
      ...prev,
      fitMode: carpet.id === 5 ? 'area-rug' : prev.fitMode,
    }));
  };

  const handleResetSelection = () => {
    pushQuadSnapshot(quad);
    setQuad(cloneQuad(defaultPresetQuad));
    setPolygonPoints([]);
    setPolygonActive(false);
    setPolygonMask(null);
    setUseAutoFloorMask(false);
  };

  const handleResetPreview = () => {
    pushQuadSnapshot(quad);
    setQuad(cloneQuad(defaultPresetQuad));
    setRenderParams({
      ...INITIAL_RENDER_PARAMS,
      fitMode: selectedCarpet.defaultFitMode,
    });
    setPolygonPoints([]);
    setPolygonActive(false);
    setPolygonMask(null);
    setBrushMask(null);
    brushHistoryRef.current = [];
    setCanUndoBrush(false);
    setUseAutoFloorMask(false);
    setDetectionMessage(null);
    setStageMode('corners');
  };

  const handleDownloadPreview = () => {
    const canvas = canvasRef.current;
    if (!canvas || !room) return;
    setIsDownloading(true);
    canvas.toBlob(
      (blob) => {
        setIsDownloading(false);
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const slug = selectedCarpet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        link.href = url;
        link.download = `krishna-enterprises-${slug}-preview.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      'image/png',
      0.95,
    );
  };

  return (
    <main className="viz-page">
      {/* Studio Editorial Header */}
      <section className="viz-hero-band">
        <div className="section-shell viz-hero-band__inner">
          <div>
            <p className="eyebrow">Krishna Enterprises · Room Studio</p>
            <h1>See Your Carpet in Your Space</h1>
          </div>
          <p className="viz-hero-band__copy">
            Upload your room and discover how our carpets transform your interiors. Adjust the floor
            perspective, compare your original and preview, and keep the photo on your device.
          </p>
        </div>
      </section>

      <section className="viz-ai-disclosure" aria-label="AI visualization availability">
        <div className="viz-ai-disclosure__inner">
          <div>
            <p className="eyebrow">AI image editing is not configured</p>
            <p>
              AI-generated visualization requires a server-side AI integration, which is not
              configured. This page instead offers a local, manually adjusted preview—not an
              AI-generated result—and keeps your room photo on your device.
            </p>
          </div>
          <span>PRIVATE · ON-DEVICE PREVIEW</span>
        </div>
      </section>

      {/* Main Split Workspace */}
      <section className="viz-studio-section">
        <div className="viz-studio-shell">
          <div className="viz-workspace-grid">
            {/* Left: Large Interactive Room Preview + Controls */}
            <div className="viz-left-column">
              <RoomCanvasStage
                room={room}
                roomMeta={roomMeta}
                carpetTexture={carpetTexture}
                selectedCarpetName={selectedCarpet.name}
                quad={quad}
                onQuadDragStart={() => pushQuadSnapshot(quad)}
                onQuadChange={setQuad}
                onUndoQuad={handleUndoQuad}
                onRedoQuad={handleRedoQuad}
                canUndoQuad={canUndoQuad}
                canRedoQuad={canRedoQuad}
                onResetSelection={handleResetSelection}
                polygonPoints={polygonPoints}
                polygonActive={polygonActive}
                onPolygonPointsChange={setPolygonPoints}
                onPolygonApply={handlePolygonApply}
                onPolygonClear={handlePolygonClear}
                polygonMask={polygonMask}
                autoFloorMask={autoFloorMask}
                useAutoFloorMask={useAutoFloorMask}
                brushMask={brushMask}
                onBrushStart={handleBrushStart}
                onBrushPaint={handleBrushPaint}
                onBrushUndo={handleBrushUndo}
                canUndoBrush={canUndoBrush}
                brushAction={brushAction}
                onBrushActionChange={setBrushAction}
                brushSize={brushSize}
                onBrushSizeChange={setBrushSize}
                renderParams={renderParams}
                onOffsetChange={(offsetX, offsetY) =>
                  setRenderParams((prev) => ({ ...prev, offsetX, offsetY }))
                }
                stageMode={stageMode}
                onStageModeChange={setStageMode}
                onUploadFile={handleUploadFile}
                onSelectSampleRoom={handleSelectSampleRoom}
                onRemoveRoom={handleRemoveRoom}
                onTapFloorDetect={handleTapFloorDetect}
                uploadError={uploadError}
                isLoadingRoom={isLoadingRoom}
                isLoadingCarpet={isLoadingCarpet}
                detectionMessage={detectionMessage}
                canvasRef={canvasRef}
              />

              <VisualizerControls
                params={renderParams}
                onChange={(patch) => setRenderParams((prev) => ({ ...prev, ...patch }))}
                onVisualizeInMyRoom={() => setStageMode('compare')}
                onResetAll={handleResetPreview}
                onAutoDetectFloor={handleAutoDetectFloor}
                hasRoom={Boolean(room)}
                hasAutoMask={Boolean(autoFloorMask)}
                useAutoMask={useAutoFloorMask}
                onToggleAutoMask={setUseAutoFloorMask}
                detectionStatus={detectionMessage}
              />

              <SaveEnquireBar
                hasRoom={Boolean(room)}
                selectedCarpet={selectedCarpet}
                selectedVariantIndex={selectedVariantIndex}
                renderParams={renderParams}
                onDownloadPreview={handleDownloadPreview}
                isDownloading={isDownloading}
              />
            </div>

            {/* Right: Carpet Collection Selector */}
            <div className="viz-right-column">
              <CarpetCollectionPanel
                carpets={carpetCatalog}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                selectedCarpetId={selectedCarpetId}
                selectedVariantIndex={selectedVariantIndex}
                onSelectCarpet={handleSelectCarpet}
              />

              {/* Honest Computer Vision Note */}
              <div className="viz-honest-note">
                <Sparkles size={15} />
                <div>
                  <strong>How this preview works</strong>
                  <p>
                    Uses client-side 8-DOF planar homography, strict polygon clipping, color-and-edge
                    floor region estimation, and luminance transfer to preserve your room&apos;s natural
                    shadows. Colors may vary slightly from physical samples under different lighting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
