"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FolderOutput,
  Layers,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  canvasToBlob,
  createCanvasFromBitmap,
  DEFAULT_WATERMARK,
  formatBytes,
  formatExtension,
  MAX_EDITOR_FILE_BYTES,
  renderWatermark,
  SUPPORTED_IMAGE_TYPES,
  uploadImageToFileManager,
  type ExportFormat,
  type WatermarkAnchor,
} from "@/lib/client/image-editor";
import { inspectImageMetadata } from "@/lib/client/image-exif";
import { createZipBlob, type ZipInputEntry } from "@/lib/client/zip-store";
import type { ToastKind } from "../types";

interface BatchItem {
  id: string;
  file: File;
  originalSize: number;
  hasExif: boolean;
  hasGps: boolean;
  status: "pending" | "processing" | "done" | "error";
  outputBlob?: Blob;
  outputName?: string;
  outputDims?: { width: number; height: number };
  error?: string;
}

export interface ImageBatchModalProps {
  open: boolean;
  canWriteServer: boolean;
  defaultDir: string;
  onClose: () => void;
  onFilesSaved?: (dirPath: string) => void;
  notify?: (kind: ToastKind, message: string, duration?: number) => number;
}

const MAX_BATCH_FILES = 50;

function makeBatchZipFilename(): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return `anh-hang-loat-${stamp}.zip`;
}

export function ImageBatchModal({
  open,
  canWriteServer,
  defaultDir,
  onClose,
  onFilesSaved,
  notify,
}: ImageBatchModalProps) {
  const idPrefix = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<BatchItem[]>([]);
  const [dragOver, setDragOver] = useState(false);

  // Pipeline config
  const [format, setFormat] = useState<ExportFormat>("image/webp");
  const [quality, setQuality] = useState(0.86);
  const [maxEdge, setMaxEdge] = useState<number>(0); // 0 = keep original
  const [suffix, setSuffix] = useState("");
  const [watermarkOn, setWatermarkOn] = useState(false);
  const [watermarkText, setWatermarkText] = useState(DEFAULT_WATERMARK.text);
  const [watermarkAnchor, setWatermarkAnchor] = useState<WatermarkAnchor>("bottom-right");
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.35);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [saveDir, setSaveDir] = useState(defaultDir);
  const [uploadingServer, setUploadingServer] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !processing && !uploadingServer) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, processing, uploadingServer]);

  if (!open || typeof document === "undefined") return null;

  const addFiles = async (fileList: FileList | File[]) => {
    setError("");
    const incoming = Array.from(fileList).filter((f) => {
      if (f.type && !SUPPORTED_IMAGE_TYPES.has(f.type)) return false;
      return f.size <= MAX_EDITOR_FILE_BYTES;
    });
    if (!incoming.length) {
      setError("Không có ảnh hợp lệ (hỗ trợ PNG, JPG, WebP, GIF, BMP, AVIF tối đa 16 MB/ảnh).");
      return;
    }

    const availableSlots = Math.max(0, MAX_BATCH_FILES - items.length);
    const accepted = incoming.slice(0, availableSlots);
    if (incoming.length > availableSlots) {
      setError(`Tối đa ${MAX_BATCH_FILES} ảnh mỗi đợt; đã nhận ${accepted.length} ảnh.`);
    }

    const prepared: BatchItem[] = await Promise.all(
      accepted.map(async (file) => {
        let hasExif = false;
        let hasGps = false;
        try {
          const buf = await file.slice(0, 128 * 1024).arrayBuffer();
          const report = inspectImageMetadata(buf);
          hasExif = report.hasMetadata;
          hasGps = report.hasGps;
        } catch {
          // ignore metadata read errors
        }
        return {
          id: `${file.name}-${file.size}-${crypto.randomUUID().slice(0, 8)}`,
          file,
          originalSize: file.size,
          hasExif,
          hasGps,
          status: "pending",
        };
      }),
    );

    setItems((prev) => [...prev, ...prepared]);
  };

  const buildOutputName = (originalName: string) => {
    const ext = formatExtension(format);
    const stem = originalName
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/\.[^.]+$/, "")
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
      .slice(0, 80) || "image";
    const cleanSuffix = suffix.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "");
    return `${stem}${cleanSuffix}.${ext}`;
  };

  const processAll = async () => {
    if (!items.length || processing) return;
    setProcessing(true);
    setError("");
    setProgress({ current: 0, total: items.length });

    const nextItems: BatchItem[] = [...items];
    for (let i = 0; i < nextItems.length; i++) {
      const current = nextItems[i];
      nextItems[i] = { ...current, status: "processing", error: undefined };
      setItems([...nextItems]);

      try {
        const bitmap = await createImageBitmap(current.file);
        try {
          let w = bitmap.width;
          let h = bitmap.height;
          if (maxEdge > 0 && Math.max(w, h) > maxEdge) {
            const scale = maxEdge / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = createCanvasFromBitmap(bitmap, w, h);
          const ctx = canvas.getContext("2d")!;
          if (watermarkOn && watermarkText.trim()) {
            renderWatermark(ctx, w, h, {
              ...DEFAULT_WATERMARK,
              enabled: true,
              mode: "text",
              text: watermarkText.trim(),
              anchor: watermarkAnchor,
              opacity: watermarkOpacity,
              fontSize: Math.max(16, Math.round(Math.min(w, h) * 0.045)),
              rotation: watermarkAnchor === "tile" ? -24 : 0,
            });
          }
          const blob = await canvasToBlob(canvas, format, quality);
          nextItems[i] = {
            ...current,
            status: "done",
            outputBlob: blob,
            outputName: buildOutputName(current.file.name),
            outputDims: { width: w, height: h },
          };
        } finally {
          bitmap.close();
        }
      } catch (caught) {
        nextItems[i] = {
          ...current,
          status: "error",
          error: caught instanceof Error ? caught.message : "Lỗi xử lý ảnh",
        };
      }

      setProgress({ current: i + 1, total: nextItems.length });
      setItems([...nextItems]);
    }

    setProcessing(false);
    const doneCount = nextItems.filter((it) => it.status === "done").length;
    notify?.("success", `Đã xử lý xong ${doneCount}/${nextItems.length} ảnh (đã xóa sạch EXIF/GPS).`);
  };

  const doneItems = items.filter((item) => item.status === "done" && item.outputBlob && item.outputName);
  const totalBefore = doneItems.reduce((sum, it) => sum + it.originalSize, 0);
  const totalAfter = doneItems.reduce((sum, it) => sum + (it.outputBlob?.size || 0), 0);
  const savedPct = totalBefore > 0 ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100) : 0;

  const downloadZip = async () => {
    if (!doneItems.length) return;
    try {
      const entries: ZipInputEntry[] = await Promise.all(
        doneItems.map(async (item) => ({
          name: item.outputName!,
          data: new Uint8Array(await item.outputBlob!.arrayBuffer()),
        })),
      );
      const zipBlob = createZipBlob(entries);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = makeBatchZipFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      notify?.("success", `Đã tải gói ZIP gồm ${doneItems.length} ảnh (${formatBytes(zipBlob.size)}).`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể tạo file ZIP.");
    }
  };

  const uploadAllToServer = async () => {
    if (!doneItems.length || uploadingServer) return;
    setUploadingServer(true);
    setError("");
    let uploaded = 0;
    const failed: string[] = [];
    for (const item of doneItems) {
      try {
        await uploadImageToFileManager(item.outputBlob!, saveDir.trim(), item.outputName!);
        uploaded++;
      } catch (caught) {
        failed.push(`${item.outputName}: ${caught instanceof Error ? caught.message : "Lỗi"}`);
      }
    }
    setUploadingServer(false);
    if (uploaded > 0) {
      onFilesSaved?.(saveDir.trim());
      notify?.("success", `Đã lưu ${uploaded}/${doneItems.length} ảnh về máy chủ.`);
    }
    if (failed.length) {
      setError(`Không lưu được ${failed.length} tệp (ví dụ trùng tên): ${failed.slice(0, 2).join(" | ")}`);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files?.length) void addFiles(event.dataTransfer.files);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${idPrefix}-title`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing && !uploadingServer) onClose();
      }}
    >
      <div className="glass-tier-3 app-modal flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl text-[var(--text-primary)]">
        {/* Header */}
        <div className="glass-nested flex items-center justify-between gap-3 border-b border-[var(--glass-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 id={`${idPrefix}-title`} className="text-sm font-bold">
                Xử lý ảnh hàng loạt (Nén • Resize • Watermark • Xóa EXIF)
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Chạy trực tiếp trên trình duyệt, tự động xóa sạch EXIF/GPS và xuất thành 1 file ZIP hoặc lưu về server.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={processing || uploadingServer}
            onClick={onClose}
            aria-label="Đóng xử lý hàng loạt"
            className="glass-btn-ghost inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12">
          {/* Left: Config */}
          <div className="space-y-3.5 lg:col-span-5">
            <div className="rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-3.5 space-y-3 text-xs">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">Định dạng xuất</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "image/webp", label: "WebP" },
                      { id: "image/jpeg", label: "JPG" },
                      { id: "image/png", label: "PNG" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={format === f.id}
                      onClick={() => setFormat(f.id)}
                      className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                        format === f.id ? "glass-btn-primary" : "glass-btn-secondary"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {format !== "image/png" && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor={`${idPrefix}-q`} className="text-[var(--text-secondary)]">Chất lượng nén</label>
                    <span className="font-mono font-semibold">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    id={`${idPrefix}-q`}
                    type="range"
                    min={50}
                    max={100}
                    value={Math.round(quality * 100)}
                    onChange={(e) => setQuality(Number(e.target.value) / 100)}
                    className="w-full accent-[var(--ios-accent)]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor={`${idPrefix}-maxedge`} className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Giới hạn cạnh lớn nhất (px, 0 = giữ nguyên)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 1920, 1280, 800].map((val) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={maxEdge === val}
                      onClick={() => setMaxEdge(val)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        maxEdge === val ? "glass-btn-primary" : "glass-btn-secondary"
                      }`}
                    >
                      {val === 0 ? "Giữ nguyên" : `${val}px`}
                    </button>
                  ))}
                </div>
                <input
                  id={`${idPrefix}-maxedge`}
                  type="number"
                  min={0}
                  max={8000}
                  value={maxEdge}
                  onChange={(e) => setMaxEdge(Math.max(0, Math.min(8000, Number(e.target.value) || 0)))}
                  className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor={`${idPrefix}-suffix`} className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Hậu tố tên tệp (tuỳ chọn)
                </label>
                <input
                  id={`${idPrefix}-suffix`}
                  type="text"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  placeholder="vd: -opt hoặc -web"
                  className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs"
                />
              </div>

              {/* Optional Watermark */}
              <div className="space-y-2 border-t border-[var(--glass-hairline)] pt-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={watermarkOn}
                    onChange={(e) => setWatermarkOn(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--ios-accent)]"
                  />
                  Đóng dấu Watermark chữ hàng loạt
                </label>
                {watermarkOn && (
                  <div className="space-y-2 pl-1">
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="Nội dung watermark..."
                      className="w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: "bottom-right", label: "Dưới phải" },
                          { id: "center", label: "Giữa" },
                          { id: "tile", label: "Lặp chéo" },
                        ] as const
                      ).map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          aria-pressed={watermarkAnchor === a.id}
                          onClick={() => setWatermarkAnchor(a.id)}
                          className={`rounded-lg py-1 text-[10px] font-semibold ${
                            watermarkAnchor === a.id ? "glass-btn-primary" : "glass-btn-secondary"
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[var(--text-muted)]">Độ mờ</span>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={Math.round(watermarkOpacity * 100)}
                        onChange={(e) => setWatermarkOpacity(Number(e.target.value) / 100)}
                        className="flex-1 accent-[var(--ios-accent)]"
                      />
                      <span className="font-mono text-[11px]">{Math.round(watermarkOpacity * 100)}%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[var(--ios-success-soft)] px-2.5 py-2 text-[11px] text-[var(--ios-success)]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Tự động xóa sạch toàn bộ EXIF & tọa độ GPS trên mọi ảnh xuất ra.
              </div>
            </div>
          </div>

          {/* Right: File Drop & List */}
          <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-dashed p-3.5 transition ${
                dragOver
                  ? "border-[var(--ios-accent)] bg-[var(--ios-accent-soft)]"
                  : "border-[var(--glass-hairline-strong)] bg-[var(--glass-nested-bg)]"
              }`}
            >
              <div className="text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  Kéo thả nhiều ảnh vào đây ({items.length}/{MAX_BATCH_FILES})
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">PNG, JPG, WebP, GIF, BMP, AVIF • Tối đa 16 MB/ảnh</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => inputRef.current?.click()}
                  className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Thêm ảnh
                </button>
                {items.length > 0 && (
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => setItems([])}
                    className="glass-btn-secondary rounded-xl px-2.5 py-1.5 text-xs"
                  >
                    Xóa hết
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl bg-[var(--ios-danger-soft)] px-3 py-2 text-xs text-[var(--ios-danger)]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Progress Bar */}
            {processing && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Đang xử lý...</span>
                  <span className="font-mono">
                    {progress.current}/{progress.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--glass-nested-bg)]">
                  <div
                    className="h-full bg-[var(--ios-accent)] transition-all"
                    style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            )}

            {/* File List */}
            <div className="min-h-[200px] flex-1 space-y-1.5 overflow-y-auto rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] p-2.5">
              {items.length === 0 ? (
                <div className="flex h-44 items-center justify-center text-xs text-[var(--text-muted)]">
                  Chưa chọn ảnh nào để xử lý hàng loạt.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--glass-hairline)] bg-[var(--glass-t2-bg)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium">{item.outputName || item.file.name}</span>
                        {item.hasGps && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--ios-danger-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ios-danger)]">
                            <MapPin className="h-2.5 w-2.5" /> GPS
                          </span>
                        )}
                        {!item.hasGps && item.hasExif && (
                          <span className="rounded-full bg-[var(--ios-warning-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ios-warning)]">
                            EXIF
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                        <span>{formatBytes(item.originalSize)}</span>
                        {item.status === "done" && item.outputBlob && (
                          <>
                            <span>→</span>
                            <span className="font-semibold text-[var(--ios-success)]">
                              {formatBytes(item.outputBlob.size)}
                            </span>
                            {item.outputDims && (
                              <span>
                                ({item.outputDims.width}×{item.outputDims.height})
                              </span>
                            )}
                          </>
                        )}
                        {item.error && <span className="text-[var(--ios-danger)]">{item.error}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.status === "processing" && <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--ios-accent)]" />}
                      {item.status === "done" && <CheckCircle2 className="h-4 w-4 text-[var(--ios-success)]" />}
                      {item.status === "error" && <AlertCircle className="h-4 w-4 text-[var(--ios-danger)]" />}
                      <button
                        type="button"
                        disabled={processing}
                        aria-label={`Gỡ ${item.file.name}`}
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--ios-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary + Server Save Dir */}
            {doneItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] px-3.5 py-2.5 text-xs">
                <div>
                  <span className="text-[var(--text-secondary)]">Tổng dung lượng: </span>
                  <strong className="font-mono">{formatBytes(totalBefore)}</strong>
                  <span className="mx-1.5">→</span>
                  <strong className="font-mono text-[var(--ios-success)]">{formatBytes(totalAfter)}</strong>
                  {savedPct > 0 && (
                    <span className="ml-2 rounded-full bg-[var(--ios-success-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ios-success)]">
                      Giảm {savedPct}%
                    </span>
                  )}
                </div>
                {canWriteServer && (
                  <div className="flex items-center gap-1.5">
                    <FolderOutput className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    <input
                      type="text"
                      value={saveDir}
                      onChange={(e) => setSaveDir(e.target.value)}
                      placeholder="Thư mục server..."
                      aria-label="Thư mục đích trên server"
                      className="w-40 rounded-lg border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-2 py-1 font-mono text-[11px]"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="glass-nested flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-hairline)] px-5 py-3">
          <button
            type="button"
            disabled={!items.length || processing}
            onClick={() => void processAll()}
            className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            {processing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Layers className="h-3.5 w-3.5" />}
            {processing ? `Đang xử lý (${progress.current}/${progress.total})...` : `Xử lý ${items.length} ảnh`}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {canWriteServer && (
              <button
                type="button"
                disabled={!doneItems.length || uploadingServer || processing}
                onClick={() => void uploadAllToServer()}
                className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <FolderOutput className="h-3.5 w-3.5 text-[var(--ios-accent)]" />
                {uploadingServer ? "Đang tải lên server..." : `Lưu ${doneItems.length} ảnh lên server`}
              </button>
            )}
            <button
              type="button"
              disabled={!doneItems.length || processing}
              onClick={() => void downloadZip()}
              className="glass-btn-success inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Tải về ZIP ({doneItems.length})
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
