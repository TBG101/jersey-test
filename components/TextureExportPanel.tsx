"use client";

import React, { useEffect, useRef } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  Maximize2,
  Sliders,
} from "lucide-react";
import { JerseyConfig } from "@/lib/jerseyConfig";
import { renderJerseyTexture } from "@/lib/jerseyTexture";

interface TextureExportPanelProps {
  config: JerseyConfig;
  uploadedImages: Record<string, HTMLImageElement>;
  showUvGuides: boolean;
  onToggleUvGuides: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  hasSelectedLayer: boolean;
  onQuickExport2K: () => void;
  onOpenExportModal: () => void;
  onExport3DSnapshot: () => void;
}

const ATLAS_CHIPS = [
  "Body",
  "Sleeves",
  "Collar",
  "Cuffs",
  "Seams",
] as const;

export function TextureExportPanel({
  config,
  uploadedImages,
  showUvGuides,
  onToggleUvGuides,
  collapsed,
  onToggleCollapse,
  hasSelectedLayer,
  onQuickExport2K,
  onOpenExportModal,
  onExport3DSnapshot,
}: TextureExportPanelProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || collapsed) return;
    renderJerseyTexture(canvas, config, uploadedImages, {
      size: 512,
      flipY: false,
      showUvGuides,
    });
  }, [config, uploadedImages, showUvGuides, collapsed]);

  return (
    <div className="pointer-events-auto flex w-full flex-col gap-3 md:w-[276px]">
      {/* Live All-in-One Texture Atlas Card */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 shadow-[0_10px_32px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-bold uppercase tracking-wider text-[#475569]">
            All-in-One Texture
          </span>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748B] hover:text-[#14161A]"
          >
            {collapsed ? "Expand" : "Collapse"}
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="mt-3 space-y-3">
            {/* Live Square Atlas Preview */}
            <div className="group relative overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#F8FAFC]">
              <canvas
                ref={previewCanvasRef}
                width={512}
                height={512}
                className="aspect-square w-full block"
              />
              <button
                type="button"
                onClick={onOpenExportModal}
                title="Expand full texture preview"
                aria-label="Expand full texture preview"
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E6EC] bg-white/95 text-[#334155] shadow-sm transition hover:text-[#F97316]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* UV Guides Toggle & Active Layer Count */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#334155]">
                <input
                  type="checkbox"
                  checked={showUvGuides}
                  onChange={onToggleUvGuides}
                  className="h-3.5 w-3.5 rounded accent-[#F97316]"
                />
                UV Island Guides
              </label>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F4F8] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                <Layers className="h-3 w-3 text-[#F97316]" />
                {config.layers.filter((l) => l.visible).length} active
              </span>
            </div>

            {/* Packed Atlas Zones */}
            <div className="flex flex-wrap gap-1 border-t border-[#E2E6EC] pt-2.5">
              {ATLAS_CHIPS.map((chip) => (
                <span
                  key={chip}
                  className="rounded-md border border-[#E2E6EC] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]"
                >
                  {chip}
                </span>
              ))}
            </div>

            {hasSelectedLayer && (
              <div className="rounded-xl border border-[#F97316]/30 bg-[#FFF7ED] px-2.5 py-2 text-[11px] font-medium leading-snug text-[#9A3412]">
                3D Controls Active: Drag image to move, corner square to resize,
                top dot to rotate.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export CTA Stack */}
      <div className="flex flex-col items-stretch gap-2">
        <button
          type="button"
          onClick={onQuickExport2K}
          className="flex items-center justify-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-[0_8px_20px_rgba(249,115,22,0.32)] transition hover:bg-[#EA580C]"
        >
          <Download className="h-4 w-4" />
          Export All-in-One Texture
        </button>

        <button
          type="button"
          onClick={onOpenExportModal}
          className="flex items-center justify-center gap-2 rounded-full border border-[#E2E6EC] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#14161A] shadow-sm transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
        >
          <Sliders className="h-3.5 w-3.5 text-[#F97316]" />
          4K / Export Options
        </button>

        <button
          type="button"
          onClick={onExport3DSnapshot}
          className="flex items-center justify-center gap-2 rounded-full border border-[#E2E6EC] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#14161A] shadow-sm transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
        >
          <Camera className="h-3.5 w-3.5 text-[#64748B]" />
          Export 3D View PNG
        </button>
      </div>
    </div>
  );
}
