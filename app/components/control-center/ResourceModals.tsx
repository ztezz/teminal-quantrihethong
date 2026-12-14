import { ArrowLeft, ChevronRight, Database, Folder, Save, Table2, X } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import type { FileMetadata, LostFoundItem, SqliteBrowserItem, SqliteColumn, SqliteRecordModal, TrashItem, TrashUsage, UserRole } from "./types";

interface ResourceModalsProps {
  metadata: { value: FileMetadata | null; onChange: (value: FileMetadata) => void; onClose: () => void; onSave: () => void };
  trash: { open: boolean; items: TrashItem[]; usage: TrashUsage | null; lostFound: LostFoundItem[]; role?: UserRole; selectedIds: string[]; onToggle: (id: string) => void; onClose: () => void; onRestore: () => void; onDelete: () => void; onEmpty: () => void; onLostFoundDownload: (id: string) => void; onLostFoundRestore: (item: LostFoundItem) => void; onLostFoundDelete: (id: string) => void };
  serviceLogs: { value: { unit: string; logs: string } | null; onClose: () => void };
  record: { modal: SqliteRecordModal; table: string; values: Record<string, unknown>; columns: SqliteColumn[]; loading: boolean; onValuesChange: Dispatch<SetStateAction<Record<string, unknown>>>; onClose: () => void; onSave: () => void };
  browser: { open: boolean; path: string; parent: string | null; root: string; items: SqliteBrowserItem[]; onPathChange: (path: string) => void; onBrowse: (path: string) => void; onSelect: (path: string) => void; onClose: () => void };
}

export function ResourceModals({ metadata, trash, serviceLogs, record, browser }: ResourceModalsProps) {
  return (
    <>
      {metadata.value && <MetadataModal metadata={metadata.value} onChange={metadata.onChange} onClose={metadata.onClose} onSave={metadata.onSave} />}
      {trash.open && <TrashModal {...trash} />}
      {serviceLogs.value && <ServiceLogsModal value={serviceLogs.value} onClose={serviceLogs.onClose} />}
      {record.modal && <RecordModal {...record} modal={record.modal} />}
      {browser.open && <BrowserModal {...browser} />}
    </>
  );
}

function MetadataModal({ metadata, onChange, onClose, onSave }: { metadata: FileMetadata; onChange: (value: FileMetadata) => void; onClose: () => void; onSave: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="glass-tier-3 app-modal w-full max-w-md rounded-2xl p-5 space-y-4">
        <div className="flex items-center">
          <h4 className="font-bold text-[var(--text-primary)]">Quyền và sở hữu</h4>
          <button onClick={onClose} aria-label="Đóng" className="glass-btn-ghost ml-auto p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs font-mono text-[var(--text-secondary)] truncate">{metadata.path}</p>
        <label className="block text-xs font-medium text-[var(--text-secondary)]">
          Mode
          <input
            value={metadata.mode}
            onChange={(event) => onChange({ ...metadata, mode: event.target.value })}
            className="glass-input mt-1.5 w-full rounded-xl p-2.5 font-mono text-sm text-[var(--text-primary)]"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            UID
            <input
              type="number"
              value={metadata.uid}
              onChange={(event) => onChange({ ...metadata, uid: Number(event.target.value) })}
              className="glass-input mt-1.5 w-full rounded-xl p-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            GID
            <input
              type="number"
              value={metadata.gid}
              onChange={(event) => onChange({ ...metadata, gid: Number(event.target.value) })}
              className="glass-input mt-1.5 w-full rounded-xl p-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
        </div>
        <button onClick={onSave} className="glass-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
          Lưu quyền
        </button>
      </div>
    </div>
  );
}

function TrashModal({
  items,
  usage,
  lostFound,
  role,
  selectedIds,
  onToggle,
  onClose,
  onRestore,
  onDelete,
  onEmpty,
  onLostFoundDownload,
  onLostFoundRestore,
  onLostFoundDelete,
}: ResourceModalsProps["trash"]) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="glass-tier-3 app-modal w-full max-w-3xl max-h-[85vh] overflow-auto rounded-2xl p-5 space-y-4">
        <div className="flex items-center">
          <div>
            <h4 className="font-bold text-[var(--text-primary)]">Thùng rác</h4>
            {usage && (
              <p className="mt-1 text-[10px] font-mono text-[var(--text-muted)]">
                {(usage.bytes / 1024 / 1024 / 1024).toFixed(2)} / {(usage.maxBytes / 1024 / 1024 / 1024).toFixed(0)} GB · {usage.entries.toLocaleString("vi-VN")} mục · giữ {usage.retentionDays} ngày
              </p>
            )}
          </div>
          <button onClick={onClose} aria-label="Đóng" className="glass-btn-ghost ml-auto p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">Thùng rác trống.</p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <label
                key={item.id}
                className="glass-nested flex gap-3 p-3 border border-[var(--glass-hairline)] hover:bg-[var(--glass-nested-hover)] rounded-xl text-xs transition"
              >
                <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => onToggle(item.id)} />
                <span className="flex-1 min-w-0">
                  <span className="block font-medium text-[var(--text-primary)] truncate">{item.name || item.originalPath.split("/").pop()}</span>
                  <span className="text-[var(--text-muted)] font-mono break-all">{item.originalPath}</span>
                </span>
                <span className="text-[var(--text-muted)] shrink-0">{item.deletedAt ? new Date(item.deletedAt).toLocaleString() : ""}</span>
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button disabled={!selectedIds.length} onClick={onRestore} className="glass-btn-success px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-35">
            Khôi phục
          </button>
          <button disabled={!selectedIds.length} onClick={onDelete} className="glass-btn-danger px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-35">
            Xóa vĩnh viễn
          </button>
          <button onClick={onEmpty} className="glass-btn-danger ml-auto px-3.5 py-2 rounded-xl text-xs font-semibold">
            Dọn sạch
          </button>
        </div>
        {["admin", "root"].includes(String(role)) && (
          <div className="border-t border-[var(--glass-hairline)] pt-4">
            <h5 className="text-xs font-bold text-[var(--ios-warning)]">Lost + Found ({lostFound.length})</h5>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">Dữ liệu mồ côi được giữ an toàn và không bị dọn tự động.</p>
            <div className="mt-3 space-y-2">
              {lostFound.map((item) => (
                <div
                  key={item.id}
                  className="glass-nested flex items-center gap-3 rounded-xl border border-[color-mix(in_srgb,var(--ios-warning)_25%,transparent)] p-3 text-xs"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[var(--text-primary)]">{item.name}</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {item.entries} mục · {(item.bytes / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </span>
                  {item.entries === 1 && (
                    <button onClick={() => onLostFoundDownload(item.id)} className="text-[var(--ios-accent)] font-medium hover:underline">
                      Tải
                    </button>
                  )}
                  <button onClick={() => onLostFoundRestore(item)} className="text-[var(--ios-success)] font-medium hover:underline">
                    Khôi phục
                  </button>
                  <button onClick={() => onLostFoundDelete(item.id)} className="text-[var(--ios-danger)] font-medium hover:underline">
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ServiceLogsModal({ value, onClose }: { value: { unit: string; logs: string }; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="glass-tier-3 app-modal w-full max-w-5xl max-h-[85vh] flex flex-col rounded-2xl p-5 gap-4">
        <div className="flex items-center">
          <div>
            <h4 className="font-bold text-[var(--text-primary)]">Journal: {value.unit}</h4>
            <p className="text-[10px] text-[var(--text-muted)]">200 dòng gần nhất</p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="glass-btn-ghost ml-auto p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <pre className="glass-nested flex-1 overflow-auto whitespace-pre-wrap break-words border border-[var(--glass-hairline)] rounded-xl p-4 text-[11px] leading-relaxed text-[var(--text-primary)] font-mono">
          {value.logs || "Không có log."}
        </pre>
      </div>
    </div>
  );
}

function RecordModal({ modal, table, values, columns, loading, onValuesChange, onClose, onSave }: ResourceModalsProps["record"] & { modal: NonNullable<SqliteRecordModal> }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="glass-tier-3 app-modal w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 p-5 border-b border-[var(--glass-hairline)] shrink-0">
          <Table2 className="w-5 h-5 text-[var(--ios-success)] shrink-0" />
          <div>
            <h4 className="font-bold text-[var(--text-primary)]">{modal.mode === "add" ? "Thêm bản ghi" : "Chỉnh sửa bản ghi"}</h4>
            <p className="mt-1 text-[10px] text-[var(--text-secondary)] font-mono">
              {table} · nhập chính xác <span className="text-[var(--ios-success)] font-semibold">NULL</span> để lưu giá trị null
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="glass-btn-ghost ml-auto p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto grid sm:grid-cols-2 gap-3 p-5">
          {Object.entries(values).map(([column, value]) => (
            <label key={column} className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <span className="flex items-center gap-2">
                {column}
                {columns.find((item) => item.name === column)?.primaryKey && (
                  <span className="glass-badge px-1.5 py-0.5 text-[8px] text-[var(--ios-warning)]">PK</span>
                )}
              </span>
              <textarea
                value={value === null ? "NULL" : typeof value === "object" ? JSON.stringify(value) : String(value)}
                onChange={(event) => onValuesChange((current) => ({ ...current, [column]: event.target.value }))}
                rows={2}
                className="glass-input mt-1.5 w-full resize-y rounded-xl p-2.5 text-xs font-mono normal-case tracking-normal text-[var(--text-primary)] outline-none"
              />
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-[var(--glass-hairline)] shrink-0">
          <button onClick={onClose} className="glass-btn-secondary px-4 py-2 text-xs rounded-xl">
            Hủy
          </button>
          <button onClick={onSave} disabled={loading} className="glass-btn-success flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl disabled:opacity-40">
            <Save className="w-3.5 h-3.5" />
            {modal.mode === "add" ? "Thêm bản ghi" : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BrowserModal({ path, parent, root, items, onPathChange, onBrowse, onSelect, onClose }: ResourceModalsProps["browser"]) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-4">
      <div className="glass-tier-3 app-modal w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden">
        <div className="flex items-start gap-3 p-5 border-b border-[var(--glass-hairline)]">
          <Folder className="w-5 h-5 text-[var(--ios-success)] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-[var(--text-primary)]">Mở SQLite có sẵn</h4>
            <p className="mt-1 text-[10px] text-[var(--text-secondary)] font-mono">
              Duyệt filesystem từ {root || "root"} · chỉ hiện file SQLite hợp lệ
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="glass-btn-ghost ml-auto p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onBrowse(path);
          }}
          className="flex gap-2 p-3 border-b border-[var(--glass-hairline)]"
        >
          <button
            type="button"
            disabled={!parent}
            onClick={() => parent && onBrowse(parent)}
            title="Thư mục cha"
            className="glass-btn-secondary p-2.5 rounded-xl disabled:opacity-30"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            value={path}
            onChange={(event) => onPathChange(event.target.value)}
            placeholder="/var/lib/app"
            className="glass-input min-w-0 flex-1 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
          />
          <button type="submit" className="glass-btn-secondary px-4 py-2 rounded-xl text-xs font-medium">
            Đi tới
          </button>
        </form>
        <div className="flex-1 min-h-64 overflow-y-auto divide-y divide-[var(--glass-hairline)]">
          {items.map((item) => (
            <button
              key={item.path}
              onClick={() => (item.type === "directory" ? onBrowse(item.path) : onSelect(item.path))}
              className="w-full flex items-center gap-3 p-3 sm:px-5 text-left hover:bg-[var(--glass-nested-hover)] transition"
            >
              <span
                className={`p-2 rounded-xl ${
                  item.type === "directory"
                    ? "bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]"
                    : "bg-[color-mix(in_srgb,var(--ios-success)_14%,transparent)] text-[var(--ios-success)]"
                }`}
              >
                {item.type === "directory" ? <Folder className="w-4 h-4" /> : <Database className="w-4 h-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-[var(--text-primary)] truncate">{item.name}</span>
                <span className="block mt-0.5 text-[10px] text-[var(--text-muted)] font-mono truncate">{item.path}</span>
              </span>
              {item.type === "database" ? (
                <span className="text-[10px] font-mono text-[var(--text-muted)]">{((item.size || 0) / 1024).toFixed(1)} KB</span>
              ) : (
                <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
              )}
            </button>
          ))}
          {items.length === 0 && (
            <div className="p-12 text-center text-xs text-[var(--text-muted)]">Thư mục trống hoặc không có file SQLite hợp lệ.</div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 p-3 border-t border-[var(--glass-hairline)] text-[10px] text-[var(--text-muted)] font-mono">
          <span className="truncate">Root: {root}</span>
          <button onClick={onClose} className="glass-btn-secondary px-3.5 py-1.5 text-xs rounded-xl">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
