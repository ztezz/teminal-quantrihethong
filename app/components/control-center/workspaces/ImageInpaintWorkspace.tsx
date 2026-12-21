"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Brush,
  Check,
  CircleDot,
  ClipboardCopy,
  ClipboardPaste,
  Columns2,
  Copy,
  Crop,
  Crosshair,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  FolderOutput,
  Frame,
  Hand,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  MapPin,
  Maximize2,
  Minus,
  MousePointer2,
  PenTool,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/client/api";
import { authenticatedFetch } from "@/lib/client/auth";
import {
  applyColorAdjustments,
  applyMagicWandErase,
  applyMaskRedaction,
  applyScreenshotFrame,
  aspectValue,
  buildCssFilter,
  buildEditedFilename,
  canvasToBlob,
  clampCropRect,
  cloneCanvas,
  computeFitDimensions,
  copyCanvasToClipboard,
  createCanvasFromBitmap,
  cropCanvas,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_FRAME,
  DEFAULT_WATERMARK,
  drawArrowAnnotation,
  drawRectAnnotation,
  fileNameFromPath,
  formatBytes,
  FRAME_PRESETS,
  hasMaskCoverage,
  hitTestAnnotations,
  interpolateStrokePoints,
  isDefaultAdjustments,
  loadDataUrlToCanvas,
  MAX_EDITOR_FILE_BYTES,
  MAX_INPAINT_PIXELS,
  moveAnnotation,
  parentDirFromPath,
  renderAnnotationLayer,
  renderWatermark,
  resizeCanvas,
  stampCloneDab,
  SUPPORTED_IMAGE_TYPES,
  transformCanvas,
  uploadImageToFileManager,
  uploadImageToQuickShare,
  type AnnotationLayer,
  type AnnotationTool,
  type ColorAdjustments,
  type CropAspect,
  type CropRect,
  type ExportFormat,
  type FrameConfig,
  type InpaintMethod,
  type RedactMode,
  type WatermarkAnchor,
  type WatermarkConfig,
} from "@/lib/client/image-editor";
import { inspectImageMetadata, type ImageMetadataReport } from "@/lib/client/image-exif";
import { API_URL } from "../helpers";
import type { ToastKind, UserRole } from "../types";
import { ImageBatchModal } from "./ImageBatchModal";

type EditorMode = "inpaint" | "redact" | "transform" | "annotate" | "adjust" | "frame";
type RetouchSubMode = "inpaint" | "clone";
type MaskTool = "brush" | "eraser" | "rect" | "line";
type CropHandle = "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

interface OpenCvStatus {
  checked: boolean;
  available: boolean;
  python: string | null;
  opencvVersion: string | null;
  numpyVersion: string | null;
  error?: string;
}

export interface ImageInpaintWorkspaceProps {
  role?: UserRole;
  currentFileDir?: string;
  pendingFilePath?: string | null;
  onConsumedPendingFile?: () => void;
  onFileSaved?: (savedPath: string, dirPath: string) => void;
  notify?: (kind: ToastKind, message: string, duration?: number) => number;
}

const MAX_HISTORY = 20;
const ANNOTATION_COLORS = [
  { label: "Đỏ", value: "#ef4444" },
  { label: "Cam", value: "#f59e0b" },
  { label: "Xanh lá", value: "#22c55e" },
  { label: "Xanh dương", value: "#0ea5e9" },
  { label: "Tím", value: "#a855f7" },
  { label: "Trắng", value: "#ffffff" },
  { label: "Đen", value: "#0f172a" },
];

const CROP_ASPECTS: Array<{ id: CropAspect; label: string }> = [
  { id: "free", label: "Tự do" },
  { id: "1:1", label: "1:1" },
  { id: "16:9", label: "16:9" },
  { id: "4:3", label: "4:3" },
  { id: "3:2", label: "3:2" },
  { id: "9:16", label: "9:16" },
];

const WATERMARK_ANCHORS: Array<{ id: WatermarkAnchor; label: string }> = [
  { id: "top-left", label: "Trên trái" },
  { id: "top-right", label: "Trên phải" },
  { id: "center", label: "Giữa" },
  { id: "bottom-left", label: "Dưới trái" },
  { id: "bottom-right", label: "Dưới phải" },
  { id: "tile", label: "Lặp chéo" },
];

export function ImageInpaintWorkspace({
  role,
  currentFileDir = "",
  pendingFilePath = null,
  onConsumedPendingFile,
  onFileSaved,
  notify,
}: ImageInpaintWorkspaceProps) {
  const idPrefix = useId();

  // Canvas & history refs
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inpaintResultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const watermarkLogoRef = useRef<HTMLImageElement | null>(null);

  const imageHistoryRef = useRef<HTMLCanvasElement[]>([]);
  const imageHistoryIndexRef = useRef<number>(-1);
  const maskHistoryRef = useRef<HTMLCanvasElement[]>([]);
  const maskHistoryIndexRef = useRef<number>(-1);

  // Clone stamp stroke refs
  const cloneSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const cloneOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const cloneLastPtRef = useRef<{ x: number; y: number } | null>(null);

  // Pointer interaction refs
  const drawingRef = useRef(false);
  const panningRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const penPointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const annotationDragRef = useRef<{ id: string; lastX: number; lastY: number } | null>(null);
  const cropDragRef = useRef<{
    handle: CropHandle;
    startX: number;
    startY: number;
    initial: CropRect;
  } | null>(null);
  const spaceHeldRef = useRef(false);

  // Core state
  const [loaded, setLoaded] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [fileName, setFileName] = useState("anh-chinh-sua.png");
  const [sourceServerPath, setSourceServerPath] = useState<string | null>(null);
  const [autoFitOversize, setAutoFitOversize] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [metadataReport, setMetadataReport] = useState<ImageMetadataReport | null>(null);
  const [showMetadataDetails, setShowMetadataDetails] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  // Mode & tool state
  const [mode, setMode] = useState<EditorMode>("inpaint");
  const [retouchSubMode, setRetouchSubMode] = useState<RetouchSubMode>("inpaint");
  const [handMode, setHandMode] = useState(false);
  const [maskTool, setMaskTool] = useState<MaskTool>("brush");
  const [brushSize, setBrushSize] = useState(28);
  const [hasMask, setHasMask] = useState(false);
  const [showMask, setShowMask] = useState(true);

  // Clone Stamp state
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(null);
  const [cloneActiveSample, setCloneActiveSample] = useState<{ x: number; y: number } | null>(null);
  const [clonePickingSource, setClonePickingSource] = useState(false);
  const [cloneFeather, setCloneFeather] = useState(45); // 0..100%
  const [cloneOpacity, setCloneOpacity] = useState(95); // 10..100%
  const [cloneAligned, setCloneAligned] = useState(true);

  // Inpaint settings & server status
  const [inpaintMethod, setInpaintMethod] = useState<InpaintMethod>("telea");
  const [inpaintRadius, setInpaintRadius] = useState(5);
  const [inpaintDilate, setInpaintDilate] = useState(2);
  const [inpaintBusy, setInpaintBusy] = useState(false);
  const [hasInpaintPreview, setHasInpaintPreview] = useState(false);
  const [openCvStatus, setOpenCvStatus] = useState<OpenCvStatus>({
    checked: false,
    available: false,
    python: null,
    opencvVersion: null,
    numpyVersion: null,
  });

  // Redact settings
  const [redactMode, setRedactMode] = useState<RedactMode>("blur");
  const [redactIntensity, setRedactIntensity] = useState(14);
  const [redactColor, setRedactColor] = useState("#0f172a");

  // Transform / Crop / Resize state
  const [cropAspect, setCropAspect] = useState<CropAspect>("free");
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [resizeWidth, setResizeWidth] = useState(0);
  const [resizeHeight, setResizeHeight] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);

  // Editable Vector Annotation Layers + Step Badges
  const [annotationTool, setAnnotationTool] = useState<AnnotationTool>("step");
  const [annotationColor, setAnnotationColor] = useState("#ef4444");
  const [annotationStroke, setAnnotationStroke] = useState(4);
  const [annotationFontSize, setAnnotationFontSize] = useState(24);
  const [annotationStepRadius, setAnnotationStepRadius] = useState(18);
  const [annotationTextBackdrop, setAnnotationTextBackdrop] = useState(true);
  const [annotations, setAnnotations] = useState<AnnotationLayer[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [nextStepNumber, setNextStepNumber] = useState(1);
  const [pendingTextAnchor, setPendingTextAnchor] = useState<{
    x: number;
    y: number;
    screenX: number;
    screenY: number;
  } | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState("");

  // Color adjustments & Magic Wand background eraser
  const [adjustments, setAdjustments] = useState<ColorAdjustments>(DEFAULT_ADJUSTMENTS);
  const [magicWandActive, setMagicWandActive] = useState(false);
  const [wandTolerance, setWandTolerance] = useState(24);
  const [wandContiguous, setWandContiguous] = useState(true);
  const [wandFeather, setWandFeather] = useState(1);

  // Watermark & Screenshot Frame
  const [watermark, setWatermark] = useState<WatermarkConfig>(DEFAULT_WATERMARK);
  const [watermarkLogoName, setWatermarkLogoName] = useState<string | null>(null);
  const [frameConfig, setFrameConfig] = useState<FrameConfig>(DEFAULT_FRAME);

  // Viewport & comparison state
  const [zoom, setZoom] = useState(1);
  const [fitZoom, setFitZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [compareSplit, setCompareSplit] = useState<number | null>(null);
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [cursorOverlay, setCursorOverlay] = useState<{
    visible: boolean;
    x: number;
    y: number;
    diameter: number;
  }>({ visible: false, x: 0, y: 0, diameter: 28 });

  // History counters
  const [historyMeta, setHistoryMeta] = useState({ index: -1, length: 0 });
  const [maskHistoryMeta, setMaskHistoryMeta] = useState({ index: -1, length: 0 });

  // Export & server save / share state
  const [exportFormat, setExportFormat] = useState<ExportFormat>("image/png");
  const [exportQuality, setExportQuality] = useState(0.92);
  const [estimatedBytes, setEstimatedBytes] = useState<number | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveDir, setSaveDir] = useState(currentFileDir);
  const [saveFileName, setSaveFileName] = useState("");
  const [savingToServer, setSavingToServer] = useState(false);
  const [sharingQuick, setSharingQuick] = useState(false);
  const [quickShareResult, setQuickShareResult] = useState<{ code: string; url: string } | null>(null);
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState("");
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const canWriteServer = role !== "viewer";
  const selectedAnnotation = useMemo(
    () => annotations.find((item) => item.id === selectedAnnotationId) ?? null,
    [annotations, selectedAnnotationId],
  );

  const announce = useCallback(
    (kind: ToastKind, message: string) => {
      setLiveAnnouncement(message);
      notify?.(kind, message);
    },
    [notify],
  );

  // Check OpenCV availability once on mount
  const checkOpenCv = useCallback(async (refresh = false) => {
    try {
      const data = await apiClient.request<{
        available: boolean;
        python: string | null;
        opencvVersion: string | null;
        numpyVersion: string | null;
        error?: string;
      }>("/api/image-inpaint/status", {
        query: refresh ? { refresh: "1" } : undefined,
      });
      setOpenCvStatus({
        checked: true,
        available: Boolean(data.available),
        python: data.python,
        opencvVersion: data.opencvVersion,
        numpyVersion: data.numpyVersion,
        error: data.error,
      });
    } catch {
      setOpenCvStatus({
        checked: true,
        available: false,
        python: null,
        opencvVersion: null,
        numpyVersion: null,
        error: "Không kiểm tra được trạng thái OpenCV trên máy chủ.",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void apiClient
      .request<{
        available: boolean;
        python: string | null;
        opencvVersion: string | null;
        numpyVersion: string | null;
        error?: string;
      }>("/api/image-inpaint/status")
      .then((data) => {
        if (!cancelled) {
          setOpenCvStatus({
            checked: true,
            available: Boolean(data.available),
            python: data.python,
            opencvVersion: data.opencvVersion,
            numpyVersion: data.numpyVersion,
            error: data.error,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOpenCvStatus({
            checked: true,
            available: false,
            python: null,
            opencvVersion: null,
            numpyVersion: null,
            error: "Không kiểm tra được trạng thái OpenCV trên máy chủ.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Build final composited output canvas (color adjustments + vector annotations + watermark + optional frame)
  const getCurrentOutputCanvas = useCallback((): HTMLCanvasElement | null => {
    const base = inpaintResultCanvasRef.current || workingCanvasRef.current;
    if (!base) return null;

    let canvas = !isDefaultAdjustments(adjustments)
      ? applyColorAdjustments(base, adjustments)
      : cloneCanvas(base);

    if (annotations.length > 0 || watermark.enabled) {
      const ctx = canvas.getContext("2d")!;
      for (const layer of annotations) {
        renderAnnotationLayer(ctx, layer, false);
      }
      if (watermark.enabled) {
        renderWatermark(ctx, canvas.width, canvas.height, watermark, watermarkLogoRef.current);
      }
    }

    if (frameConfig.enabled) {
      canvas = applyScreenshotFrame(canvas, frameConfig);
    }

    return canvas;
  }, [adjustments, annotations, frameConfig, watermark]);

  // Compute fit zoom for stage container
  const computeStageFitZoom = useCallback((w: number, h: number) => {
    const container = stageContainerRef.current;
    if (!container || w <= 0 || h <= 0) return 1;
    const rect = container.getBoundingClientRect();
    const availW = Math.max(200, rect.width - 44);
    const availH = Math.max(200, rect.height - 44);
    const ratio = Math.min(availW / w, availH / h, 1);
    return Math.max(0.1, Math.min(4, Number(ratio.toFixed(3))));
  }, []);

  // Main render pass onto displayCanvas
  const redraw = useCallback(() => {
    const display = displayCanvasRef.current;
    const working = workingCanvasRef.current;
    if (!display || !working) return;

    const original = originalCanvasRef.current;
    const inpaintPreview = inpaintResultCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    const overlayCanvas = previewOverlayCanvasRef.current;
    const cssFilter = buildCssFilter(adjustments);

    // If Frame preview is enabled (and not holding original / comparing), show live framed canvas!
    if (frameConfig.enabled && !holdingOriginal && compareSplit === null && !inpaintPreview) {
      const baseWithExtras = !isDefaultAdjustments(adjustments)
        ? applyColorAdjustments(working, adjustments)
        : cloneCanvas(working);
      const bctx = baseWithExtras.getContext("2d")!;
      for (const layer of annotations) {
        renderAnnotationLayer(bctx, layer, mode === "annotate" && layer.id === selectedAnnotationId);
      }
      if (watermark.enabled) {
        renderWatermark(bctx, baseWithExtras.width, baseWithExtras.height, watermark, watermarkLogoRef.current);
      }
      const framed = applyScreenshotFrame(baseWithExtras, frameConfig);
      display.width = framed.width;
      display.height = framed.height;
      const ctx = display.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, display.width, display.height);
        ctx.drawImage(framed, 0, 0);
      }
      return;
    }

    if (display.width !== working.width || display.height !== working.height) {
      display.width = working.width;
      display.height = working.height;
    }
    const ctx = display.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, display.width, display.height);

    // 1. Holding "View Original" shows unmodified original
    if (holdingOriginal && original) {
      ctx.drawImage(original, 0, 0, display.width, display.height);
      return;
    }

    let afterSource: HTMLCanvasElement = inpaintPreview || working;
    if (!inpaintPreview && mode === "redact" && maskCanvas && hasMask) {
      afterSource = applyMaskRedaction(working, maskCanvas, redactMode, redactIntensity, redactColor);
    }

    // 2. Split Before/After Comparison
    if (compareSplit !== null) {
      const beforeSource = inpaintPreview ? working : original || working;
      const splitX = Math.round((display.width * compareSplit) / 100);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, display.height);
      ctx.clip();
      ctx.drawImage(beforeSource, 0, 0, display.width, display.height);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, display.width - splitX, display.height);
      ctx.clip();
      ctx.filter = cssFilter;
      ctx.drawImage(afterSource, 0, 0, display.width, display.height);
      ctx.filter = "none";
      for (const layer of annotations) {
        renderAnnotationLayer(ctx, layer, false);
      }
      if (watermark.enabled) {
        renderWatermark(ctx, display.width, display.height, watermark, watermarkLogoRef.current);
      }
      ctx.restore();
      return;
    }

    // 3. Normal composite view
    ctx.save();
    ctx.filter = cssFilter;
    ctx.drawImage(afterSource, 0, 0);
    ctx.filter = "none";
    ctx.restore();

    // Render live vector annotation layers
    for (const layer of annotations) {
      renderAnnotationLayer(ctx, layer, mode === "annotate" && layer.id === selectedAnnotationId);
    }

    // Render live watermark preview
    if (watermark.enabled) {
      renderWatermark(ctx, display.width, display.height, watermark, watermarkLogoRef.current);
    }

    // Mask overlay for OpenCV Inpaint or Redact
    if (
      !inpaintPreview &&
      maskCanvas &&
      showMask &&
      ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact")
    ) {
      ctx.save();
      ctx.globalAlpha = mode === "redact" ? 0.28 : 0.5;
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.restore();
    }

    // In-progress shape/annotation preview overlay
    if (overlayCanvas && overlayCanvas.width === display.width && overlayCanvas.height === display.height) {
      ctx.drawImage(overlayCanvas, 0, 0);
    }

    // Clone Stamp source crosshair indicator
    if (mode === "inpaint" && retouchSubMode === "clone") {
      const marker = cloneActiveSample || cloneSource;
      if (marker) {
        ctx.save();
        ctx.strokeStyle = "#14b8a6";
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 3;
        const r = Math.max(8, Math.min(18, brushSize * 0.35));
        ctx.beginPath();
        ctx.arc(marker.x, marker.y, r, 0, Math.PI * 2);
        ctx.moveTo(marker.x - r - 6, marker.y);
        ctx.lineTo(marker.x + r + 6, marker.y);
        ctx.moveTo(marker.x, marker.y - r - 6);
        ctx.lineTo(marker.x, marker.y + r + 6);
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [
    adjustments,
    annotations,
    brushSize,
    cloneActiveSample,
    cloneSource,
    compareSplit,
    frameConfig,
    hasMask,
    holdingOriginal,
    mode,
    redactColor,
    redactIntensity,
    redactMode,
    retouchSubMode,
    selectedAnnotationId,
    showMask,
    watermark,
  ]);

  useEffect(() => {
    if (loaded) redraw();
  }, [loaded, redraw]);

  // Estimate export file size asynchronously (debounced)
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const canvas = getCurrentOutputCanvas();
      if (!canvas) return;
      void canvasToBlob(canvas, exportFormat, exportQuality)
        .then((blob) => {
          if (!cancelled) setEstimatedBytes(blob.size);
        })
        .catch(() => {
          if (!cancelled) setEstimatedBytes(null);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    loaded,
    exportFormat,
    exportQuality,
    historyMeta,
    hasInpaintPreview,
    adjustments,
    annotations,
    watermark,
    frameConfig,
    getCurrentOutputCanvas,
  ]);

  // Reset mask helpers
  const initMaskForSize = useCallback((width: number, height: number) => {
    const emptyMask = document.createElement("canvas");
    emptyMask.width = width;
    emptyMask.height = height;
    maskCanvasRef.current = emptyMask;
    maskHistoryRef.current = [cloneCanvas(emptyMask)];
    maskHistoryIndexRef.current = 0;
    setMaskHistoryMeta({ index: 0, length: 1 });
    setHasMask(false);

    const overlay = document.createElement("canvas");
    overlay.width = width;
    overlay.height = height;
    previewOverlayCanvasRef.current = overlay;
  }, []);

  const pushMaskSnapshot = useCallback(() => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const nextStack = maskHistoryRef.current.slice(0, maskHistoryIndexRef.current + 1);
    nextStack.push(cloneCanvas(mask));
    if (nextStack.length > MAX_HISTORY) nextStack.shift();
    maskHistoryRef.current = nextStack;
    maskHistoryIndexRef.current = nextStack.length - 1;
    setMaskHistoryMeta({ index: maskHistoryIndexRef.current, length: nextStack.length });
    setHasMask(hasMaskCoverage(mask));
  }, []);

  const pushImageSnapshot = useCallback(
    (nextCanvas: HTMLCanvasElement, resetMask = true) => {
      workingCanvasRef.current = cloneCanvas(nextCanvas);
      inpaintResultCanvasRef.current = null;
      setHasInpaintPreview(false);
      setCompareSplit(null);
      setQuickShareResult(null);

      const nextStack = imageHistoryRef.current.slice(0, imageHistoryIndexRef.current + 1);
      nextStack.push(cloneCanvas(nextCanvas));
      if (nextStack.length > MAX_HISTORY) nextStack.shift();
      imageHistoryRef.current = nextStack;
      imageHistoryIndexRef.current = nextStack.length - 1;
      setHistoryMeta({ index: imageHistoryIndexRef.current, length: nextStack.length });

      setImageSize({ width: nextCanvas.width, height: nextCanvas.height });
      setResizeWidth(nextCanvas.width);
      setResizeHeight(nextCanvas.height);

      if (
        resetMask ||
        !maskCanvasRef.current ||
        maskCanvasRef.current.width !== nextCanvas.width ||
        maskCanvasRef.current.height !== nextCanvas.height
      ) {
        initMaskForSize(nextCanvas.width, nextCanvas.height);
      }

      if (mode === "transform") {
        setCropRect({ x: 0, y: 0, width: nextCanvas.width, height: nextCanvas.height });
      }
      redraw();
    },
    [initMaskForSize, mode, redraw],
  );

  // Flatten live annotations onto working canvas before destructive geometry transforms
  const flattenAnnotationsIntoWorking = () => {
    if (!workingCanvasRef.current || annotations.length === 0) return;
    const next = cloneCanvas(workingCanvasRef.current);
    const ctx = next.getContext("2d")!;
    for (const layer of annotations) {
      renderAnnotationLayer(ctx, layer, false);
    }
    setAnnotations([]);
    setSelectedAnnotationId(null);
    pushImageSnapshot(next, false);
    announce("success", "Đã gộp toàn bộ lớp chú thích vào ảnh.");
  };

  // Load any File or Blob into editor + inspect EXIF/PNG metadata
  const loadImageBlob = useCallback(
    async (blob: Blob, name: string, serverPath: string | null = null) => {
      setError("");
      setQuickShareResult(null);
      setPendingTextAnchor(null);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setAnnotations([]);
      setSelectedAnnotationId(null);
      setNextStepNumber(1);
      setCloneSource(null);
      setCloneActiveSample(null);
      setFrameConfig((prev) => ({ ...prev, enabled: false }));
      setShowMetadataDetails(false);

      try {
        if (blob.type && !SUPPORTED_IMAGE_TYPES.has(blob.type)) {
          throw new Error("Chỉ hỗ trợ ảnh PNG, JPG, WebP, GIF, BMP hoặc AVIF.");
        }
        if (blob.size > MAX_EDITOR_FILE_BYTES) {
          throw new Error(`Ảnh vượt giới hạn ${Math.round(MAX_EDITOR_FILE_BYTES / 1024 / 1024)} MB.`);
        }

        // Inspect EXIF/GPS/PNG metadata before canvas strips it
        try {
          const headerBuf = await blob.slice(0, 256 * 1024).arrayBuffer();
          setMetadataReport(inspectImageMetadata(headerBuf));
        } catch {
          setMetadataReport(null);
        }

        const bitmap = await createImageBitmap(blob);
        try {
          let targetW = bitmap.width;
          let targetH = bitmap.height;
          let wasAutoScaled = false;

          if (targetW * targetH > MAX_INPAINT_PIXELS) {
            if (autoFitOversize) {
              const fitted = computeFitDimensions(targetW, targetH, MAX_INPAINT_PIXELS);
              targetW = fitted.width;
              targetH = fitted.height;
              wasAutoScaled = fitted.scaled;
            } else {
              throw new Error(
                "Ảnh vượt quá 4 triệu điểm ảnh. Bật 'Tự thu gọn ảnh lớn' hoặc chọn ảnh nhỏ hơn.",
              );
            }
          }

          const baseCanvas = createCanvasFromBitmap(bitmap, targetW, targetH);
          originalCanvasRef.current = cloneCanvas(baseCanvas);
          workingCanvasRef.current = cloneCanvas(baseCanvas);
          inpaintResultCanvasRef.current = null;

          imageHistoryRef.current = [cloneCanvas(baseCanvas)];
          imageHistoryIndexRef.current = 0;
          setHistoryMeta({ index: 0, length: 1 });

          initMaskForSize(targetW, targetH);

          setFileName(name);
          setSourceServerPath(serverPath);
          setSaveDir(serverPath ? parentDirFromPath(serverPath) : currentFileDir);
          setSaveFileName(buildEditedFilename(name, exportFormat));
          setImageSize({ width: targetW, height: targetH });
          setResizeWidth(targetW);
          setResizeHeight(targetH);
          setCropRect({ x: 0, y: 0, width: targetW, height: targetH });
          setHasInpaintPreview(false);
          setCompareSplit(null);
          setLoaded(true);
          setPan({ x: 0, y: 0 });

          window.requestAnimationFrame(() => {
            const fittedZoom = computeStageFitZoom(targetW, targetH);
            setFitZoom(fittedZoom);
            setZoom(fittedZoom);
            redraw();
          });

          if (wasAutoScaled) {
            announce(
              "info",
              `Đã tự thu gọn ảnh từ ${bitmap.width}×${bitmap.height} xuống ${targetW}×${targetH} để xử lý mượt.`,
            );
          } else {
            announce("success", `Đã mở ảnh ${name} (${targetW}×${targetH}).`);
          }
        } finally {
          bitmap.close();
        }
      } catch (caught) {
        const msg = caught instanceof Error ? caught.message : "Không thể mở ảnh.";
        setError(msg);
      }
    },
    [
      announce,
      autoFitOversize,
      computeStageFitZoom,
      currentFileDir,
      exportFormat,
      initMaskForSize,
      redraw,
    ],
  );

  // Open pending image passed from File Manager
  useEffect(() => {
    if (!pendingFilePath) return;
    let cancelled = false;
    const openServerImage = async () => {
      setBusyMessage("Đang tải ảnh từ Quản Lý Tệp...");
      setError("");
      try {
        const ticketData = await apiClient.request<{ ticket: string }>("/api/auth/preview-ticket", {
          method: "POST",
          body: { path: pendingFilePath },
        });
        if (cancelled) return;
        const url = `${API_URL}/api/files/media?path=${encodeURIComponent(pendingFilePath)}&ticket=${encodeURIComponent(ticketData.ticket)}`;
        const response = await authenticatedFetch(url, { credentials: "include" });
        if (!response.ok) throw new Error(`Không thể tải ảnh từ máy chủ (HTTP ${response.status}).`);
        const blob = await response.blob();
        if (cancelled) return;
        await loadImageBlob(blob, fileNameFromPath(pendingFilePath), pendingFilePath);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Không thể mở ảnh từ Quản Lý Tệp.");
        }
      } finally {
        if (!cancelled) {
          setBusyMessage("");
          onConsumedPendingFile?.();
        }
      }
    };
    void openServerImage();
    return () => {
      cancelled = true;
    };
  }, [pendingFilePath, loadImageBlob, onConsumedPendingFile]);

  // Keep save filename extension in sync with exportFormat
  const handleFormatChange = (nextFormat: ExportFormat) => {
    setExportFormat(nextFormat);
    setSaveFileName((previous) => buildEditedFilename(previous || fileName, nextFormat));
  };

  // Load watermark logo file
  const handlePickWatermarkLogo = async (file?: File) => {
    if (!file) return;
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await img.decode();
      watermarkLogoRef.current = img;
      setWatermarkLogoName(file.name);
      setWatermark((prev) => ({ ...prev, enabled: true, mode: "logo" }));
      redraw();
    } catch {
      setError("Không thể đọc ảnh logo watermark.");
    }
  };

  // Undo / Redo handlers
  const undoMask = useCallback(() => {
    if (maskHistoryIndexRef.current <= 0 || !maskCanvasRef.current) return;
    maskHistoryIndexRef.current -= 1;
    const snapshot = maskHistoryRef.current[maskHistoryIndexRef.current];
    const ctx = maskCanvasRef.current.getContext("2d")!;
    ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    ctx.drawImage(snapshot, 0, 0);
    setMaskHistoryMeta({ index: maskHistoryIndexRef.current, length: maskHistoryRef.current.length });
    setHasMask(hasMaskCoverage(maskCanvasRef.current));
    redraw();
  }, [redraw]);

  const redoMask = useCallback(() => {
    if (maskHistoryIndexRef.current >= maskHistoryRef.current.length - 1 || !maskCanvasRef.current) return;
    maskHistoryIndexRef.current += 1;
    const snapshot = maskHistoryRef.current[maskHistoryIndexRef.current];
    const ctx = maskCanvasRef.current.getContext("2d")!;
    ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    ctx.drawImage(snapshot, 0, 0);
    setMaskHistoryMeta({ index: maskHistoryIndexRef.current, length: maskHistoryRef.current.length });
    setHasMask(hasMaskCoverage(maskCanvasRef.current));
    redraw();
  }, [redraw]);

  const undoImage = useCallback(() => {
    if (imageHistoryIndexRef.current <= 0) return;
    imageHistoryIndexRef.current -= 1;
    const snapshot = imageHistoryRef.current[imageHistoryIndexRef.current];
    workingCanvasRef.current = cloneCanvas(snapshot);
    inpaintResultCanvasRef.current = null;
    setHasInpaintPreview(false);
    setCompareSplit(null);
    setHistoryMeta({ index: imageHistoryIndexRef.current, length: imageHistoryRef.current.length });
    setImageSize({ width: snapshot.width, height: snapshot.height });
    setResizeWidth(snapshot.width);
    setResizeHeight(snapshot.height);
    initMaskForSize(snapshot.width, snapshot.height);
    setCropRect({ x: 0, y: 0, width: snapshot.width, height: snapshot.height });
    redraw();
  }, [initMaskForSize, redraw]);

  const redoImage = useCallback(() => {
    if (imageHistoryIndexRef.current >= imageHistoryRef.current.length - 1) return;
    imageHistoryIndexRef.current += 1;
    const snapshot = imageHistoryRef.current[imageHistoryIndexRef.current];
    workingCanvasRef.current = cloneCanvas(snapshot);
    inpaintResultCanvasRef.current = null;
    setHasInpaintPreview(false);
    setCompareSplit(null);
    setHistoryMeta({ index: imageHistoryIndexRef.current, length: imageHistoryRef.current.length });
    setImageSize({ width: snapshot.width, height: snapshot.height });
    setResizeWidth(snapshot.width);
    setResizeHeight(snapshot.height);
    initMaskForSize(snapshot.width, snapshot.height);
    setCropRect({ x: 0, y: 0, width: snapshot.width, height: snapshot.height });
    redraw();
  }, [initMaskForSize, redraw]);

  const clearMask = useCallback(() => {
    if (!maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    inpaintResultCanvasRef.current = null;
    setHasInpaintPreview(false);
    setCompareSplit(null);
    pushMaskSnapshot();
    redraw();
  }, [pushMaskSnapshot, redraw]);

  const resetToOriginal = () => {
    if (!originalCanvasRef.current) return;
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setAnnotations([]);
    setSelectedAnnotationId(null);
    setNextStepNumber(1);
    setWatermark((prev) => ({ ...prev, enabled: false }));
    setFrameConfig((prev) => ({ ...prev, enabled: false }));
    pushImageSnapshot(originalCanvasRef.current, true);
    announce("info", "Đã khôi phục về ảnh gốc.");
  };

  // Keyboard shortcuts
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (batchModalOpen || isTypingTarget(event.target)) return;

      if (event.code === "Space" && loaded) {
        event.preventDefault();
        spaceHeldRef.current = true;
        return;
      }

      if ((event.key === "Delete" || event.key === "Backspace") && mode === "annotate" && selectedAnnotationId) {
        event.preventDefault();
        setAnnotations((prev) => prev.filter((item) => item.id !== selectedAnnotationId));
        setSelectedAnnotationId(null);
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          if (
            ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
            maskHistoryIndexRef.current < maskHistoryRef.current.length - 1
          ) {
            redoMask();
          } else {
            redoImage();
          }
        } else {
          if (
            ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
            maskHistoryIndexRef.current > 0
          ) {
            undoMask();
          } else {
            undoImage();
          }
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        if (
          ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
          maskHistoryIndexRef.current < maskHistoryRef.current.length - 1
        ) {
          redoMask();
        } else {
          redoImage();
        }
        return;
      }

      if (event.key === "[") {
        setBrushSize((prev) => Math.max(4, prev - 4));
      } else if (event.key === "]") {
        setBrushSize((prev) => Math.min(120, prev + 4));
      } else if (event.key === "Escape") {
        setPendingTextAnchor(null);
        setSelectedAnnotationId(null);
        setClonePickingSource(false);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") spaceHeldRef.current = false;
    };

    const onPaste = (event: ClipboardEvent) => {
      if (batchModalOpen || isTypingTarget(event.target)) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
            void loadImageBlob(file, `clipboard-${Date.now()}.${ext}`, null);
            return;
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("paste", onPaste);
    };
  }, [
    batchModalOpen,
    loaded,
    loadImageBlob,
    mode,
    redoImage,
    redoMask,
    retouchSubMode,
    selectedAnnotationId,
    undoImage,
    undoMask,
  ]);

  // Convert client pointer coordinates to image pixel coordinates
  const pointerToImagePoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
    const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
    return {
      x: Math.max(0, Math.min(canvas.width, x)),
      y: Math.max(0, Math.min(canvas.height, y)),
    };
  };

  // Update brush cursor overlay
  const updateBrushCursor = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    const stage = stageContainerRef.current;
    if (!canvas || !stage) return;
    const isClonePainting = mode === "inpaint" && retouchSubMode === "clone" && !clonePickingSource && !event.altKey;
    const isMaskBrush =
      ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
      (maskTool === "brush" || maskTool === "eraser");
    const showBrushCursor =
      loaded &&
      !handMode &&
      !spaceHeldRef.current &&
      !hasInpaintPreview &&
      compareSplit === null &&
      !frameConfig.enabled &&
      (isClonePainting || isMaskBrush);
    if (!showBrushCursor) {
      if (cursorOverlay.visible) setCursorOverlay((prev) => ({ ...prev, visible: false }));
      return;
    }
    const stageRect = stage.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const displayScale = canvasRect.width / canvas.width;
    setCursorOverlay({
      visible: true,
      x: event.clientX - stageRect.left,
      y: event.clientY - stageRect.top,
      diameter: Math.max(6, brushSize * displayScale),
    });
  };

  // Pointer handlers for Canvas
  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!loaded || inpaintBusy || !displayCanvasRef.current || !workingCanvasRef.current) return;

    // Pan viewport
    if (event.button === 1 || handMode || spaceHeldRef.current) {
      event.preventDefault();
      panningRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (event.button !== 0 || compareSplit !== null || hasInpaintPreview || frameConfig.enabled || mode === "transform" || mode === "frame") {
      return;
    }

    const pt = pointerToImagePoint(event);

    // Magic Wand background erase in "Màu & Nền"
    if (mode === "adjust" && magicWandActive) {
      const { canvas, erasedPixels } = applyMagicWandErase(
        workingCanvasRef.current,
        pt.x,
        pt.y,
        wandTolerance,
        wandContiguous,
        wandFeather,
      );
      if (erasedPixels > 0) {
        pushImageSnapshot(canvas, false);
        if (exportFormat === "image/jpeg") {
          handleFormatChange("image/png");
        }
        announce("success", `Đã xóa nền (${erasedPixels.toLocaleString("vi-VN")} điểm ảnh trong suốt).`);
      } else {
        announce("info", "Điểm vừa chấm đã trong suốt hoặc không có vùng màu phù hợp.");
      }
      return;
    }

    if (mode === "adjust") return;

    event.currentTarget.setPointerCapture(event.pointerId);

    // Clone Stamp
    if (mode === "inpaint" && retouchSubMode === "clone") {
      if (event.altKey || clonePickingSource) {
        setCloneSource({ x: pt.x, y: pt.y });
        setCloneActiveSample({ x: pt.x, y: pt.y });
        cloneOffsetRef.current = null;
        setClonePickingSource(false);
        announce("info", `Đã đặt điểm lấy mẫu Clone tại (${Math.round(pt.x)}, ${Math.round(pt.y)}).`);
        return;
      }
      if (!cloneSource) {
        setError("Hãy giữ Alt + Click (hoặc bấm 'Chọn điểm mẫu') để chọn vùng nền trước khi nhân bản.");
        return;
      }
      setError("");
      drawingRef.current = true;
      cloneSnapshotRef.current = cloneCanvas(workingCanvasRef.current);
      if (!cloneAligned || !cloneOffsetRef.current) {
        cloneOffsetRef.current = { dx: cloneSource.x - pt.x, dy: cloneSource.y - pt.y };
      }
      cloneLastPtRef.current = { x: pt.x, y: pt.y };
      const srcX = pt.x + cloneOffsetRef.current.dx;
      const srcY = pt.y + cloneOffsetRef.current.dy;
      setCloneActiveSample({ x: srcX, y: srcY });
      const ctx = workingCanvasRef.current.getContext("2d")!;
      stampCloneDab(
        ctx,
        cloneSnapshotRef.current,
        srcX,
        srcY,
        pt.x,
        pt.y,
        brushSize / 2,
        cloneFeather / 100,
        cloneOpacity / 100,
      );
      redraw();
      return;
    }

    // Mask drawing (Inpaint or Redact)
    if ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") {
      const mask = maskCanvasRef.current;
      if (!mask) return;
      drawingRef.current = true;
      const ctx = mask.getContext("2d")!;

      if (maskTool === "brush" || maskTool === "eraser") {
        ctx.save();
        ctx.globalCompositeOperation = maskTool === "eraser" ? "destination-out" : "source-over";
        ctx.lineWidth = brushSize;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = mode === "redact" ? "#3b82f6" : "#ff3b30";
        ctx.fillStyle = mode === "redact" ? "#3b82f6" : "#ff3b30";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.restore();
        setHasMask(true);
        redraw();
      } else {
        shapeStartRef.current = { x: pt.x, y: pt.y };
      }
      return;
    }

    // Vector Annotations + Step Badges
    if (mode === "annotate") {
      if (annotationTool === "select") {
        const displayCtx = displayCanvasRef.current.getContext("2d");
        const hitId = hitTestAnnotations(annotations, pt.x, pt.y, displayCtx);
        setSelectedAnnotationId(hitId);
        if (hitId) {
          annotationDragRef.current = { id: hitId, lastX: pt.x, lastY: pt.y };
        }
        return;
      }

      if (annotationTool === "step") {
        const newLayer: AnnotationLayer = {
          id: crypto.randomUUID(),
          type: "step",
          x: pt.x,
          y: pt.y,
          stepNumber: nextStepNumber,
          color: annotationColor,
          radius: annotationStepRadius,
        };
        setAnnotations((prev) => [...prev, newLayer]);
        setSelectedAnnotationId(newLayer.id);
        setNextStepNumber((n) => n + 1);
        return;
      }

      if (annotationTool === "text") {
        const stageEl = stageContainerRef.current;
        const stageRect = stageEl?.getBoundingClientRect();
        const rawX = stageRect ? event.clientX - stageRect.left : 24;
        const rawY = stageRect ? event.clientY - stageRect.top : 24;
        const maxX = Math.max(12, (stageEl?.clientWidth || 400) - 250);
        const maxY = Math.max(12, (stageEl?.clientHeight || 300) - 120);
        setPendingTextAnchor({
          x: pt.x,
          y: pt.y,
          screenX: Math.max(12, Math.min(rawX, maxX)),
          screenY: Math.max(12, Math.min(rawY, maxY)),
        });
        setPendingTextValue("");
        return;
      }

      drawingRef.current = true;
      shapeStartRef.current = { x: pt.x, y: pt.y };
      if (annotationTool === "pen") {
        penPointsRef.current = [{ x: pt.x, y: pt.y }];
      }
    }
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    updateBrushCursor(event);

    if (panningRef.current) {
      const dx = event.clientX - panningRef.current.startX;
      const dy = event.clientY - panningRef.current.startY;
      setPan({ x: panningRef.current.panX + dx, y: panningRef.current.panY + dy });
      return;
    }

    if (annotationDragRef.current && displayCanvasRef.current) {
      const pt = pointerToImagePoint(event);
      const dx = pt.x - annotationDragRef.current.lastX;
      const dy = pt.y - annotationDragRef.current.lastY;
      annotationDragRef.current.lastX = pt.x;
      annotationDragRef.current.lastY = pt.y;
      const targetId = annotationDragRef.current.id;
      setAnnotations((prev) => prev.map((layer) => (layer.id === targetId ? moveAnnotation(layer, dx, dy) : layer)));
      return;
    }

    if (!drawingRef.current || !displayCanvasRef.current) return;
    const pt = pointerToImagePoint(event);

    // Clone Stamp painting
    if (
      mode === "inpaint" &&
      retouchSubMode === "clone" &&
      workingCanvasRef.current &&
      cloneSnapshotRef.current &&
      cloneOffsetRef.current &&
      cloneLastPtRef.current
    ) {
      const step = Math.max(2, brushSize * 0.2);
      const points = interpolateStrokePoints(
        cloneLastPtRef.current.x,
        cloneLastPtRef.current.y,
        pt.x,
        pt.y,
        step,
      );
      const ctx = workingCanvasRef.current.getContext("2d")!;
      for (const p of points) {
        const srcX = p.x + cloneOffsetRef.current.dx;
        const srcY = p.y + cloneOffsetRef.current.dy;
        stampCloneDab(
          ctx,
          cloneSnapshotRef.current,
          srcX,
          srcY,
          p.x,
          p.y,
          brushSize / 2,
          cloneFeather / 100,
          cloneOpacity / 100,
        );
      }
      cloneLastPtRef.current = { x: pt.x, y: pt.y };
      setCloneActiveSample({
        x: pt.x + cloneOffsetRef.current.dx,
        y: pt.y + cloneOffsetRef.current.dy,
      });
      redraw();
      return;
    }

    // Mask painting
    if ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") {
      const mask = maskCanvasRef.current;
      const overlay = previewOverlayCanvasRef.current;
      if (!mask || !overlay) return;

      if (maskTool === "brush" || maskTool === "eraser") {
        const ctx = mask.getContext("2d")!;
        ctx.save();
        ctx.globalCompositeOperation = maskTool === "eraser" ? "destination-out" : "source-over";
        ctx.lineWidth = brushSize;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = mode === "redact" ? "#3b82f6" : "#ff3b30";
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        ctx.restore();
        redraw();
      } else if (shapeStartRef.current) {
        const octx = overlay.getContext("2d")!;
        octx.clearRect(0, 0, overlay.width, overlay.height);
        octx.save();
        const color = mode === "redact" ? "rgba(59, 130, 246, 0.45)" : "rgba(255, 59, 48, 0.45)";
        const stroke = mode === "redact" ? "#3b82f6" : "#ff3b30";
        if (maskTool === "rect") {
          const rx = Math.min(shapeStartRef.current.x, pt.x);
          const ry = Math.min(shapeStartRef.current.y, pt.y);
          const rw = Math.abs(pt.x - shapeStartRef.current.x);
          const rh = Math.abs(pt.y - shapeStartRef.current.y);
          octx.fillStyle = color;
          octx.strokeStyle = stroke;
          octx.lineWidth = 2;
          octx.fillRect(rx, ry, rw, rh);
          octx.strokeRect(rx, ry, rw, rh);
        } else if (maskTool === "line") {
          octx.strokeStyle = color;
          octx.lineWidth = brushSize;
          octx.lineCap = "round";
          octx.beginPath();
          octx.moveTo(shapeStartRef.current.x, shapeStartRef.current.y);
          octx.lineTo(pt.x, pt.y);
          octx.stroke();
        }
        octx.restore();
        redraw();
      }
      return;
    }

    // Annotation preview while dragging
    if (mode === "annotate" && previewOverlayCanvasRef.current && shapeStartRef.current) {
      const overlay = previewOverlayCanvasRef.current;
      const octx = overlay.getContext("2d")!;
      octx.clearRect(0, 0, overlay.width, overlay.height);

      if (annotationTool === "arrow") {
        drawArrowAnnotation(
          octx,
          shapeStartRef.current.x,
          shapeStartRef.current.y,
          pt.x,
          pt.y,
          annotationStroke,
          annotationColor,
        );
      } else if (annotationTool === "rect") {
        drawRectAnnotation(
          octx,
          shapeStartRef.current.x,
          shapeStartRef.current.y,
          pt.x,
          pt.y,
          annotationStroke,
          annotationColor,
        );
      } else if (annotationTool === "pen") {
        penPointsRef.current.push({ x: pt.x, y: pt.y });
        octx.save();
        octx.strokeStyle = annotationColor;
        octx.lineWidth = annotationStroke;
        octx.lineCap = "round";
        octx.lineJoin = "round";
        octx.beginPath();
        penPointsRef.current.forEach((p, i) => {
          if (i === 0) octx.moveTo(p.x, p.y);
          else octx.lineTo(p.x, p.y);
        });
        octx.stroke();
        octx.restore();
      }
      redraw();
    }
  };

  const finishCanvasPointer = (event?: ReactPointerEvent<HTMLCanvasElement>) => {
    if (panningRef.current) {
      panningRef.current = null;
      return;
    }
    if (annotationDragRef.current) {
      annotationDragRef.current = null;
      return;
    }
    if (!drawingRef.current) return;
    drawingRef.current = false;

    const pt = event && displayCanvasRef.current ? pointerToImagePoint(event) : null;

    // Finish Clone Stamp stroke -> commit snapshot to Undo history
    if (mode === "inpaint" && retouchSubMode === "clone" && workingCanvasRef.current) {
      cloneSnapshotRef.current = null;
      cloneLastPtRef.current = null;
      if (!cloneAligned) {
        cloneOffsetRef.current = null;
        setCloneActiveSample(cloneSource);
      }
      pushImageSnapshot(workingCanvasRef.current, false);
      return;
    }

    // Finish Mask stroke
    if (((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") && maskCanvasRef.current) {
      if ((maskTool === "rect" || maskTool === "line") && shapeStartRef.current && pt) {
        const ctx = maskCanvasRef.current.getContext("2d")!;
        ctx.save();
        const fill = mode === "redact" ? "#3b82f6" : "#ff3b30";
        if (maskTool === "rect") {
          const rx = Math.min(shapeStartRef.current.x, pt.x);
          const ry = Math.min(shapeStartRef.current.y, pt.y);
          const rw = Math.abs(pt.x - shapeStartRef.current.x);
          const rh = Math.abs(pt.y - shapeStartRef.current.y);
          if (rw > 2 && rh > 2) {
            ctx.fillStyle = fill;
            ctx.fillRect(rx, ry, rw, rh);
          }
        } else if (maskTool === "line") {
          ctx.strokeStyle = fill;
          ctx.lineWidth = brushSize;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(shapeStartRef.current.x, shapeStartRef.current.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (previewOverlayCanvasRef.current) {
        previewOverlayCanvasRef.current
          .getContext("2d")
          ?.clearRect(0, 0, previewOverlayCanvasRef.current.width, previewOverlayCanvasRef.current.height);
      }
      shapeStartRef.current = null;
      pushMaskSnapshot();
      redraw();
      return;
    }

    // Finish Vector Annotation -> add editable layer!
    if (mode === "annotate" && shapeStartRef.current && pt) {
      let created: AnnotationLayer | null = null;
      if (annotationTool === "arrow") {
        if (Math.hypot(pt.x - shapeStartRef.current.x, pt.y - shapeStartRef.current.y) > 6) {
          created = {
            id: crypto.randomUUID(),
            type: "arrow",
            x1: shapeStartRef.current.x,
            y1: shapeStartRef.current.y,
            x2: pt.x,
            y2: pt.y,
            color: annotationColor,
            strokeWidth: annotationStroke,
          };
        }
      } else if (annotationTool === "rect") {
        if (Math.abs(pt.x - shapeStartRef.current.x) > 6 && Math.abs(pt.y - shapeStartRef.current.y) > 6) {
          created = {
            id: crypto.randomUUID(),
            type: "rect",
            x1: shapeStartRef.current.x,
            y1: shapeStartRef.current.y,
            x2: pt.x,
            y2: pt.y,
            color: annotationColor,
            strokeWidth: annotationStroke,
          };
        }
      } else if (annotationTool === "pen" && penPointsRef.current.length > 1) {
        created = {
          id: crypto.randomUUID(),
          type: "pen",
          points: [...penPointsRef.current],
          color: annotationColor,
          strokeWidth: annotationStroke,
        };
      }

      if (previewOverlayCanvasRef.current) {
        previewOverlayCanvasRef.current
          .getContext("2d")
          ?.clearRect(0, 0, previewOverlayCanvasRef.current.width, previewOverlayCanvasRef.current.height);
      }
      shapeStartRef.current = null;
      penPointsRef.current = [];

      if (created) {
        setAnnotations((prev) => [...prev, created]);
        setSelectedAnnotationId(created.id);
      } else {
        redraw();
      }
    }
  };

  // Commit floating text annotation as an editable layer
  const commitTextAnnotation = () => {
    if (!pendingTextAnchor) return;
    const text = pendingTextValue.trim();
    if (!text) {
      setPendingTextAnchor(null);
      return;
    }
    const created: AnnotationLayer = {
      id: crypto.randomUUID(),
      type: "text",
      x: pendingTextAnchor.x,
      y: pendingTextAnchor.y,
      text,
      color: annotationColor,
      fontSize: annotationFontSize,
      backdrop: annotationTextBackdrop,
    };
    setAnnotations((prev) => [...prev, created]);
    setSelectedAnnotationId(created.id);
    setPendingTextAnchor(null);
    setPendingTextValue("");
  };

  // Wheel zoom on stage
  const handleStageWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!loaded) return;
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) > 0) {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Math.max(0.1, Math.min(4, Number((prev * factor).toFixed(3)))));
    }
  };

  // OpenCV Inpainting action
  const runInpaint = async () => {
    const working = workingCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!working || !mask || inpaintBusy) return;
    if (!hasMaskCoverage(mask)) {
      setError("Hãy tô vùng cần xóa trước khi xử lý.");
      return;
    }
    if (working.width * working.height > MAX_INPAINT_PIXELS) {
      setError("Ảnh hiện tại vượt quá 4 triệu điểm ảnh. Hãy thu nhỏ kích thước trong tab Cắt & Xoay trước.");
      return;
    }

    setInpaintBusy(true);
    setError("");
    try {
      let imageBase64 = working.toDataURL("image/png").split(",")[1];
      if (imageBase64.length > 11_500_000) {
        imageBase64 = working.toDataURL("image/webp", 0.96).split(",")[1];
      }
      const maskBase64 = mask.toDataURL("image/png").split(",")[1];
      if (imageBase64.length > 12_000_000 || maskBase64.length > 3_000_000) {
        throw new Error("Dữ liệu ảnh quá lớn để gửi tới server. Hãy thu nhỏ ảnh trước.");
      }

      const response = await apiClient.request<{ image: string }>("/api/image-inpaint", {
        method: "POST",
        body: {
          image: imageBase64,
          mask: maskBase64,
          method: inpaintMethod,
          radius: inpaintRadius,
          dilate: inpaintDilate,
        },
      });

      const resultCanvas = await loadDataUrlToCanvas(`data:image/png;base64,${response.image}`);
      inpaintResultCanvasRef.current = resultCanvas;
      setHasInpaintPreview(true);
      setCompareSplit(50);
      redraw();
      announce("success", "Đã xử lý xóa vật thể. Kéo thanh so sánh hoặc bấm 'Áp dụng để sửa tiếp'.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không xử lý được ảnh.");
    } finally {
      setInpaintBusy(false);
    }
  };

  const applyInpaintResult = () => {
    if (!inpaintResultCanvasRef.current) return;
    pushImageSnapshot(inpaintResultCanvasRef.current, true);
    announce("success", "Đã áp dụng kết quả xóa vật thể. Bạn có thể tiếp tục chỉnh sửa.");
  };

  const discardInpaintResult = () => {
    inpaintResultCanvasRef.current = null;
    setHasInpaintPreview(false);
    setCompareSplit(null);
    redraw();
  };

  // Apply Redaction
  const applyRedaction = () => {
    const working = workingCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!working || !mask || !hasMaskCoverage(mask)) return;
    const redacted = applyMaskRedaction(working, mask, redactMode, redactIntensity, redactColor);
    pushImageSnapshot(redacted, true);
    announce("success", "Đã áp dụng che vùng thông tin nhạy cảm.");
  };

  // Bake Watermark / Screenshot Frame onto working canvas
  const applyWatermarkPermanent = () => {
    if (!workingCanvasRef.current || !watermark.enabled) return;
    const next = cloneCanvas(workingCanvasRef.current);
    const ctx = next.getContext("2d")!;
    renderWatermark(ctx, next.width, next.height, watermark, watermarkLogoRef.current);
    setWatermark((prev) => ({ ...prev, enabled: false }));
    pushImageSnapshot(next, false);
    announce("success", "Đã đóng dấu Watermark vào ảnh.");
  };

  const applyFramePermanent = () => {
    if (!workingCanvasRef.current || !frameConfig.enabled) return;
    let base = cloneCanvas(workingCanvasRef.current);
    if (annotations.length > 0) {
      const bctx = base.getContext("2d")!;
      for (const layer of annotations) renderAnnotationLayer(bctx, layer, false);
      setAnnotations([]);
      setSelectedAnnotationId(null);
    }
    if (watermark.enabled) {
      const bctx = base.getContext("2d")!;
      renderWatermark(bctx, base.width, base.height, watermark, watermarkLogoRef.current);
      setWatermark((prev) => ({ ...prev, enabled: false }));
    }
    base = applyScreenshotFrame(base, frameConfig);
    setFrameConfig((prev) => ({ ...prev, enabled: false }));
    pushImageSnapshot(base, true);
    window.requestAnimationFrame(() => {
      const fitted = computeStageFitZoom(base.width, base.height);
      setFitZoom(fitted);
      setZoom(fitted);
    });
    announce("success", `Đã áp dụng khung ảnh (${base.width}×${base.height} px).`);
  };

  // Transform actions (rotate / flip / crop / resize)
  const prepareForGeometryTransform = (): HTMLCanvasElement | null => {
    if (!workingCanvasRef.current) return null;
    const base = cloneCanvas(workingCanvasRef.current);
    if (annotations.length > 0) {
      const ctx = base.getContext("2d")!;
      for (const layer of annotations) renderAnnotationLayer(ctx, layer, false);
      setAnnotations([]);
      setSelectedAnnotationId(null);
    }
    return base;
  };

  const applyQuickTransform = (action: "rotate-cw" | "rotate-ccw" | "flip-h" | "flip-v") => {
    const base = prepareForGeometryTransform();
    if (!base) return;
    const next = transformCanvas(base, action);
    pushImageSnapshot(next, true);
    window.requestAnimationFrame(() => {
      const fitted = computeStageFitZoom(next.width, next.height);
      setFitZoom(fitted);
      setZoom(fitted);
    });
  };

  const handleCropAspectChange = (nextAspect: CropAspect) => {
    setCropAspect(nextAspect);
    if (!workingCanvasRef.current) return;
    const w = workingCanvasRef.current.width;
    const h = workingCanvasRef.current.height;
    const ratio = aspectValue(nextAspect);
    if (!ratio) {
      setCropRect({ x: 0, y: 0, width: w, height: h });
      return;
    }
    let cw = w;
    let ch = Math.round(w / ratio);
    if (ch > h) {
      ch = h;
      cw = Math.round(h * ratio);
    }
    setCropRect({
      x: Math.round((w - cw) / 2),
      y: Math.round((h - ch) / 2),
      width: cw,
      height: ch,
    });
  };

  const applyCrop = () => {
    if (!cropRect) return;
    const base = prepareForGeometryTransform();
    if (!base) return;
    const next = cropCanvas(base, cropRect);
    pushImageSnapshot(next, true);
    window.requestAnimationFrame(() => {
      const fitted = computeStageFitZoom(next.width, next.height);
      setFitZoom(fitted);
      setZoom(fitted);
    });
    announce("success", `Đã cắt ảnh còn ${next.width}×${next.height} px.`);
  };

  const applyResize = () => {
    if (resizeWidth < 1 || resizeHeight < 1 || resizeWidth > 8000 || resizeHeight > 8000) {
      setError("Kích thước phải nằm trong khoảng 1 đến 8000 px.");
      return;
    }
    const base = prepareForGeometryTransform();
    if (!base) return;
    const next = resizeCanvas(base, resizeWidth, resizeHeight);
    pushImageSnapshot(next, true);
    window.requestAnimationFrame(() => {
      const fitted = computeStageFitZoom(next.width, next.height);
      setFitZoom(fitted);
      setZoom(fitted);
    });
    announce("success", `Đã thay đổi kích thước ảnh thành ${next.width}×${next.height} px.`);
  };

  // Apply Color Adjustments
  const commitAdjustments = () => {
    if (!workingCanvasRef.current || isDefaultAdjustments(adjustments)) return;
    const next = applyColorAdjustments(workingCanvasRef.current, adjustments);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    pushImageSnapshot(next, false);
    announce("success", "Đã áp dụng chỉnh màu sắc.");
  };

  // Crop overlay pointer drag
  const startCropDrag = (handle: CropHandle, event: ReactPointerEvent<HTMLDivElement>) => {
    if (!cropRect) return;
    event.stopPropagation();
    event.preventDefault();
    cropDragRef.current = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      initial: { ...cropRect },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveCropDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = cropDragRef.current;
    const canvas = displayCanvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const dx = (event.clientX - drag.startX) * scaleX;
    const dy = (event.clientY - drag.startY) * scaleY;
    const maxW = canvas.width;
    const maxH = canvas.height;
    const ratio = aspectValue(cropAspect);

    let { x, y, width, height } = drag.initial;
    if (drag.handle === "move") {
      x = Math.max(0, Math.min(maxW - width, Math.round(x + dx)));
      y = Math.max(0, Math.min(maxH - height, Math.round(y + dy)));
      setCropRect({ x, y, width, height });
      return;
    }

    if (drag.handle.includes("e")) width = drag.initial.width + dx;
    if (drag.handle.includes("s")) height = drag.initial.height + dy;
    if (drag.handle.includes("w")) {
      const nextX = Math.min(drag.initial.x + drag.initial.width - 24, drag.initial.x + dx);
      width = drag.initial.x + drag.initial.width - nextX;
      x = nextX;
    }
    if (drag.handle.includes("n")) {
      const nextY = Math.min(drag.initial.y + drag.initial.height - 24, drag.initial.y + dy);
      height = drag.initial.y + drag.initial.height - nextY;
      y = nextY;
    }

    setCropRect(clampCropRect({ x, y, width, height }, maxW, maxH, ratio));
  };

  const endCropDrag = () => {
    cropDragRef.current = null;
  };

  // Export / Clipboard / Save to File Manager / Quick Share
  const handleDownload = async () => {
    const canvas = getCurrentOutputCanvas();
    if (!canvas) return;
    try {
      const blob = await canvasToBlob(canvas, exportFormat, exportQuality);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = saveFileName.trim() || buildEditedFilename(fileName, exportFormat);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      announce("success", `Đã tải xuống ${link.download} (${formatBytes(blob.size)}, đã xóa EXIF).`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể tải ảnh xuống.");
    }
  };

  const handleCopyClipboard = async () => {
    const canvas = getCurrentOutputCanvas();
    if (!canvas) return;
    setError("");
    try {
      await copyCanvasToClipboard(canvas);
      announce("success", "Đã sao chép ảnh vào Clipboard.");
    } catch (caught) {
      const msg = caught instanceof Error ? caught.message : "Không thể sao chép ảnh.";
      setError(msg);
      announce("error", msg);
    }
  };

  const handleSaveToServer = async () => {
    const canvas = getCurrentOutputCanvas();
    if (!canvas || savingToServer) return;
    const cleanName = (saveFileName.trim() || buildEditedFilename(fileName, exportFormat)).replace(/[\\/]/g, "");
    if (!cleanName) {
      setError("Nhập tên tệp hợp lệ để lưu về máy chủ.");
      return;
    }
    setSavingToServer(true);
    setError("");
    try {
      const blob = await canvasToBlob(canvas, exportFormat, exportQuality);
      const result = await uploadImageToFileManager(blob, saveDir.trim(), cleanName);
      setSaveDialogOpen(false);
      onFileSaved?.(result.path, saveDir.trim());
      announce("success", `Đã lưu bản sao sạch EXIF về máy chủ: ${result.path}`);
    } catch (caught) {
      const msg = caught instanceof Error ? caught.message : "Không thể lưu ảnh về máy chủ.";
      setError(msg);
      if (msg.includes("tồn tại")) {
        const dot = cleanName.lastIndexOf(".");
        const stem = dot > 0 ? cleanName.slice(0, dot) : cleanName;
        const ext = dot > 0 ? cleanName.slice(dot) : ".png";
        setSaveFileName(`${stem}-${Math.floor(Date.now() / 1000) % 10000}${ext}`);
      }
    } finally {
      setSavingToServer(false);
    }
  };

  const handleQuickShare = async () => {
    const canvas = getCurrentOutputCanvas();
    if (!canvas || sharingQuick) return;
    setSharingQuick(true);
    setError("");
    try {
      const blob = await canvasToBlob(canvas, exportFormat, exportQuality);
      const name = saveFileName.trim() || buildEditedFilename(fileName, exportFormat);
      const result = await uploadImageToQuickShare(blob, name, true);
      const shareUrl = `${window.location.origin}/share?code=${encodeURIComponent(result.code)}`;
      setQuickShareResult({ code: result.code, url: shareUrl });
      announce("success", `Đã tạo chia sẻ nhanh (mã ${result.code}, hiệu lực 60 phút).`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể tạo liên kết chia sẻ nhanh.");
    } finally {
      setSharingQuick(false);
    }
  };

  // Drag & drop handlers
  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (!dragActive) setDragActive(true);
  };
  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragActive(false);
  };
  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void loadImageBlob(file, file.name, null);
  };

  const canUndo =
    (((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") && maskHistoryMeta.index > 0) ||
    historyMeta.index > 0;
  const canRedo =
    (((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
      maskHistoryMeta.index < maskHistoryMeta.length - 1) ||
    historyMeta.index < historyMeta.length - 1;
  const hasEditsVsOriginal =
    historyMeta.index > 0 ||
    hasInpaintPreview ||
    annotations.length > 0 ||
    watermark.enabled ||
    frameConfig.enabled ||
    !isDefaultAdjustments(adjustments);

  // Compute displayed canvas CSS dimensions (expands when frame preview active)
  const displayWidthPx = useMemo(() => {
    if (!loaded) return 0;
    if (frameConfig.enabled && !holdingOriginal && compareSplit === null && !hasInpaintPreview) {
      return Math.round((imageSize.width + frameConfig.padding * 2) * zoom);
    }
    return Math.round(imageSize.width * zoom);
  }, [compareSplit, frameConfig.enabled, frameConfig.padding, hasInpaintPreview, holdingOriginal, imageSize.width, loaded, zoom]);

  const displayHeightPx = useMemo(() => {
    if (!loaded) return 0;
    if (frameConfig.enabled && !holdingOriginal && compareSplit === null && !hasInpaintPreview) {
      const headerH = frameConfig.windowHeader
        ? Math.max(32, Math.min(44, Math.round(imageSize.width * 0.032)))
        : 0;
      return Math.round((imageSize.height + headerH + frameConfig.padding * 2) * zoom);
    }
    return Math.round(imageSize.height * zoom);
  }, [
    compareSplit,
    frameConfig.enabled,
    frameConfig.padding,
    frameConfig.windowHeader,
    hasInpaintPreview,
    holdingOriginal,
    imageSize.height,
    imageSize.width,
    loaded,
    zoom,
  ]);

  const stageCursorClass = useMemo(() => {
    if (!loaded) return "cursor-default";
    if (handMode) return "cursor-grab active:cursor-grabbing";
    if (compareSplit !== null || hasInpaintPreview || frameConfig.enabled || mode === "transform" || mode === "frame") {
      return "cursor-default";
    }
    if (mode === "adjust") return magicWandActive ? "cursor-crosshair" : "cursor-default";
    if (mode === "inpaint" && retouchSubMode === "clone") {
      return clonePickingSource ? "cursor-crosshair" : "cursor-none";
    }
    if ((mode === "inpaint" || mode === "redact") && (maskTool === "brush" || maskTool === "eraser")) {
      return "cursor-none";
    }
    if (mode === "annotate") {
      if (annotationTool === "select") return "cursor-default";
      if (annotationTool === "text") return "cursor-text";
      return "cursor-crosshair";
    }
    return "cursor-crosshair";
  }, [
    annotationTool,
    clonePickingSource,
    compareSplit,
    frameConfig.enabled,
    handMode,
    hasInpaintPreview,
    loaded,
    magicWandActive,
    maskTool,
    mode,
    retouchSubMode,
  ]);

  const modeTabs: Array<{ id: EditorMode; label: string; icon: typeof Wand2 }> = [
    { id: "inpaint", label: "Xóa/Clone", icon: Wand2 },
    { id: "redact", label: "Che mờ", icon: ShieldAlert },
    { id: "transform", label: "Cắt/Xoay", icon: Crop },
    { id: "annotate", label: "Chú thích", icon: PenTool },
    { id: "adjust", label: "Màu/Nền", icon: Sliders },
    { id: "frame", label: "Khung/Dấu", icon: Frame },
  ];

  const handleModeChange = (nextMode: EditorMode) => {
    setMode(nextMode);
    setPendingTextAnchor(null);
    if (nextMode !== "adjust") setMagicWandActive(false);
    if (nextMode === "redact") {
      setMaskTool("rect");
    } else if (nextMode === "inpaint" && maskTool === "rect") {
      setMaskTool("brush");
    }
    if (nextMode === "transform" && workingCanvasRef.current) {
      setCropRect({
        x: 0,
        y: 0,
        width: workingCanvasRef.current.width,
        height: workingCanvasRef.current.height,
      });
      setCropAspect("free");
    }
  };

  const updateSelectedAnnotation = (updater: (layer: AnnotationLayer) => AnnotationLayer) => {
    if (!selectedAnnotationId) return;
    setAnnotations((prev) => prev.map((layer) => (layer.id === selectedAnnotationId ? updater(layer) : layer)));
  };

  const duplicateSelectedAnnotation = () => {
    if (!selectedAnnotation) return;
    const copy = moveAnnotation(
      { ...selectedAnnotation, id: crypto.randomUUID() },
      18,
      18,
    );
    setAnnotations((prev) => [...prev, copy]);
    setSelectedAnnotationId(copy.id);
  };

  return (
    <section
      className="relative flex h-full flex-col overflow-hidden text-[var(--text-primary)]"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label="Không gian chỉnh sửa ảnh"
    >
      <span role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </span>

      {/* Batch Image Processing Modal */}
      <ImageBatchModal
        open={batchModalOpen}
        canWriteServer={canWriteServer}
        defaultDir={saveDir || currentFileDir}
        onClose={() => setBatchModalOpen(false)}
        onFilesSaved={(dir) => onFileSaved?.("", dir)}
        notify={notify}
      />

      {/* Drag & drop overlay */}
      {dragActive && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm">
          <div className="glass-tier-3 flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-[var(--ios-accent)] px-10 py-8 text-center">
            <Upload className="h-10 w-10 text-[var(--ios-accent)]" aria-hidden="true" />
            <p className="text-base font-semibold text-[var(--text-primary)]">Thả ảnh vào đây để mở</p>
            <p className="text-xs text-[var(--text-secondary)]">Hỗ trợ PNG, JPG, WebP, GIF, BMP, AVIF</p>
          </div>
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) void loadImageBlob(picked, picked.name, null);
          e.target.value = "";
        }}
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/webp,image/svg+xml,image/jpeg"
        className="hidden"
        onChange={(e) => {
          void handlePickWatermarkLogo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* TOP STUDIO TOOLBAR */}
      <header className="glass-nested flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-hairline)] px-3 py-2.5 sm:px-4">
        <div
          role="toolbar"
          aria-label="Tác vụ tệp và lịch sử ảnh"
          className="flex flex-wrap items-center gap-1.5"
        >
          <div role="group" aria-label="Mở ảnh" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="glass-btn-primary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Mở ảnh
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  if (!navigator.clipboard?.read) {
                    throw new Error("Hãy nhấn Ctrl+V trực tiếp để dán ảnh từ Clipboard.");
                  }
                  const items = await navigator.clipboard.read();
                  for (const item of items) {
                    const imageType = item.types.find((t) => t.startsWith("image/"));
                    if (imageType) {
                      const blob = await item.getType(imageType);
                      await loadImageBlob(blob, `clipboard-${Date.now()}.png`, null);
                      return;
                    }
                  }
                  setError("Clipboard hiện không có hình ảnh nào.");
                } catch (caught) {
                  setError(
                    caught instanceof Error
                      ? caught.message
                      : "Không đọc được Clipboard. Hãy nhấn Ctrl+V trực tiếp.",
                  );
                }
              }}
              className="glass-btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium"
              title="Dán ảnh từ Clipboard (Ctrl+V)"
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Dán</span>
            </button>
            <button
              type="button"
              onClick={() => setBatchModalOpen(true)}
              className="glass-btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium"
              title="Nén, đổi kích thước, đóng dấu và xóa EXIF nhiều ảnh cùng lúc"
            >
              <Layers className="h-3.5 w-3.5 text-[var(--ios-accent)]" aria-hidden="true" />
              <span className="hidden sm:inline">Hàng loạt</span>
            </button>
          </div>

          <span role="separator" aria-orientation="vertical" className="mx-0.5 h-5 border-l border-[var(--glass-hairline)]" />

          {/* Undo / Redo / Reset */}
          <div role="group" aria-label="Lịch sử chỉnh sửa" className="flex items-center gap-1">
            <button
              type="button"
              disabled={!loaded || !canUndo}
              onClick={() => {
                if (((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") && maskHistoryMeta.index > 0) {
                  undoMask();
                } else {
                  undoImage();
                }
              }}
              aria-label="Hoàn tác (Ctrl+Z)"
              title="Hoàn tác (Ctrl+Z)"
              className="glass-btn-secondary inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl px-2 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!loaded || !canRedo}
              onClick={() => {
                if (
                  ((mode === "inpaint" && retouchSubMode === "inpaint") || mode === "redact") &&
                  maskHistoryMeta.index < maskHistoryMeta.length - 1
                ) {
                  redoMask();
                } else {
                  redoImage();
                }
              }}
              aria-label="Làm lại (Ctrl+Y)"
              title="Làm lại (Ctrl+Y)"
              className="glass-btn-secondary inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl px-2 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!loaded || !hasEditsVsOriginal}
              onClick={resetToOriginal}
              aria-label="Khôi phục ảnh gốc"
              title="Khôi phục về ảnh gốc ban đầu"
              className="glass-btn-secondary inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 text-xs disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Ảnh gốc</span>
            </button>
          </div>

          <span role="separator" aria-orientation="vertical" className="mx-0.5 h-5 border-l border-[var(--glass-hairline)]" />

          {/* Compare & View Original */}
          <div role="group" aria-label="So sánh trước sau" className="flex items-center gap-1">
            <button
              type="button"
              disabled={!loaded || !hasEditsVsOriginal}
              aria-pressed={compareSplit !== null}
              onClick={() => setCompareSplit((prev) => (prev === null ? 50 : null))}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium disabled:opacity-35 ${
                compareSplit !== null ? "glass-btn-primary" : "glass-btn-secondary"
              }`}
              title="So sánh Trước / Sau bằng thanh kéo"
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">So sánh</span>
            </button>
            <button
              type="button"
              disabled={!loaded || !hasEditsVsOriginal}
              onPointerDown={() => setHoldingOriginal(true)}
              onPointerUp={() => setHoldingOriginal(false)}
              onPointerLeave={() => setHoldingOriginal(false)}
              onPointerCancel={() => setHoldingOriginal(false)}
              className="glass-btn-secondary inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 text-xs disabled:opacity-35"
              title="Nhấn giữ để xem nhanh ảnh gốc"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Giữ xem gốc</span>
            </button>
          </div>
        </div>

        {/* Right Quick Output Actions */}
        <div role="toolbar" aria-label="Xuất và lưu ảnh" className="flex flex-wrap items-center gap-1.5">
          {/* EXIF privacy status pill */}
          {loaded && metadataReport && (
            <button
              type="button"
              onClick={() => setShowMetadataDetails((prev) => !prev)}
              aria-pressed={showMetadataDetails}
              title="Xem chi tiết EXIF/GPS phát hiện trong tệp gốc (sẽ tự động xóa sạch khi xuất)"
              className={`inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition ${
                metadataReport.hasGps
                  ? "bg-[var(--ios-danger-soft)] text-[var(--ios-danger)]"
                  : metadataReport.hasMetadata
                    ? "bg-[var(--ios-warning-soft)] text-[var(--ios-warning)]"
                    : "bg-[var(--ios-success-soft)] text-[var(--ios-success)]"
              }`}
            >
              {metadataReport.hasGps ? (
                <>
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span>EXIF + GPS</span>
                </>
              ) : metadataReport.hasMetadata ? (
                <>
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  <span>{metadataReport.entries.length} thẻ EXIF</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden xl:inline">Sạch EXIF</span>
                </>
              )}
            </button>
          )}

          {loaded && (
            <span className="glass-badge hidden items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono text-[var(--text-secondary)] 2xl:inline-flex">
              <ImageIcon className="h-3 w-3 text-[var(--ios-accent)]" aria-hidden="true" />
              <span className="max-w-[140px] truncate" title={sourceServerPath || fileName}>
                {fileName}
              </span>
              <span className="opacity-60">•</span>
              <span>
                {imageSize.width}×{imageSize.height}
              </span>
              {estimatedBytes !== null && (
                <>
                  <span className="opacity-60">•</span>
                  <span>~{formatBytes(estimatedBytes)}</span>
                </>
              )}
            </span>
          )}

          <button
            type="button"
            disabled={!loaded}
            onClick={() => void handleCopyClipboard()}
            className="glass-btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium disabled:opacity-35"
            title="Sao chép ảnh vào Clipboard"
          >
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          {canWriteServer && (
            <button
              type="button"
              disabled={!loaded}
              aria-pressed={saveDialogOpen}
              onClick={() => {
                setSaveFileName((prev) => prev || buildEditedFilename(fileName, exportFormat));
                setSaveDialogOpen((prev) => !prev);
              }}
              className="glass-btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium disabled:opacity-35"
              title="Lưu bản sao ảnh về Quản Lý Tệp trên máy chủ"
            >
              <Save className="h-3.5 w-3.5 text-[var(--ios-accent)]" aria-hidden="true" />
              <span className="hidden md:inline">Lưu server</span>
            </button>
          )}

          <button
            type="button"
            disabled={!loaded || sharingQuick}
            onClick={() => void handleQuickShare()}
            className="glass-btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium disabled:opacity-35"
            title="Tạo mã/link Chia sẻ nhanh (hiệu lực 60 phút)"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{sharingQuick ? "Đang gửi..." : "Chia sẻ"}</span>
          </button>

          <button
            type="button"
            disabled={!loaded}
            onClick={() => void handleDownload()}
            className="glass-btn-success inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold disabled:opacity-35"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Tải xuống
          </button>
        </div>
      </header>

      {/* Alerts / EXIF Inspector / Quick Share / Save Drawer */}
      {(error || busyMessage || quickShareResult || saveDialogOpen || (showMetadataDetails && metadataReport)) && (
        <div className="space-y-2 border-b border-[var(--glass-hairline)] px-3 py-2 sm:px-4">
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--ios-danger)_35%,transparent)] bg-[var(--ios-danger-soft)] px-3 py-2 text-xs text-[var(--ios-danger)]"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </span>
              <button
                type="button"
                aria-label="Đóng thông báo lỗi"
                onClick={() => setError("")}
                className="rounded-lg p-1 hover:bg-black/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {busyMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-[var(--ios-accent-soft)] px-3 py-2 text-xs text-[var(--ios-accent-text)]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {busyMessage}
            </div>
          )}

          {showMetadataDetails && metadataReport && (
            <div className="glass-tier-2 rounded-2xl p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--ios-success)]" aria-hidden="true" />
                  <strong>Metadata ảnh gốc ({metadataReport.format})</strong>
                  <span className="rounded-full bg-[var(--ios-success-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ios-success)]">
                    Tự động xóa sạch EXIF & GPS khi xuất / lưu / chia sẻ
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Đóng chi tiết metadata"
                  onClick={() => setShowMetadataDetails(false)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {metadataReport.entries.length === 0 ? (
                <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                  Không phát hiện thẻ EXIF, thông tin thiết bị hay tọa độ GPS trong ảnh gốc.
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {metadataReport.entries.map((entry) => (
                    <div
                      key={entry.key}
                      className={`rounded-xl border px-2.5 py-1.5 ${
                        entry.sensitive
                          ? "border-[color-mix(in_srgb,var(--ios-danger)_35%,transparent)] bg-[var(--ios-danger-soft)]"
                          : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)]"
                      }`}
                    >
                      <span className="block text-[10px] font-semibold text-[var(--text-muted)]">
                        {entry.label}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-[var(--text-primary)]" title={entry.value}>
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {quickShareResult && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--ios-success)_35%,transparent)] bg-[var(--ios-success-soft)] px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[var(--text-primary)]">
                <Link2 className="h-4 w-4 text-[var(--ios-success)]" aria-hidden="true" />
                <span>Đã tạo chia sẻ nhanh (60 phút):</span>
                <strong className="font-mono text-sm tracking-wider text-[var(--ios-success)]">
                  {quickShareResult.code}
                </strong>
                <a
                  href={quickShareResult.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-dotted hover:text-[var(--ios-accent)]"
                >
                  {quickShareResult.url}
                </a>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(quickShareResult.url);
                    announce("success", "Đã sao chép liên kết chia sẻ.");
                  }}
                  className="glass-btn-secondary rounded-lg px-2.5 py-1 text-xs font-medium"
                >
                  Chép link
                </button>
                <button
                  type="button"
                  aria-label="Đóng thông báo chia sẻ"
                  onClick={() => setQuickShareResult(null)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {saveDialogOpen && loaded && (
            <div className="glass-tier-2 flex flex-wrap items-end gap-3 rounded-2xl p-3">
              <div className="min-w-[180px] flex-1">
                <label
                  htmlFor={`${idPrefix}-save-dir`}
                  className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  <FolderOutput className="h-3 w-3" aria-hidden="true" />
                  Thư mục đích trên server (để trống = thư mục gốc)
                </label>
                <input
                  id={`${idPrefix}-save-dir`}
                  type="text"
                  value={saveDir}
                  onChange={(e) => setSaveDir(e.target.value)}
                  placeholder="vd: uploads/images"
                  className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--ios-accent)] focus:outline-none"
                />
              </div>
              <div className="min-w-[200px] flex-1">
                <label
                  htmlFor={`${idPrefix}-save-name`}
                  className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Tên tệp bản sao (không ghi đè ảnh gốc)
                </label>
                <input
                  id={`${idPrefix}-save-name`}
                  type="text"
                  value={saveFileName}
                  onChange={(e) => setSaveFileName(e.target.value)}
                  placeholder="anh-edited.png"
                  className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--ios-accent)] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={savingToServer}
                  onClick={() => void handleSaveToServer()}
                  className="glass-btn-success inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {savingToServer ? "Đang lưu..." : "Lưu ngay"}
                </button>
                <button
                  type="button"
                  onClick={() => setSaveDialogOpen(false)}
                  className="glass-btn-secondary rounded-xl px-3 py-2 text-xs"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MAIN STUDIO WORKAREA */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT/CENTER CANVAS STAGE */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {hasInpaintPreview && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-hairline)] bg-[var(--ios-success-soft)] px-4 py-2 text-xs">
              <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                <Sparkles className="h-4 w-4 text-[var(--ios-success)]" aria-hidden="true" />
                <span>Đang xem trước kết quả xóa vật thể (kéo thanh dọc trên ảnh để so sánh Trước / Sau).</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyInpaintResult}
                  className="glass-btn-success inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Áp dụng để sửa tiếp
                </button>
                <button
                  type="button"
                  onClick={discardInpaintResult}
                  className="glass-btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Bỏ kết quả
                </button>
              </div>
            </div>
          )}

          {/* Interactive Stage */}
          <div
            ref={stageContainerRef}
            onWheel={handleStageWheel}
            className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden bg-[var(--glass-nested-bg)] p-4 select-none"
          >
            {!loaded ? (
              <div className="glass-tier-2 flex max-w-xl flex-col items-center gap-4 rounded-3xl p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]">
                  <ImageIcon className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    Chỉnh sửa ảnh nội bộ
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    Kéo thả ảnh vào đây, nhấn{" "}
                    <kbd className="rounded border border-[var(--glass-hairline-strong)] px-1.5 py-0.5 font-mono text-[11px]">
                      Ctrl+V
                    </kbd>{" "}
                    để dán ảnh chụp màn hình, mở trực tiếp từ <strong>Quản Lý Tệp</strong>, hoặc xử lý nhiều ảnh cùng lúc.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="glass-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Chọn ảnh từ máy
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchModalOpen(true)}
                    className="glass-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    <Layers className="h-4 w-4 text-[var(--ios-accent)]" aria-hidden="true" />
                    Xử lý hàng loạt (ZIP)
                  </button>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={autoFitOversize}
                    onChange={(e) => setAutoFitOversize(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                  />
                  Tự thu gọn ảnh vượt 4 triệu điểm ảnh để xử lý mượt
                </label>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1 text-[11px] text-[var(--text-muted)]">
                  <span className="glass-badge px-2.5 py-1">OpenCV & Clone Stamp</span>
                  <span className="glass-badge px-2.5 py-1">Che mờ / Mosaic</span>
                  <span className="glass-badge px-2.5 py-1">Chú thích Layer & ①②③</span>
                  <span className="glass-badge px-2.5 py-1">Xóa nền Magic Wand</span>
                  <span className="glass-badge px-2.5 py-1">Watermark & Khung macOS</span>
                  <span className="glass-badge px-2.5 py-1">Xóa EXIF/GPS & Batch ZIP</span>
                </div>
              </div>
            ) : (
              <div
                className="relative inline-block shadow-2xl"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px)`,
                }}
              >
                {/* Checkerboard transparency backing */}
                <div
                  className="relative overflow-hidden rounded-lg ring-1 ring-[var(--glass-hairline-strong)]"
                  style={{
                    width: `${displayWidthPx}px`,
                    height: `${displayHeightPx}px`,
                    backgroundImage:
                      "linear-gradient(45deg, rgba(128,128,128,0.18) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.18) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.18) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.18) 75%)",
                    backgroundSize: "18px 18px",
                    backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0",
                  }}
                >
                  <canvas
                    ref={displayCanvasRef}
                    className={`block h-full w-full touch-none ${stageCursorClass}`}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={finishCanvasPointer}
                    onPointerCancel={() => finishCanvasPointer()}
                    onPointerLeave={() =>
                      setCursorOverlay((prev) => (prev.visible ? { ...prev, visible: false } : prev))
                    }
                  />

                  {/* Before/After Split Comparison Overlay */}
                  {compareSplit !== null && (
                    <div className="pointer-events-none absolute inset-0">
                      <div
                        className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.7)]"
                        style={{ left: `${compareSplit}%` }}
                      >
                        <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--ios-accent)] text-white shadow-lg">
                          <Columns2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </div>
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                        Trước
                      </span>
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                        Sau
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={compareSplit}
                        aria-label="Thanh kéo so sánh trước và sau"
                        onChange={(e) => setCompareSplit(Number(e.target.value))}
                        className="pointer-events-auto absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                      />
                    </div>
                  )}

                  {/* Interactive Crop Frame Overlay */}
                  {mode === "transform" &&
                    cropRect &&
                    compareSplit === null &&
                    !hasInpaintPreview &&
                    !frameConfig.enabled && (
                      <div className="pointer-events-none absolute inset-0">
                        <div
                          onPointerDown={(e) => startCropDrag("move", e)}
                          onPointerMove={moveCropDrag}
                          onPointerUp={endCropDrag}
                          onPointerCancel={endCropDrag}
                          className="pointer-events-auto absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.52)]"
                          style={{
                            left: `${(cropRect.x / imageSize.width) * 100}%`,
                            top: `${(cropRect.y / imageSize.height) * 100}%`,
                            width: `${(cropRect.width / imageSize.width) * 100}%`,
                            height: `${(cropRect.height / imageSize.height) * 100}%`,
                          }}
                        >
                          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                            <div className="border-r border-b border-white/35" />
                            <div className="border-r border-b border-white/35" />
                            <div className="border-b border-white/35" />
                            <div className="border-r border-b border-white/35" />
                            <div className="border-r border-b border-white/35" />
                            <div className="border-b border-white/35" />
                            <div className="border-r border-white/35" />
                            <div className="border-r border-white/35" />
                            <div />
                          </div>

                          <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {cropRect.width} × {cropRect.height}
                          </div>

                          {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => startCropDrag(corner, e)}
                              onPointerMove={moveCropDrag}
                              onPointerUp={endCropDrag}
                              onPointerCancel={endCropDrag}
                              className={`pointer-events-auto absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-[var(--ios-accent)] shadow ${
                                corner === "nw"
                                  ? "-top-2 -left-2 cursor-nwse-resize"
                                  : corner === "ne"
                                    ? "-top-2 -right-2 cursor-nesw-resize"
                                    : corner === "sw"
                                      ? "-bottom-2 -left-2 cursor-nesw-resize"
                                      : "-right-2 -bottom-2 cursor-nwse-resize"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* Floating Brush Cursor Preview */}
            {cursorOverlay.visible && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full border-2 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                style={{
                  width: `${cursorOverlay.diameter}px`,
                  height: `${cursorOverlay.diameter}px`,
                  left: `${cursorOverlay.x - cursorOverlay.diameter / 2}px`,
                  top: `${cursorOverlay.y - cursorOverlay.diameter / 2}px`,
                  borderColor:
                    mode === "inpaint" && retouchSubMode === "clone"
                      ? "#14b8a6"
                      : maskTool === "eraser"
                        ? "#ffffff"
                        : mode === "redact"
                          ? "#3b82f6"
                          : "#ff3b30",
                  backgroundColor:
                    mode === "inpaint" && retouchSubMode === "clone"
                      ? "rgba(20,184,166,0.16)"
                      : maskTool === "eraser"
                        ? "rgba(255,255,255,0.18)"
                        : mode === "redact"
                          ? "rgba(59,130,246,0.18)"
                          : "rgba(255,59,48,0.18)",
                }}
              />
            )}

            {/* Floating Text Annotation Box */}
            {pendingTextAnchor && (
              <div
                className="glass-tier-3 absolute z-30 flex flex-col gap-2 rounded-2xl p-2.5 shadow-2xl"
                style={{
                  left: `${pendingTextAnchor.screenX}px`,
                  top: `${pendingTextAnchor.screenY}px`,
                }}
              >
                <input
                  type="text"
                  autoFocus
                  value={pendingTextValue}
                  onChange={(e) => setPendingTextValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitTextAnnotation();
                    } else if (e.key === "Escape") {
                      setPendingTextAnchor(null);
                    }
                  }}
                  placeholder="Nhập chú thích..."
                  className="w-56 rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--ios-accent)] focus:outline-none"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPendingTextAnchor(null)}
                    className="glass-btn-secondary rounded-lg px-2.5 py-1 text-[11px]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={commitTextAnnotation}
                    className="glass-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                  >
                    Chèn chữ
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Floating Zoom & Pan Bar */}
            {loaded && (
              <div
                role="toolbar"
                aria-label="Điều khiển phóng to và di chuyển"
                className="glass-tier-3 absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-1 shadow-xl"
              >
                <button
                  type="button"
                  aria-pressed={handMode}
                  onClick={() => setHandMode((prev) => !prev)}
                  title="Công cụ kéo di chuyển ảnh (hoặc giữ phím Space)"
                  aria-label="Di chuyển vùng nhìn"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                    handMode
                      ? "bg-[var(--ios-accent)] text-white"
                      : "text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
                  }`}
                >
                  <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span role="separator" aria-orientation="vertical" className="mx-0.5 h-4 border-l border-[var(--glass-hairline)]" />
                <button
                  type="button"
                  aria-label="Thu nhỏ"
                  onClick={() => setZoom((prev) => Math.max(0.1, Number((prev / 1.2).toFixed(3))))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  title="Đặt về 100%"
                  className="min-w-[48px] rounded-full px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--glass-nested-hover)]"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  aria-label="Phóng to"
                  onClick={() => setZoom((prev) => Math.min(4, Number((prev * 1.2).toFixed(3))))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Vừa khung"
                  title="Thu phóng vừa khung nhìn"
                  onClick={() => {
                    const fitted = computeStageFitZoom(imageSize.width, imageSize.height);
                    setFitZoom(fitted);
                    setZoom(fitted);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  <span>Vừa ({Math.round(fitZoom * 100)}%)</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT INSPECTOR PANEL */}
        <aside className="glass-nested flex w-full shrink-0 flex-col border-t border-[var(--glass-hairline)] lg:w-[348px] lg:border-t-0 lg:border-l">
          {/* Mode Tabs (6 crisp tabs in 3x2 or 6-col) */}
          <div
            role="toolbar"
            aria-label="Nhóm công cụ chỉnh sửa"
            className="grid grid-cols-3 gap-1 border-b border-[var(--glass-hairline)] p-2 sm:grid-cols-6 lg:grid-cols-3"
          >
            {modeTabs.map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleModeChange(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                    active
                      ? "bg-[var(--ios-accent)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mode Controls Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
            {/* MODE 1: OPENCV INPAINT & CLONE STAMP */}
            {mode === "inpaint" && (
              <div className="space-y-4">
                {/* Sub-mode switch */}
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-1">
                  <button
                    type="button"
                    aria-pressed={retouchSubMode === "inpaint"}
                    onClick={() => {
                      setRetouchSubMode("inpaint");
                      setClonePickingSource(false);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold ${
                      retouchSubMode === "inpaint" ? "glass-btn-primary" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    OpenCV Inpaint
                  </button>
                  <button
                    type="button"
                    aria-pressed={retouchSubMode === "clone"}
                    onClick={() => setRetouchSubMode("clone")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold ${
                      retouchSubMode === "clone" ? "glass-btn-primary" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                    Clone Stamp
                  </button>
                </div>

                {retouchSubMode === "inpaint" ? (
                  <>
                    {/* OpenCV Runtime Status */}
                    <div
                      className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                        !openCvStatus.checked
                          ? "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)]"
                          : openCvStatus.available
                            ? "border-[color-mix(in_srgb,var(--ios-success)_35%,transparent)] bg-[var(--ios-success-soft)] text-[var(--text-primary)]"
                            : "border-[color-mix(in_srgb,var(--ios-warning)_40%,transparent)] bg-[var(--ios-warning-soft)] text-[var(--text-primary)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {!openCvStatus.checked
                            ? "Đang kiểm tra OpenCV..."
                            : openCvStatus.available
                              ? `OpenCV ${openCvStatus.opencvVersion || ""} sẵn sàng`
                              : "OpenCV chưa sẵn sàng"}
                        </p>
                        {openCvStatus.error && (
                          <p className="mt-0.5 text-[10px] opacity-90">{openCvStatus.error}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label="Kiểm tra lại OpenCV"
                        title="Kiểm tra lại OpenCV trên server"
                        onClick={() => void checkOpenCv(true)}
                        className="rounded-lg p-1 hover:bg-black/10"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Mask Sub-tools */}
                    <div className="space-y-2">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Công cụ chọn vùng xóa
                      </span>
                      <div role="group" aria-label="Kiểu tô vùng xóa" className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: "brush", label: "Cọ tô", icon: Brush },
                            { id: "eraser", label: "Tẩy", icon: Eraser },
                            { id: "rect", label: "Khung", icon: Square },
                            { id: "line", label: "Thẳng", icon: Minus },
                          ] as const
                        ).map((tool) => {
                          const Icon = tool.icon;
                          const active = maskTool === tool.id && !handMode;
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setHandMode(false);
                                setMaskTool(tool.id);
                              }}
                              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium ${
                                active ? "glass-btn-primary" : "glass-btn-secondary"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              {tool.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Brush Size */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor={`${idPrefix}-brush`} className="font-medium text-[var(--text-secondary)]">
                          Cỡ cọ (phím [ / ])
                        </label>
                        <span className="font-mono font-semibold">{brushSize} px</span>
                      </div>
                      <input
                        id={`${idPrefix}-brush`}
                        type="range"
                        min={4}
                        max={120}
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!loaded || !hasMask}
                        aria-pressed={showMask}
                        onClick={() => setShowMask((prev) => !prev)}
                        className="glass-btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-medium disabled:opacity-35"
                      >
                        {showMask ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {showMask ? "Ẩn lớp tô" : "Hiện lớp tô"}
                      </button>
                      <button
                        type="button"
                        disabled={!loaded || !hasMask || inpaintBusy}
                        onClick={clearMask}
                        className="glass-btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-medium disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa vùng tô
                      </button>
                    </div>

                    {/* Algorithm & Tuning */}
                    <div className="space-y-3 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                          Thuật toán OpenCV
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            aria-pressed={inpaintMethod === "telea"}
                            onClick={() => setInpaintMethod("telea")}
                            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
                              inpaintMethod === "telea" ? "glass-btn-primary" : "glass-btn-secondary"
                            }`}
                          >
                            Telea (Mượt)
                          </button>
                          <button
                            type="button"
                            aria-pressed={inpaintMethod === "ns"}
                            onClick={() => setInpaintMethod("ns")}
                            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
                              inpaintMethod === "ns" ? "glass-btn-primary" : "glass-btn-secondary"
                            }`}
                          >
                            Navier-Stokes
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <label htmlFor={`${idPrefix}-radius`} className="text-[var(--text-secondary)]">
                            Bán kính nội suy
                          </label>
                          <span className="font-mono font-semibold">{inpaintRadius} px</span>
                        </div>
                        <input
                          id={`${idPrefix}-radius`}
                          type="range"
                          min={1}
                          max={20}
                          value={inpaintRadius}
                          onChange={(e) => setInpaintRadius(Number(e.target.value))}
                          className="w-full accent-[var(--ios-accent)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <label htmlFor={`${idPrefix}-dilate`} className="text-[var(--text-secondary)]">
                            Mở rộng viền (khử lem)
                          </label>
                          <span className="font-mono font-semibold">{inpaintDilate} px</span>
                        </div>
                        <input
                          id={`${idPrefix}-dilate`}
                          type="range"
                          min={0}
                          max={8}
                          value={inpaintDilate}
                          onChange={(e) => setInpaintDilate(Number(e.target.value))}
                          className="w-full accent-[var(--ios-accent)]"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!loaded || !hasMask || inpaintBusy || (openCvStatus.checked && !openCvStatus.available)}
                      onClick={() => void runInpaint()}
                      className="glass-btn-success flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-40"
                    >
                      {inpaintBusy ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Đang xử lý bằng OpenCV...
                        </>
                      ) : (
                        <>
                          <Wand2 className="h-4 w-4" aria-hidden="true" />
                          Xóa vùng đã tô
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  /* CLONE STAMP PANEL */
                  <div className="space-y-3.5">
                    <div className="rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      <p className="font-semibold text-[var(--text-primary)]">Nhân bản vùng ảnh (100% trình duyệt)</p>
                      <p className="mt-1">
                        Giữ <kbd className="rounded border border-[var(--glass-hairline-strong)] px-1 font-mono">Alt + Click</kbd> (hoặc bấm nút bên dưới) để chấm chọn vùng mẫu, sau đó tô đè lên vật thể cần xóa.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!loaded}
                      aria-pressed={clonePickingSource}
                      onClick={() => {
                        setHandMode(false);
                        setClonePickingSource((prev) => !prev);
                      }}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-40 ${
                        clonePickingSource ? "glass-btn-primary" : "glass-btn-secondary"
                      }`}
                    >
                      <Crosshair className="h-4 w-4" aria-hidden="true" />
                      {clonePickingSource
                        ? "Nhấn lên ảnh để đặt điểm mẫu..."
                        : cloneSource
                          ? `Đổi điểm mẫu (${Math.round(cloneSource.x)}, ${Math.round(cloneSource.y)})`
                          : "Chọn điểm mẫu trên ảnh"}
                    </button>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-clone-size`} className="text-[var(--text-secondary)]">
                          Cỡ cọ Clone (phím [ / ])
                        </label>
                        <span className="font-mono font-semibold">{brushSize} px</span>
                      </div>
                      <input
                        id={`${idPrefix}-clone-size`}
                        type="range"
                        min={6}
                        max={120}
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-clone-feather`} className="text-[var(--text-secondary)]">
                          Độ mềm viền (Feather)
                        </label>
                        <span className="font-mono font-semibold">{cloneFeather}%</span>
                      </div>
                      <input
                        id={`${idPrefix}-clone-feather`}
                        type="range"
                        min={0}
                        max={100}
                        value={cloneFeather}
                        onChange={(e) => setCloneFeather(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-clone-opacity`} className="text-[var(--text-secondary)]">
                          Độ đục (Opacity)
                        </label>
                        <span className="font-mono font-semibold">{cloneOpacity}%</span>
                      </div>
                      <input
                        id={`${idPrefix}-clone-opacity`}
                        type="range"
                        min={15}
                        max={100}
                        value={cloneOpacity}
                        onChange={(e) => setCloneOpacity(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={cloneAligned}
                        onChange={(e) => {
                          setCloneAligned(e.target.checked);
                          cloneOffsetRef.current = null;
                        }}
                        className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                      />
                      Dịch điểm mẫu theo nét vẽ (Aligned)
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: REDACT SENSITIVE INFO */}
            {mode === "redact" && (
              <div className="space-y-4">
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  Kéo khung hoặc tô trực tiếp lên IP, mật khẩu, token để làm mờ hoặc che tức thì ngay trên trình duyệt.
                </p>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "rect", label: "Khung", icon: Square },
                      { id: "brush", label: "Cọ tô", icon: Brush },
                      { id: "line", label: "Thẳng", icon: Minus },
                      { id: "eraser", label: "Tẩy", icon: Eraser },
                    ] as const
                  ).map((tool) => {
                    const Icon = tool.icon;
                    const active = maskTool === tool.id && !handMode;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setHandMode(false);
                          setMaskTool(tool.id);
                        }}
                        className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium ${
                          active ? "glass-btn-primary" : "glass-btn-secondary"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {tool.label}
                      </button>
                    );
                  })}
                </div>

                {(maskTool === "brush" || maskTool === "eraser" || maskTool === "line") && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={`${idPrefix}-redact-brush`} className="text-[var(--text-secondary)]">
                        Cỡ nét tô
                      </label>
                      <span className="font-mono font-semibold">{brushSize} px</span>
                    </div>
                    <input
                      id={`${idPrefix}-redact-brush`}
                      type="range"
                      min={6}
                      max={120}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full accent-[var(--ios-accent)]"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">Kiểu che thông tin</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "blur", label: "Làm mờ" },
                        { id: "pixelate", label: "Ô vuông" },
                        { id: "solid", label: "Hộp màu" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={redactMode === opt.id}
                        onClick={() => setRedactMode(opt.id)}
                        className={`rounded-xl py-2 text-[11px] font-semibold ${
                          redactMode === opt.id ? "glass-btn-primary" : "glass-btn-secondary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {redactMode !== "solid" ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={`${idPrefix}-redact-intensity`} className="text-[var(--text-secondary)]">
                        {redactMode === "blur" ? "Độ mờ (Blur)" : "Kích thước ô Mosaic"}
                      </label>
                      <span className="font-mono font-semibold">{redactIntensity} px</span>
                    </div>
                    <input
                      id={`${idPrefix}-redact-intensity`}
                      type="range"
                      min={4}
                      max={40}
                      value={redactIntensity}
                      onChange={(e) => setRedactIntensity(Number(e.target.value))}
                      className="w-full accent-[var(--ios-accent)]"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`${idPrefix}-redact-color`} className="text-[11px] text-[var(--text-secondary)]">
                      Màu hộp che
                    </label>
                    <input
                      id={`${idPrefix}-redact-color`}
                      type="color"
                      value={redactColor}
                      onChange={(e) => setRedactColor(e.target.value)}
                      className="h-8 w-14 cursor-pointer rounded-lg border border-[var(--glass-input-border)] bg-transparent"
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!loaded || !hasMask}
                    onClick={applyRedaction}
                    className="glass-btn-success flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-40"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Áp dụng che
                  </button>
                  <button
                    type="button"
                    disabled={!loaded || !hasMask}
                    onClick={clearMask}
                    className="glass-btn-secondary rounded-xl px-3 py-2 text-xs disabled:opacity-40"
                  >
                    Hủy vùng
                  </button>
                </div>
              </div>
            )}

            {/* MODE 3: CROP, ROTATE, FLIP & RESIZE */}
            {mode === "transform" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Xoay & Lật nhanh
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      disabled={!loaded}
                      onClick={() => applyQuickTransform("rotate-ccw")}
                      className="glass-btn-secondary flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] disabled:opacity-35"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Trái 90°
                    </button>
                    <button
                      type="button"
                      disabled={!loaded}
                      onClick={() => applyQuickTransform("rotate-cw")}
                      className="glass-btn-secondary flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] disabled:opacity-35"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Phải 90°
                    </button>
                    <button
                      type="button"
                      disabled={!loaded}
                      onClick={() => applyQuickTransform("flip-h")}
                      className="glass-btn-secondary flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] disabled:opacity-35"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Lật ngang
                    </button>
                    <button
                      type="button"
                      disabled={!loaded}
                      onClick={() => applyQuickTransform("flip-v")}
                      className="glass-btn-secondary flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] disabled:opacity-35"
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Lật dọc
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Cắt ảnh (kéo khung trên ảnh)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CROP_ASPECTS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!loaded}
                        aria-pressed={cropAspect === preset.id}
                        onClick={() => handleCropAspectChange(preset.id)}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold disabled:opacity-35 ${
                          cropAspect === preset.id ? "glass-btn-primary" : "glass-btn-secondary"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={!loaded || !cropRect}
                    onClick={applyCrop}
                    className="glass-btn-success flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold disabled:opacity-35"
                  >
                    <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                    Áp dụng cắt ({cropRect ? `${cropRect.width}×${cropRect.height}` : "—"})
                  </button>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Thay đổi kích thước (px)
                    </span>
                    <button
                      type="button"
                      aria-pressed={lockAspect}
                      onClick={() => setLockAspect((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] text-[var(--ios-accent)] hover:bg-[var(--glass-nested-hover)]"
                    >
                      {lockAspect ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      {lockAspect ? "Khóa tỉ lệ" : "Tự do"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor={`${idPrefix}-rw`} className="mb-1 block text-[10px] text-[var(--text-muted)]">
                        Rộng
                      </label>
                      <input
                        id={`${idPrefix}-rw`}
                        type="number"
                        min={1}
                        max={8000}
                        disabled={!loaded}
                        value={resizeWidth || ""}
                        onChange={(e) => {
                          const nextW = Math.max(1, Number(e.target.value) || 1);
                          setResizeWidth(nextW);
                          if (lockAspect && imageSize.width > 0) {
                            setResizeHeight(Math.max(1, Math.round((nextW * imageSize.height) / imageSize.width)));
                          }
                        }}
                        className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${idPrefix}-rh`} className="mb-1 block text-[10px] text-[var(--text-muted)]">
                        Cao
                      </label>
                      <input
                        id={`${idPrefix}-rh`}
                        type="number"
                        min={1}
                        max={8000}
                        disabled={!loaded}
                        value={resizeHeight || ""}
                        onChange={(e) => {
                          const nextH = Math.max(1, Number(e.target.value) || 1);
                          setResizeHeight(nextH);
                          if (lockAspect && imageSize.height > 0) {
                            setResizeWidth(Math.max(1, Math.round((nextH * imageSize.width) / imageSize.height)));
                          }
                        }}
                        className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!loaded || (resizeWidth === imageSize.width && resizeHeight === imageSize.height)}
                    onClick={applyResize}
                    className="glass-btn-primary w-full rounded-xl py-2 text-xs font-semibold disabled:opacity-35"
                  >
                    Đổi kích thước
                  </button>
                </div>
              </div>
            )}

            {/* MODE 4: EDITABLE VECTOR ANNOTATIONS + STEP BADGES */}
            {mode === "annotate" && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "select", label: "Di chuyển", icon: MousePointer2 },
                      { id: "step", label: `Bước ${nextStepNumber}`, icon: CircleDot },
                      { id: "arrow", label: "Mũi tên", icon: ArrowUpRight },
                      { id: "rect", label: "Khung", icon: Square },
                      { id: "pen", label: "Bút", icon: PenTool },
                      { id: "text", label: "Chữ", icon: Type },
                    ] as const
                  ).map((tool) => {
                    const Icon = tool.icon;
                    const active = annotationTool === tool.id && !handMode;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setHandMode(false);
                          setAnnotationTool(tool.id);
                        }}
                        className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium ${
                          active ? "glass-btn-primary" : "glass-btn-secondary"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {tool.label}
                      </button>
                    );
                  })}
                </div>

                {/* Color Swatches */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">Màu vẽ / Layer</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ANNOTATION_COLORS.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        aria-label={swatch.label}
                        aria-pressed={annotationColor === swatch.value}
                        onClick={() => {
                          setAnnotationColor(swatch.value);
                          if (selectedAnnotationId) {
                            updateSelectedAnnotation((layer) => ({ ...layer, color: swatch.value }));
                          }
                        }}
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          annotationColor === swatch.value
                            ? "scale-110 border-[var(--ios-accent)] ring-2 ring-[var(--ios-accent)]/40"
                            : "border-white/40"
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Chọn màu tùy chỉnh"
                      value={annotationColor}
                      onChange={(e) => {
                        setAnnotationColor(e.target.value);
                        if (selectedAnnotationId) {
                          updateSelectedAnnotation((layer) => ({ ...layer, color: e.target.value }));
                        }
                      }}
                      className="h-6 w-8 cursor-pointer rounded-lg border border-[var(--glass-input-border)] bg-transparent"
                    />
                  </div>
                </div>

                {annotationTool === "step" ? (
                  <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`${idPrefix}-step-num`} className="text-[11px] text-[var(--text-secondary)]">
                        Số bước kế tiếp
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id={`${idPrefix}-step-num`}
                          type="number"
                          min={1}
                          max={99}
                          value={nextStepNumber}
                          onChange={(e) => setNextStepNumber(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                          className="w-16 rounded-lg border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2 py-1 text-center font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setNextStepNumber(1)}
                          className="glass-btn-secondary rounded-lg px-2 py-1 text-[10px]"
                        >
                          Về 1
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-step-r`} className="text-[var(--text-secondary)]">
                          Kích thước huy hiệu
                        </label>
                        <span className="font-mono font-semibold">{annotationStepRadius} px</span>
                      </div>
                      <input
                        id={`${idPrefix}-step-r`}
                        type="range"
                        min={12}
                        max={40}
                        value={annotationStepRadius}
                        onChange={(e) => setAnnotationStepRadius(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Nhấn lên ảnh để đóng dấu số thứ tự ① ② ③. Chuyển sang &ldquo;Di chuyển&rdquo; để kéo lại vị trí.
                    </p>
                  </div>
                ) : annotationTool === "text" ? (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-font`} className="text-[var(--text-secondary)]">
                          Cỡ chữ
                        </label>
                        <span className="font-mono font-semibold">{annotationFontSize} px</span>
                      </div>
                      <input
                        id={`${idPrefix}-font`}
                        type="range"
                        min={14}
                        max={72}
                        value={annotationFontSize}
                        onChange={(e) => setAnnotationFontSize(Number(e.target.value))}
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={annotationTextBackdrop}
                        onChange={(e) => setAnnotationTextBackdrop(e.target.checked)}
                        className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                      />
                      Hộp nền tối giúp chữ nổi rõ trên ảnh chụp
                    </label>
                  </div>
                ) : annotationTool !== "select" ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={`${idPrefix}-stroke`} className="text-[var(--text-secondary)]">
                        Độ dày nét
                      </label>
                      <span className="font-mono font-semibold">{annotationStroke} px</span>
                    </div>
                    <input
                      id={`${idPrefix}-stroke`}
                      type="range"
                      min={2}
                      max={20}
                      value={annotationStroke}
                      onChange={(e) => setAnnotationStroke(Number(e.target.value))}
                      className="w-full accent-[var(--ios-accent)]"
                    />
                  </div>
                ) : null}

                {/* Selected Layer Inspector */}
                {selectedAnnotation && (
                  <div className="space-y-2 rounded-2xl border border-[var(--ios-accent-border)] bg-[var(--ios-accent-soft)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[var(--text-primary)]">
                        Đang chọn: {selectedAnnotation.type === "step" ? `Bước #${selectedAnnotation.stepNumber}` : selectedAnnotation.type === "text" ? "Văn bản" : selectedAnnotation.type === "arrow" ? "Mũi tên" : selectedAnnotation.type === "rect" ? "Khung" : "Nét vẽ"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={duplicateSelectedAnnotation}
                          title="Nhân đôi layer"
                          className="rounded-lg p-1 hover:bg-black/10"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAnnotations((prev) => prev.filter((item) => item.id !== selectedAnnotation.id));
                            setSelectedAnnotationId(null);
                          }}
                          title="Xóa layer (Delete)"
                          className="rounded-lg p-1 text-[var(--ios-danger)] hover:bg-black/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {selectedAnnotation.type === "text" && (
                      <input
                        type="text"
                        value={selectedAnnotation.text}
                        onChange={(e) =>
                          updateSelectedAnnotation((layer) =>
                            layer.type === "text" ? { ...layer, text: e.target.value } : layer,
                          )
                        }
                        className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2.5 py-1.5 text-xs"
                      />
                    )}
                    {selectedAnnotation.type === "step" && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px]">Đổi số thứ tự</span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={selectedAnnotation.stepNumber}
                          onChange={(e) =>
                            updateSelectedAnnotation((layer) =>
                              layer.type === "step"
                                ? { ...layer, stepNumber: Math.max(1, Math.min(99, Number(e.target.value) || 1)) }
                                : layer,
                            )
                          }
                          className="w-16 rounded-lg border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2 py-1 text-center font-mono text-xs"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Annotation Layer List & Flatten */}
                {annotations.length > 0 && (
                  <div className="space-y-2 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        Layer chú thích ({annotations.length})
                      </span>
                      <button
                        type="button"
                        onClick={flattenAnnotationsIntoWorking}
                        className="text-[11px] font-semibold text-[var(--ios-accent)] hover:underline"
                      >
                        Gộp vào ảnh
                      </button>
                    </div>
                    <div className="max-h-32 space-y-1 overflow-y-auto">
                      {annotations.map((layer, idx) => (
                        <div
                          key={layer.id}
                          onClick={() => {
                            setAnnotationTool("select");
                            setSelectedAnnotationId(layer.id);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-[11px] ${
                            layer.id === selectedAnnotationId
                              ? "bg-[var(--ios-accent-soft)] font-semibold"
                              : "hover:bg-[var(--glass-nested-hover)]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: layer.color }}
                            />
                            <span className="truncate">
                              #{idx + 1}{" "}
                              {layer.type === "step"
                                ? `Bước ${layer.stepNumber}`
                                : layer.type === "text"
                                  ? layer.text
                                  : layer.type === "arrow"
                                    ? "Mũi tên"
                                    : layer.type === "rect"
                                      ? "Khung viền"
                                      : "Bút tự do"}
                            </span>
                          </span>
                          <button
                            type="button"
                            aria-label="Xóa layer"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAnnotations((prev) => prev.filter((item) => item.id !== layer.id));
                              if (selectedAnnotationId === layer.id) setSelectedAnnotationId(null);
                            }}
                            className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--ios-danger)]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 5: COLOR ADJUSTMENTS & MAGIC WAND BACKGROUND ERASER */}
            {mode === "adjust" && (
              <div className="space-y-4">
                {/* Magic Wand Card */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--ios-accent)]" aria-hidden="true" />
                      Xóa nền đơn sắc (Magic Wand)
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!loaded}
                    aria-pressed={magicWandActive}
                    onClick={() => {
                      setHandMode(false);
                      setMagicWandActive((prev) => !prev);
                    }}
                    className={`w-full rounded-xl py-2 text-xs font-semibold disabled:opacity-40 ${
                      magicWandActive ? "glass-btn-primary" : "glass-btn-secondary"
                    }`}
                  >
                    {magicWandActive ? "Đang bật — chấm lên nền ảnh để xóa" : "Bật chấm xóa nền trong suốt"}
                  </button>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={`${idPrefix}-wand-tol`} className="text-[var(--text-secondary)]">
                        Độ nhạy màu (Tolerance)
                      </label>
                      <span className="font-mono font-semibold">{wandTolerance}%</span>
                    </div>
                    <input
                      id={`${idPrefix}-wand-tol`}
                      type="range"
                      min={2}
                      max={80}
                      value={wandTolerance}
                      onChange={(e) => setWandTolerance(Number(e.target.value))}
                      className="w-full accent-[var(--ios-accent)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <label htmlFor={`${idPrefix}-wand-feather`} className="text-[var(--text-secondary)]">
                        Làm mềm cạnh
                      </label>
                      <span className="font-mono font-semibold">{wandFeather} px</span>
                    </div>
                    <input
                      id={`${idPrefix}-wand-feather`}
                      type="range"
                      min={0}
                      max={3}
                      value={wandFeather}
                      onChange={(e) => setWandFeather(Number(e.target.value))}
                      className="w-full accent-[var(--ios-accent)]"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={wandContiguous}
                      onChange={(e) => setWandContiguous(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                    />
                    Chỉ xóa vùng liền kề (Contiguous)
                  </label>
                </div>

                {/* Color Tone Sliders */}
                <div className="space-y-2.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Chỉnh màu sắc & Độ nét
                  </span>
                  {(
                    [
                      { key: "brightness", label: "Độ sáng", min: -80, max: 80 },
                      { key: "contrast", label: "Tương phản", min: -80, max: 80 },
                      { key: "saturation", label: "Độ bão hòa màu", min: -100, max: 100 },
                      { key: "grayscale", label: "Đen trắng", min: 0, max: 100 },
                      { key: "sharpen", label: "Tăng độ nét (khi áp dụng)", min: 0, max: 100 },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <label htmlFor={`${idPrefix}-${item.key}`} className="text-[var(--text-secondary)]">
                          {item.label}
                        </label>
                        <span className="font-mono font-semibold">{adjustments[item.key]}</span>
                      </div>
                      <input
                        id={`${idPrefix}-${item.key}`}
                        type="range"
                        min={item.min}
                        max={item.max}
                        disabled={!loaded}
                        value={adjustments[item.key]}
                        onChange={(e) =>
                          setAdjustments((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-[var(--ios-accent)]"
                      />
                    </div>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!loaded || isDefaultAdjustments(adjustments)}
                      onClick={commitAdjustments}
                      className="glass-btn-success flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Áp dụng màu
                    </button>
                    <button
                      type="button"
                      disabled={isDefaultAdjustments(adjustments)}
                      onClick={() => setAdjustments(DEFAULT_ADJUSTMENTS)}
                      className="glass-btn-secondary rounded-xl px-3 py-2 text-xs disabled:opacity-40"
                    >
                      Đặt lại
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 6: WATERMARK & SCREENSHOT FRAME */}
            {mode === "frame" && (
              <div className="space-y-4">
                {/* Watermark Card */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        disabled={!loaded}
                        checked={watermark.enabled}
                        onChange={(e) => setWatermark((prev) => ({ ...prev, enabled: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                      />
                      Đóng dấu Watermark
                    </label>
                    {watermark.enabled && (
                      <button
                        type="button"
                        onClick={applyWatermarkPermanent}
                        className="text-[11px] font-semibold text-[var(--ios-accent)] hover:underline"
                      >
                        Gộp vào ảnh
                      </button>
                    )}
                  </div>

                  {watermark.enabled && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          aria-pressed={watermark.mode === "text"}
                          onClick={() => setWatermark((prev) => ({ ...prev, mode: "text" }))}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                            watermark.mode === "text" ? "glass-btn-primary" : "glass-btn-secondary"
                          }`}
                        >
                          Chữ (Text)
                        </button>
                        <button
                          type="button"
                          aria-pressed={watermark.mode === "logo"}
                          onClick={() => {
                            setWatermark((prev) => ({ ...prev, mode: "logo" }));
                            if (!watermarkLogoName) logoInputRef.current?.click();
                          }}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                            watermark.mode === "logo" ? "glass-btn-primary" : "glass-btn-secondary"
                          }`}
                        >
                          Logo ảnh
                        </button>
                      </div>

                      {watermark.mode === "text" ? (
                        <>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={watermark.text}
                              onChange={(e) => setWatermark((prev) => ({ ...prev, text: e.target.value }))}
                              placeholder="Nội dung đóng dấu..."
                              className="flex-1 rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="color"
                              aria-label="Màu chữ watermark"
                              value={watermark.color}
                              onChange={(e) => setWatermark((prev) => ({ ...prev, color: e.target.value }))}
                              className="h-8 w-9 cursor-pointer rounded-lg border border-[var(--glass-input-border)] bg-transparent"
                            />
                          </div>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="text-[var(--text-secondary)]">Cỡ chữ</span>
                            <input
                              type="range"
                              min={12}
                              max={96}
                              value={watermark.fontSize}
                              onChange={(e) => setWatermark((prev) => ({ ...prev, fontSize: Number(e.target.value) }))}
                              className="flex-1 accent-[var(--ios-accent)]"
                            />
                            <span className="font-mono">{watermark.fontSize}px</span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="glass-btn-secondary w-full rounded-xl py-1.5 text-[11px] font-medium"
                          >
                            {watermarkLogoName ? `Logo: ${watermarkLogoName} (Đổi)` : "Chọn tệp PNG Logo"}
                          </button>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="text-[var(--text-secondary)]">Tỉ lệ</span>
                            <input
                              type="range"
                              min={8}
                              max={45}
                              value={watermark.logoScale}
                              onChange={(e) => setWatermark((prev) => ({ ...prev, logoScale: Number(e.target.value) }))}
                              className="flex-1 accent-[var(--ios-accent)]"
                            />
                            <span className="font-mono">{watermark.logoScale}%</span>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-1">
                        {WATERMARK_ANCHORS.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            aria-pressed={watermark.anchor === a.id}
                            onClick={() => setWatermark((prev) => ({ ...prev, anchor: a.id }))}
                            className={`rounded-lg py-1 text-[10px] font-semibold ${
                              watermark.anchor === a.id ? "glass-btn-primary" : "glass-btn-secondary"
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-[var(--text-secondary)]">Độ mờ</span>
                        <input
                          type="range"
                          min={5}
                          max={100}
                          value={Math.round(watermark.opacity * 100)}
                          onChange={(e) => setWatermark((prev) => ({ ...prev, opacity: Number(e.target.value) / 100 }))}
                          className="flex-1 accent-[var(--ios-accent)]"
                        />
                        <span className="font-mono">{Math.round(watermark.opacity * 100)}%</span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-[var(--text-secondary)]">Góc xoay</span>
                        <input
                          type="range"
                          min={-60}
                          max={60}
                          value={watermark.rotation}
                          onChange={(e) => setWatermark((prev) => ({ ...prev, rotation: Number(e.target.value) }))}
                          className="flex-1 accent-[var(--ios-accent)]"
                        />
                        <span className="font-mono">{watermark.rotation}°</span>
                      </div>

                      {watermark.anchor === "tile" && (
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-[var(--text-secondary)]">Khoảng cách</span>
                          <input
                            type="range"
                            min={60}
                            max={320}
                            value={watermark.tileGap}
                            onChange={(e) => setWatermark((prev) => ({ ...prev, tileGap: Number(e.target.value) }))}
                            className="flex-1 accent-[var(--ios-accent)]"
                          />
                          <span className="font-mono">{watermark.tileGap}px</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Screenshot Polish Frame Card */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        disabled={!loaded}
                        checked={frameConfig.enabled}
                        onChange={(e) => setFrameConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                      />
                      Khung ảnh chụp màn hình
                    </label>
                    {frameConfig.enabled && (
                      <button
                        type="button"
                        onClick={applyFramePermanent}
                        className="text-[11px] font-semibold text-[var(--ios-accent)] hover:underline"
                      >
                        Áp dụng khung
                      </button>
                    )}
                  </div>

                  {frameConfig.enabled && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-4 gap-1.5">
                        {FRAME_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={frameConfig.preset === preset.id}
                            onClick={() => setFrameConfig((prev) => ({ ...prev, preset: preset.id }))}
                            className={`rounded-lg p-1 text-[10px] font-semibold text-white shadow-sm ${
                              frameConfig.preset === preset.id ? "ring-2 ring-[var(--ios-accent)]" : "opacity-85"
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]}, ${preset.colors[2]})`,
                            }}
                          >
                            <span className={preset.id === "paper" ? "text-slate-800" : ""}>{preset.label}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          aria-pressed={frameConfig.preset === "custom"}
                          onClick={() => setFrameConfig((prev) => ({ ...prev, preset: "custom" }))}
                          className={`rounded-lg py-1 text-[10px] font-semibold ${
                            frameConfig.preset === "custom" ? "glass-btn-primary" : "glass-btn-secondary"
                          }`}
                        >
                          Tự chọn
                        </button>
                      </div>

                      {frameConfig.preset === "custom" && (
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-[var(--text-secondary)]">Gradient:</span>
                          <input
                            type="color"
                            value={frameConfig.customColor1}
                            onChange={(e) => setFrameConfig((prev) => ({ ...prev, customColor1: e.target.value }))}
                            className="h-7 w-10 cursor-pointer rounded border border-[var(--glass-input-border)] bg-transparent"
                          />
                          <span>→</span>
                          <input
                            type="color"
                            value={frameConfig.customColor2}
                            onChange={(e) => setFrameConfig((prev) => ({ ...prev, customColor2: e.target.value }))}
                            className="h-7 w-10 cursor-pointer rounded border border-[var(--glass-input-border)] bg-transparent"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="w-16 text-[var(--text-secondary)]">Viền nền</span>
                        <input
                          type="range"
                          min={0}
                          max={120}
                          value={frameConfig.padding}
                          onChange={(e) => setFrameConfig((prev) => ({ ...prev, padding: Number(e.target.value) }))}
                          className="flex-1 accent-[var(--ios-accent)]"
                        />
                        <span className="w-10 text-right font-mono">{frameConfig.padding}px</span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="w-16 text-[var(--text-secondary)]">Bo góc</span>
                        <input
                          type="range"
                          min={0}
                          max={36}
                          value={frameConfig.borderRadius}
                          onChange={(e) => setFrameConfig((prev) => ({ ...prev, borderRadius: Number(e.target.value) }))}
                          className="flex-1 accent-[var(--ios-accent)]"
                        />
                        <span className="w-10 text-right font-mono">{frameConfig.borderRadius}px</span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="w-16 text-[var(--text-secondary)]">Đổ bóng</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={frameConfig.shadow}
                          onChange={(e) => setFrameConfig((prev) => ({ ...prev, shadow: Number(e.target.value) }))}
                          className="flex-1 accent-[var(--ios-accent)]"
                        />
                        <span className="w-10 text-right font-mono">{frameConfig.shadow}%</span>
                      </div>

                      <div className="space-y-2 border-t border-[var(--glass-hairline)] pt-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                          <input
                            type="checkbox"
                            checked={frameConfig.windowHeader}
                            onChange={(e) => setFrameConfig((prev) => ({ ...prev, windowHeader: e.target.checked }))}
                            className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                          />
                          Thanh tiêu đề cửa sổ macOS
                        </label>
                        {frameConfig.windowHeader && (
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={frameConfig.windowTitle}
                              onChange={(e) => setFrameConfig((prev) => ({ ...prev, windowTitle: e.target.value }))}
                              placeholder="Tiêu đề cửa sổ..."
                              className="flex-1 rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2.5 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setFrameConfig((prev) => ({ ...prev, darkChrome: !prev.darkChrome }))}
                              className="glass-btn-secondary rounded-xl px-2.5 py-1 text-[11px]"
                            >
                              {frameConfig.darkChrome ? "Tối" : "Sáng"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* EXPORT FORMAT & COMPRESSION FOOTER CARD */}
            <div className="space-y-2.5 border-t border-[var(--glass-hairline)] pt-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Định dạng xuất (sạch EXIF)
                </span>
                {loaded && estimatedBytes !== null && (
                  <span className="font-mono text-[11px] font-semibold text-[var(--ios-accent-text)]">
                    ~{formatBytes(estimatedBytes)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "image/png", label: "PNG" },
                    { id: "image/webp", label: "WebP" },
                    { id: "image/jpeg", label: "JPG" },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    aria-pressed={exportFormat === fmt.id}
                    onClick={() => handleFormatChange(fmt.id)}
                    className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                      exportFormat === fmt.id ? "glass-btn-primary" : "glass-btn-secondary"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              {exportFormat !== "image/png" && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor={`${idPrefix}-quality`} className="text-[var(--text-secondary)]">
                      Chất lượng nén
                    </label>
                    <span className="font-mono font-semibold">{Math.round(exportQuality * 100)}%</span>
                  </div>
                  <input
                    id={`${idPrefix}-quality`}
                    type="range"
                    min={50}
                    max={100}
                    value={Math.round(exportQuality * 100)}
                    onChange={(e) => setExportQuality(Number(e.target.value) / 100)}
                    className="w-full accent-[var(--ios-accent)]"
                  />
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
