import type { Dispatch, MouseEvent, RefObject, SetStateAction } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArchiveRestore,
  ArrowLeft,
  ArrowUpLeft,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  Database,
  Download,
  Edit,
  Eye,
  FilePlus,
  Folder,
  FolderUp,
  FolderPlus,
  History,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getFileIcon } from "../FileIcon";
import { previewKind } from "../helpers";
import { FilePreviewModal } from "../FilePreviewModal";
import type { ConfirmOptions, FileBookmark, UserRole } from "../types";

interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  mtime: string;
  [key: string]: unknown;
}
interface FileClipboard {
  operation: "copy" | "move";
  paths: string[];
}
export interface FileWorkspaceData {
  role?: UserRole;
  filteredFiles: FileItem[];
  currentPath: string;
  parentPath: string;
  viewingFile: string | null;
  fileContent: string | null;
  editorOriginal: string;
  isEditing: boolean;
  loading: boolean;
  extractingPaths: readonly string[];
  error: string | null;
  showCreateFolder: boolean;
  showCreateFile: boolean;
  newDirName: string;
  newFileName: string;
  searchQuery: string;
  bookmarks: FileBookmark[];
  pathInput: string;
  pathHistory: string[];
  historyIndex: number;
  selectedPaths: string[];
  clipboard: FileClipboard | null;
  recursiveSearch: boolean;
  searchTruncated: boolean;
  uploadProgress: Record<string, number>;
  previewTicket: string | null;
  mounts: Array<{ path: string; available: boolean; readable: boolean; latencyMs: number; error?: string }>;
  activeDeleteJob: { id: string; state: string; progress: number; message: string } | null;
}
export interface FileWorkspaceActions {
  uploadInputRef: RefObject<HTMLInputElement | null>;
  uploadFolderInputRef: RefObject<HTMLInputElement | null>;
  uploadFiles: (files: globalThis.File[]) => void;
  loadFiles: (
    path?: string,
    search?: string | null,
    history?: "push" | "none",
  ) => void | Promise<void>;
  openTrash: () => void;
  setShowCreateFolder: Dispatch<SetStateAction<boolean>>;
  setShowCreateFile: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  setNewDirName: Dispatch<SetStateAction<string>>;
  setNewFileName: Dispatch<SetStateAction<string>>;
  createNewDir: () => void;
  createNewFile: () => void;
  navigateHistory: (offset: number) => void;
  setPathInput: Dispatch<SetStateAction<string>>;
  toggleBookmark: (path: string) => void;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  setSearchResults: Dispatch<SetStateAction<FileItem[] | null>>;
  runRecursiveSearch: () => void;
  setRecursiveSearch: Dispatch<SetStateAction<boolean>>;
  setSelectedPaths: Dispatch<SetStateAction<string[]>>;
  setClipboard: Dispatch<SetStateAction<FileClipboard | null>>;
  trashPaths: (paths: string[]) => void;
  transferFiles: (operation: "copy" | "move", paths: string[]) => void;
  renameBookmark: (bookmark: FileBookmark) => void;
  setIsEditing: Dispatch<SetStateAction<boolean>>;
  saveEditedFile: () => void;
  openFile: (path: string, edit?: boolean) => Promise<void>;
  askConfirm: (options: ConfirmOptions) => Promise<boolean>;
  setViewingFile: Dispatch<SetStateAction<string | null>>;
  setFileContent: Dispatch<SetStateAction<string | null>>;
  openContextMenu: (event: MouseEvent, kind: "file", item: FileItem) => void;
  openTerminal: () => void;
  createArchive: () => void;
  createSymlink: () => void;
  openMetadata: (path: string) => void;
  extractArchive: (path: string) => Promise<void>;
  moveOrRename: (path: string) => void;
  deleteFileOrFolder: (path: string) => void;
  downloadFile: (path: string) => void;
  cancelDeleteJob: () => void;
  openInImageEditor?: (path: string) => void;
}
export interface FileWorkspaceProps {
  data: FileWorkspaceData;
  actions: FileWorkspaceActions;
}
export function FileWorkspace({ data, actions }: FileWorkspaceProps) {
  const {
    role,
    filteredFiles,
    currentPath,
    parentPath,
    viewingFile,
    fileContent,
    editorOriginal,
    isEditing: isEditingFile,
    loading: fileLoading,
    extractingPaths,
    error: fileError,
    showCreateFolder,
    showCreateFile,
    newDirName,
    newFileName,
    searchQuery: fileSearchQuery,
    bookmarks: fileBookmarks,
    pathInput,
    pathHistory,
    historyIndex,
    selectedPaths,
    clipboard: fileClipboard,
    recursiveSearch,
    searchTruncated,
    uploadProgress,
    previewTicket,
    activeDeleteJob,
    mounts,
  } = data;
  const currentUser = role ? { role } : null;
  const {
    uploadInputRef,
    uploadFolderInputRef,
    uploadFiles,
    loadFiles,
    openTrash,
    setShowCreateFolder,
    setShowCreateFile,
    setError: setFileError,
    setNewDirName,
    setNewFileName,
    createNewDir,
    createNewFile,
    navigateHistory,
    setPathInput,
    toggleBookmark: toggleFileBookmark,
    setSearchQuery: setFileSearchQuery,
    setSearchResults,
    runRecursiveSearch,
    setRecursiveSearch,
    setSelectedPaths,
    setClipboard: setFileClipboard,
    trashPaths,
    transferFiles,
    renameBookmark,
    setIsEditing: setIsEditingFile,
    saveEditedFile,
    openFile,
    askConfirm,
    setViewingFile,
    setFileContent,
    openContextMenu,
    openTerminal,
    createArchive,
    createSymlink,
    openMetadata,
    extractArchive,
    moveOrRename,
    deleteFileOrFolder,
    downloadFile,
    cancelDeleteJob,
  } = actions;
  return (
    <motion.div
      key="files-tab"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="workspace-screen w-full h-full p-3 sm:p-6 overflow-y-auto"
    >
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Header */}
        <div className="workspace-heading flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="app-kicker">Filesystem explorer</p>
            <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1">
              Quản Lý Tệp Tin
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-mono">
              Duyệt, xem, tạo, sửa và xóa tệp tin trên hệ thống VPS
            </p>
            {currentUser?.role === "viewer" && (
              <span className="glass-badge mt-2 inline-flex items-center rounded-full border-amber-500/28 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ios-warning)]">
                CHẾ ĐỘ CHỈ ĐỌC
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadFiles(parentPath)}
              disabled={!parentPath || currentPath === parentPath}
              className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 disabled:opacity-40 text-xs font-semibold cursor-pointer"
              title="Quay lại thư mục cha"
            >
              <ArrowUpLeft className="w-3.5 h-3.5" />
              <span>Thư mục cha</span>
            </button>
            <button
              type="button"
              onClick={() => loadFiles(currentPath)}
              className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${fileLoading ? "animate-spin" : ""}`}
              />
              <span>Tải lại</span>
            </button>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              disabled={currentUser?.role === "viewer"}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload tệp</span>
            </button>
            <button
              type="button"
              onClick={() => uploadFolderInputRef.current?.click()}
              disabled={currentUser?.role === "viewer"}
              className="glass-btn-success inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <FolderUp className="w-3.5 h-3.5" />
              <span>Upload thư mục</span>
            </button>
            <button
              type="button"
              onClick={openTrash}
              className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Thùng rác</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateFolder(true);
                setShowCreateFile(false);
              }}
              disabled={currentUser?.role === "viewer"}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Thư mục mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateFile(true);
                setShowCreateFolder(false);
              }}
              disabled={currentUser?.role === "viewer"}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5" />
              <span>Tệp tin mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewFileName("bang-tinh.csv");
                setShowCreateFile(true);
                setShowCreateFolder(false);
              }}
              disabled={currentUser?.role === "viewer"}
              className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Bảng tính mới</span>
            </button>
          </div>
        </div>

        {/* Error / Alert */}
        {fileError && (
          <div role="alert" className="glass-tier-2 flex items-start gap-2.5 p-3.5 rounded-2xl border-rose-500/25 bg-rose-500/10 text-[var(--ios-danger)] text-xs font-mono">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{fileError}</span>
            <button
              type="button"
              onClick={() => setFileError(null)}
              className="ml-auto text-[var(--ios-danger)] hover:opacity-80 font-bold"
            >
              X
            </button>
          </div>
        )}
        {mounts.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {mounts.map((mount) => (
              <div
                key={mount.path}
                className={`glass-tier-2 rounded-2xl p-3.5 text-xs ${
                  mount.available ? "border-emerald-500/25" : "border-rose-500/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                    {mount.path}
                  </span>
                  <span
                    className={`glass-badge rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      mount.available
                        ? "border-emerald-500/25 bg-emerald-500/12 text-[var(--ios-success)]"
                        : "border-rose-500/25 bg-rose-500/12 text-[var(--ios-danger)]"
                    }`}
                  >
                    {mount.available ? "Sẵn sàng" : "Mất kết nối"}
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {mount.latencyMs} ms
                  {mount.error ? ` · ${mount.error}` : " · health check chỉ đọc"}
                </p>
              </div>
            ))}
          </div>
        )}
        {activeDeleteJob && (
          <div className="glass-tier-2 space-y-2.5 rounded-2xl border-rose-500/25 bg-rose-500/10 p-4 font-mono">
            <div className="flex items-center gap-3 text-xs">
              <Trash2 className={`h-4 w-4 text-[var(--ios-danger)] ${["pending", "running"].includes(activeDeleteJob.state) ? "animate-pulse" : ""}`} />
              <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">{activeDeleteJob.message}</span>
              <span className="font-bold tabular-nums text-[var(--ios-danger)]">{activeDeleteJob.progress}%</span>
              {["pending", "running"].includes(activeDeleteJob.state) && (
                <button
                  type="button"
                  onClick={cancelDeleteJob}
                  className="glass-btn-danger rounded-lg px-2.5 py-1 text-[10px] font-semibold"
                >
                  Hủy
                </button>
              )}
            </div>
            <div
              role="progressbar"
              aria-label="Tiến độ xóa"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={activeDeleteJob.progress}
              className="h-2 overflow-hidden rounded-full border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)]"
            >
              <div
                className="h-full rounded-full bg-[var(--ios-danger)] transition-[width] duration-300"
                style={{ width: `${activeDeleteJob.progress}%` }}
              />
            </div>
          </div>
        )}
        {Object.keys(uploadProgress).length > 0 && (
          <div className="glass-tier-2 space-y-3 rounded-2xl border-emerald-500/25 bg-emerald-500/10 p-4 font-mono">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ios-success)]">
              <Upload className="h-4 w-4 animate-pulse" />
              Đang tải lên {Object.keys(uploadProgress).length} tệp
            </div>
            {Object.entries(uploadProgress).map(([name, progress]) => (
              <div key={name} className="space-y-1.5">
                <div className="flex gap-3 text-xs">
                  <span className="flex-1 truncate text-[var(--text-primary)]">
                    {name.split("-").slice(0, -2).join("-")}
                  </span>
                  <span className="min-w-10 text-right font-bold tabular-nums text-[var(--ios-success)]">
                    {progress}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Tiến độ tải lên ${name.split("-").slice(0, -2).join("-")}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="h-2 overflow-hidden rounded-full border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)]"
                >
                  <div
                    className="h-full rounded-full bg-[var(--ios-success)] transition-[width] duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Folder Inline Form */}
        {showCreateFolder && (
          <div className="glass-tier-2 p-4 rounded-2xl border-sky-500/25 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-[10px] uppercase font-bold text-[var(--text-muted)] mb-1.5 font-mono">
                Tên thư mục mới
              </label>
              <input
                type="text"
                value={newDirName}
                onChange={(e) => setNewDirName(e.target.value)}
                placeholder="Nhập tên thư mục..."
                className="glass-input w-full px-3.5 py-2 rounded-xl text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={createNewDir}
                className="glass-btn-primary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Tạo thư mục
              </button>
              <button
                type="button"
                onClick={() => setShowCreateFolder(false)}
                className="glass-btn-secondary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {/* Create File Inline Form */}
        {showCreateFile && (
          <div className="glass-tier-2 p-4 rounded-2xl border-violet-500/25 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-[10px] uppercase font-bold text-[var(--text-muted)] mb-1.5 font-mono">
                Tên tệp tin mới
              </label>
              <input
                type="text"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="Nhập tên tệp (ví dụ: script.sh, bang-tinh.csv)..."
                className="glass-input w-full px-3.5 py-2 rounded-xl text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={createNewFile}
                className="glass-btn-primary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Tạo và mở tệp
              </button>
              <button
                type="button"
                onClick={() => setShowCreateFile(false)}
                className="glass-btn-secondary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {/* Breadcrumb & Search Bar */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          {/* Breadcrumb Path Bar */}
          <div className="glass-tier-2 flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl text-xs font-mono text-[var(--text-secondary)] min-w-0">
            <button
              type="button"
              onClick={() => navigateHistory(-1)}
              disabled={historyIndex <= 0}
              className="glass-btn-ghost p-1.5 rounded-lg disabled:opacity-30"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigateHistory(1)}
              disabled={historyIndex >= pathHistory.length - 1}
              className="glass-btn-ghost p-1.5 rounded-lg disabled:opacity-30"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider shrink-0">
              Đường dẫn:
            </span>
            <input
              value={pathInput}
              onChange={(event) => setPathInput(event.target.value)}
              onKeyDown={(event) =>
                event.key === "Enter" && loadFiles(pathInput)
              }
              className="glass-input min-w-24 flex-1 rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => toggleFileBookmark(currentPath)}
              className={`shrink-0 p-1.5 rounded-lg transition-all cursor-pointer ${
                fileBookmarks.some((item) => item.path === currentPath)
                  ? "border border-amber-500/30 bg-amber-500/12 text-[var(--ios-warning)]"
                  : "glass-btn-ghost text-[var(--text-muted)] hover:text-[var(--ios-warning)]"
              }`}
              title="Ghim hoặc bỏ ghim đường dẫn"
            >
              {fileBookmarks.some((item) => item.path === currentPath) ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Search Input Bar */}
          <div className="relative w-full md:w-80 shrink-0">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
              <Search className="h-4 w-4 text-[var(--text-muted)]" />
            </span>
            <input
              type="text"
              value={fileSearchQuery}
              onChange={(e) => {
                setFileSearchQuery(e.target.value);
                if (!e.target.value) setSearchResults(null);
              }}
              onKeyDown={(event) =>
                event.key === "Enter" &&
                recursiveSearch &&
                runRecursiveSearch()
              }
              placeholder="Tìm kiếm tệp, thư mục..."
              className="glass-input w-full pl-10 pr-8 py-2.5 rounded-2xl text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {fileSearchQuery && (
              <button
                type="button"
                onClick={() => setFileSearchQuery("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-mono text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => loadFiles("/")}
            className="rounded-lg px-2 py-1 text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--ios-accent)] transition-colors"
          >
            /
          </button>
          {currentPath
            .replace(/\\/g, "/")
            .split("/")
            .filter(Boolean)
            .map((segment, index, segments) => {
              const prefix = currentPath.startsWith("/") ? "/" : "";
              const path = prefix + segments.slice(0, index + 1).join("/");
              return (
                <span
                  key={`${path}-${index}`}
                  className="flex items-center gap-1"
                >
                  <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
                  <button
                    type="button"
                    onClick={() => loadFiles(path)}
                    className="whitespace-nowrap rounded-lg px-1.5 py-1 text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--ios-accent)] transition-colors"
                  >
                    {segment}
                  </button>
                </span>
              );
            })}
        </div>

        <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={recursiveSearch}
            onChange={(e) => {
              setRecursiveSearch(e.target.checked);
              setSearchResults(null);
            }}
            className="accent-[var(--ios-accent)]"
          />{" "}
          Tìm đệ quy (Enter để tìm)
          {searchTruncated && (
            <span className="font-semibold text-[var(--ios-warning)]">
              Kết quả đã bị giới hạn
            </span>
          )}
        </label>

        {currentUser?.role !== "viewer" && selectedPaths.length > 0 && (
          <div className="glass-tier-3 flex flex-wrap items-center gap-2 rounded-2xl border-sky-500/25 px-3.5 py-2.5 text-xs">
            <span className="mr-auto font-semibold text-[var(--text-primary)]">
              Đã chọn {selectedPaths.length} mục
            </span>
            <button
              type="button"
              onClick={() =>
                setFileClipboard({
                  operation: "copy",
                  paths: selectedPaths,
                })
              }
              className="glass-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold"
            >
              Sao chép
            </button>
            <button
              type="button"
              onClick={() =>
                setFileClipboard({
                  operation: "move",
                  paths: selectedPaths,
                })
              }
              className="glass-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold"
            >
              Cắt
            </button>
            <button
              type="button"
              onClick={() => trashPaths(selectedPaths)}
              className="glass-btn-danger rounded-lg px-2.5 py-1 text-xs font-semibold"
            >
              Thùng rác
            </button>
          </div>
        )}
        {fileClipboard && (
          <button
            type="button"
            onClick={() =>
              transferFiles(fileClipboard.operation, fileClipboard.paths)
            }
            className="glass-btn-success text-xs font-semibold px-3.5 py-2 rounded-xl"
          >
            Dán {fileClipboard.paths.length} mục vào đây
          </button>
        )}

        {fileBookmarks.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[10px] uppercase tracking-widest text-[var(--text-muted)] font-mono shrink-0">
              Đã ghim:
            </span>
            {fileBookmarks.map((bookmark) => (
              <div
                key={bookmark.path}
                className="glass-tier-2 flex items-center shrink-0 rounded-full border-amber-500/25 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => loadFiles(bookmark.path)}
                  className="max-w-64 truncate px-3 py-1.5 text-[11px] font-mono font-medium text-[var(--ios-warning)] hover:bg-[var(--glass-nested-hover)] cursor-pointer transition-colors"
                  title={`Mở ${bookmark.path || "/"}`}
                >
                  {bookmark.label}
                </button>
                <button
                  type="button"
                  onClick={() => renameBookmark(bookmark)}
                  className="p-1.5 border-l border-[var(--glass-hairline)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <Edit className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleFileBookmark(bookmark.path)}
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--ios-danger)] hover:bg-rose-500/10 border-l border-[var(--glass-hairline)] cursor-pointer transition-colors"
                  title="Bỏ ghim"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Directory List remains visible while previews open in a modal. */}
        <div
          className="glass-tier-2 rounded-2xl overflow-hidden"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (currentUser?.role !== "viewer")
              uploadFiles(Array.from(event.dataTransfer.files));
          }}
        >
          <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[11px]">
            <span className="text-[var(--text-muted)] mr-auto">
              Kéo nhiều tệp từ máy tính vào đây hoặc dùng “Upload thư mục” để giữ nguyên cấu trúc
            </span>
            {currentUser && ["admin", "root"].includes(currentUser.role) && (
              <button
                type="button"
                onClick={openTerminal}
                className="glass-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              >
                Mở Terminal tại đây
              </button>
            )}
            {currentUser?.role !== "viewer" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedPaths.length === 1)
                      moveOrRename(selectedPaths[0]);
                  }}
                  disabled={selectedPaths.length !== 1}
                  className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[var(--ios-warning)] disabled:opacity-40 disabled:cursor-not-allowed"
                  title={
                    selectedPaths.length === 1
                      ? "Đổi tên mục đã chọn"
                      : "Chọn một tệp hoặc thư mục để đổi tên"
                  }
                >
                  <Pencil className="w-3 h-3" />
                  Đổi tên
                </button>
                <button
                  type="button"
                  onClick={createArchive}
                  className="glass-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  Tạo archive
                </button>
                <button
                  type="button"
                  onClick={createSymlink}
                  className="glass-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  Tạo symlink
                </button>
              </>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="glass-table w-full text-left border-collapse text-sm">
              <thead className="bg-[var(--glass-table-head-bg)] border-b border-[var(--glass-hairline)] text-[10px] text-[var(--text-muted)] font-mono uppercase tracking-widest">
                <tr>
                  <th className="py-3.5 pl-4 font-semibold">
                    <input
                      type="checkbox"
                      disabled={currentUser?.role === "viewer"}
                      checked={
                        filteredFiles.length > 0 &&
                        filteredFiles.every((item) =>
                          selectedPaths.includes(item.path),
                        )
                      }
                      onChange={(event) =>
                        setSelectedPaths(
                          event.target.checked
                            ? filteredFiles.map((item) => item.path)
                            : [],
                        )
                      }
                      className="accent-[var(--ios-accent)]"
                      aria-label="Chọn tất cả"
                    />
                  </th>
                  <th className="py-3.5 px-3 font-semibold">Tên</th>
                  <th className="py-3.5 px-5 font-semibold hidden sm:table-cell">
                    Kích thước
                  </th>
                  <th className="py-3.5 px-5 font-semibold hidden md:table-cell">
                    Lần cuối sửa
                  </th>
                  <th className="py-3.5 px-5 font-semibold text-right">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-hairline)] font-mono text-xs">
                {fileLoading && filteredFiles.length === 0 ? (
                  Array.from({ length: 7 }).map((_, index) => (
                    <tr
                      key={`file-skeleton-${index}`}
                      className="skeleton-row"
                    >
                      <td colSpan={5}>
                        <span />
                      </td>
                    </tr>
                  ))
                ) : filteredFiles.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-[var(--text-muted)] font-mono italic"
                    >
                      {fileSearchQuery
                        ? "Không tìm thấy tệp hoặc thư mục phù hợp."
                        : "Thư mục này trống hoặc không có quyền truy cập."}
                    </td>
                  </tr>
                ) : (
                  filteredFiles.map((file) => {
                    const fullItemPath = file.path;
                    const isExtracting = extractingPaths.includes(fullItemPath);
                    return (
                      <tr
                        key={fullItemPath}
                        onContextMenu={
                          currentUser?.role === "viewer"
                            ? undefined
                            : (event) => openContextMenu(event, "file", file)
                        }
                        className="hover:bg-[var(--glass-nested-hover)] transition-colors group"
                      >
                        {/* File / Folder Name Clickable */}
                        <td className="py-3.5 pl-4">
                          <input
                            type="checkbox"
                            disabled={currentUser?.role === "viewer"}
                            checked={selectedPaths.includes(fullItemPath)}
                            onChange={() =>
                              setSelectedPaths((items) =>
                                items.includes(fullItemPath)
                                  ? items.filter(
                                      (item) => item !== fullItemPath,
                                    )
                                  : [...items, fullItemPath],
                              )
                            }
                            className="accent-[var(--ios-accent)]"
                            aria-label={`Chọn ${file.name}`}
                          />
                        </td>
                        <td className="py-3.5 px-3">
                          {file.isDirectory ? (
                            <button
                              type="button"
                              onClick={() => loadFiles(fullItemPath)}
                              className="flex items-center gap-2 text-[var(--ios-accent)] hover:underline font-semibold cursor-pointer text-left"
                            >
                              <Folder className="w-4 h-4 shrink-0 text-[var(--ios-accent)]" />
                              <span className="truncate max-w-[140px] sm:max-w-xs md:max-w-md">
                                {file.name}/
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openFile(fullItemPath)}
                              className="flex items-center gap-2 text-[var(--text-primary)] hover:text-[var(--ios-accent)] cursor-pointer text-left transition-colors"
                            >
                              {getFileIcon(file.name)}
                              <div className="min-w-0">
                                <span className="block truncate max-w-[140px] sm:max-w-xs md:max-w-md">
                                  {file.name}
                                </span>
                                <span className="block sm:hidden text-[10px] text-[var(--text-muted)]">
                                  {file.size < 1024
                                    ? `${file.size} B`
                                    : file.size < 1024 * 1024
                                      ? `${(file.size / 1024).toFixed(1)} KB`
                                      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
                                </span>
                              </div>
                            </button>
                          )}
                        </td>

                        {/* Size */}
                        <td className="py-3.5 px-5 text-[var(--text-secondary)] hidden sm:table-cell tabular-nums">
                          {file.isDirectory ? (
                            <span className="text-[10px] text-[var(--text-muted)] uppercase">
                              Thư mục
                            </span>
                          ) : (
                            <span>
                              {file.size < 1024
                                ? `${file.size} B`
                                : file.size < 1024 * 1024
                                  ? `${(file.size / 1024).toFixed(1)} KB`
                                  : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
                            </span>
                          )}
                        </td>

                        {/* Mtime */}
                        <td className="py-3.5 px-5 text-[var(--text-muted)] hidden md:table-cell tabular-nums">
                          {new Date(file.mtime).toLocaleString()}
                        </td>

                        {/* Actions */}
                        <td className="py-2.5 px-2 sm:px-5 text-right">
                          <div className="flex items-center justify-end gap-1 sm:gap-1.5 [&>button]:inline-flex [&>button]:min-h-8 [&>button]:min-w-8 [&>button]:items-center [&>button]:justify-center [&>button]:cursor-pointer [&>button:disabled]:cursor-not-allowed [&>button:disabled]:opacity-50">
                            {file.isDirectory ? (
                              <button
                                type="button"
                                onClick={() => loadFiles(fullItemPath)}
                                className="glass-btn-ghost p-1.5 rounded-lg text-[var(--ios-accent)]"
                                title="Mở thư mục"
                                aria-label={`Mở thư mục ${file.name}`}
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => downloadFile(fullItemPath)}
                                  className="glass-btn-success p-1.5 rounded-lg"
                                  title="Tải xuống"
                                  aria-label={`Tải xuống ${file.name}`}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openFile(fullItemPath)}
                                  className="glass-btn-ghost p-1.5 rounded-lg text-violet-500"
                                  title="Xem tệp"
                                  aria-label={`Xem tệp ${file.name}`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {currentUser?.role !== "viewer" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (previewKind(file.name) === "image" && actions.openInImageEditor) {
                                        actions.openInImageEditor(fullItemPath);
                                      } else {
                                        void openFile(fullItemPath, true);
                                      }
                                    }}
                                    className="glass-btn-ghost p-1.5 rounded-lg text-[var(--ios-accent)]"
                                    title={previewKind(file.name) === "image" ? "Chỉnh sửa ảnh" : "Sửa tệp"}
                                    aria-label={`${previewKind(file.name) === "image" ? "Chỉnh sửa ảnh" : "Sửa tệp"} ${file.name}`}
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                            {currentUser?.role !== "viewer" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openMetadata(fullItemPath)}
                                  className="glass-btn-ghost p-1.5 rounded-lg text-[var(--text-secondary)]"
                                  title="Quyền"
                                  aria-label={`Quyền truy cập ${file.name}`}
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                </button>
                                {!file.isDirectory &&
                                  /\.(zip|tar|tgz|tar\.gz)$/i.test(
                                    file.name,
                                  ) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        extractArchive(fullItemPath)
                                      }
                                      disabled={isExtracting}
                                      aria-busy={isExtracting}
                                      aria-label={`${isExtracting ? "Đang giải nén" : "Giải nén"} ${file.name}`}
                                      className="glass-btn-secondary gap-1.5 p-1.5 rounded-lg text-[var(--ios-accent)]"
                                      title={
                                        isExtracting
                                          ? "Đang giải nén..."
                                          : "Giải nén"
                                      }
                                    >
                                      {isExtracting ? (
                                        <RefreshCw
                                          className="w-3.5 h-3.5 animate-spin"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <ArchiveRestore
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      )}
                                      {isExtracting && (
                                        <span className="hidden xl:inline">
                                          Đang giải nén...
                                        </span>
                                      )}
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => moveOrRename(fullItemPath)}
                                  className="glass-btn-ghost inline-flex items-center gap-1 p-1.5 rounded-lg text-[var(--ios-warning)]"
                                  title="Đổi tên"
                                  aria-label={`Đổi tên ${file.name}`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span className="hidden xl:inline">
                                    Đổi tên
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    deleteFileOrFolder(fullItemPath)
                                  }
                                  className="glass-btn-danger p-1.5 rounded-lg"
                                  title="Xóa"
                                  aria-label={`Xóa ${file.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        {viewingFile && <FilePreviewModal role={role} filePath={viewingFile} fileContent={fileContent} editorOriginal={editorOriginal} editing={isEditingFile} previewTicket={previewTicket} onContentChange={setFileContent} onEditingChange={setIsEditingFile} onSave={saveEditedFile} onReload={() => { void openFile(viewingFile); }} onEditImage={actions.openInImageEditor} onConfirm={askConfirm} onClose={() => { setViewingFile(null); setFileContent(null); }} />}
      </div>
    </motion.div>
  );
}
