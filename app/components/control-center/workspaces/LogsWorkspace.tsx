import { motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import type { LogEntry } from "../types";

interface LogIntegrity {
  valid: boolean;
  checked: number;
  brokenAt?: number;
}

interface LogsWorkspaceProps {
  logs: LogEntry[];
  total: number;
  offset: number;
  query: string;
  category: string;
  level: string;
  result: string;
  integrity: LogIntegrity | null;
  loading: boolean;
  error: string | null;
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onResultChange: (value: string) => void;
  onLoad: (offset: number) => void;
  onCheckIntegrity: () => void;
  onExport: (format: "json" | "csv") => void;
}

export function LogsWorkspace({
  logs,
  total,
  offset,
  query,
  category,
  level,
  result,
  integrity,
  loading,
  error,
  onQueryChange,
  onCategoryChange,
  onLevelChange,
  onResultChange,
  onLoad,
  onCheckIntegrity,
  onExport,
}: LogsWorkspaceProps) {
  return (
    <motion.div
      key="logs-tab"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="workspace-screen w-full h-full p-4 sm:p-8 overflow-y-auto"
    >
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="workspace-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="app-kicker">Audit telemetry</p>
            <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1">
              Nhật Ký Kiểm Toán
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-mono">
              {total} sự kiện xác thực, terminal và filesystem
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCheckIntegrity}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                integrity?.valid === false
                  ? "glass-btn-danger"
                  : integrity?.valid
                    ? "glass-btn-success"
                    : "glass-btn-secondary"
              }`}
            >
              {integrity
                ? integrity.valid
                  ? `Chuỗi hợp lệ (${integrity.checked})`
                  : `Chuỗi lỗi tại #${integrity.brokenAt}`
                : "Kiểm tra toàn vẹn"}
            </button>
            <button
              type="button"
              onClick={() => onExport("json")}
              className="glass-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              JSON
            </button>
            <button
              type="button"
              onClick={() => onExport("csv")}
              className="glass-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              CSV
            </button>
            <button
              type="button"
              onClick={() => onLoad(offset)}
              disabled={loading}
              className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Tải lại
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="glass-tier-2 rounded-2xl border-rose-500/25 bg-rose-500/10 p-3.5 text-xs font-medium text-[var(--ios-danger)]">
            {error}
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onLoad(0);
          }}
          className="glass-tier-2 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
        >
          <input
            aria-label="Tìm kiếm nhật ký"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm sự kiện, IP, lệnh..."
            className="glass-input lg:col-span-2 rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <select
            aria-label="Nhóm nhật ký"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="">Mọi nhóm</option>
            <option value="auth">Xác thực</option>
            <option value="security">Bảo mật</option>
            <option value="terminal">Terminal</option>
            <option value="file">Tệp tin</option>
            <option value="legacy">Cũ</option>
          </select>
          <select
            aria-label="Mức nhật ký"
            value={level}
            onChange={(event) => onLevelChange(event.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="">Mọi mức</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <div className="flex gap-2">
            <select
              aria-label="Kết quả nhật ký"
              value={result}
              onChange={(event) => onResultChange(event.target.value)}
              className="glass-input min-w-0 flex-1 rounded-xl px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="">Mọi kết quả</option>
              <option value="success">Thành công</option>
              <option value="failure">Thất bại</option>
            </select>
            <button type="submit" className="glass-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
              Lọc
            </button>
          </div>
        </form>

        <div className="glass-tier-2 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="glass-table w-full text-left border-collapse text-sm">
              <thead className="bg-[var(--glass-table-head-bg)] border-b border-[var(--glass-hairline)] text-[10px] text-[var(--text-muted)] font-mono uppercase tracking-widest">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Mức / Nhóm</th>
                  <th className="py-3.5 px-4 font-semibold">Mô tả sự kiện</th>
                  <th className="py-3.5 px-5 font-semibold hidden sm:table-cell">Địa chỉ IP</th>
                  <th className="py-3.5 px-5 font-semibold hidden md:table-cell">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-hairline)] font-mono text-xs">
                {logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-12 text-center text-[var(--text-muted)] font-mono italic"
                    >
                      Không có sự kiện phù hợp.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-[var(--glass-nested-hover)] transition-colors align-top"
                    >
                      <td className="py-3.5 px-4">
                        <span
                          className={`glass-badge block w-fit rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            log.level === "critical"
                              ? "border-rose-500/25 bg-rose-500/12 text-[var(--ios-danger)]"
                              : log.level === "warning"
                                ? "border-amber-500/28 bg-amber-500/12 text-[var(--ios-warning)]"
                                : "border-sky-500/25 bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]"
                          }`}
                        >
                          {log.level}
                        </span>
                        <span className="block mt-1.5 text-[10px] text-[var(--text-muted)]">
                          {log.category}/{log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)]">
                        <div className="font-medium">{log.event}</div>
                        <div className="mt-1 text-[10px] text-[var(--text-muted)] md:hidden">
                          <span className="text-[var(--ios-accent)] font-semibold sm:hidden">{log.ip} · </span>
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        {log.metadata && (
                          <code className="glass-nested mt-1.5 block max-w-xl rounded-lg px-2.5 py-1.5 whitespace-pre-wrap break-all font-mono text-[10px] text-[var(--text-secondary)]">
                            {JSON.stringify(log.metadata)}
                          </code>
                        )}
                        <span
                          className={`mt-1.5 inline-block text-[10px] font-semibold uppercase ${
                            log.result === "failure"
                              ? "text-[var(--ios-danger)]"
                              : "text-[var(--ios-success)]"
                          }`}
                        >
                          {log.result}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-[var(--ios-accent)] font-semibold hidden sm:table-cell tabular-nums">
                        {log.ip}
                      </td>
                      <td className="py-3.5 px-5 text-[var(--text-muted)] hidden md:table-cell tabular-nums">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="tabular-nums font-mono">
            {total
              ? `${offset + 1}-${Math.min(offset + logs.length, total)} / ${total}`
              : "0 kết quả"}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0}
              onClick={() => onLoad(Math.max(0, offset - 50))}
              className="glass-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={offset + logs.length >= total}
              onClick={() => onLoad(offset + 50)}
              className="glass-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
