"use client";

import { authenticatedFetch as fetch } from "@/lib/client/auth";

import { useEffect, useEffectEvent, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Download, Edit, Save, Wand2, X } from "lucide-react";
import { API_URL, previewKind } from "./helpers";
import { getFileIcon } from "./FileIcon";
import { CodeEditor } from "./CodeEditor";
import { SpreadsheetEditor } from "./SpreadsheetEditor";
import { PdfViewer } from "./PdfViewer";
import { OnlyOfficeEditor } from "./OnlyOfficeEditor";
import { VideoPlayer } from "./VideoPlayer";
import type { ConfirmOptions, UserRole } from "./types";

interface FilePreviewModalProps {
  role?: UserRole;
  filePath: string;
  fileContent: string | null;
  editorOriginal: string;
  editing: boolean;
  previewTicket: string | null;
  onContentChange: (value: string) => void;
  onEditingChange: (value: boolean) => void;
  onSave: () => void;
  onReload: () => void;
  onEditImage?: (filePath: string) => void;
  onClose: () => void;
  onConfirm: (options: ConfirmOptions) => Promise<boolean>;
}

function ImagePreview({ src, alt, fileName }: { src: string; alt: string; fileName: string }) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    void fetch(src, { credentials: "include", signal: controller.signal }).then(async (response) => {
      if (!response.ok) {
        const contentType = response.headers.get("content-type") || "";
        const message = contentType.includes("application/json") ? ((await response.json()) as { error?: string }).error : await response.text();
        throw new Error(message || `Không thể tải ảnh (HTTP ${response.status})`);
      }
      const blob = await response.blob();
      url = URL.createObjectURL(blob);
      setObjectUrl(url);
    }).catch((caught) => {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Không thể tải ảnh");
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);

  if (error) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center p-8 text-center">
        <div className="glass-nested max-w-md rounded-2xl border border-[color-mix(in_srgb,var(--ios-danger)_30%,transparent)] p-6">
          <AlertCircle className="mx-auto mb-3 h-7 w-7 text-[var(--ios-danger)]" />
          <p className="text-sm font-medium text-[var(--ios-danger)]">{error}</p>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            Nếu đây là AVIF, trình duyệt hoặc hệ điều hành hiện tại có thể chưa hỗ trợ giải mã định dạng này.
          </p>
        </div>
      </div>
    );
  }
  if (!objectUrl) return <div className="flex min-h-[55vh] items-center justify-center text-sm text-[var(--text-secondary)]">Đang tải ảnh...</div>;
  return (
    <div className="relative flex min-h-[55vh] items-center justify-center overflow-auto bg-[var(--glass-nested-bg)] bg-[linear-gradient(45deg,rgba(128,128,128,0.12)_25%,transparent_25%),linear-gradient(-45deg,rgba(128,128,128,0.12)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,rgba(128,128,128,0.12)_75%),linear-gradient(-45deg,transparent_75%,rgba(128,128,128,0.12)_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0px] p-4">
      {/* Object URLs are generated from authenticated filesystem responses. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={objectUrl} alt={alt} onError={() => setError(`Không thể giải mã ảnh ${fileName}`)} className="max-h-[78vh] max-w-full rounded-lg object-contain shadow-2xl" />
      <a
        href={objectUrl}
        download={fileName}
        className="glass-btn-secondary absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium"
      >
        <Download className="h-3.5 w-3.5" />
        Tải ảnh
      </a>
    </div>
  );
}

export function FilePreviewModal({ role, filePath, fileContent, editorOriginal, editing, previewTicket, onContentChange, onEditingChange, onSave, onReload, onEditImage, onClose, onConfirm }: FilePreviewModalProps) {
  const kind = previewKind(filePath);
  const editable = kind === "text" || kind === "spreadsheet";
  const dirty = editing && fileContent !== editorOriginal;
  const fileName = filePath.replace(/\\/g, "/").split("/").pop() || filePath;
  const mediaUrl = `${API_URL}/api/files/media?path=${encodeURIComponent(filePath)}&ticket=${encodeURIComponent(previewTicket || "")}`;
  const close = async () => {
    if (dirty && !(await onConfirm({ message: "Bỏ các thay đổi chưa lưu?", danger: true, confirmLabel: "Bỏ thay đổi" }))) return;
    onClose();
  };
  const closeEvent = useEffectEvent(() => { void close(); });

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !document.getElementById("confirm-title")) { event.preventDefault(); closeEvent(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-preview-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) void close();
      }}
    >
      <div className="glass-tier-3 app-modal flex h-[94vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl">
        <div className="glass-nested flex flex-wrap items-center gap-3 border-b border-[var(--glass-hairline)] px-3 py-3 sm:px-5">
          <span className="text-[var(--ios-accent)]">{getFileIcon(filePath)}</span>
          <div className="min-w-0 flex-1">
            <h3 id="file-preview-title" className="truncate text-sm font-semibold text-[var(--text-primary)]" title={filePath}>
              {fileName}
            </h3>
            <p className="truncate text-[10px] font-mono text-[var(--text-muted)]" title={filePath}>
              {filePath}
            </p>
          </div>
          <span className="glass-badge px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--ios-accent)]">
            {editable ? (editing ? (dirty ? "Chưa lưu" : "Đang sửa") : "Chỉ xem") : kind}
          </span>
          {editable && editing && (
            <>
              <button
                type="button"
                onClick={onSave}
                disabled={!dirty}
                className="glass-btn-success inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-35"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu
              </button>
              <button
                type="button"
                onClick={() => {
                  onEditingChange(false);
                  onReload();
                }}
                className="glass-btn-secondary rounded-xl px-3.5 py-2 text-xs"
              >
                Hủy
              </button>
            </>
          )}
          {editable && !editing && role !== "viewer" && (
            <button
              type="button"
              onClick={() => onEditingChange(true)}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Edit className="h-3.5 w-3.5" />
              Chỉnh sửa
            </button>
          )}
          {kind === "image" && onEditImage && (
            <button
              type="button"
              onClick={() => onEditImage(filePath)}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Chỉnh sửa ảnh
            </button>
          )}
          <button
            type="button"
            onClick={() => void close()}
            aria-label="Đóng xem trước"
            className="glass-btn-ghost ml-0 inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          {kind === "office" ? (
            <OnlyOfficeEditor filePath={filePath} />
          ) : kind === "spreadsheet" ? (
            <SpreadsheetEditor value={fileContent || ""} readOnly={!editing} onChange={onContentChange} />
          ) : kind === "video" ? (
            <VideoPlayer key={`${filePath}-${previewTicket}`} src={mediaUrl} fileName={fileName} />
          ) : kind === "audio" ? (
            <div className="glass-nested flex h-full min-h-64 items-center justify-center p-8">
              <audio key={filePath} src={mediaUrl} controls preload="metadata" className="w-full max-w-2xl">
                Trình duyệt không hỗ trợ âm thanh.
              </audio>
            </div>
          ) : kind === "image" ? (
            <ImagePreview src={mediaUrl} alt={`Xem trước ${fileName}`} fileName={fileName} />
          ) : kind === "pdf" ? (
            <PdfViewer
              key={`${filePath}-${previewTicket}`}
              fileName={fileName}
              src={`${API_URL}/api/files/media?path=${encodeURIComponent(filePath)}&ticket=${encodeURIComponent(previewTicket || "")}`}
            />
          ) : (
            <div className="h-full p-2 sm:p-4">
              <CodeEditor
                value={fileContent || ""}
                fileName={filePath}
                readOnly={!editing}
                dirty={fileContent !== editorOriginal}
                onChange={onContentChange}
                onSave={onSave}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
