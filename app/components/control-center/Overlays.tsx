import type { CSSProperties, RefObject } from "react";
import { AlertCircle, Check, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import type {
  ConfirmPrompt,
  ContextMenuState,
  PaletteAction,
  ToastItem,
} from "./types";

interface CommandPaletteProps {
  open: boolean;
  query: string;
  actions: PaletteAction[];
  inputRef: RefObject<HTMLInputElement | null>;
  onQueryChange: (value: string) => void;
  onClose: () => void;
}

export function CommandPalette({ open, query, actions, inputRef, onQueryChange, onClose }: CommandPaletteProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] bg-black/35 flex items-start justify-center p-3 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="command-palette glass-tier-3 app-modal w-full max-w-xl rounded-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-[var(--glass-hairline)] px-4">
          <Search className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && actions[0]) actions[0].run();
            }}
            placeholder="Tìm workspace hoặc thao tác..."
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            aria-label="Tìm lệnh"
          />
          <kbd className="glass-badge text-[var(--text-muted)]">Esc</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {actions.map((action) => (
            <button
              key={action.label}
              onClick={action.run}
              className="palette-action rounded-xl text-[var(--text-primary)] hover:bg-[var(--glass-nested-hover)]"
            >
              <span>{action.label}</span>
              <kbd className="glass-badge text-[var(--text-muted)]">{action.hint}</kbd>
            </button>
          ))}
          {!actions.length && <p className="p-8 text-center text-xs text-[var(--text-muted)]">Không tìm thấy thao tác.</p>}
        </div>
        <div className="border-t border-[var(--glass-hairline)] px-4 py-2.5 text-[10px] text-[var(--text-muted)] font-mono">
          Enter để mở · Alt+1..6 chuyển workspace
        </div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  prompt: ConfirmPrompt | null;
  text: string;
  onTextChange: (value: string) => void;
  onClose: (confirmed: boolean) => void;
}

export function ConfirmDialog({ prompt, text, onTextChange, onClose }: ConfirmDialogProps) {
  if (!prompt) return null;
  return (
    <div
      className="fixed inset-0 z-[130] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!prompt.requiredText || text === prompt.requiredText) onClose(true);
        }}
        className={`glass-tier-3 app-modal w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-5 ${
          prompt.danger ? "ring-1 ring-[var(--ios-danger)]/35" : ""
        }`}
      >
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-[var(--glass-hairline)] sm:hidden" aria-hidden="true" />
        <div className="flex items-start gap-3">
          <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${prompt.danger ? "text-[var(--ios-danger)]" : "text-[var(--ios-accent)]"}`} />
          <div>
            <h3 id="confirm-title" className="font-bold text-[var(--text-primary)]">
              {prompt.title || "Xác nhận thao tác"}
            </h3>
            <p id="confirm-message" className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              {prompt.message}
            </p>
          </div>
        </div>
        {prompt.requiredText && (
          <label className="block text-xs text-[var(--text-secondary)]">
            Nhập <code className="text-[var(--ios-danger)] font-semibold break-all">{prompt.requiredText}</code> để tiếp tục
            <input
              autoFocus
              value={text}
              onChange={(event) => onTextChange(event.target.value)}
              className="glass-input mt-2 w-full rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] font-mono"
              autoComplete="off"
            />
          </label>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus={!prompt.requiredText}
            onClick={() => onClose(false)}
            className="glass-btn-secondary px-4 py-2 text-xs rounded-xl"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={Boolean(prompt.requiredText && text !== prompt.requiredText)}
            className={`px-4 py-2 text-xs font-semibold rounded-xl disabled:opacity-35 ${
              prompt.danger ? "glass-btn-danger" : "glass-btn-primary"
            }`}
          >
            {prompt.confirmLabel || "Xác nhận"}
          </button>
        </div>
      </form>
    </div>
  );
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  role?: string;
  selectedSqlite: string;
  onClose: () => void;
  onOpenFile: (path: string) => void;
  onLoadFiles: (path: string) => void;
  onDownloadFile: (path: string) => void;
  onMoveFile: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onOpenSqlite: (path: string) => void;
  onOpenSqliteOperations: (path: string) => void;
  onDeleteSqlite: (path: string) => void;
  onBrowseObject: (database: string, name: string) => void;
  onCopySchema: (value: string) => Promise<void>;
  onDropTable: (name: string) => void;
}

export function ContextMenu({
  menu,
  role,
  selectedSqlite,
  onClose,
  onOpenFile,
  onLoadFiles,
  onDownloadFile,
  onMoveFile,
  onDeleteFile,
  onOpenSqlite,
  onOpenSqliteOperations,
  onDeleteSqlite,
  onBrowseObject,
  onCopySchema,
  onDropTable,
}: ContextMenuProps) {
  if (!menu) return null;
  const run = (action: () => void) => {
    action();
    onClose();
  };
  return (
    <div
      className="context-menu glass-tier-3 rounded-2xl p-1.5"
      role="menu"
      style={{ left: menu.x, top: menu.y }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <p className="context-menu-title text-[var(--text-muted)] border-b border-[var(--glass-hairline)]">{menu.item.name}</p>
      {menu.kind === "file" && (
        <>
          <button role="menuitem" onClick={() => run(() => (menu.item.isDirectory ? onLoadFiles(menu.item.path) : onOpenFile(menu.item.path)))}>
            {menu.item.isDirectory ? "Mở thư mục" : "Xem tệp"}
          </button>
          {!menu.item.isDirectory && (
            <button role="menuitem" onClick={() => run(() => onDownloadFile(menu.item.path))}>
              Tải xuống
            </button>
          )}
          {role !== "viewer" && (
            <button role="menuitem" onClick={() => run(() => onMoveFile(menu.item.path))}>
              Đổi tên
            </button>
          )}
          {role !== "viewer" && (
            <button role="menuitem" className="danger" onClick={() => run(() => onDeleteFile(menu.item.path))}>
              Xóa
            </button>
          )}
        </>
      )}
      {menu.kind === "database" && (
        <>
          <button role="menuitem" onClick={() => run(() => onOpenSqlite(menu.item.path))}>
            Mở database
          </button>
          <button role="menuitem" onClick={() => run(() => onOpenSqliteOperations(menu.item.path))}>
            Backup và vận hành
          </button>
          {role === "root" && !menu.item.protected && (
            <button role="menuitem" className="danger" onClick={() => run(() => onDeleteSqlite(menu.item.path))}>
              Xóa database
            </button>
          )}
        </>
      )}
      {menu.kind === "object" && (
        <>
          {["table", "view"].includes(menu.item.type) && (
            <button role="menuitem" onClick={() => run(() => onBrowseObject(selectedSqlite, menu.item.name))}>
              Duyệt dữ liệu
            </button>
          )}
          <button
            role="menuitem"
            onClick={async () => {
              await onCopySchema(menu.item.sql || menu.item.name);
              onClose();
            }}
          >
            Sao chép schema
          </button>
          {menu.item.type === "table" && role === "root" && (
            <button role="menuitem" className="danger" onClick={() => run(() => onDropTable(menu.item.name))}>
              Xóa bảng...
            </button>
          )}
        </>
      )}
    </div>
  );
}

interface ToastRegionProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}
export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  return (
    <div className="toast-region" aria-live="polite" aria-label="Thông báo">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.kind} glass-tier-3 rounded-2xl`}
          role={toast.kind === "error" ? "alert" : "status"}
          style={{ "--toast-duration": `${toast.duration}ms` } as CSSProperties}
        >
          <span className="toast-icon">
            {toast.kind === "success" ? <Check /> : toast.kind === "loading" ? <RefreshCw className="animate-spin" /> : <AlertCircle />}
          </span>
          <span className="toast-message text-[var(--text-primary)]">{toast.message}</span>
          {toast.kind !== "loading" && (
            <button
              onClick={() => onDismiss(toast.id)}
              aria-label="Đóng thông báo"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg p-1 transition"
            >
              <X />
            </button>
          )}
          {toast.duration > 0 && <span className="toast-progress" />}
        </div>
      ))}
    </div>
  );
}

interface StepUpDialogProps {
  open: boolean;
  password: string;
  code: string;
  error: string | null;
  onPasswordChange: (value: string) => void;
  onCodeChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}
export function StepUpDialog({ open, password, code, error, onPasswordChange, onCodeChange, onCancel, onSubmit }: StepUpDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="glass-tier-3 app-modal w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-4 ring-1 ring-[var(--ios-danger)]/30">
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-[var(--glass-hairline)] sm:hidden" aria-hidden="true" />
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-[var(--ios-danger)] shrink-0" />
          <div>
            <h3 className="font-bold text-[var(--text-primary)]">Xác nhận thao tác nguy hiểm</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Quyền xác nhận có hiệu lực 5 phút cho session hiện tại.</p>
          </div>
        </div>
        <input
          type="password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          placeholder="Mật khẩu hiện tại"
          autoFocus
          className="glass-input w-full rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        <input
          value={code}
          onChange={(event) => onCodeChange(event.target.value)}
          placeholder="Mã 2FA hoặc recovery code (nếu đã bật)"
          autoComplete="one-time-code"
          className="glass-input w-full rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        {error && <p className="text-xs text-[var(--ios-danger)]">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="glass-btn-secondary px-4 py-2 text-xs rounded-xl">
            Hủy
          </button>
          <button
            onClick={onSubmit}
            disabled={!password}
            className="glass-btn-danger px-4 py-2 text-xs font-semibold rounded-xl disabled:opacity-40"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}
