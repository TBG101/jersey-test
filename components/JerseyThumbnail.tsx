"use client";

import React from "react";
import { JerseyModelDefinition } from "@/lib/jerseyConfig";

interface JerseyThumbnailProps {
  model: JerseyModelDefinition;
  className?: string;
}

export function JerseyThumbnail({ model, className = "w-14 h-16" }: JerseyThumbnailProps) {
  const { primary, secondary, sleeves, collar, cuffs } = model.colors;
  const clipId = `jersey-clip-${model.id}`;

  return (
    <svg
      viewBox="0 0 100 112"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M32 10 L18 16 L4 44 L21 52 L27 38 L27 104 L73 104 L73 38 L79 52 L96 44 L82 16 L68 10 Q50 22 32 10 Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Base torso */}
        <rect x="0" y="0" width="100" height="112" fill={primary} />

        {/* Sleeves */}
        <polygon points="0,12 28,12 28,58 0,58" fill={sleeves} />
        <polygon points="72,12 100,12 100,58 72,58" fill={sleeves} />

        {/* Model-specific graphics */}
        {model.id === "afonso" && (
          <>
            <path d="M24 34 L33 48 L33 106 L24 106 Z" fill={secondary} />
            <path d="M76 34 L67 48 L67 106 L76 106 Z" fill={secondary} />
          </>
        )}

        {model.id === "striker" && (
          <>
            {[31, 43, 55, 67].map((x) => (
              <rect key={x} x={x} y="10" width="6" height="98" fill={secondary} />
            ))}
          </>
        )}

        {model.id === "apex" && (
          <polygon points="22,82 78,24 78,39 22,97" fill={secondary} />
        )}

        {model.id === "vortex" && (
          <>
            <polygon points="26,48 52,38 74,50 74,57 52,45 26,55" fill={secondary} />
            <polygon points="26,64 52,54 74,66 74,73 52,61 26,71" fill={secondary} opacity="0.82" />
            <polygon points="26,80 52,70 74,82 74,89 52,77 26,87" fill={secondary} opacity="0.64" />
          </>
        )}

        {model.id === "chevron" && (
          <polygon points="26,34 50,56 74,34 74,47 50,69 26,47" fill={secondary} />
        )}

        {model.id === "raglan" && (
          <>
            <rect x="26" y="10" width="48" height="22" fill={secondary} />
            <rect x="26" y="32" width="5" height="74" fill={secondary} />
            <rect x="69" y="32" width="5" height="74" fill={secondary} />
          </>
        )}

        {model.id === "split" && (
          <rect x="50" y="10" width="26" height="98" fill={secondary} />
        )}

        {model.id === "pulse" && (
          <>
            <rect x="26" y="45" width="48" height="15" fill={secondary} />
            <rect x="26" y="63" width="48" height="4" fill={secondary} />
          </>
        )}

        {/* Sleeve cuffs */}
        <line x1="4" y1="43" x2="21" y2="51" stroke={cuffs} strokeWidth="4.5" />
        <line x1="96" y1="43" x2="79" y2="51" stroke={cuffs} strokeWidth="4.5" />
      </g>

      {/* Collar trim */}
      <path
        d="M34 10 Q50 24 66 10"
        fill="none"
        stroke={collar}
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Crisp garment outline */}
      <path
        d="M32 10 L18 16 L4 44 L21 52 L27 38 L27 104 L73 104 L73 38 L79 52 L96 44 L82 16 L68 10 Q50 22 32 10 Z"
        fill="none"
        stroke="#CBD5E1"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
