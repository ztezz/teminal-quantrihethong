import { motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import type { SystemProcess, SystemService, UserRole } from "../types";

interface SystemWorkspaceProps {
  view: "services" | "processes";
  services: SystemService[];
  processes: SystemProcess[];
  query: string;
  loading: boolean;
  error: string | null;
  role: UserRole;
  onViewChange: (view: "services" | "processes") => void;
  onQueryChange: (value: string) => void;
  onReload: () => void;
  onOpenServiceLogs: (unit: string) => void;
  onServiceAction: (unit: string, action: string) => void;
  onStopService: (unit: string) => void;
  onSignalProcess: (pid: number, signal: "SIGTERM" | "SIGKILL") => void;
}

export function SystemWorkspace({
  view,
  services,
  processes,
  query,
  loading,
  error,
  role,
  onViewChange,
  onQueryChange,
  onReload,
  onOpenServiceLogs,
  onServiceAction,
  onStopService,
  onSignalProcess,
}: SystemWorkspaceProps) {
  return (
    <motion.div
      key="system-tab"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="workspace-screen w-full h-full p-4 sm:p-6 overflow-y-auto"
    >
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="workspace-heading flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="mr-auto">
            <p className="app-kicker">System control</p>
            <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Quản Trị Hệ Thống
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-mono">
              systemd services và Linux processes
            </p>
          </div>
          <div className="glass-tier-3 inline-flex items-center rounded-full p-1 gap-1 w-fit">
            <button
              type="button"
              onClick={() => onViewChange("services")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                view === "services"
                  ? "glass-btn-primary"
                  : "glass-btn-ghost text-[var(--text-secondary)]"
              }`}
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => onViewChange("processes")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                view === "processes"
                  ? "glass-btn-primary"
                  : "glass-btn-ghost text-[var(--text-secondary)]"
              }`}
            >
              Processes
            </button>
          </div>
          <button
            type="button"
            onClick={onReload}
            className="glass-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold w-fit"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Tải lại
          </button>
        </div>
        <input
          aria-label="Tìm kiếm service hoặc process"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Tìm service, PID, user hoặc command..."
          className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        {error && (
          <div role="alert" className="glass-tier-2 rounded-2xl border-rose-500/25 bg-rose-500/10 p-3.5 text-xs font-medium text-[var(--ios-danger)]">
            {error}
          </div>
        )}
        <div className="glass-tier-2 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="glass-table w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--glass-table-head-bg)] border-b border-[var(--glass-hairline)] text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  {view === "services" ? (
                    <>
                      <th className="p-3.5 font-semibold">Service</th>
                      <th className="p-3.5 font-semibold">Trạng thái</th>
                      <th className="p-3.5 font-semibold hidden md:table-cell">Mô tả</th>
                      <th className="p-3.5 font-semibold">Thao tác</th>
                    </>
                  ) : (
                    <>
                      <th className="p-3.5 font-semibold">PID / User</th>
                      <th className="p-3.5 font-semibold">CPU / RAM</th>
                      <th className="p-3.5 font-semibold hidden md:table-cell">Command</th>
                      <th className="p-3.5 font-semibold">Signal</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-hairline)] font-mono">
                {loading &&
                (view === "services"
                  ? services.length === 0
                  : processes.length === 0)
                  ? Array.from({ length: 6 }).map((_, index) => (
                      <tr
                        key={`system-skeleton-${index}`}
                        className="skeleton-row"
                      >
                        <td colSpan={4}>
                          <span />
                        </td>
                      </tr>
                    ))
                  : view === "services"
                    ? services
                        .filter((service) =>
                          `${service.unit} ${service.description}`
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                        )
                        .map((service) => (
                          <tr
                            key={service.unit}
                            className="transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <td className="p-3.5 text-[var(--text-primary)] font-medium">
                              <span className="block break-all">{service.unit}</span>
                              <span className="mt-0.5 block text-[10px] text-[var(--text-muted)] md:hidden line-clamp-2">
                                {service.description}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`glass-badge inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                  service.active === "active"
                                    ? "border-emerald-500/25 bg-emerald-500/12 text-[var(--ios-success)]"
                                    : service.active === "failed"
                                      ? "border-rose-500/25 bg-rose-500/12 text-[var(--ios-danger)]"
                                      : "border-amber-500/28 bg-amber-500/12 text-[var(--ios-warning)]"
                                }`}
                              >
                                {service.active}/{service.sub}
                              </span>
                            </td>
                            <td className="p-3.5 text-[var(--text-secondary)] max-w-md truncate hidden md:table-cell">
                              {service.description}
                            </td>
                            <td className="p-3.5">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenServiceLogs(service.unit)}
                                  className="glass-btn-ghost rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--ios-accent)]"
                                >
                                  Logs
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onServiceAction(
                                      service.unit,
                                      service.active === "active"
                                        ? "restart"
                                        : "start",
                                    )
                                  }
                                  className="glass-btn-success rounded-lg px-2 py-1 text-[11px] font-semibold"
                                >
                                  {service.active === "active"
                                    ? "Restart"
                                    : "Start"}
                                </button>
                                {role === "root" && (
                                  <>
                                    {service.active === "active" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onStopService(service.unit)
                                        }
                                        className="glass-btn-danger rounded-lg px-2 py-1 text-[11px] font-semibold"
                                      >
                                        Stop
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onServiceAction(service.unit, "disable")
                                      }
                                      className="glass-btn-secondary rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--ios-warning)]"
                                    >
                                      Disable
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onServiceAction(service.unit, "enable")
                                  }
                                  className="glass-btn-secondary rounded-lg px-2 py-1 text-[11px] font-semibold"
                                >
                                  Enable
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                    : processes
                        .filter((process) =>
                          `${process.pid} ${process.user} ${process.command}`
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                        )
                        .map((process) => (
                          <tr
                            key={process.pid}
                            className="transition-colors hover:bg-[var(--glass-nested-hover)]"
                          >
                            <td className="p-3.5">
                              <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                                {process.pid}
                              </span>
                              <span className="block text-[10px] text-[var(--text-muted)]">
                                {process.user} · PPID {process.ppid} ·{" "}
                                {process.elapsed}
                              </span>
                              <span className="mt-1 block text-[10px] text-[var(--text-secondary)] md:hidden break-all line-clamp-2">
                                {process.command}
                              </span>
                            </td>
                            <td className="p-3.5 tabular-nums">
                              <span className="font-semibold text-[var(--ios-accent)]">
                                {process.cpu}%
                              </span>{" "}
                              <span className="text-[var(--text-muted)]">/</span>{" "}
                              <span className="font-semibold text-violet-500">
                                {process.memory}%
                              </span>
                              <span className="block text-[10px] text-[var(--text-muted)]">
                                {(process.rssKB / 1024).toFixed(1)} MB
                              </span>
                            </td>
                            <td className="p-3.5 text-[var(--text-secondary)] max-w-2xl break-all hidden md:table-cell">
                              {process.command}
                            </td>
                            <td className="p-3.5">
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={process.pid <= 1}
                                  onClick={() =>
                                    onSignalProcess(process.pid, "SIGTERM")
                                  }
                                  className="glass-btn-secondary rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[var(--ios-warning)] disabled:opacity-30"
                                >
                                  TERM
                                </button>
                                {role === "root" && (
                                  <button
                                    type="button"
                                    disabled={process.pid <= 1}
                                    onClick={() =>
                                      onSignalProcess(process.pid, "SIGKILL")
                                    }
                                    className="glass-btn-danger rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:opacity-30"
                                  >
                                    KILL
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
