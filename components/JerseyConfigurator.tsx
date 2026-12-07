"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Camera,
  Download,
  HelpCircle,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sun,
  Upload,
  X,
  Zap,
} from "lucide-react";
import {
  BUILT_IN_EMBLEMS,
  BuiltInEmblemId,
  CameraPreset,
  COLOR_SWATCHES,
  ColorZone,
  createDefaultJerseyConfig,
  JERSEY_MODELS,
  JerseyConfig,
  JerseyImageLayer,
  JerseyModelDefinition,
  LightingMode,
  PATTERNS,
  PLACEMENT_ANCHORS,
} from "@/lib/jerseyConfig";
import { exportUnifiedTextureDataUrl } from "@/lib/jerseyTexture";
import { CustomizerPanel, CustomizerTab } from "./CustomizerPanel";
import { JerseyViewport, JerseyViewportHandle } from "./JerseyViewport";
import { StudioModals, StudioModalType } from "./StudioModals";
import { TextureExportPanel } from "./TextureExportPanel";

const CAMERA_TABS: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
];

function defaultUvForCamera(preset: CameraPreset): { u: number; v: number } {
  switch (preset) {
    case "back":
      return { u: 0.695, v: 0.42 };
    case "left":
      return { u: 0.226, v: 0.835 };
    case "right":
      return { u: 0.683, v: 0.835 };
    case "front":
    default:
      return { u: 0.214, v: 0.36 };
  }
}

export function JerseyConfigurator() {
  const viewportRef = useRef<JerseyViewportHandle>(null);
  const headerUploadRef = useRef<HTMLInputElement>(null);

  const [config, setConfig] = useState<JerseyConfig>(() =>
    createDefaultJerseyConfig()
  );
  const [uploadedImages, setUploadedImages] = useState<
    Record<string, HTMLImageElement>
  >({});

  const [activeTab, setActiveTab] = useState<CustomizerTab>("models");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [exportPanelCollapsed, setExportPanelCollapsed] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    "layer-default-forma"
  );
  const [placeMode, setPlaceMode] = useState(false);
  const [showUvGuides, setShowUvGuides] = useState(false);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("front");
  const [autoRotate, setAutoRotate] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>("studio");

  const [activeModal, setActiveModal] = useState<StudioModalType>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleSelectModel = useCallback(
    (model: JerseyModelDefinition, applyPalette: boolean) => {
      setConfig((prev) => ({
        ...prev,
        model: model.id,
        colors: applyPalette ? { ...model.colors } : prev.colors,
        pattern: applyPalette ? { ...model.pattern } : prev.pattern,
      }));
    },
    []
  );

  const handleUpdateColor = useCallback((zone: ColorZone, hex: string) => {
    setConfig((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [zone]: hex,
      },
    }));
  }, []);

  const handleApplyQuickPalette = useCallback(
    (colors: JerseyConfig["colors"], patternColor: string) => {
      setConfig((prev) => ({
        ...prev,
        colors: { ...colors },
        pattern: {
          ...prev.pattern,
          color: patternColor,
        },
      }));
    },
    []
  );

  const handleUpdatePattern = useCallback(
    (patch: Partial<JerseyConfig["pattern"]>) => {
      setConfig((prev) => ({
        ...prev,
        pattern: { ...prev.pattern, ...patch },
      }));
    },
    []
  );

  const handleUpdateText = useCallback(
    (patch: Partial<JerseyConfig["text"]>) => {
      setConfig((prev) => ({
        ...prev,
        text: { ...prev.text, ...patch },
      }));
    },
    []
  );

  const handleAddEmblemLayer = useCallback(
    (emblemId: BuiltInEmblemId) => {
      const def =
        BUILT_IN_EMBLEMS.find((e) => e.id === emblemId) ?? BUILT_IN_EMBLEMS[0];
      const pos = defaultUvForCamera(cameraPreset);
      const isForma = emblemId === "forma";
      const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newLayer: JerseyImageLayer = {
        id,
        name: def.name,
        kind: "emblem",
        emblemId,
        visible: true,
        u: pos.u,
        v: pos.v,
        width: isForma ? 0.08 : 0.065,
        height: isForma ? 0.038 : 0.065,
        aspectRatio: isForma ? 2.1 : 1,
        lockAspect: true,
        rotation: 0,
        opacity: 1,
        flipX: false,
        flipY: false,
        blendMode: "source-over",
        tint: "#FFFFFF",
      };
      setConfig((prev) => ({
        ...prev,
        layers: [...prev.layers, newLayer],
      }));
      setSelectedLayerId(id);
      setActiveTab("images");
      showToast(`Added ${def.name} — drag on 3D to position`);
    },
    [cameraPreset, showToast]
  );

  const handleUploadImageLayer = useCallback(
    (file: File, targetUv?: { u: number; v: number }) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          const uploadId = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const aspect =
            img.naturalHeight > 0
              ? img.naturalWidth / img.naturalHeight
              : 1;
          const baseWidth = 0.095;
          const baseHeight = Math.max(
            0.025,
            Math.min(0.24, baseWidth / Math.max(0.2, aspect))
          );
          const pos = targetUv ?? defaultUvForCamera(cameraPreset);
          const layerId = `layer-${Date.now()}`;
          const newLayer: JerseyImageLayer = {
            id: layerId,
            name: file.name.replace(/\.[^/.]+$/, ""),
            kind: "upload",
            uploadId,
            visible: true,
            u: pos.u,
            v: pos.v,
            width: baseWidth,
            height: baseHeight,
            aspectRatio: aspect,
            lockAspect: true,
            rotation: 0,
            opacity: 1,
            flipX: false,
            flipY: false,
            blendMode: "source-over",
            tint: "#FFFFFF",
          };
          setUploadedImages((prev) => ({ ...prev, [uploadId]: img }));
          setConfig((prev) => ({
            ...prev,
            layers: [...prev.layers, newLayer],
          }));
          setSelectedLayerId(layerId);
          setActiveTab("images");
          showToast(`Placed "${newLayer.name}" on jersey`);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [cameraPreset, showToast]
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<JerseyImageLayer>) => {
      setConfig((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    []
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const newId = `layer-${Date.now()}-copy`;
      setConfig((prev) => {
        const src = prev.layers.find((l) => l.id === id);
        if (!src) return prev;
        const copy: JerseyImageLayer = {
          ...src,
          id: newId,
          name: `${src.name} Copy`,
          u: Math.min(0.95, src.u + 0.025),
          v: Math.max(0.05, src.v - 0.025),
        };
        return { ...prev, layers: [...prev.layers, copy] };
      });
      setSelectedLayerId(newId);
    },
    []
  );

  const handleDeleteLayer = useCallback((id: string) => {
    setConfig((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => l.id !== id),
    }));
    setSelectedLayerId((cur) => (cur === id ? null : cur));
  }, []);

  const handleReorderLayer = useCallback(
    (id: string, direction: "up" | "down") => {
      setConfig((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx + 1 : idx - 1;
        if (targetIdx < 0 || targetIdx >= prev.layers.length) return prev;
        const next = [...prev.layers];
        const [item] = next.splice(idx, 1);
        next.splice(targetIdx, 0, item);
        return { ...prev, layers: next };
      });
    },
    []
  );

  const handleFocusView = useCallback((preset: CameraPreset) => {
    setAutoRotate(false);
    setCameraPreset(preset);
    viewportRef.current?.focusView(preset);
  }, []);

  const handleReset = useCallback(() => {
    const def = createDefaultJerseyConfig();
    setConfig(def);
    setSelectedLayerId(def.layers[0]?.id ?? null);
    setPlaceMode(false);
    setAutoRotate(false);
    setCameraPreset("front");
    viewportRef.current?.focusView("front");
    showToast("Kit reset to Afonso default");
  }, [showToast]);

  const handleRandomize = useCallback(() => {
    const model =
      JERSEY_MODELS[Math.floor(Math.random() * JERSEY_MODELS.length)];
    const primary =
      COLOR_SWATCHES[Math.floor(Math.random() * COLOR_SWATCHES.length)].hex;
    const secondaryPool = COLOR_SWATCHES.filter((c) => c.hex !== primary);
    const secondary =
      secondaryPool[Math.floor(Math.random() * secondaryPool.length)].hex;
    const pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)].id;

    setConfig((prev) => ({
      ...prev,
      model: model.id,
      colors: {
        primary,
        secondary,
        sleeves: Math.random() > 0.35 ? primary : secondary,
        collar: secondary,
        cuffs: Math.random() > 0.4 ? secondary : primary,
        seams: primary,
      },
      pattern: {
        id: pattern,
        color: secondary,
        opacity: 0.14,
      },
    }));
    showToast(`Randomized ${model.name} kit`);
  }, [showToast]);

  const handleQuickExportTexture = useCallback(() => {
    const dataUrl = exportUnifiedTextureDataUrl(config, uploadedImages, {
      size: 2048,
      flipY: false,
      showUvGuides: false,
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `forma-unified-texture-${config.model}-2048px.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("Exported All-in-One Texture (2048×2048 PNG)");
  }, [config, uploadedImages, showToast]);

  const handleExport3DSnapshot = useCallback(() => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `forma-3d-preview-${config.model}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("Downloaded 3D View PNG");
  }, [config.model, showToast]);

  const currentModelName =
    JERSEY_MODELS.find((m) => m.id === config.model)?.name ?? "AFONSO";

  // Keep reference to PLACEMENT_ANCHORS unused warning free if needed
  void PLACEMENT_ANCHORS;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#ECEEF1] text-[#14161A]">
      {/* Hidden upload input for quick top bar button */}
      <input
        ref={headerUploadRef}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUploadImageLayer(file);
          e.target.value = "";
        }}
      />

      {/* Top Studio Bar */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#E2E6EC] bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="font-display text-2xl font-extrabold italic tracking-tight text-[#14161A]">
            FORMA
          </span>
          <span className="hidden rounded-full bg-[#F1F4F8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B] sm:inline-block">
            3D Kit &amp; Texture Studio
          </span>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#475569] transition hover:bg-[#F1F4F8] hover:text-[#14161A] sm:inline-flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleRandomize}
            className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#475569] transition hover:bg-[#F1F4F8] hover:text-[#14161A] sm:inline-flex"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Randomize
          </button>

          <button
            type="button"
            onClick={() => headerUploadRef.current?.click()}
            className="hidden items-center gap-1.5 rounded-full border border-[#E2E6EC] px-3 py-1.5 text-xs font-semibold text-[#14161A] transition hover:bg-[#F8FAFC] md:inline-flex"
          >
            <Upload className="h-3.5 w-3.5 text-[#F97316]" />
            Upload Image
          </button>

          <button
            type="button"
            onClick={handleQuickExportTexture}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#EA580C]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Texture
          </button>
        </nav>
      </header>

      {/* Main 3D Studio Stage */}
      <main
        className="relative flex-1 overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, #F8F9FB 0%, #ECEEF1 56%, #DFE3EA 100%)",
        }}
      >
        {/* Giant Background Studio Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
        >
          <span className="font-display text-[28vw] font-extrabold italic leading-none tracking-tighter text-[#14161A]/[0.045]">
            FORMA
          </span>
        </div>

        {/* Full-Bleed Three.js 3D Canvas + 3D Selection Gizmo */}
        <div className="absolute inset-0 z-10">
          <JerseyViewport
            ref={viewportRef}
            config={config}
            uploadedImages={uploadedImages}
            cameraPreset={cameraPreset}
            autoRotate={autoRotate}
            lightingMode={lightingMode}
            selectedLayerId={selectedLayerId}
            placeMode={placeMode}
            onSelectLayer={(id) => {
              setSelectedLayerId(id);
              if (id) setActiveTab("images");
            }}
            onUpdateLayer={handleUpdateLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onDropImageFile={handleUploadImageLayer}
            onExitPlaceMode={() => setPlaceMode(false)}
          />
        </div>

        {/* Floating HUD Overlay */}
        <div className="pointer-events-none relative z-20 flex h-full flex-col justify-between p-3 sm:p-5">
          {/* Top Row: Title + Camera Switcher + Utility Actions */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            {/* Top-Left Title */}
            <div className="pointer-events-auto">
              <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-[#14161A] sm:text-[28px]">
                Configure Your Jersey
              </h1>
              <div className="mt-1.5 inline-flex items-center rounded-full border border-[#E2E6EC] bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] shadow-sm">
                Football &middot; Pro Fit &middot; {currentModelName}
              </div>
            </div>

            {/* Top-Center Camera Pills */}
            <div className="pointer-events-auto mx-auto hidden items-center gap-1 rounded-full border border-[#E2E6EC] bg-white/95 p-1 shadow-[0_6px_20px_rgba(15,23,42,0.06)] md:flex">
              {CAMERA_TABS.map((cam) => {
                const active = !autoRotate && cameraPreset === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleFocusView(cam.id)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-[#14161A] text-white"
                        : "text-[#475569] hover:bg-[#F1F4F8] hover:text-[#14161A]"
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  autoRotate
                    ? "bg-[#F97316] text-white"
                    : "text-[#475569] hover:bg-[#F1F4F8] hover:text-[#14161A]"
                }`}
              >
                360&deg;
              </button>
            </div>

            {/* Top-Right Circular Utility Buttons */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                title="Reset kit to default"
                aria-label="Reset kit to default"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E6EC] bg-white text-[#475569] shadow-sm transition hover:text-[#14161A]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRandomize}
                title="Randomize kit design"
                aria-label="Randomize kit design"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E6EC] bg-white text-[#475569] shadow-sm transition hover:text-[#14161A]"
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightingMode((m) =>
                    m === "studio" ? "stadium" : "studio"
                  )
                }
                title={
                  lightingMode === "studio"
                    ? "Switch to Stadium Night Lights"
                    : "Switch to Bright Studio Lights"
                }
                aria-label="Toggle studio or stadium lighting"
                className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition ${
                  lightingMode === "stadium"
                    ? "border-[#F97316] bg-[#FFF7ED] text-[#F97316]"
                    : "border-[#E2E6EC] bg-white text-[#475569] hover:text-[#14161A]"
                }`}
              >
                {lightingMode === "studio" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleExport3DSnapshot}
                title="Download 3D View PNG"
                aria-label="Download 3D View PNG"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E6EC] bg-white text-[#475569] shadow-sm transition hover:text-[#14161A]"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Middle Floating Sidebars (Desktop) */}
          <div className="my-3 flex min-h-0 flex-1 items-stretch justify-between gap-4">
            {/* Left Customizer Card (Desktop) */}
            <div className="hidden min-h-0 md:flex">
              <CustomizerPanel
                config={config}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                collapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
                selectedLayerId={selectedLayerId}
                placeMode={placeMode}
                onSelectLayer={setSelectedLayerId}
                onTogglePlaceMode={() => setPlaceMode((p) => !p)}
                onSelectModel={handleSelectModel}
                onUpdateColor={handleUpdateColor}
                onApplyQuickPalette={handleApplyQuickPalette}
                onUpdatePattern={handleUpdatePattern}
                onUpdateText={handleUpdateText}
                onAddEmblemLayer={handleAddEmblemLayer}
                onUploadImageLayer={(file) => handleUploadImageLayer(file)}
                onUpdateLayer={handleUpdateLayer}
                onDuplicateLayer={handleDuplicateLayer}
                onDeleteLayer={handleDeleteLayer}
                onReorderLayer={handleReorderLayer}
                onFocusView={handleFocusView}
              />
            </div>

            {/* Right All-in-One Texture Export Card (Desktop) */}
            <div className="hidden items-start justify-end md:flex">
              <TextureExportPanel
                config={config}
                uploadedImages={uploadedImages}
                showUvGuides={showUvGuides}
                onToggleUvGuides={() => setShowUvGuides((g) => !g)}
                collapsed={exportPanelCollapsed}
                onToggleCollapse={() => setExportPanelCollapsed((c) => !c)}
                hasSelectedLayer={Boolean(selectedLayerId)}
                onQuickExport2K={handleQuickExportTexture}
                onOpenExportModal={() => setActiveModal("exportTexture")}
                onExport3DSnapshot={handleExport3DSnapshot}
              />
            </div>
          </div>

          {/* Bottom Bar: Desktop Helpers + Mobile Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto ml-11 flex items-center gap-2 sm:ml-12">
              <button
                type="button"
                onClick={() => handleFocusView("front")}
                className="rounded-full border border-[#E2E6EC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14161A] shadow-sm transition hover:bg-[#F8FAFC]"
              >
                Front View
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("howItWorks")}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E6EC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14161A] shadow-sm transition hover:bg-[#F8FAFC]"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#64748B]" />
                How It Works
              </button>
            </div>

            {/* Mobile Drawer Trigger */}
            <div className="pointer-events-auto flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setMobilePanelOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E6EC] bg-white px-4 py-2 text-xs font-bold text-[#14161A] shadow-md"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#F97316]" />
                Customize
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("exportTexture")}
                className="rounded-full bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-md"
              >
                Export Texture
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Bottom Sheet Drawer */}
        {mobilePanelOpen && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/35 md:hidden">
            <div className="flex max-h-[78vh] flex-col rounded-t-3xl bg-white p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between px-2 pt-1">
                <span className="font-display text-lg font-extrabold uppercase text-[#14161A]">
                  Customize Kit
                </span>
                <button
                  type="button"
                  onClick={() => setMobilePanelOpen(false)}
                  aria-label="Close customizer drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E6EC] text-[#64748B]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <CustomizerPanel
                  config={config}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  collapsed={false}
                  onToggleCollapse={() => {}}
                  selectedLayerId={selectedLayerId}
                  placeMode={placeMode}
                  onSelectLayer={setSelectedLayerId}
                  onTogglePlaceMode={() => {
                    setPlaceMode((p) => !p);
                    setMobilePanelOpen(false);
                  }}
                  onSelectModel={handleSelectModel}
                  onUpdateColor={handleUpdateColor}
                  onApplyQuickPalette={handleApplyQuickPalette}
                  onUpdatePattern={handleUpdatePattern}
                  onUpdateText={handleUpdateText}
                  onAddEmblemLayer={handleAddEmblemLayer}
                  onUploadImageLayer={(file) => handleUploadImageLayer(file)}
                  onUpdateLayer={handleUpdateLayer}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onReorderLayer={handleReorderLayer}
                  onFocusView={handleFocusView}
                />
              </div>
            </div>
          </div>
        )}

        {/* Transient Toast */}
        {toast && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#14161A] px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
            {toast}
          </div>
        )}
      </main>

      <StudioModals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        config={config}
        uploadedImages={uploadedImages}
      />
    </div>
  );
}
