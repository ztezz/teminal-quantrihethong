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
export type AnnotationTool = "arrow" | "rect" | "pen" | "text";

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
