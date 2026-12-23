import { useEffect, useState, type PointerEvent } from "react";
import Link from "next/link";
import { getVietnamClock, getVietnamTetInfo } from "@/lib/vietnam-clock";
import { UiThemeToggle } from "@/app/components/UiThemeToggle";
import { AnimatePresence, motion } from "motion/react";
import {
  Database,
  Folder,
  History,
  Image as ImageIcon,
  ListTodo,
  NotebookPen,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  Terminal as TerminalIcon,
} from "lucide-react";
import type { ActiveTab, LogEntry, UserRole } from "./types";

export type SocketStatus = "idle" | "connecting" | "connected" | "error";

interface HeaderProps {
  socketStatus: SocketStatus;
  activeTab: ActiveTab;
  onToggleSidebar: () => void;
  onLogout: () => void;
}

const tabTitles: Record<ActiveTab, string> = {
  "image-editor": "Chỉnh sửa ảnh",
  overview: "Tổng Quan",
  terminal: "Terminal",
  system: "Hệ Thống",
  sqlite: "SQLite",
  jobs: "Tác Vụ",
  logs: "Nhật Ký",
  files: "Tệp Tin",
  notes: "Ghi Chú",
  authenticator: "Ví 2FA",
  settings: "Cấu Hình",
};

export function Header({ socketStatus, activeTab, onToggleSidebar, onLogout }: HeaderProps) {
  const [clock, setClock] = useState<ReturnType<typeof getVietnamClock> | null>(null);
  const [tetInfo, setTetInfo] = useState<ReturnType<typeof getVietnamTetInfo> | null>(null);
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock(getVietnamClock(now));
      setTetInfo(getVietnamTetInfo(now));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const socketTone =
    socketStatus === "connected"
      ? "text-[var(--ios-success)]"
      : socketStatus === "connecting"
        ? "text-[var(--ios-warning)]"
        : socketStatus === "error"
          ? "text-[var(--ios-danger)]"
          : "text-[var(--text-secondary)]";

  return (
    <header className="app-topbar glass-tier-3 relative h-14 sm:h-15 md:mx-3 md:mt-2.5 md:rounded-2xl border-b md:border flex items-center justify-between px-3 sm:px-5 shrink-0 z-50">
      <div className="noel-topbar-decor" aria-hidden="true">
        <span className="noel-topbar-garland is-left" />
        <span className="noel-topbar-garland is-right" />
        <span className="noel-flake is-topbar-left" />
        <span className="noel-flake is-topbar-right" />
      </div>
      <div className="relative z-10 flex items-center gap-2.5 sm:gap-3.5 min-w-0 shrink-0">
        <button
          onClick={onToggleSidebar}
          aria-label="Mở hoặc đóng thanh điều hướng"
          className="glass-btn-ghost p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl transition cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="relative hidden sm:block">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--ios-success)]" />
          <div className="absolute inset-0 rounded-full bg-[var(--ios-success)] animate-ping opacity-30" />
        </div>
        <h1 className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 truncate sm:overflow-visible">
          <span className="hidden sm:inline festive-brand-title">NodeShell</span> Control
          <span className="sm:hidden text-[var(--ios-accent)] font-semibold">· {tabTitles[activeTab]}</span>
          <span className="hidden sm:inline glass-badge px-2 py-0.5 text-[9px] text-[var(--text-muted)] font-mono font-normal">v1.1</span>
        </h1>
      </div>
      <div className="noel-topbar-village-slot" aria-hidden="true">
        <div className="noel-topbar-village" />
      </div>
      <div className="relative z-10 flex items-center gap-2 sm:gap-3.5 xl:gap-6 min-w-0 shrink-0">
        {tetInfo && (
          <Link
            href="/tet-2027"
            className="tet-countdown-pill items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-mono font-semibold whitespace-nowrap transition hover:brightness-110"
            title={`Mở trang Đếm Ngược Tết 2027 · Năm âm lịch ${tetInfo.yearCanChi}`}
          >
            <span aria-hidden="true">{tetInfo.isTetHoliday ? "🎆" : "🏮"}</span>
            <span>{tetInfo.countdownLabel}</span>
          </Link>
        )}
        <div
          className="text-right leading-tight font-mono whitespace-nowrap"
          aria-label={clock ? `Giờ Việt Nam ${clock.time}, ngày ${clock.solar}, âm lịch ${clock.lunar}` : "Giờ Việt Nam"}
        >
          <p className="text-[10px] sm:text-xs font-semibold text-[var(--text-primary)]">
            {clock ? `${clock.time} · ${clock.solar}` : "--:--:-- · --/--/----"}{" "}
            <span className="hidden sm:inline text-[var(--text-muted)]">GMT+7</span>
          </p>
          <p className="text-[9px] sm:text-[10px] text-[var(--text-secondary)]">
            Âm lịch: {clock?.lunar ?? "--/--/----"}
            {tetInfo && (
              <span className="tet-canchi-tag"> · Năm {tetInfo.yearCanChi}</span>
            )}
          </p>
        </div>
        <div className="hidden xl:flex items-center gap-5">
          <div className="text-right">
            <p className="text-[9px] uppercase text-[var(--text-muted)] leading-none mb-1">Cơ sở dữ liệu</p>
            <p className="text-xs font-mono text-[var(--ios-accent)] font-semibold uppercase">SQLite Đang Hoạt Động</p>
          </div>
          <div className="h-8 w-[1px] bg-[var(--glass-hairline)]" />
          <div className="text-right">
            <p className="text-[9px] uppercase text-[var(--text-muted)] leading-none mb-1">Trạng thái kết nối</p>
            <p className={`text-xs font-mono font-semibold uppercase flex items-center gap-1.5 ${socketTone}`}>
              <StatusDot status={socketStatus} />
              {socketStatus === "connected" ? "ĐÃ KẾT NỐI" : socketStatus === "connecting" ? "ĐANG KẾT NỐI" : socketStatus === "error" ? "LỖI KẾT NỐI" : "SẴN SÀNG"}
            </p>
          </div>
        </div>
        <UiThemeToggle compact />
        <button
          onClick={onLogout}
          className="glass-btn-danger px-3 sm:px-4 py-1.5 sm:py-2 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
        >
          <span className="hidden sm:inline">Chấm dứt phiên</span>
          <span className="sm:hidden">Thoát</span>
        </button>
      </div>
    </header>
  );
}

interface SidebarMetrics {
  cpuPercent: number | null;
  memUsedMB: number | null;
  memTotalMB: number | null;
  memPercent: number | null;
  diskUsedGB: number | null;
  diskTotalGB: number | null;
  diskPercent: number | null;
  unavailable: boolean;
}

interface SidebarProps {
  open: boolean;
  width: number;
  activeTab: ActiveTab;
  role: UserRole;
  metrics: SidebarMetrics;
  logs: LogEntry[];
  onSelectTab: (tab: ActiveTab) => void;
  onStartResize: (event: PointerEvent) => void;
}

const navigation: Array<{ tab: ActiveTab; label: string; restricted?: boolean; icon: typeof Database }> = [
  { tab: "overview", label: "Tổng Quan", restricted: true, icon: LayoutDashboard },
  { tab: "terminal", label: "Cửa Sổ Dòng Lệnh", restricted: true, icon: TerminalIcon },
  { tab: "system", label: "Hệ Thống", restricted: true, icon: Database },
  { tab: "sqlite", label: "Quản Lý SQLite", restricted: true, icon: Database },
  { tab: "jobs", label: "Tác Vụ", restricted: true, icon: ListTodo },
  { tab: "logs", label: "Nhật Ký Bảo Mật", restricted: true, icon: History },
  { tab: "files", label: "Quản Lý Tệp Tin", icon: Folder },
  { tab: "image-editor", label: "Chỉnh Sửa Ảnh", icon: ImageIcon },
  { tab: "notes", label: "Sổ Ghi Chú", icon: NotebookPen },
  { tab: "authenticator", label: "Ví 2FA", icon: ShieldCheck },
  { tab: "settings", label: "Cấu Hình", icon: Settings },
];

export function Sidebar({ open, width, activeTab, role, metrics, logs, onSelectTab, onStartResize }: SidebarProps) {
  const privileged = ["admin", "root"].includes(role);
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="app-sidebar glass-tier-1 relative border-r md:ml-3 md:my-2.5 md:h-[calc(100%-1.25rem)] md:rounded-2xl md:border flex flex-col h-full shrink-0 overflow-hidden"
        >
          <div className="noel-sidebar-decor" aria-hidden="true">
            <span className="noel-sidebar-garland" />
            <span className="noel-flake is-sidebar-1" />
            <span className="noel-flake is-sidebar-2" />
            <span className="noel-flake is-sidebar-3" />
          </div>
          <div className="relative z-10 flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <div className="noel-sidebar-nav-section shrink-0 p-3 border-b border-[var(--glass-hairline)]">
              <h3 className="app-kicker mb-2.5 px-2.5">Workspace</h3>
              <nav className="space-y-1">
                {navigation.filter((item) => !item.restricted || privileged).map(({ tab, label, icon: Icon }) => {
                  const isActive = activeTab === tab;
                  const activeClasses =
                    tab === "sqlite"
                      ? "bg-[color-mix(in_srgb,var(--ios-success)_16%,transparent)] text-[var(--ios-success)] border-[color-mix(in_srgb,var(--ios-success)_38%,transparent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_rgba(0,0,0,0.08)]"
                      : "bg-[var(--ios-accent-soft)] text-[var(--ios-accent)] border-[color-mix(in_srgb,var(--ios-accent)_38%,transparent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_rgba(0,0,0,0.08)]";
                  return (
                    <button
                      key={tab}
                      onClick={() => onSelectTab(tab)}
                      className={`noel-nav-item w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer border ${
                        isActive
                          ? `is-active ${activeClasses}`
                          : "bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span className={`noel-nav-icon-wrap relative inline-flex shrink-0 ${isActive ? "is-active" : ""}`}>
                        <Icon className="w-4 h-4 shrink-0" />
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="noel-sidebar-metrics-section shrink-0 p-4 border-b border-[var(--glass-hairline)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="app-kicker">Tài nguyên</h3>
                <span
                  className={`glass-badge px-2 py-0.5 text-[9px] font-mono font-semibold ${
                    metrics.unavailable ? "text-[var(--ios-warning)]" : "text-[var(--ios-success)]"
                  }`}
                >
                  {metrics.unavailable ? "STALE" : "LIVE"}
                </span>
              </div>
              <Metric
                label="Tải CPU"
                value={metrics.cpuPercent === null ? "Chưa có dữ liệu" : `${metrics.cpuPercent}%`}
                percent={metrics.cpuPercent ?? 0}
                barClass="bg-gradient-to-r from-sky-500 to-cyan-400"
              />
              <Metric
                label="Sử dụng Bộ nhớ"
                value={metrics.memUsedMB === null ? "Chưa có dữ liệu" : `${metrics.memUsedMB}MB / ${metrics.memTotalMB}MB`}
                percent={metrics.memPercent ?? 0}
                barClass="bg-gradient-to-r from-violet-500 to-fuchsia-400"
              />
              <Metric
                label="Dung lượng ổ đĩa"
                value={metrics.diskUsedGB === null ? "Chưa có dữ liệu" : `${metrics.diskUsedGB}GB / ${metrics.diskTotalGB}GB`}
                percent={metrics.diskPercent ?? 0}
                barClass={(metrics.diskPercent ?? 0) >= 90 ? "bg-rose-500" : (metrics.diskPercent ?? 0) >= 75 ? "bg-amber-500" : "bg-emerald-500"}
              />
              <div className="noel-sidebar-village" aria-hidden="true" />
            </div>
            <div className="noel-sidebar-activity-section shrink-0 p-4 pb-8 md:pb-4 mt-auto">
              <h3 className="app-kicker mb-3">Hoạt động gần đây</h3>
              <div className="space-y-2.5 font-mono text-[11px] leading-relaxed">
                {logs.slice(0, 3).map((log) => (
                  <div key={log.id} className="border-b border-[var(--glass-hairline)] pb-2 last:border-0 last:pb-0">
                    <p className="text-[var(--text-muted)] text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</p>
                    <p className="text-[var(--text-secondary)] truncate">
                      IP: <span className="text-[var(--ios-accent)]">{log.ip}</span> •{" "}
                      {log.event.includes("fail") ? (
                        <span className="text-[var(--ios-danger)] font-bold">LỖI</span>
                      ) : (
                        <span className="text-[var(--ios-success)] font-bold">OK</span>
                      )}
                    </p>
                  </div>
                ))}
                {logs.length === 0 && <p className="text-[var(--text-muted)] italic">Chưa ghi nhận lượt kết nối nào.</p>}
              </div>
            </div>
          </div>
          <div
            role="separator"
            aria-label="Thay đổi chiều rộng thanh điều hướng"
            aria-orientation="vertical"
            onPointerDown={onStartResize}
            className="sidebar-resizer right-0"
          />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Metric({ label, value, percent, barClass }: { label: string; value: string; percent: number; barClass: string }) {
  return (
    <div className="glass-nested rounded-xl p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
      <div className="flex justify-between items-end mb-1.5 gap-2">
        <label className="text-[9px] uppercase font-bold text-[var(--text-muted)]">{label}</label>
        <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">{value}</span>
      </div>
      <div className="metric-track h-1.5 w-full rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function MobileBackdrop({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? (
    <button
      aria-label="Đóng thanh điều hướng"
      onClick={onClose}
      className="fixed inset-x-0 top-14 bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] z-30 bg-black/35 md:hidden"
    />
  ) : null;
}

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  role: UserRole;
  sidebarOpen: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleSidebar: () => void;
}

export function MobileBottomNav({ activeTab, role, sidebarOpen, onSelectTab, onToggleSidebar }: MobileBottomNavProps) {
  const privileged = ["admin", "root"].includes(role);
  const items: Array<{ tab: ActiveTab; label: string; icon: typeof Database }> = privileged
    ? [
        { tab: "overview", label: "Tổng quan", icon: LayoutDashboard },
        { tab: "terminal", label: "Terminal", icon: TerminalIcon },
        { tab: "files", label: "Tệp tin", icon: Folder },
        { tab: "authenticator", label: "Ví 2FA", icon: ShieldCheck },
      ]
    : [
        { tab: "files", label: "Tệp tin", icon: Folder },
        { tab: "notes", label: "Ghi chú", icon: NotebookPen },
        { tab: "authenticator", label: "Ví 2FA", icon: ShieldCheck },
        { tab: "settings", label: "Cấu hình", icon: Settings },
      ];
  const inMore = !items.some((item) => item.tab === activeTab);

  return (
    <nav aria-label="Điều hướng di động" className="mobile-bottom-nav glass-tier-3 md:hidden">
      {items.map(({ tab, label, icon: Icon }) => {
        const active = activeTab === tab && !sidebarOpen;
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onSelectTab(tab)}
            className={`mobile-bottom-nav-item ${active ? "is-active" : ""}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-expanded={sidebarOpen}
        className={`mobile-bottom-nav-item ${sidebarOpen || inMore ? "is-active" : ""}`}
      >
        <MoreHorizontal className="h-4 w-4 shrink-0" />
        <span className="truncate">Menu</span>
      </button>
    </nav>
  );
}

export function Footer({ socketStatus }: { socketStatus: SocketStatus }) {
  return (
    <footer className="status-footer glass-nested hidden md:flex h-8 border-t border-[var(--glass-hairline)] items-center justify-between px-3 sm:px-6 shrink-0 text-[9px] sm:text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest z-40 select-none">
      <div className="flex gap-6">
        <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
          <StatusDot status={socketStatus} />
          Socket.io: {socketStatus === "connected" ? "Kết nối" : socketStatus === "connecting" ? "Đang nối" : socketStatus === "error" ? "Lỗi" : "Sẵn sàng"}
        </span>
        <span className="hidden sm:inline">Bộ nhớ đệm: 1024kb</span>
        <span className="hidden md:inline text-[var(--text-secondary)]">Node-PTY: Hoạt động</span>
      </div>
      <div className="flex gap-6">
        <span>Cổng: 3000</span>
        <span className="hidden sm:inline">Máy chủ: 127.0.0.1</span>
        <span className="text-[var(--text-secondary)]">UTF-8</span>
      </div>
    </footer>
  );
}

function StatusDot({ status }: { status: SocketStatus }) {
  return (
    <span
      className={`w-1.5 h-1.5 rounded-full inline-block ${
        status === "connected"
          ? "bg-[var(--ios-success)]"
          : status === "connecting"
            ? "bg-[var(--ios-warning)] animate-pulse"
            : status === "error"
              ? "bg-[var(--ios-danger)]"
              : "bg-[var(--text-muted)]"
      }`}
    />
  );
}
