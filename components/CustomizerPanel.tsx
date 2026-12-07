"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Grid,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Shirt,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import {
  BUILT_IN_EMBLEMS,
  BuiltInEmblemId,
  CameraPreset,
  COLOR_SWATCHES,
  ColorZone,
  ImageBlendMode,
  JERSEY_MODELS,
  JerseyConfig,
  JerseyImageLayer,
  JerseyModelDefinition,
  PATTERNS,
  PLACEMENT_ANCHORS,
  QUICK_PALETTES,
} from "@/lib/jerseyConfig";
import { JerseyThumbnail } from "./JerseyThumbnail";

export type CustomizerTab = "models" | "colors" | "patterns" | "text" | "images";

interface CustomizerPanelProps {
  config: JerseyConfig;
  activeTab: CustomizerTab;
  onTabChange: (tab: CustomizerTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedLayerId: string | null;
  placeMode: boolean;
  onSelectLayer: (id: string | null) => void;
  onTogglePlaceMode: () => void;
  onSelectModel: (model: JerseyModelDefinition, applyPalette: boolean) => void;
  onUpdateColor: (zone: ColorZone, hex: string) => void;
  onApplyQuickPalette: (
    colors: JerseyConfig["colors"],
    patternColor: string
  ) => void;
  onUpdatePattern: (patch: Partial<JerseyConfig["pattern"]>) => void;
  onUpdateText: (patch: Partial<JerseyConfig["text"]>) => void;
  onAddEmblemLayer: (emblemId: BuiltInEmblemId) => void;
  onUploadImageLayer: (file: File) => void;
  onUpdateLayer: (id: string, patch: Partial<JerseyImageLayer>) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onReorderLayer: (id: string, direction: "up" | "down") => void;
  onFocusView: (preset: CameraPreset) => void;
}

const COLOR_ZONES: { id: ColorZone; label: string }[] = [
  { id: "primary", label: "Base Body" },
  { id: "secondary", label: "Accent / Sides" },
  { id: "sleeves", label: "Sleeves" },
  { id: "collar", label: "Collar" },
  { id: "cuffs", label: "Sleeve Cuffs" },
  { id: "seams", label: "Seams" },
];

const BLEND_MODES: { id: ImageBlendMode; label: string }[] = [
  { id: "source-over", label: "Normal" },
  { id: "multiply", label: "Multiply" },
  { id: "screen", label: "Screen" },
  { id: "overlay", label: "Overlay" },
];

function inferCameraForUv(u: number, v: number): CameraPreset {
  if (v > 0.73) {
    return u < 0.5 ? "left" : "right";
  }
  if (u > 0.49 && u < 0.89) {
    return "back";
  }
  return "front";
}

export function CustomizerPanel({
  config,
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  selectedLayerId,
  placeMode,
  onSelectLayer,
  onTogglePlaceMode,
  onSelectModel,
  onUpdateColor,
  onApplyQuickPalette,
  onUpdatePattern,
  onUpdateText,
  onAddEmblemLayer,
  onUploadImageLayer,
  onUpdateLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onReorderLayer,
  onFocusView,
}: CustomizerPanelProps) {
  const [selectedZone, setSelectedZone] = useState<ColorZone>("primary");
  const [applyModelColors, setApplyModelColors] = useState<boolean>(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTextCount = [
    config.text.playerName,
    config.text.playerNumber,
    config.text.frontText,
  ].filter((t) => t.trim().length > 0).length;

  const tabs: {
    id: CustomizerTab;
    label: string;
    badge: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "models",
      label: "MODELS",
      badge: String(JERSEY_MODELS.length),
      icon: <Shirt className="h-4 w-4" />,
    },
    {
      id: "colors",
      label: "COLORS",
      badge: "6",
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: "patterns",
      label: "PATTERNS",
      badge: String(PATTERNS.length),
      icon: <Grid className="h-4 w-4" />,
    },
    {
      id: "text",
      label: "TEXT",
      badge: String(activeTextCount),
      icon: <Type className="h-4 w-4" />,
    },
    {
      id: "images",
      label: "IMAGES",
      badge: String(config.layers.length),
      icon: <ImageIcon className="h-4 w-4" />,
    },
  ];

  const currentZoneHex = config.colors[selectedZone];
  const selectedLayer = selectedLayerId
    ? config.layers.find((l) => l.id === selectedLayerId) ?? null
    : null;

  if (collapsed) {
    return (
      <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl border border-[#E2E6EC] bg-white/95 p-1.5 shadow-[0_8px_28px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Expand customizer panel"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] transition hover:bg-[#F1F4F8] hover:text-[#14161A]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              title={tab.label}
              onClick={() => {
                onTabChange(tab.id);
                onToggleCollapse();
              }}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isActive
                  ? "bg-[#F97316]/12 text-[#F97316]"
                  : "text-[#64748B] hover:bg-[#F1F4F8] hover:text-[#14161A]"
              }`}
            >
              {tab.icon}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <aside className="pointer-events-auto relative flex max-h-full w-full flex-col rounded-2xl border border-[#E2E6EC] bg-white shadow-[0_10px_32px_rgba(15,23,42,0.08)] md:w-[324px]">
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label="Collapse customizer panel"
        className="absolute -right-3.5 top-5 z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-[#E2E6EC] bg-white text-[#64748B] shadow-sm transition hover:text-[#14161A] md:flex"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      {/* 5-Tab Bar */}
      <div className="grid grid-cols-5 border-b border-[#E2E6EC] px-2 pt-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`group relative flex flex-col items-center gap-0.5 pb-2.5 pt-1.5 text-center transition ${
                isActive
                  ? "text-[#F97316]"
                  : "text-[#64748B] hover:text-[#14161A]"
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-bold tracking-wider">
                {tab.label}
              </span>
              <span className="text-[10px] font-medium text-[#94A3B8]">
                {tab.badge}
              </span>
              {isActive && (
                <span className="absolute bottom-0 left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#F97316]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3.5">
        {/* MODELS TAB */}
        {activeTab === "models" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Select Kit Cut
              </span>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#475569]">
                <input
                  type="checkbox"
                  checked={applyModelColors}
                  onChange={(e) => setApplyModelColors(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#F97316]"
                />
                Apply preset colors
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {JERSEY_MODELS.map((model) => {
                const selected = config.model === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => onSelectModel(model, applyModelColors)}
                    className={`flex flex-col items-center rounded-xl border p-2 transition ${
                      selected
                        ? "border-[#F97316] bg-[#FFF7ED]/50 ring-1 ring-[#F97316]"
                        : "border-[#E2E6EC] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <JerseyThumbnail model={model} className="h-16 w-14" />
                    <span
                      className={`mt-1.5 text-[10px] font-bold tracking-wide ${
                        selected ? "text-[#EA580C]" : "text-[#334155]"
                      }`}
                    >
                      {model.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* COLORS TAB */}
        {activeTab === "colors" && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Target Zone
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {COLOR_ZONES.map((zone) => {
                  const active = selectedZone === zone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedZone(zone.id)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                        active
                          ? "border-[#F97316] bg-[#FFF7ED] text-[#14161A]"
                          : "border-[#E2E6EC] bg-white text-[#475569] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: config.colors[zone.id] }}
                      />
                      <span className="truncate">{zone.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Swatches
                </p>
                <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E6EC] px-2 py-0.5 font-mono text-[11px] text-[#475569] hover:bg-[#F8FAFC]">
                  <input
                    type="color"
                    value={currentZoneHex}
                    onChange={(e) =>
                      onUpdateColor(selectedZone, e.target.value)
                    }
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    aria-label="Custom hex color picker"
                  />
                  {currentZoneHex.toUpperCase()}
                </label>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {COLOR_SWATCHES.map((swatch) => {
                  const isMatch =
                    currentZoneHex.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={swatch.name}
                      onClick={() => onUpdateColor(selectedZone, swatch.hex)}
                      className={`h-8 w-full rounded-lg border transition ${
                        isMatch
                          ? "scale-105 border-[#F97316] ring-2 ring-[#F97316]/40"
                          : "border-black/15 hover:scale-105"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Quick Club Palettes
              </p>
              <div className="space-y-1.5">
                {QUICK_PALETTES.map((pal) => (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() =>
                      onApplyQuickPalette(pal.colors, pal.patternColor)
                    }
                    className="flex w-full items-center justify-between rounded-xl border border-[#E2E6EC] px-3 py-2 text-xs font-semibold text-[#334155] transition hover:border-[#F97316]/60 hover:bg-[#F8FAFC]"
                  >
                    <span>{pal.name}</span>
                    <span className="flex items-center gap-1">
                      {[
                        pal.colors.primary,
                        pal.colors.secondary,
                        pal.colors.collar,
                      ].map((c, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PATTERNS TAB */}
        {activeTab === "patterns" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {PATTERNS.map((pat) => {
                const active = config.pattern.id === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => onUpdatePattern({ id: pat.id })}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                      active
                        ? "border-[#F97316] bg-[#FFF7ED] ring-1 ring-[#F97316]"
                        : "border-[#E2E6EC] bg-white hover:border-[#CBD5E1]"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#14161A]">
                      {pat.name}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#64748B]">
                      {pat.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {config.pattern.id !== "none" && (
              <>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#334155]">
                    <span>Pattern Intensity</span>
                    <span>{Math.round(config.pattern.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.04}
                    max={0.45}
                    step={0.01}
                    value={config.pattern.opacity}
                    onChange={(e) =>
                      onUpdatePattern({ opacity: Number(e.target.value) })
                    }
                    className="studio-slider"
                  />
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Pattern Color
                  </p>
                  <div className="grid grid-cols-6 gap-2">
                    {COLOR_SWATCHES.slice(0, 12).map((swatch) => {
                      const active =
                        config.pattern.color.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.name}
                          onClick={() =>
                            onUpdatePattern({ color: swatch.hex })
                          }
                          className={`h-7 w-full rounded-lg border transition ${
                            active
                              ? "border-[#F97316] ring-2 ring-[#F97316]/40"
                              : "border-black/15"
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TEXT TAB */}
        {activeTab === "text" && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onFocusView("front")}
                  className="rounded-lg border border-[#E2E6EC] px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  View Front
                </button>
                <button
                  type="button"
                  onClick={() => onFocusView("back")}
                  className="rounded-lg border border-[#E2E6EC] px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  View Back
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateText({
                    playerName: "SILVA",
                    playerNumber: "10",
                    frontText: "METRO FC",
                  });
                  onFocusView("back");
                }}
                className="text-[11px] font-semibold text-[#F97316] hover:underline"
              >
                Try Sample
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                Back Player Name
              </label>
              <input
                type="text"
                maxLength={14}
                placeholder="e.g. SILVA"
                value={config.text.playerName}
                onChange={(e) => onUpdateText({ playerName: e.target.value })}
                onFocus={() => onFocusView("back")}
                className="w-full rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold uppercase text-[#14161A] placeholder:font-normal placeholder:normal-case placeholder:text-[#94A3B8] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  Back Number
                </label>
                <input
                  type="text"
                  maxLength={3}
                  placeholder="e.g. 10"
                  value={config.text.playerNumber}
                  onChange={(e) =>
                    onUpdateText({ playerNumber: e.target.value })
                  }
                  onFocus={() => onFocusView("back")}
                  className="w-full rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#14161A] placeholder:font-normal placeholder:text-[#94A3B8] focus:border-[#F97316] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  Number Scale
                </label>
                <div className="pt-2">
                  <input
                    type="range"
                    min={0.7}
                    max={1.25}
                    step={0.05}
                    value={config.text.numberScale}
                    onChange={(e) =>
                      onUpdateText({ numberScale: Number(e.target.value) })
                    }
                    className="studio-slider"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                Front Chest Text
              </label>
              <input
                type="text"
                maxLength={18}
                placeholder="Club or sponsor name"
                value={config.text.frontText}
                onChange={(e) => onUpdateText({ frontText: e.target.value })}
                onFocus={() => onFocusView("front")}
                className="w-full rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold uppercase text-[#14161A] placeholder:font-normal placeholder:normal-case placeholder:text-[#94A3B8] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Typography Color
              </p>
              <div className="grid grid-cols-6 gap-2">
                {COLOR_SWATCHES.slice(0, 12).map((swatch) => {
                  const active =
                    config.text.color.toLowerCase() ===
                    swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      onClick={() => onUpdateText({ color: swatch.hex })}
                      className={`h-7 w-full rounded-lg border transition ${
                        active
                          ? "border-[#F97316] ring-2 ring-[#F97316]/40"
                          : "border-black/15"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E2E6EC] px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#334155]">
                <input
                  type="checkbox"
                  checked={config.text.hasOutline}
                  onChange={(e) =>
                    onUpdateText({ hasOutline: e.target.checked })
                  }
                  className="h-3.5 w-3.5 rounded accent-[#F97316]"
                />
                Crisp Keyline Outline
              </label>
              {config.text.hasOutline && (
                <input
                  type="color"
                  value={config.text.outlineColor}
                  onChange={(e) =>
                    onUpdateText({ outlineColor: e.target.value })
                  }
                  className="h-5 w-7 cursor-pointer rounded border border-[#E2E6EC]"
                  aria-label="Outline color"
                />
              )}
            </div>
          </div>
        )}

        {/* IMAGES TAB */}
        {activeTab === "images" && (
          <div className="space-y-4">
            {/* Upload Custom Image */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadImageLayer(file);
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-3 text-center transition hover:border-[#F97316] hover:bg-[#FFF7ED]/40"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#14161A]">
                  <Upload className="h-4 w-4 text-[#F97316]" />
                  Upload Custom Image
                </div>
                <span className="text-[10px] font-medium text-[#64748B]">
                  PNG, SVG, JPG &middot; or drop directly onto the 3D jersey
                </span>
              </button>
            </div>

            {/* Add Built-In Emblem */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Add Vector Emblem
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {BUILT_IN_EMBLEMS.map((emb) => (
                  <button
                    key={emb.id}
                    type="button"
                    onClick={() => onAddEmblemLayer(emb.id)}
                    className="rounded-lg border border-[#E2E6EC] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#334155] transition hover:border-[#F97316] hover:text-[#EA580C]"
                  >
                    + {emb.name.replace(" Mark", "").replace("Club ", "")}
                  </button>
                ))}
              </div>
            </div>

            {/* Layers List */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Image Layers ({config.layers.length})
                </p>
              </div>

              {config.layers.length === 0 ? (
                <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3 text-center text-[11px] text-[#64748B]">
                  No image layers yet. Upload an image or add an emblem above.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...config.layers].reverse().map((layer, revIdx) => {
                    const isSelected = layer.id === selectedLayerId;
                    const actualIdx = config.layers.length - 1 - revIdx;
                    return (
                      <div
                        key={layer.id}
                        className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 transition ${
                          isSelected
                            ? "border-[#F97316] bg-[#FFF7ED]"
                            : "border-[#E2E6EC] bg-white hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLayer(layer.id);
                            onFocusView(inferCameraForUv(layer.u, layer.v));
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`truncate text-xs font-semibold ${
                              isSelected ? "text-[#EA580C]" : "text-[#14161A]"
                            }`}
                          >
                            {layer.name}
                          </p>
                          <p className="text-[10px] text-[#94A3B8]">
                            {layer.kind === "upload" ? "Custom Image" : "Emblem"}
                          </p>
                        </button>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            title={layer.visible ? "Hide layer" : "Show layer"}
                            onClick={() =>
                              onUpdateLayer(layer.id, {
                                visible: !layer.visible,
                              })
                            }
                            className="rounded p-1 text-[#64748B] hover:bg-black/5 hover:text-[#14161A]"
                          >
                            {layer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Move layer up"
                            disabled={actualIdx === config.layers.length - 1}
                            onClick={() => onReorderLayer(layer.id, "up")}
                            className="rounded p-1 text-[#64748B] hover:bg-black/5 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Move layer down"
                            disabled={actualIdx === 0}
                            onClick={() => onReorderLayer(layer.id, "down")}
                            className="rounded p-1 text-[#64748B] hover:bg-black/5 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => onDuplicateLayer(layer.id)}
                            className="rounded p-1 text-[#64748B] hover:bg-black/5 hover:text-[#14161A]"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => onDeleteLayer(layer.id)}
                            className="rounded p-1 text-[#64748B] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Image Inspector */}
            {selectedLayer && (
              <div className="space-y-3 border-t border-[#E2E6EC] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#14161A]">
                    Edit: {selectedLayer.name}
                  </span>
                  <button
                    type="button"
                    onClick={onTogglePlaceMode}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                      placeMode
                        ? "bg-[#F97316] text-white"
                        : "border border-[#E2E6EC] bg-white text-[#334155] hover:border-[#F97316] hover:text-[#F97316]"
                    }`}
                  >
                    <Crosshair className="h-3 w-3" />
                    {placeMode ? "Click on 3D..." : "Click 3D to Place"}
                  </button>
                </div>

                {/* Quick Placement Snaps */}
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Quick Snap Zone
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {PLACEMENT_ANCHORS.map((anchor) => (
                      <button
                        key={anchor.id}
                        type="button"
                        onClick={() => {
                          onUpdateLayer(selectedLayer.id, {
                            u: anchor.u,
                            v: anchor.v,
                            visible: true,
                          });
                          onFocusView(anchor.camera);
                        }}
                        className="rounded-md border border-[#E2E6EC] bg-[#F8FAFC] px-2 py-1 text-[10px] font-semibold text-[#334155] transition hover:border-[#F97316] hover:text-[#F97316]"
                      >
                        {anchor.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size & Aspect Ratio */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#334155]">
                      Width ({Math.round(selectedLayer.width * 100)}%)
                    </span>
                    <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-[#64748B]">
                      <input
                        type="checkbox"
                        checked={selectedLayer.lockAspect}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, {
                            lockAspect: e.target.checked,
                          })
                        }
                        className="h-3 w-3 rounded accent-[#F97316]"
                      />
                      Lock aspect
                    </label>
                  </div>
                  <input
                    type="range"
                    min={0.025}
                    max={0.4}
                    step={0.005}
                    value={selectedLayer.width}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      const nextH = selectedLayer.lockAspect
                        ? Math.max(
                            0.02,
                            Math.min(
                              0.4,
                              nextW / Math.max(0.15, selectedLayer.aspectRatio)
                            )
                          )
                        : selectedLayer.height;
                      onUpdateLayer(selectedLayer.id, {
                        width: nextW,
                        height: nextH,
                      });
                    }}
                    className="studio-slider"
                  />

                  {!selectedLayer.lockAspect && (
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                        <span>Height</span>
                        <span>{Math.round(selectedLayer.height * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.02}
                        max={0.4}
                        step={0.005}
                        value={selectedLayer.height}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, {
                            height: Number(e.target.value),
                          })
                        }
                        className="studio-slider"
                      />
                    </div>
                  )}
                </div>

                {/* Rotation */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                    <span>Rotation</span>
                    <div className="flex items-center gap-1.5">
                      <span>{selectedLayer.rotation}&deg;</span>
                      {selectedLayer.rotation !== 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayer(selectedLayer.id, { rotation: 0 })
                          }
                          title="Reset rotation"
                          className="text-[#F97316] hover:text-[#EA580C]"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="studio-slider"
                  />
                </div>

                {/* Opacity */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                    <span>Opacity</span>
                    <span>{Math.round(selectedLayer.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={selectedLayer.opacity}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        opacity: Number(e.target.value),
                      })
                    }
                    className="studio-slider"
                  />
                </div>

                {/* Flip & Blend Mode */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(selectedLayer.id, {
                        flipX: !selectedLayer.flipX,
                      })
                    }
                    className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                      selectedLayer.flipX
                        ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                        : "border-[#E2E6EC] text-[#334155]"
                    }`}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(selectedLayer.id, {
                        flipY: !selectedLayer.flipY,
                      })
                    }
                    className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                      selectedLayer.flipY
                        ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                        : "border-[#E2E6EC] text-[#334155]"
                    }`}
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" />
                    Flip V
                  </button>
                </div>

                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Blend Mode
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {BLEND_MODES.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, { blendMode: bm.id })
                        }
                        className={`rounded-md border py-1 text-[10px] font-semibold transition ${
                          selectedLayer.blendMode === bm.id
                            ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                            : "border-[#E2E6EC] text-[#475569]"
                        }`}
                      >
                        {bm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emblem Color Swatches */}
                {selectedLayer.kind === "emblem" && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Emblem Color
                    </p>
                    <div className="grid grid-cols-6 gap-1.5">
                      {COLOR_SWATCHES.slice(0, 12).map((swatch) => {
                        const active =
                          selectedLayer.tint.toLowerCase() ===
                          swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            title={swatch.name}
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, {
                                tint: swatch.hex,
                              })
                            }
                            className={`h-6 w-full rounded-md border transition ${
                              active
                                ? "border-[#F97316] ring-2 ring-[#F97316]/40"
                                : "border-black/15"
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fine UV Sliders */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#64748B]">
                      <span>Pos U</span>
                      <span>{selectedLayer.u.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.98}
                      step={0.005}
                      value={selectedLayer.u}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          u: Number(e.target.value),
                        })
                      }
                      className="studio-slider"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#64748B]">
                      <span>Pos V</span>
                      <span>{selectedLayer.v.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.98}
                      step={0.005}
                      value={selectedLayer.v}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          v: Number(e.target.value),
                        })
                      }
                      className="studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
