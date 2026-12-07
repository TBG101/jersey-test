"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { JerseyConfig } from "@/lib/jerseyConfig";
import {
  exportUnifiedTextureDataUrl,
  renderJerseyTexture,
} from "@/lib/jerseyTexture";

export type StudioModalType = null | "exportTexture" | "howItWorks";

interface StudioModalsProps {
  modal: StudioModalType;
  onClose: () => void;
  config: JerseyConfig;
  uploadedImages: Record<string, HTMLImageElement>;
}

export function StudioModals({
  modal,
  onClose,
  config,
  uploadedImages,
}: StudioModalsProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [resolution, setResolution] = useState<2048 | 4096>(2048);
  const [flipY, setFlipY] = useState<boolean>(false);
  const [includeGuides, setIncludeGuides] = useState<boolean>(false);

  useEffect(() => {
    if (!modal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modal, onClose]);

  useEffect(() => {
    if (modal !== "exportTexture") return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderJerseyTexture(canvas, config, uploadedImages, {
      size: 1024,
      flipY,
      showUvGuides: includeGuides,
    });
  }, [modal, config, uploadedImages, flipY, includeGuides]);

  if (!modal) return null;

  const handleDownloadAtlas = () => {
    const dataUrl = exportUnifiedTextureDataUrl(config, uploadedImages, {
      size: resolution,
      flipY,
      showUvGuides: includeGuides,
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `forma-unified-texture-${config.model}-${resolution}px${flipY ? "-gltf" : ""}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-2xl studio-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E6EC] text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#14161A]"
        >
          <X className="h-4 w-4" />
        </button>

        {modal === "exportTexture" && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#14161A]">
                Export All-in-One UV Texture
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Single unified PNG packing Front, Back, Sleeves, Collar, Sleeve
                Cuffs, Seams, Patterns, Typography, and all Custom Images.
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#F8FAFC]">
              <canvas
                ref={previewCanvasRef}
                width={1024}
                height={1024}
                className="mx-auto aspect-square w-full max-w-[380px] block"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Resolution
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {([2048, 4096] as const).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setResolution(res)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        resolution === res
                          ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                          : "border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {res === 2048 ? "2K (2048px)" : "4K (4096px)"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  UV Orientation
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFlipY(false)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      !flipY
                        ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                        : "border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipY(true)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      flipY
                        ? "border-[#F97316] bg-[#FFF7ED] text-[#EA580C]"
                        : "border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    glTF Flip Y
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-4 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#334155]">
                <input
                  type="checkbox"
                  checked={includeGuides}
                  onChange={(e) => setIncludeGuides(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#F97316]"
                />
                Include UV island guides in export
              </label>

              <button
                type="button"
                onClick={handleDownloadAtlas}
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#EA580C]"
              >
                <Download className="h-4 w-4" />
                Download {resolution}px PNG
              </button>
            </div>
          </div>
        )}

        {modal === "howItWorks" && (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#14161A]">
              Studio &amp; 3D Image Controls
            </h2>
            <ul className="space-y-2 text-xs text-[#475569]">
              <li className="rounded-xl border border-[#E2E6EC] p-3">
                <span className="font-bold text-[#14161A]">
                  Orbit &amp; Inspect 3D:
                </span>{" "}
                Click and drag anywhere on the background or bare fabric to
                orbit 360°, and scroll to zoom in on seams, collar, and prints.
              </li>
              <li className="rounded-xl border border-[#E2E6EC] p-3">
                <span className="font-bold text-[#14161A]">
                  Direct In-3D Image Editing:
                </span>{" "}
                Click any placed graphic or logo directly on the 3D jersey to
                select it. Drag across the cloth to reposition, drag the corner
                square to resize, or drag the top orange handle to rotate.
              </li>
              <li className="rounded-xl border border-[#E2E6EC] p-3">
                <span className="font-bold text-[#14161A]">
                  Upload &amp; Drop Anywhere:
                </span>{" "}
                Upload PNG/SVG/JPG files in the Images tab or drag-and-drop an
                image straight onto the 3D jersey to place it at that spot.
              </li>
              <li className="rounded-xl border border-[#E2E6EC] p-3">
                <span className="font-bold text-[#14161A]">
                  All-in-One Texture Export:
                </span>{" "}
                Export a single 2K or 4K PNG texture atlas combining body,
                sleeves, collar, sleeve cuffs, seams, patterns, text, and custom
                artwork.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
