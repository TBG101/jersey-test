import {
  BuiltInEmblemId,
  JerseyConfig,
  JerseyImageLayer,
  PatternId,
} from "./jerseyConfig";

export const TEXTURE_SIZE = 2048;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Verified non-overlapping UV atlas regions for ALL 5 meshes of assets/final.glb.
 * Coordinates are in 2048x2048 canvas space (flipY = true: x = u * 2048, y = (1 - v) * 2048).
 */
export const UV_REGIONS = {
  front: { x: 40, y: 666, w: 796, h: 1300 } satisfies Rect,
  rightSide: { x: 836, y: 1075, w: 213, h: 891 } satisfies Rect,
  back: { x: 1049, y: 563, w: 749, h: 1403 } satisfies Rect,
  leftSide: { x: 1798, y: 1075, w: 222, h: 891 } satisfies Rect,
  leftSleeve: { x: 143, y: 113, w: 639, h: 383 } satisfies Rect,
  leftGusset: { x: 782, y: 338, w: 252, h: 242 } satisfies Rect,
  rightSleeve: { x: 1075, y: 113, w: 645, h: 383 } satisfies Rect,
  rightGusset: { x: 1720, y: 317, w: 256, h: 265 } satisfies Rect,
  backNeckBinding: { x: 1198, y: 543, w: 399, h: 39 } satisfies Rect,
  // Separate GLB mesh islands packed into the same unified atlas
  collar: { x: 284, y: 588, w: 1380, h: 43 } satisfies Rect,
  leftSleeveHem: { x: 204, y: 504, w: 514, h: 48 } satisfies Rect,
  rightSleeveHem: { x: 1128, y: 498, w: 514, h: 48 } satisfies Rect,
  seams: { x: 816, y: 878, w: 188, h: 52 } satisfies Rect,
};

const FRONT_CENTER_X = 438;
const BACK_CENTER_X = 1423;

function clipRect(ctx: CanvasRenderingContext2D, r: Rect) {
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
}

function drawStripes(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  secondary: string,
  count: number
) {
  ctx.save();
  clipRect(ctx, rect);
  ctx.fillStyle = secondary;
  const stripeW = rect.w / (count * 2);
  for (let i = 0; i < count; i++) {
    ctx.fillRect(
      rect.x + i * stripeW * 2 + stripeW * 0.5,
      rect.y,
      stripeW,
      rect.h
    );
  }
  ctx.restore();
}

function drawModelGraphics(ctx: CanvasRenderingContext2D, config: JerseyConfig) {
  const { primary, secondary, sleeves } = config.colors;

  // 1. Base fill across entire UV sheet
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // 2. Sleeves base fill (strictly above sleeve hem & collar islands)
  ctx.fillStyle = sleeves;
  ctx.fillRect(0, 0, TEXTURE_SIZE, 496);
  ctx.fillRect(
    UV_REGIONS.leftGusset.x,
    UV_REGIONS.leftGusset.y,
    UV_REGIONS.leftGusset.w,
    UV_REGIONS.leftGusset.h
  );
  ctx.fillRect(
    UV_REGIONS.rightGusset.x,
    UV_REGIONS.rightGusset.y,
    UV_REGIONS.rightGusset.w + 40,
    UV_REGIONS.rightGusset.h
  );

  switch (config.model) {
    case "afonso": {
      ctx.fillStyle = secondary;
      ctx.fillRect(
        UV_REGIONS.rightSide.x,
        UV_REGIONS.rightSide.y - 30,
        UV_REGIONS.rightSide.w,
        UV_REGIONS.rightSide.h + 30
      );
      ctx.fillRect(
        UV_REGIONS.leftSide.x,
        UV_REGIONS.leftSide.y - 30,
        UV_REGIONS.leftSide.w + 20,
        UV_REGIONS.leftSide.h + 30
      );
      ctx.fillRect(
        UV_REGIONS.leftGusset.x,
        UV_REGIONS.leftGusset.y,
        UV_REGIONS.leftGusset.w,
        UV_REGIONS.leftGusset.h
      );
      ctx.fillRect(
        UV_REGIONS.rightGusset.x,
        UV_REGIONS.rightGusset.y,
        UV_REGIONS.rightGusset.w + 40,
        UV_REGIONS.rightGusset.h
      );
      ctx.fillRect(UV_REGIONS.front.x, 1260, 46, 706);
      ctx.fillRect(
        UV_REGIONS.front.x + UV_REGIONS.front.w - 46,
        1260,
        46,
        706
      );
      ctx.fillRect(UV_REGIONS.back.x, 1260, 44, 706);
      ctx.fillRect(
        UV_REGIONS.back.x + UV_REGIONS.back.w - 44,
        1260,
        44,
        706
      );
      break;
    }

    case "striker": {
      drawStripes(ctx, UV_REGIONS.front, secondary, 5);
      drawStripes(ctx, UV_REGIONS.back, secondary, 5);
      ctx.fillStyle = primary;
      ctx.fillRect(UV_REGIONS.back.x, UV_REGIONS.back.y, UV_REGIONS.back.w, 460);
      break;
    }

    case "apex": {
      ctx.save();
      clipRect(ctx, UV_REGIONS.front);
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(UV_REGIONS.front.x - 40, 1650);
      ctx.lineTo(UV_REGIONS.front.x + UV_REGIONS.front.w + 40, 880);
      ctx.lineTo(UV_REGIONS.front.x + UV_REGIONS.front.w + 40, 1080);
      ctx.lineTo(UV_REGIONS.front.x - 40, 1850);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      clipRect(ctx, UV_REGIONS.back);
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(UV_REGIONS.back.x - 40, 1650);
      ctx.lineTo(UV_REGIONS.back.x + UV_REGIONS.back.w + 40, 880);
      ctx.lineTo(UV_REGIONS.back.x + UV_REGIONS.back.w + 40, 1080);
      ctx.lineTo(UV_REGIONS.back.x - 40, 1850);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case "vortex": {
      const drawSpeedBands = (rect: Rect) => {
        ctx.save();
        clipRect(ctx, rect);
        ctx.fillStyle = secondary;
        for (let i = 0; i < 4; i++) {
          const yBase = 1140 + i * 165;
          ctx.globalAlpha = 1 - i * 0.16;
          ctx.beginPath();
          ctx.moveTo(rect.x, yBase);
          ctx.lineTo(rect.x + rect.w * 0.52, yBase - 90);
          ctx.lineTo(rect.x + rect.w, yBase + 25);
          ctx.lineTo(rect.x + rect.w, yBase + 95);
          ctx.lineTo(rect.x + rect.w * 0.52, yBase - 20);
          ctx.lineTo(rect.x, yBase + 70);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      drawSpeedBands(UV_REGIONS.front);
      drawSpeedBands({
        x: UV_REGIONS.back.x,
        y: 1380,
        w: UV_REGIONS.back.w,
        h: 586,
      });
      break;
    }

    case "chevron": {
      ctx.save();
      clipRect(ctx, UV_REGIONS.front);
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(UV_REGIONS.front.x, 980);
      ctx.lineTo(FRONT_CENTER_X, 1260);
      ctx.lineTo(UV_REGIONS.front.x + UV_REGIONS.front.w, 980);
      ctx.lineTo(UV_REGIONS.front.x + UV_REGIONS.front.w, 1135);
      ctx.lineTo(FRONT_CENTER_X, 1415);
      ctx.lineTo(UV_REGIONS.front.x, 1135);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = secondary;
      ctx.fillRect(UV_REGIONS.leftSleeve.x, 412, UV_REGIONS.leftSleeve.w, 40);
      ctx.fillRect(
        UV_REGIONS.rightSleeve.x,
        412,
        UV_REGIONS.rightSleeve.w,
        40
      );
      break;
    }

    case "raglan": {
      ctx.fillStyle = secondary;
      ctx.fillRect(UV_REGIONS.front.x, UV_REGIONS.front.y, UV_REGIONS.front.w, 265);
      ctx.fillRect(UV_REGIONS.back.x, UV_REGIONS.back.y, UV_REGIONS.back.w, 305);
      ctx.fillRect(
        UV_REGIONS.rightSide.x,
        UV_REGIONS.rightSide.y,
        UV_REGIONS.rightSide.w,
        UV_REGIONS.rightSide.h
      );
      ctx.fillRect(
        UV_REGIONS.leftSide.x,
        UV_REGIONS.leftSide.y,
        UV_REGIONS.leftSide.w + 20,
        UV_REGIONS.leftSide.h
      );
      break;
    }

    case "split": {
      ctx.fillStyle = secondary;
      ctx.fillRect(
        FRONT_CENTER_X,
        UV_REGIONS.front.y,
        UV_REGIONS.front.w / 2 + 40,
        UV_REGIONS.front.h
      );
      ctx.fillRect(
        BACK_CENTER_X,
        UV_REGIONS.back.y,
        UV_REGIONS.back.w / 2 + 40,
        UV_REGIONS.back.h
      );
      ctx.fillRect(
        UV_REGIONS.rightSide.x,
        UV_REGIONS.rightSide.y,
        UV_REGIONS.rightSide.w,
        UV_REGIONS.rightSide.h
      );
      break;
    }

    case "pulse": {
      ctx.fillStyle = secondary;
      ctx.fillRect(UV_REGIONS.front.x, 1215, UV_REGIONS.front.w, 200);
      ctx.fillRect(UV_REGIONS.front.x, 1445, UV_REGIONS.front.w, 32);
      ctx.fillRect(UV_REGIONS.back.x, 1445, UV_REGIONS.back.w, 32);
      ctx.fillRect(UV_REGIONS.rightSide.x, 1215, UV_REGIONS.rightSide.w, 262);
      ctx.fillRect(
        UV_REGIONS.leftSide.x,
        1215,
        UV_REGIONS.leftSide.w + 20,
        262
      );
      break;
    }

    case "clean":
    default:
      break;
  }
}

function drawPatternOverlay(
  ctx: CanvasRenderingContext2D,
  patternId: PatternId,
  color: string,
  opacity: number
) {
  if (patternId === "none" || opacity <= 0) return;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  if (patternId === "pinstripes") {
    ctx.lineWidth = 3;
    for (let x = 20; x < TEXTURE_SIZE; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 635);
      ctx.lineTo(x, TEXTURE_SIZE);
      ctx.stroke();
    }
  } else if (patternId === "dots") {
    const step = 32;
    for (let y = 660; y < TEXTURE_SIZE; y += step) {
      const fade = Math.max(0.15, Math.min(1, (y - 660) / 1100));
      ctx.globalAlpha = opacity * fade;
      const radius = 2.5 + fade * 4.5;
      for (let x = 16; x < TEXTURE_SIZE; x += step) {
        const offset = ((y / step) % 2) * (step / 2);
        ctx.beginPath();
        ctx.arc(x + offset, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (patternId === "diagonal") {
    ctx.lineWidth = 10;
    for (let i = -TEXTURE_SIZE; i < TEXTURE_SIZE * 2; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 635);
      ctx.lineTo(i + 900, TEXTURE_SIZE);
      ctx.stroke();
    }
  } else if (patternId === "hex") {
    ctx.lineWidth = 2.5;
    const r = 24;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let row = 0; row * dy < TEXTURE_SIZE; row++) {
      for (let col = 0; col * dx < TEXTURE_SIZE; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 1 ? dy / 2 : 0);
        if (cy < 650) continue;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const angle = (Math.PI / 3) * k;
          const px = cx + r * Math.cos(angle);
          const py = cy + r * Math.sin(angle);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (patternId === "geo") {
    ctx.lineWidth = 2.5;
    const size = 96;
    for (let y = 640; y < TEXTURE_SIZE; y += size) {
      for (let x = 0; x < TEXTURE_SIZE; x += size) {
        const flip = (x / size + y / size) % 2 === 0;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y);
        ctx.lineTo(flip ? x + size : x, y + size);
        ctx.closePath();
        if ((x / size + y / size) % 3 === 0) {
          ctx.globalAlpha = opacity * 0.45;
          ctx.fill();
          ctx.globalAlpha = opacity;
        }
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export function drawVectorEmblem(
  ctx: CanvasRenderingContext2D,
  emblemId: BuiltInEmblemId,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (emblemId === "forma") {
    ctx.scale(w / 140, h / 66);
    ctx.font = `italic 800 54px "Barlow Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FORMA", 0, 2);
    ctx.restore();
    return;
  }

  // Scale non-wordmark emblems smoothly to fit w x h
  ctx.scale(w / 100, h / 100);
  const size = 96;

  switch (emblemId) {
    case "shield": {
      const sw = size * 0.72;
      const sh = size * 0.86;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-sw / 2, -sh * 0.45);
      ctx.lineTo(sw / 2, -sh * 0.45);
      ctx.lineTo(sw / 2, sh * 0.05);
      ctx.quadraticCurveTo(sw / 2, sh * 0.36, 0, sh * 0.52);
      ctx.quadraticCurveTo(-sw / 2, sh * 0.36, -sw / 2, sh * 0.05);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-sw * 0.28, -sh * 0.14);
      ctx.lineTo(0, sh * 0.16);
      ctx.lineTo(sw * 0.28, -sh * 0.14);
      ctx.lineWidth = 7;
      ctx.stroke();
      break;
    }

    case "star": {
      const outer = size * 0.46;
      const inner = size * 0.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case "crown": {
      const cw = size * 0.86;
      const ch = size * 0.6;
      ctx.beginPath();
      ctx.moveTo(-cw / 2, ch * 0.45);
      ctx.lineTo(-cw * 0.46, -ch * 0.25);
      ctx.lineTo(-cw * 0.18, ch * 0.08);
      ctx.lineTo(0, -ch * 0.45);
      ctx.lineTo(cw * 0.18, ch * 0.08);
      ctx.lineTo(cw * 0.46, -ch * 0.25);
      ctx.lineTo(cw / 2, ch * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-cw * 0.48, ch * 0.52, cw * 0.96, ch * 0.14);
      break;
    }

    case "bolt": {
      const s = size * 0.46;
      ctx.beginPath();
      ctx.moveTo(s * 0.15, -s);
      ctx.lineTo(-s * 0.55, s * 0.08);
      ctx.lineTo(-s * 0.05, s * 0.08);
      ctx.lineTo(-s * 0.2, s);
      ctx.lineTo(s * 0.55, -s * 0.1);
      ctx.lineTo(s * 0.05, -s * 0.1);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case "wings": {
      const s = size * 0.46;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.1, 0);
        ctx.lineTo(dir * s * 0.95, -s * 0.42);
        ctx.lineTo(dir * s * 0.72, 0);
        ctx.lineTo(dir * s * 0.85, s * 0.15);
        ctx.lineTo(dir * s * 0.18, s * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
}

function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: JerseyImageLayer,
  uploadedImages: Record<string, HTMLImageElement>
) {
  if (!layer.visible || layer.opacity <= 0) return;

  const cx = layer.u * TEXTURE_SIZE;
  const cy = (1 - layer.v) * TEXTURE_SIZE;
  const w = Math.max(8, layer.width * TEXTURE_SIZE);
  const h = Math.max(8, layer.height * TEXTURE_SIZE);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  ctx.globalAlpha = layer.opacity;
  ctx.globalCompositeOperation = layer.blendMode;

  if (layer.kind === "upload" && layer.uploadId) {
    const img = uploadedImages[layer.uploadId];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    }
  } else if (layer.kind === "emblem" && layer.emblemId) {
    drawVectorEmblem(ctx, layer.emblemId, 0, 0, w, h, layer.tint);
  }

  ctx.restore();
}

function drawTypography(ctx: CanvasRenderingContext2D, config: JerseyConfig) {
  const {
    playerName,
    playerNumber,
    frontText,
    color,
    outlineColor,
    hasOutline,
    nameScale,
    numberScale,
    frontScale,
  } = config.text;

  const drawStyledText = (
    text: string,
    x: number,
    y: number,
    font: string,
    strokeWidth: number
  ) => {
    if (!text.trim()) return;
    ctx.save();
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (hasOutline) {
      ctx.lineJoin = "round";
      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = outlineColor;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  if (frontText.trim()) {
    const fSize = Math.round(58 * frontScale);
    drawStyledText(
      frontText.toUpperCase(),
      FRONT_CENTER_X,
      1320,
      `800 ${fSize}px "Barlow Condensed", "Arial Narrow", sans-serif`,
      6
    );
  }

  if (playerName.trim()) {
    const nSize = Math.round(74 * nameScale);
    drawStyledText(
      playerName.toUpperCase(),
      BACK_CENTER_X,
      960,
      `700 ${nSize}px "Barlow Condensed", "Arial Narrow", sans-serif`,
      8
    );
  }

  if (playerNumber.trim()) {
    const numSize = Math.round(270 * numberScale);
    drawStyledText(
      playerNumber.toUpperCase(),
      BACK_CENTER_X,
      1285,
      `800 ${numSize}px "Barlow Condensed", "Arial Narrow", sans-serif`,
      16
    );
  }
}

function stampUnifiedTrimIslands(
  ctx: CanvasRenderingContext2D,
  config: JerseyConfig
) {
  const { collar, cuffs, seams } = config.colors;

  // Back neck binding strip on main torso mesh
  ctx.fillStyle = collar;
  ctx.fillRect(
    UV_REGIONS.backNeckBinding.x - 10,
    UV_REGIONS.backNeckBinding.y - 4,
    UV_REGIONS.backNeckBinding.w + 20,
    UV_REGIONS.backNeckBinding.h + 4
  );

  // Separate Collar mesh island
  ctx.fillStyle = collar;
  ctx.fillRect(
    UV_REGIONS.collar.x,
    UV_REGIONS.collar.y,
    UV_REGIONS.collar.w,
    UV_REGIONS.collar.h
  );

  // Separate Left & Right Sleeve Hem (Cuffs) mesh islands
  ctx.fillStyle = cuffs;
  ctx.fillRect(
    UV_REGIONS.leftSleeveHem.x,
    UV_REGIONS.leftSleeveHem.y,
    UV_REGIONS.leftSleeveHem.w,
    UV_REGIONS.leftSleeveHem.h
  );
  ctx.fillRect(
    UV_REGIONS.rightSleeveHem.x,
    UV_REGIONS.rightSleeveHem.y,
    UV_REGIONS.rightSleeveHem.w,
    UV_REGIONS.rightSleeveHem.h
  );

  // Separate Seams mesh island
  ctx.fillStyle = seams;
  ctx.fillRect(
    UV_REGIONS.seams.x,
    UV_REGIONS.seams.y,
    UV_REGIONS.seams.w,
    UV_REGIONS.seams.h
  );
}

function drawUvGuidesOverlay(ctx: CanvasRenderingContext2D) {
  const guideItems: { label: string; rect: Rect; color: string }[] = [
    { label: "FRONT", rect: UV_REGIONS.front, color: "#F97316" },
    { label: "R. SIDE", rect: UV_REGIONS.rightSide, color: "#0EA5E9" },
    { label: "BACK", rect: UV_REGIONS.back, color: "#F97316" },
    { label: "L. SIDE", rect: UV_REGIONS.leftSide, color: "#0EA5E9" },
    { label: "L. SLEEVE", rect: UV_REGIONS.leftSleeve, color: "#22C55E" },
    { label: "R. SLEEVE", rect: UV_REGIONS.rightSleeve, color: "#22C55E" },
    { label: "COLLAR", rect: UV_REGIONS.collar, color: "#EAB308" },
    { label: "L. CUFF", rect: UV_REGIONS.leftSleeveHem, color: "#A855F7" },
    { label: "R. CUFF", rect: UV_REGIONS.rightSleeveHem, color: "#A855F7" },
    { label: "SEAMS", rect: UV_REGIONS.seams, color: "#EC4899" },
  ];

  ctx.save();
  for (const item of guideItems) {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(item.rect.x, item.rect.y, item.rect.w, item.rect.h);
    ctx.setLineDash([]);

    ctx.font = `700 26px "Barlow Condensed", sans-serif`;
    const padX = 10;
    const textW = ctx.measureText(item.label).width + padX * 2;
    ctx.fillStyle = item.color;
    ctx.fillRect(item.rect.x + 6, item.rect.y + 6, textW, 34);
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(item.label, item.rect.x + 6 + padX, item.rect.y + 23);
  }
  ctx.restore();
}

export interface RenderTextureOptions {
  size?: number;
  flipY?: boolean;
  showUvGuides?: boolean;
}

export function renderJerseyTexture(
  canvas: HTMLCanvasElement,
  config: JerseyConfig,
  uploadedImages: Record<string, HTMLImageElement> = {},
  options: RenderTextureOptions = {}
) {
  const size = options.size ?? TEXTURE_SIZE;
  const flipY = options.flipY ?? false;
  const showUvGuides = options.showUvGuides ?? false;

  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  if (flipY) {
    ctx.translate(0, size);
    ctx.scale(1, -1);
  }

  const scale = size / TEXTURE_SIZE;
  ctx.scale(scale, scale);

  // 1. Model base & geometric cut panels
  drawModelGraphics(ctx, config);

  // 2. Sublimation pattern overlay
  drawPatternOverlay(
    ctx,
    config.pattern.id,
    config.pattern.color,
    config.pattern.opacity
  );

  // 3. Freeform custom image & emblem layers
  for (const layer of config.layers) {
    drawImageLayer(ctx, layer, uploadedImages);
  }

  // 4. Front & back typography
  drawTypography(ctx, config);

  // 5. Stamp unified trim islands (Collar, Sleeve Hems, Seams) cleanly on top
  stampUnifiedTrimIslands(ctx, config);

  // 6. Optional UV layout guide overlay
  if (showUvGuides) {
    drawUvGuidesOverlay(ctx);
  }

  ctx.restore();
}

export function exportUnifiedTextureDataUrl(
  config: JerseyConfig,
  uploadedImages: Record<string, HTMLImageElement>,
  options: { size: 2048 | 4096; flipY: boolean; showUvGuides?: boolean }
): string {
  const offscreen = document.createElement("canvas");
  renderJerseyTexture(offscreen, config, uploadedImages, options);
  return offscreen.toDataURL("image/png");
}

/**
 * Generates a subtle 256x256 breathable athletic polyester knit bump map.
 */
export function createFabricBumpCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  const step = 8;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const odd = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = odd ? "#989898" : "#6c6c6c";
      ctx.beginPath();
      ctx.ellipse(x + step / 2, y + step / 2, 2.2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas;
}
