import { apiClient } from "./api";
import { authenticatedFetch } from "./auth";
import { publicApiUrl } from "@/lib/security-utils";

export const MAX_INPAINT_PIXELS = 4_000_000;
export const MAX_EDITOR_FILE_BYTES = 16 * 1024 * 1024;
export const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
]);

export type ExportFormat = "image/png" | "image/jpeg" | "image/webp";
export type InpaintMethod = "telea" | "ns";
export type RedactMode = "blur" | "pixelate" | "solid";
export type CropAspect = "free" | "1:1" | "16:9" | "4:3" | "3:2" | "9:16";
export type AnnotationTool = "select" | "arrow" | "rect" | "pen" | "text" | "step";
export type WatermarkAnchor = "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center" | "tile";
export type FramePresetId = "ocean" | "sunset" | "aurora" | "emerald" | "carbon" | "paper" | "custom";

export type AnnotationLayer =
  | { id: string; type: "arrow"; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number }
  | { id: string; type: "rect"; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number }
  | { id: string; type: "pen"; points: Array<{ x: number; y: number }>; color: string; strokeWidth: number }
  | { id: string; type: "text"; x: number; y: number; text: string; color: string; fontSize: number; backdrop: boolean }
  | { id: string; type: "step"; x: number; y: number; stepNumber: number; color: string; radius: number };

export interface WatermarkConfig {
  enabled: boolean;
  mode: "text" | "logo";
  text: string;
  color: string;
  fontSize: number;
  logoScale: number; // percentage of min(w,h): 8..45
  opacity: number; // 0.05..1
  rotation: number; // -60..60 deg
  anchor: WatermarkAnchor;
  tileGap: number; // 60..320 px
}

export interface FrameConfig {
  enabled: boolean;
  preset: FramePresetId;
  customColor1: string;
  customColor2: string;
  padding: number; // 0..120 px
  borderRadius: number; // 0..36 px
  shadow: number; // 0..100 %
  windowHeader: boolean;
  windowTitle: string;
  darkChrome: boolean;
}

export const DEFAULT_WATERMARK: WatermarkConfig = {
  enabled: false,
  mode: "text",
  text: "NOI BO • CONFIDENTIAL",
  color: "#ffffff",
  fontSize: 28,
  logoScale: 18,
  opacity: 0.35,
  rotation: -24,
  anchor: "bottom-right",
  tileGap: 180,
};

export const DEFAULT_FRAME: FrameConfig = {
  enabled: false,
  preset: "ocean",
  customColor1: "#0ea5e9",
  customColor2: "#6366f1",
  padding: 48,
  borderRadius: 16,
  shadow: 65,
  windowHeader: true,
  windowTitle: "terminal-admin",
  darkChrome: true,
};

export const FRAME_PRESETS: Array<{ id: Exclude<FramePresetId, "custom">; label: string; colors: [string, string, string] }> = [
  { id: "ocean", label: "Ocean", colors: ["#0f172a", "#0284c7", "#38bdf8"] },
  { id: "sunset", label: "Sunset", colors: ["#4c1d95", "#ec4899", "#f97316"] },
  { id: "aurora", label: "Aurora", colors: ["#1e1b4b", "#6366f1", "#14b8a6"] },
  { id: "emerald", label: "Mint", colors: ["#064e3b", "#10b981", "#6ee7b7"] },
  { id: "carbon", label: "Carbon", colors: ["#090d16", "#1e293b", "#334155"] },
  { id: "paper", label: "Sáng", colors: ["#f1f5f9", "#e2e8f0", "#cbd5e1"] },
];

export interface ColorAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  grayscale: number; // 0..100
  sharpen: number; // 0..100
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const DEFAULT_ADJUSTMENTS: ColorAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  grayscale: 0,
  sharpen: 0,
};

export function isDefaultAdjustments(adj: ColorAdjustments): boolean {
  return (
    adj.brightness === 0 &&
    adj.contrast === 0 &&
    adj.saturation === 0 &&
    adj.grayscale === 0 &&
    adj.sharpen === 0
  );
}

export function buildCssFilter(adj: ColorAdjustments): string {
  const parts: string[] = [];
  if (adj.brightness !== 0) parts.push(`brightness(${Math.max(10, 100 + adj.brightness)}%)`);
  if (adj.contrast !== 0) parts.push(`contrast(${Math.max(10, 100 + adj.contrast)}%)`);
  if (adj.saturation !== 0) parts.push(`saturate(${Math.max(0, 100 + adj.saturation)}%)`);
  if (adj.grayscale > 0) parts.push(`grayscale(${Math.min(100, Math.max(0, adj.grayscale))}%)`);
  return parts.length ? parts.join(" ") : "none";
}

export function computeFitDimensions(
  width: number,
  height: number,
  maxPixels = MAX_INPAINT_PIXELS,
): { width: number; height: number; scaled: boolean } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1, scaled: false };
  if (width * height <= maxPixels) return { width, height, scaled: false };
  const scale = Math.sqrt(maxPixels / (width * height));
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    scaled: true,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatExtension(format: ExportFormat): string {
  if (format === "image/jpeg") return "jpg";
  if (format === "image/webp") return "webp";
  return "png";
}

export function buildEditedFilename(originalName: string, format: ExportFormat): string {
  const ext = formatExtension(format);
  const cleaned = originalName
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    ?.replace(/\.[^.]+$/, "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const base = cleaned || "anh-chinh-sua";
  const suffix = base.endsWith("-edited") ? "" : "-edited";
  return `${base}${suffix}.${ext}`;
}

export function parentDirFromPath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const index = normalized.lastIndexOf("/");
  return index > 0 ? normalized.slice(0, index) : "";
}

export function fileNameFromPath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  return normalized.split("/").pop() || "anh-chinh-sua.png";
}

export function aspectValue(aspect: CropAspect): number | null {
  switch (aspect) {
    case "1:1":
      return 1;
    case "16:9":
      return 16 / 9;
    case "4:3":
      return 4 / 3;
    case "3:2":
      return 3 / 2;
    case "9:16":
      return 9 / 16;
    default:
      return null;
  }
}

export function clampCropRect(
  rect: CropRect,
  maxW: number,
  maxH: number,
  aspectRatio: number | null,
): CropRect {
  const minSize = Math.min(24, maxW, maxH);
  let width = Math.max(minSize, Math.min(maxW, Math.round(rect.width)));
  let height = Math.max(minSize, Math.min(maxH, Math.round(rect.height)));

  if (aspectRatio) {
    if (width / height > aspectRatio) {
      width = Math.max(minSize, Math.round(height * aspectRatio));
    } else {
      height = Math.max(minSize, Math.round(width / aspectRatio));
    }
    if (width > maxW) {
      width = maxW;
      height = Math.max(minSize, Math.round(width / aspectRatio));
    }
    if (height > maxH) {
      height = maxH;
      width = Math.max(minSize, Math.round(height * aspectRatio));
    }
  }

  const x = Math.max(0, Math.min(maxW - width, Math.round(rect.x)));
  const y = Math.max(0, Math.min(maxH - height, Math.round(rect.y)));
  return { x, y, width, height };
}

export function cloneCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  const ctx = copy.getContext("2d");
  if (ctx) ctx.drawImage(source, 0, 0);
  return copy;
}

export function createCanvasFromBitmap(
  bitmap: ImageBitmap,
  targetW: number,
  targetH: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  }
  return canvas;
}

export async function loadDataUrlToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(img, 0, 0);
  return canvas;
}

export function hasMaskCoverage(maskCanvas: HTMLCanvasElement): boolean {
  const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || maskCanvas.width === 0 || maskCanvas.height === 0) return false;
  const { data } = ctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 20) return true;
  }
  return false;
}

export function applyMaskRedaction(
  source: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  mode: RedactMode,
  intensity: number,
  solidColor: string,
): HTMLCanvasElement {
  const width = source.width;
  const height = source.height;
  const effectLayer = document.createElement("canvas");
  effectLayer.width = width;
  effectLayer.height = height;
  const effectCtx = effectLayer.getContext("2d")!;

  if (mode === "blur") {
    const blurPx = Math.max(2, Math.round(intensity));
    // Draw unblurred base first so border pixels stay opaque under blur filter
    effectCtx.drawImage(source, 0, 0);
    effectCtx.save();
    effectCtx.filter = `blur(${blurPx}px)`;
    effectCtx.drawImage(source, 0, 0);
    effectCtx.restore();
  } else if (mode === "pixelate") {
    const blockSize = Math.max(4, Math.round(intensity));
    const smallW = Math.max(1, Math.ceil(width / blockSize));
    const smallH = Math.max(1, Math.ceil(height / blockSize));
    const small = document.createElement("canvas");
    small.width = smallW;
    small.height = smallH;
    const smallCtx = small.getContext("2d")!;
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.drawImage(source, 0, 0, smallW, smallH);
    effectCtx.imageSmoothingEnabled = false;
    effectCtx.drawImage(small, 0, 0, smallW, smallH, 0, 0, width, height);
  } else {
    effectCtx.fillStyle = solidColor;
    effectCtx.fillRect(0, 0, width, height);
  }

  // Clip effect layer strictly to painted mask
  const maskedEffect = document.createElement("canvas");
  maskedEffect.width = width;
  maskedEffect.height = height;
  const maskedCtx = maskedEffect.getContext("2d")!;
  maskedCtx.drawImage(mask, 0, 0, width, height);
  maskedCtx.globalCompositeOperation = "source-in";
  maskedCtx.drawImage(effectLayer, 0, 0);

  const result = cloneCanvas(source);
  const resultCtx = result.getContext("2d")!;
  resultCtx.drawImage(maskedEffect, 0, 0);
  return result;
}

export function applyColorAdjustments(
  source: HTMLCanvasElement,
  adjustments: ColorAdjustments,
): HTMLCanvasElement {
  const output = document.createElement("canvas");
  output.width = source.width;
  output.height = source.height;
  const ctx = output.getContext("2d", { willReadFrequently: adjustments.sharpen > 0 })!;
  ctx.filter = buildCssFilter(adjustments);
  ctx.drawImage(source, 0, 0);
  ctx.filter = "none";

  if (adjustments.sharpen > 0) {
    const amount = (adjustments.sharpen / 100) * 1.4;
    const imgData = ctx.getImageData(0, 0, output.width, output.height);
    const src = imgData.data;
    const dst = new Uint8ClampedArray(src.length);
    const w = output.width;
    const h = output.height;
    dst.set(src);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = src[idx + c];
          const blur =
            (src[idx - 4 + c] +
              src[idx + 4 + c] +
              src[idx - w * 4 + c] +
              src[idx + w * 4 + c]) *
            0.25;
          dst[idx + c] = center + (center - blur) * amount;
        }
      }
    }
    imgData.data.set(dst);
    ctx.putImageData(imgData, 0, 0);
  }
  return output;
}

export function transformCanvas(
  source: HTMLCanvasElement,
  action: "rotate-cw" | "rotate-ccw" | "flip-h" | "flip-v",
): HTMLCanvasElement {
  const output = document.createElement("canvas");
  const isRotate = action === "rotate-cw" || action === "rotate-ccw";
  output.width = isRotate ? source.height : source.width;
  output.height = isRotate ? source.width : source.height;
  const ctx = output.getContext("2d")!;
  ctx.save();
  if (action === "rotate-cw") {
    ctx.translate(output.width, 0);
    ctx.rotate(Math.PI / 2);
  } else if (action === "rotate-ccw") {
    ctx.translate(0, output.height);
    ctx.rotate(-Math.PI / 2);
  } else if (action === "flip-h") {
    ctx.translate(output.width, 0);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(0, output.height);
    ctx.scale(1, -1);
  }
  ctx.drawImage(source, 0, 0);
  ctx.restore();
  return output;
}

export function cropCanvas(source: HTMLCanvasElement, rect: CropRect): HTMLCanvasElement {
  const safe = clampCropRect(rect, source.width, source.height, null);
  const output = document.createElement("canvas");
  output.width = safe.width;
  output.height = safe.height;
  const ctx = output.getContext("2d")!;
  ctx.drawImage(source, safe.x, safe.y, safe.width, safe.height, 0, 0, safe.width, safe.height);
  return output;
}

export function resizeCanvas(
  source: HTMLCanvasElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  const safeW = Math.max(1, Math.min(8000, Math.round(width)));
  const safeH = Math.max(1, Math.min(8000, Math.round(height)));
  const output = document.createElement("canvas");
  output.width = safeW;
  output.height = safeH;
  const ctx = output.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, safeW, safeH);
  return output;
}

export function drawArrowAnnotation(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  strokeWidth: number,
  color: string,
): void {
  const headLength = Math.max(14, strokeWidth * 3.8);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - headLength * 0.6 * Math.cos(angle), y2 - headLength * 0.6 * Math.sin(angle));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLength * Math.cos(angle - Math.PI / 6),
    y2 - headLength * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    x2 - headLength * Math.cos(angle + Math.PI / 6),
    y2 - headLength * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawRectAnnotation(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  strokeWidth: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = "round";
  ctx.strokeRect(
    Math.min(x1, x2),
    Math.min(y1, y2),
    Math.abs(x2 - x1),
    Math.abs(y2 - y1),
  );
  ctx.restore();
}

export function drawTextAnnotation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  fontSize: number,
  color: string,
  withBackdrop: boolean,
): void {
  const lines = text.split("\n").filter((line) => line.length > 0);
  if (!lines.length) return;
  ctx.save();
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif`;
  ctx.textBaseline = "top";
  const lineHeight = Math.round(fontSize * 1.28);
  const padX = Math.round(fontSize * 0.42);
  const padY = Math.round(fontSize * 0.24);
  const maxWidth = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const boxWidth = maxWidth + padX * 2;
  const boxHeight = lines.length * lineHeight + padY * 2;

  if (withBackdrop) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    const radius = Math.min(12, Math.round(fontSize * 0.32));
    ctx.beginPath();
    ctx.roundRect(x - padX, y - padY, boxWidth, boxHeight, radius);
    ctx.fill();
  } else {
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.2));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;
  }

  ctx.fillStyle = color;
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });
  ctx.restore();
}

export function drawStepBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stepNumber: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = Math.max(4, Math.round(radius * 0.45));
  ctx.shadowOffsetY = 2;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.lineWidth = Math.max(2, Math.round(radius * 0.14));
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  const isLight =
    color.toLowerCase() === "#ffffff" ||
    color.toLowerCase() === "#fff" ||
    color.toLowerCase() === "#f59e0b";
  ctx.fillStyle = isLight ? "#0f172a" : "#ffffff";
  ctx.font = `700 ${Math.round(radius * 1.15)}px -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(stepNumber), x, y + 0.5);
  ctx.restore();
}

export function getAnnotationBounds(
  layer: AnnotationLayer,
  ctx?: CanvasRenderingContext2D | null,
): { x: number; y: number; width: number; height: number } {
  if (layer.type === "arrow" || layer.type === "rect") {
    const pad = Math.max(8, layer.strokeWidth);
    const minX = Math.min(layer.x1, layer.x2) - pad;
    const minY = Math.min(layer.y1, layer.y2) - pad;
    return {
      x: minX,
      y: minY,
      width: Math.abs(layer.x2 - layer.x1) + pad * 2,
      height: Math.abs(layer.y2 - layer.y1) + pad * 2,
    };
  }
  if (layer.type === "pen") {
    if (!layer.points.length) return { x: 0, y: 0, width: 0, height: 0 };
    const pad = Math.max(8, layer.strokeWidth);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of layer.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
    return { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
  }
  if (layer.type === "step") {
    const r = layer.radius + 4;
    return { x: layer.x - r, y: layer.y - r, width: r * 2, height: r * 2 };
  }
  // text
  const lines = layer.text.split("\n").filter((l) => l.length > 0);
  const lineHeight = Math.round(layer.fontSize * 1.28);
  const padX = Math.round(layer.fontSize * 0.45);
  const padY = Math.round(layer.fontSize * 0.28);
  let maxW = layer.fontSize * 3;
  if (ctx) {
    ctx.save();
    ctx.font = `600 ${layer.fontSize}px -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif`;
    maxW = Math.max(24, ...lines.map((line) => ctx.measureText(line).width));
    ctx.restore();
  } else {
    maxW = Math.max(24, ...lines.map((line) => line.length * layer.fontSize * 0.6));
  }
  return {
    x: layer.x - padX,
    y: layer.y - padY,
    width: maxW + padX * 2,
    height: Math.max(1, lines.length) * lineHeight + padY * 2,
  };
}

function pointToSegmentDistance(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function hitTestAnnotations(
  layers: readonly AnnotationLayer[],
  x: number,
  y: number,
  ctx?: CanvasRenderingContext2D | null,
): string | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (layer.type === "step") {
      if (Math.hypot(x - layer.x, y - layer.y) <= layer.radius + 8) return layer.id;
      continue;
    }
    if (layer.type === "arrow") {
      if (pointToSegmentDistance(x, y, layer.x1, layer.y1, layer.x2, layer.y2) <= Math.max(12, layer.strokeWidth * 2)) {
        return layer.id;
      }
      continue;
    }
    if (layer.type === "pen") {
      const tol = Math.max(12, layer.strokeWidth * 2);
      for (let p = 1; p < layer.points.length; p++) {
        if (
          pointToSegmentDistance(
            x,
            y,
            layer.points[p - 1].x,
            layer.points[p - 1].y,
            layer.points[p].x,
            layer.points[p].y,
          ) <= tol
        ) {
          return layer.id;
        }
      }
      continue;
    }
    const bounds = getAnnotationBounds(layer, ctx);
    if (x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height) {
      return layer.id;
    }
  }
  return null;
}

export function moveAnnotation(layer: AnnotationLayer, dx: number, dy: number): AnnotationLayer {
  switch (layer.type) {
    case "arrow":
    case "rect":
      return { ...layer, x1: layer.x1 + dx, y1: layer.y1 + dy, x2: layer.x2 + dx, y2: layer.y2 + dy };
    case "pen":
      return { ...layer, points: layer.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })) };
    case "text":
    case "step":
      return { ...layer, x: layer.x + dx, y: layer.y + dy };
  }
}

export function renderAnnotationLayer(
  ctx: CanvasRenderingContext2D,
  layer: AnnotationLayer,
  selected = false,
): void {
  if (layer.type === "arrow") {
    drawArrowAnnotation(ctx, layer.x1, layer.y1, layer.x2, layer.y2, layer.strokeWidth, layer.color);
  } else if (layer.type === "rect") {
    drawRectAnnotation(ctx, layer.x1, layer.y1, layer.x2, layer.y2, layer.strokeWidth, layer.color);
  } else if (layer.type === "pen" && layer.points.length > 1) {
    ctx.save();
    ctx.strokeStyle = layer.color;
    ctx.lineWidth = layer.strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    layer.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();
  } else if (layer.type === "text") {
    drawTextAnnotation(ctx, layer.x, layer.y, layer.text, layer.fontSize, layer.color, layer.backdrop);
  } else if (layer.type === "step") {
    drawStepBadge(ctx, layer.x, layer.y, layer.stepNumber, layer.radius, layer.color);
  }

  if (selected) {
    const b = getAnnotationBounds(layer, ctx);
    ctx.save();
    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    ctx.restore();
  }
}

export function interpolateStrokePoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  step: number,
): Array<{ x: number; y: number }> {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const safeStep = Math.max(1, step);
  if (dist < safeStep) return [{ x: x1, y: y1 }];
  const count = Math.ceil(dist / safeStep);
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    points.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
  }
  return points;
}

export function stampCloneDab(
  targetCtx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  srcX: number,
  srcY: number,
  dstX: number,
  dstY: number,
  radius: number,
  feather: number, // 0..1
  opacity: number, // 0.1..1
): void {
  const safeRadius = Math.max(2, radius);
  const diameter = Math.ceil(safeRadius * 2);
  const dab = document.createElement("canvas");
  dab.width = diameter;
  dab.height = diameter;
  const dctx = dab.getContext("2d");
  if (!dctx) return;

  // Copy source pixels centered at (srcX, srcY)
  dctx.drawImage(sourceCanvas, safeRadius - srcX, safeRadius - srcY);

  // Apply soft radial circular mask
  dctx.globalCompositeOperation = "destination-in";
  const innerStop = Math.max(0, Math.min(0.98, 1 - feather));
  const grad = dctx.createRadialGradient(
    safeRadius,
    safeRadius,
    safeRadius * innerStop,
    safeRadius,
    safeRadius,
    safeRadius,
  );
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, diameter, diameter);

  targetCtx.save();
  targetCtx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
  targetCtx.drawImage(dab, dstX - safeRadius, dstY - safeRadius);
  targetCtx.restore();
}

export function eraseMatchingColorPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance: number, // 0..100
  contiguous: boolean,
  feather: number, // 0..3
): number {
  const sx = Math.max(0, Math.min(width - 1, Math.floor(startX)));
  const sy = Math.max(0, Math.min(height - 1, Math.floor(startY)));
  const startOffset = (sy * width + sx) * 4;
  if (rgba[startOffset + 3] < 10) return 0;

  const targetR = rgba[startOffset];
  const targetG = rgba[startOffset + 1];
  const targetB = rgba[startOffset + 2];
  const maxDistSq = Math.pow((Math.max(0, Math.min(100, tolerance)) / 100) * 441.6729559, 2);

  const total = width * height;
  const erasedMask = new Uint8Array(total);
  let erasedCount = 0;

  const matches = (pixelIndex: number): boolean => {
    const idx = pixelIndex * 4;
    if (rgba[idx + 3] === 0) return false;
    const dr = rgba[idx] - targetR;
    const dg = rgba[idx + 1] - targetG;
    const db = rgba[idx + 2] - targetB;
    return dr * dr + dg * dg + db * db <= maxDistSq;
  };

  if (contiguous) {
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;
    const startIdx = sy * width + sx;
    visited[startIdx] = 1;
    queue[tail++] = startIdx;

    while (head < tail) {
      const curr = queue[head++];
      if (!matches(curr)) continue;
      erasedMask[curr] = 1;
      erasedCount++;
      const cx = curr % width;
      const cy = (curr - cx) / width;

      if (cx > 0 && !visited[curr - 1]) {
        visited[curr - 1] = 1;
        queue[tail++] = curr - 1;
      }
      if (cx + 1 < width && !visited[curr + 1]) {
        visited[curr + 1] = 1;
        queue[tail++] = curr + 1;
      }
      if (cy > 0 && !visited[curr - width]) {
        visited[curr - width] = 1;
        queue[tail++] = curr - width;
      }
      if (cy + 1 < height && !visited[curr + width]) {
        visited[curr + width] = 1;
        queue[tail++] = curr + width;
      }
    }
  } else {
    for (let i = 0; i < total; i++) {
      if (matches(i)) {
        erasedMask[i] = 1;
        erasedCount++;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (erasedMask[i]) {
      rgba[i * 4 + 3] = 0;
    }
  }

  // Soften jagged edges around erased regions when feather > 0
  const safeFeather = Math.max(0, Math.min(3, Math.round(feather)));
  if (safeFeather > 0 && erasedCount > 0) {
    for (let pass = 0; pass < safeFeather; pass++) {
      const factor = (pass + 1) / (safeFeather + 1);
      const nextEdge: number[] = [];
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const i = y * width + x;
          if (erasedMask[i]) continue;
          if (
            erasedMask[i - 1] ||
            erasedMask[i + 1] ||
            erasedMask[i - width] ||
            erasedMask[i + width]
          ) {
            nextEdge.push(i);
          }
        }
      }
      for (const i of nextEdge) {
        rgba[i * 4 + 3] = Math.round(rgba[i * 4 + 3] * factor);
        erasedMask[i] = 1;
      }
    }
  }

  return erasedCount;
}

export function applyMagicWandErase(
  source: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance: number,
  contiguous: boolean,
  feather: number,
): { canvas: HTMLCanvasElement; erasedPixels: number } {
  const output = cloneCanvas(source);
  const ctx = output.getContext("2d", { willReadFrequently: true })!;
  const imageData = ctx.getImageData(0, 0, output.width, output.height);
  const erasedPixels = eraseMatchingColorPixels(
    imageData.data,
    output.width,
    output.height,
    startX,
    startY,
    tolerance,
    contiguous,
    feather,
  );
  if (erasedPixels > 0) {
    ctx.putImageData(imageData, 0, 0);
  }
  return { canvas: output, erasedPixels };
}

export function renderWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: WatermarkConfig,
  logoImage?: HTMLImageElement | null,
): void {
  if (!config.enabled) return;
  const isLogo = config.mode === "logo" && Boolean(logoImage && logoImage.naturalWidth > 0);
  const text = config.text.trim();
  if (!isLogo && !text) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, config.opacity));
  const rad = (config.rotation * Math.PI) / 180;

  let drawW = 0;
  let drawH = 0;
  if (isLogo && logoImage) {
    const targetSide = Math.max(24, (Math.min(width, height) * config.logoScale) / 100);
    const ratio = logoImage.naturalWidth / Math.max(1, logoImage.naturalHeight);
    if (ratio >= 1) {
      drawW = targetSide;
      drawH = targetSide / ratio;
    } else {
      drawH = targetSide;
      drawW = targetSide * ratio;
    }
  } else {
    ctx.font = `700 ${config.fontSize}px -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawW = Math.max(24, ctx.measureText(text).width);
    drawH = config.fontSize * 1.2;
  }

  const drawStampAt = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);
    if (isLogo && logoImage) {
      ctx.drawImage(logoImage, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = Math.max(2, Math.round(config.fontSize * 0.14));
      ctx.fillStyle = config.color;
      ctx.fillText(text, 0, 0);
    }
    ctx.restore();
  };

  if (config.anchor === "tile") {
    const stepX = Math.max(80, drawW + config.tileGap);
    const stepY = Math.max(70, drawH + config.tileGap * 0.85);
    for (let y = -stepY; y <= height + stepY; y += stepY) {
      const rowOffset = Math.round(y / stepY) % 2 === 0 ? 0 : stepX / 2;
      for (let x = -stepX; x <= width + stepX; x += stepX) {
        drawStampAt(x + rowOffset, y);
      }
    }
  } else {
    const padX = Math.max(20, drawW / 2 + 24);
    const padY = Math.max(20, drawH / 2 + 24);
    let cx = width / 2;
    let cy = height / 2;
    if (config.anchor === "top-left") {
      cx = padX;
      cy = padY;
    } else if (config.anchor === "top-right") {
      cx = width - padX;
      cy = padY;
    } else if (config.anchor === "bottom-left") {
      cx = padX;
      cy = height - padY;
    } else if (config.anchor === "bottom-right") {
      cx = width - padX;
      cy = height - padY;
    }
    drawStampAt(cx, cy);
  }

  ctx.restore();
}

export function applyScreenshotFrame(
  source: HTMLCanvasElement,
  config: FrameConfig,
): HTMLCanvasElement {
  if (!config.enabled) return cloneCanvas(source);

  const pad = Math.max(0, Math.min(160, Math.round(config.padding)));
  const radius = Math.max(0, Math.min(48, Math.round(config.borderRadius)));
  const headerH = config.windowHeader ? Math.max(32, Math.min(44, Math.round(source.width * 0.032))) : 0;

  const cardW = source.width;
  const cardH = source.height + headerH;
  const outW = cardW + pad * 2;
  const outH = cardH + pad * 2;

  const output = document.createElement("canvas");
  output.width = outW;
  output.height = outH;
  const ctx = output.getContext("2d")!;

  // Draw backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, outW, outH);
  if (config.preset === "custom") {
    grad.addColorStop(0, config.customColor1);
    grad.addColorStop(1, config.customColor2);
  } else {
    const found = FRAME_PRESETS.find((p) => p.id === config.preset) || FRAME_PRESETS[0];
    grad.addColorStop(0, found.colors[0]);
    grad.addColorStop(0.5, found.colors[1]);
    grad.addColorStop(1, found.colors[2]);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, outW, outH);

  // Subtle top sheen
  const sheen = ctx.createRadialGradient(outW * 0.2, outH * 0.1, 10, outW * 0.3, outH * 0.2, Math.max(outW, outH) * 0.75);
  sheen.addColorStop(0, "rgba(255,255,255,0.18)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, outW, outH);

  // Drop shadow behind rounded card
  if (config.shadow > 0) {
    ctx.save();
    const s = config.shadow / 100;
    ctx.shadowColor = `rgba(0, 0, 0, ${(0.55 * s).toFixed(2)})`;
    ctx.shadowBlur = Math.round(44 * s);
    ctx.shadowOffsetY = Math.round(18 * s);
    ctx.fillStyle = config.darkChrome ? "#0f172a" : "#ffffff";
    ctx.beginPath();
    ctx.roundRect(pad, pad, cardW, cardH, radius);
    ctx.fill();
    ctx.restore();
  }

  // Clipped window card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, radius);
  ctx.clip();

  if (config.windowHeader && headerH > 0) {
    ctx.fillStyle = config.darkChrome ? "#1e2430" : "#eef2f7";
    ctx.fillRect(pad, pad, cardW, headerH);

    // Bottom hairline
    ctx.fillStyle = config.darkChrome ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.1)";
    ctx.fillRect(pad, pad + headerH - 1, cardW, 1);

    // macOS traffic light dots
    const dotR = Math.max(4.5, Math.min(6.5, headerH * 0.17));
    const dotY = pad + headerH / 2;
    const dotStart = pad + Math.max(16, dotR * 3);
    const dotGap = dotR * 3.2;
    const dotColors = ["#ff5f56", "#ffbd2e", "#27c93f"];
    dotColors.forEach((c, idx) => {
      ctx.beginPath();
      ctx.arc(dotStart + idx * dotGap, dotY, dotR, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });

    const title = config.windowTitle.trim();
    if (title) {
      ctx.fillStyle = config.darkChrome ? "rgba(226,232,240,0.82)" : "rgba(30,41,59,0.78)";
      ctx.font = `600 ${Math.max(11, Math.round(headerH * 0.36))}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, pad + cardW / 2, dotY);
    }
  }

  ctx.drawImage(source, pad, pad + headerH);
  ctx.restore();

  // Crisp subtle 1px card border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, radius);
  ctx.strokeStyle = config.darkChrome ? "rgba(255,255,255,0.22)" : "rgba(15,23,42,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  return output;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let target = canvas;
    if (format === "image/jpeg") {
      // Composite transparent PNG onto white background for clean JPEG output
      const flat = document.createElement("canvas");
      flat.width = canvas.width;
      flat.height = canvas.height;
      const ctx = flat.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, flat.width, flat.height);
      ctx.drawImage(canvas, 0, 0);
      target = flat;
    }
    target.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Không thể xuất dữ liệu ảnh."));
      },
      format,
      format === "image/png" ? undefined : Math.min(1, Math.max(0.1, quality)),
    );
  });
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("Trình duyệt chưa hỗ trợ sao chép ảnh trực tiếp vào Clipboard.");
  }
  const blob = await canvasToBlob(canvas, "image/png", 1);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

const API_BASE = publicApiUrl(process.env.NEXT_PUBLIC_API_URL ?? "");

export async function uploadImageToFileManager(
  blob: Blob,
  dirPath: string,
  fileName: string,
): Promise<{ path: string }> {
  const init = await apiClient.request<{
    success: boolean;
    uploadId: string;
    chunkSize: number;
  }>("/api/files/upload", {
    method: "POST",
    body: {
      name: fileName,
      dirPath,
      size: blob.size,
    },
  });

  const chunkSize = Math.max(256 * 1024, init.chunkSize || 4 * 1024 * 1024);
  try {
    let offset = 0;
    while (offset < blob.size) {
      const slice = blob.slice(offset, offset + chunkSize);
      const buffer = await slice.arrayBuffer();
      const response = await authenticatedFetch(
        `${API_BASE}/api/files/upload/${encodeURIComponent(init.uploadId)}`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-Upload-Offset": String(offset),
          },
          body: buffer,
        },
      );
      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        let errMessage = `Lỗi tải lên đoạn dữ liệu (HTTP ${response.status})`;
        try {
          const parsed = JSON.parse(errText) as { error?: string };
          if (parsed.error) errMessage = parsed.error;
        } catch {
          // keep default
        }
        throw new Error(errMessage);
      }
      offset += slice.size;
    }

    const done = await apiClient.request<{ success: boolean; path: string }>(
      `/api/files/upload/${encodeURIComponent(init.uploadId)}/complete`,
      { method: "POST" },
    );
    return { path: done.path };
  } catch (caught) {
    await apiClient
      .request(`/api/files/upload/${encodeURIComponent(init.uploadId)}`, { method: "DELETE" })
      .catch(() => undefined);
    throw caught;
  }
}

export async function uploadImageToQuickShare(
  blob: Blob,
  fileName: string,
  isPublic = true,
): Promise<{ code: string; expiresAt: number }> {
  const init = await apiClient.request<{
    success: boolean;
    code: string;
    uploadToken: string;
    chunkSize: number;
    expiresAt: number;
  }>("/api/quick-share", {
    method: "POST",
    body: {
      name: fileName,
      size: blob.size,
      public: isPublic,
    },
  });

  const chunkSize = Math.max(256 * 1024, init.chunkSize || 4 * 1024 * 1024);
  let offset = 0;
  while (offset < blob.size) {
    const slice = blob.slice(offset, offset + chunkSize);
    const buffer = await slice.arrayBuffer();
    const response = await authenticatedFetch(
      `${API_BASE}/api/quick-share/${encodeURIComponent(init.code)}`,
      {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Upload-Offset": String(offset),
          "X-Quick-Share-Token": init.uploadToken,
        },
        body: buffer,
      },
    );
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      let errMessage = `Lỗi gửi ảnh chia sẻ nhanh (HTTP ${response.status})`;
      try {
        const parsed = JSON.parse(errText) as { error?: string };
        if (parsed.error) errMessage = parsed.error;
      } catch {
        // keep default
      }
      throw new Error(errMessage);
    }
    offset += slice.size;
  }

  const done = await apiClient.request<{
    success: boolean;
    code: string;
    expiresAt: number;
  }>(`/api/quick-share/${encodeURIComponent(init.code)}/complete`, {
    method: "POST",
    headers: {
      "X-Quick-Share-Token": init.uploadToken,
    },
  });

  return { code: done.code, expiresAt: done.expiresAt };
}
