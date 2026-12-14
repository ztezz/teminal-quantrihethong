import { motion } from "motion/react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Clock3,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  MemoryStick,
  Network,
  RefreshCw,
  ServerCog,
  ShieldCheck,
  TerminalSquare,
  Users,
} from "lucide-react";
import { useOverviewPolling } from "@/hooks/use-operations-data";

const number = new Intl.NumberFormat("vi-VN");

function duration(seconds: number) {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  return [days && `${days} ngày`, hours && `${hours} giờ`, !days && `${minutes} phút`].filter(Boolean).join(" ");
}

function ResourceGauge({ label, value, detail, icon: Icon, tone }: { label: string; value: number; detail: string; icon: typeof Cpu; tone: "sky" | "violet" | "emerald" | "amber" }) {
  const colors = {
    sky: "var(--ios-accent)",
    violet: "#8b5cf6",
    emerald: "var(--ios-success)",
    amber: "var(--ios-warning)",
  };
  const color = value >= 90 ? "var(--ios-danger)" : colors[tone];
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div
      className="glass-tier-2 group flex min-w-0 items-center gap-4 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5"
      style={{ "--gauge-color": color } as React.CSSProperties}
    >
      <div className="relative h-[88px] w-[88px] shrink-0">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--glass-hairline)"
            strokeWidth={7}
          />
          <motion.circle
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - percent / 100) }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={circumference}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon className="h-3.5 w-3.5" style={{ color }} />
          <strong className="mt-1 text-base font-semibold tabular-nums text-[var(--text-primary)]">
            {value}%
          </strong>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {label}
        </p>
        <p className="mt-2 truncate font-mono text-xs text-[var(--text-secondary)]">
          {detail}
        </p>
      </div>
    </div>
  );
}

function Distribution({ values }: { values: Record<string, number> }) {
  const entries = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const total = Math.max(1, entries.reduce((sum, [, count]) => sum + count, 0));
  if (!entries.length) {
    return <p className="text-xs italic text-[var(--text-muted)]">Chưa có dữ liệu phân bố.</p>;
  }
  return (
    <div className="space-y-3">
      {entries.slice(0, 5).map(([label, count]) => (
        <div key={label} className="grid grid-cols-[46px_1fr_auto] items-center gap-3">
          <span className="font-mono text-[11px] font-medium text-[var(--text-secondary)]">
            {label}
          </span>
          <div className="h-2 overflow-hidden rounded-full border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(count / total) * 100}%` }}
              className="h-full rounded-full bg-[var(--ios-accent)]"
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
            {number.format(count)}
          </span>
        </div>
      ))}
    </div>
  );
}

function ResourceTrend({ history }: { history: Array<{ timestamp: string; cpu: number; memory: number }> }) {
  const width = 800;
  const height = 220;
  const padding = { top: 18, right: 18, bottom: 30, left: 38 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const x = (index: number) => padding.left + (history.length <= 1 ? plotWidth : (index / (history.length - 1)) * plotWidth);
  const y = (value: number) => padding.top + (1 - Math.min(100, Math.max(0, value)) / 100) * plotHeight;
  const points = (key: "cpu" | "memory") => history.map((point, index) => `${x(index)},${y(point[key])}`).join(" ");
  const area = (key: "cpu" | "memory") => (history.length ? `${padding.left},${padding.top + plotHeight} ${points(key)} ${x(history.length - 1)},${padding.top + plotHeight}` : "");
  const firstTime = history[0] ? new Date(history[0].timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "--:--";
  const lastTime = history.at(-1) ? new Date(history.at(-1)!.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "--:--";

  return (
    <div className="glass-tier-2 overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-hairline)] px-5 py-4">
        <div>
          <p className="app-kicker">Resource history</p>
          <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">Xu hướng tài nguyên</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="glass-nested inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            <i className="h-2 w-2 rounded-full bg-[var(--ios-accent)]" />
            CPU <strong className="tabular-nums text-[var(--text-primary)]">{history.at(-1)?.cpu ?? 0}%</strong>
          </span>
          <span className="glass-nested inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            <i className="h-2 w-2 rounded-full bg-violet-500" />
            RAM <strong className="tabular-nums text-[var(--text-primary)]">{history.at(-1)?.memory ?? 0}%</strong>
          </span>
        </div>
      </div>
      <div className="group relative min-h-[220px] px-2 pt-3 pb-2 sm:px-4">
        <svg className="block h-[200px] w-full overflow-visible sm:h-[220px]" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Biểu đồ đường CPU và RAM trong khoảng 6 phút gần nhất">
          <defs>
            <linearGradient id="overview-cpu-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ios-accent)" stopOpacity=".22" />
              <stop offset="1" stopColor="var(--ios-accent)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="overview-memory-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity=".16" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map((value) => (
            <g key={value}>
              <line
                x1={padding.left}
                y1={y(value)}
                x2={width - padding.right}
                y2={y(value)}
                stroke="var(--glass-hairline)"
                strokeWidth={1}
                strokeDasharray="3 6"
              />
              <text
                x={padding.left - 9}
                y={y(value) + 3}
                textAnchor="end"
                fill="var(--text-muted)"
                className="font-mono text-[9px]"
              >
                {value}
              </text>
            </g>
          ))}
          {history.length > 0 && (
            <>
              <polygon points={area("memory")} fill="url(#overview-memory-area)" />
              <polygon points={area("cpu")} fill="url(#overview-cpu-area)" />
              <motion.polyline
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                points={points("memory")}
                fill="none"
                stroke="#8b5cf6"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <motion.polyline
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                points={points("cpu")}
                fill="none"
                stroke="var(--ios-accent)"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {history.map((point, index) => (
                <g key={point.timestamp}>
                  <circle
                    cx={x(index)}
                    cy={y(point.cpu)}
                    r="3.2"
                    fill="var(--glass-nested-bg)"
                    stroke="var(--ios-accent)"
                    strokeWidth={1.75}
                    vectorEffect="non-scaling-stroke"
                    className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                  >
                    <title>{new Date(point.timestamp).toLocaleTimeString("vi-VN")} - CPU {point.cpu}%</title>
                  </circle>
                  <circle
                    cx={x(index)}
                    cy={y(point.memory)}
                    r="3.2"
                    fill="var(--glass-nested-bg)"
                    stroke="#8b5cf6"
                    strokeWidth={1.75}
                    vectorEffect="non-scaling-stroke"
                    className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                  >
                    <title>{new Date(point.timestamp).toLocaleTimeString("vi-VN")} - RAM {point.memory}%</title>
                  </circle>
                </g>
              ))}
            </>
          )}
          <text x={padding.left} y={height - 7} fill="var(--text-muted)" className="font-mono text-[9px]">{firstTime}</text>
          <text x={width - padding.right} y={height - 7} textAnchor="end" fill="var(--text-muted)" className="font-mono text-[9px]">{lastTime}</text>
        </svg>
        {history.length < 2 && (
          <div className="glass-nested absolute inset-x-6 inset-y-8 flex flex-col items-center justify-center rounded-xl text-center">
            <Activity className="h-5 w-5 animate-pulse text-[var(--ios-accent)]" />
            <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">Đang thu thập dữ liệu...</p>
            <span className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">Điểm tiếp theo sau tối đa 15 giây</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function OverviewWorkspace({ onOpenJobs }: { onOpenJobs: () => void }) {
  const { data, history, loading, error, refresh } = useOverviewPolling(true);
  const failedServices = data?.system.services.failed ?? 0;
  const issueCount = data ? Number(data.host.cpu >= 90) + Number(data.host.memory.percent >= 90) + Number(data.host.disk.percent >= 90) + data.databases.unhealthy + failedServices + data.audit.critical : 0;
  const isWarning = issueCount > 0;
  const health = isWarning
    ? { label: `${issueCount} cảnh báo cần chú ý`, detail: "Kiểm tra tài nguyên và sự kiện bên dưới", icon: AlertTriangle }
    : { label: "Hệ thống hoạt động ổn định", detail: "Tất cả lớp vận hành đang trong ngưỡng an toàn", icon: ShieldCheck };

  const runtimeToneClasses: Record<string, string> = {
    sky: "bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]",
    emerald: "bg-emerald-500/12 text-[var(--ios-success)]",
    violet: "bg-violet-500/12 text-violet-500",
    amber: "bg-amber-500/12 text-[var(--ios-warning)]",
  };

  return (
    <motion.div key="overview-tab" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="workspace-screen h-full w-full overflow-y-auto p-3 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="glass-tier-2 relative flex flex-col justify-between gap-5 overflow-hidden rounded-3xl p-5 sm:flex-row sm:items-end sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-8 h-64 w-64 rounded-full opacity-40"
            style={{ background: "radial-gradient(circle, var(--ios-accent-soft) 0%, transparent 70%)" }}
          />
          <div className="relative z-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--ios-success)] shadow-[0_0_10px_var(--ios-success)] animate-pulse" />
              <p className="app-kicker">Live command overview</p>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
              Trạng thái vận hành
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
              Toàn cảnh máy chủ, lưu lượng ứng dụng và tín hiệu bảo mật trong thời gian thực.
            </p>
          </div>
          <div className="relative z-1 flex flex-col items-start gap-2.5 sm:items-end">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              {data ? `Đồng bộ lúc ${new Date(data.generatedAt).toLocaleTimeString("vi-VN")}` : "Đang thiết lập telemetry"}
            </span>
            <button
              onClick={() => void refresh()}
              disabled={loading}
              className="glass-btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới dữ liệu
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="glass-tier-2 rounded-2xl border-rose-500/25 bg-rose-500/10 p-3.5 text-xs font-medium text-[var(--ios-danger)]">
            {error}
          </div>
        )}
        {!data ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="glass-tier-2 h-40 rounded-2xl p-3">
                <span className="skeleton-card h-full!" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <section
              className={`glass-tier-2 flex items-center gap-4 rounded-2xl px-5 py-4 ${
                isWarning ? "border-amber-500/30" : "border-emerald-500/25"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isWarning
                    ? "bg-amber-500/14 text-[var(--ios-warning)]"
                    : "bg-emerald-500/14 text-[var(--ios-success)]"
                }`}
              >
                <health.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-[var(--text-primary)]">{health.label}</p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{health.detail}</p>
              </div>
              <div className="hidden grid-cols-[auto_auto] items-center gap-x-2.5 gap-y-0.5 border-l border-[var(--glass-hairline)] pl-5 md:grid">
                <Clock3 className="row-span-2 h-4 w-4 text-[var(--text-muted)]" />
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Uptime</span>
                <strong className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {duration(data.application.uptimeSeconds)}
                </strong>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <ResourceGauge label="CPU utilization" value={data.host.cpu} detail={`Load ${data.host.loadAverage.join(" / ")}`} icon={Cpu} tone="sky" />
              <ResourceGauge label="Memory usage" value={data.host.memory.percent} detail={`${number.format(data.host.memory.usedMB)} / ${number.format(data.host.memory.totalMB)} MB`} icon={MemoryStick} tone="violet" />
              <ResourceGauge label="Disk capacity" value={data.host.disk.percent} detail={`${data.host.disk.usedGB} / ${data.host.disk.totalGB} GB`} icon={HardDrive} tone={data.host.disk.percent >= 85 ? "amber" : "emerald"} />
            </section>

            <ResourceTrend history={history} />

            <section className="grid gap-4 xl:grid-cols-[1.5fr_0.8fr]">
              <div className="glass-tier-2 overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-[var(--glass-hairline)] px-5 py-4">
                  <div>
                    <p className="app-kicker">Application telemetry</p>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">Lưu lượng API</h3>
                  </div>
                  <Activity className="h-4 w-4 text-[var(--ios-accent)]" />
                </div>
                <div className="grid grid-cols-2 gap-3 border-b border-[var(--glass-hairline)] p-4 sm:grid-cols-4">
                  {[
                    { label: "Requests", value: number.format(data.api.requests), icon: Network, tone: "text-[var(--ios-accent)]" },
                    { label: "P95 latency", value: `${data.api.latencyMs.p95} ms`, icon: Gauge, tone: "text-violet-500" },
                    { label: "Error rate", value: `${data.api.errorRate}%`, icon: AlertTriangle, tone: data.api.errorRate > 5 ? "text-[var(--ios-danger)]" : "text-[var(--ios-success)]" },
                    { label: "In flight", value: String(data.api.inFlight), icon: Activity, tone: "text-[var(--ios-warning)]" },
                  ].map(({ label, value, icon: Icon, tone }) => (
                    <div key={label} className="glass-nested rounded-xl p-3.5">
                      <div className={tone}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <strong className="mt-3 block text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                        {value}
                      </strong>
                      <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="grid gap-6 p-5 md:grid-cols-2">
                  <div>
                    <p className="mb-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Theo phương thức
                    </p>
                    <Distribution values={data.api.methods} />
                  </div>
                  <div>
                    <p className="mb-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Theo mã phản hồi
                    </p>
                    <Distribution values={data.api.statusCodes} />
                  </div>
                </div>
              </div>

              <div className="glass-tier-2 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="app-kicker">Runtime inventory</p>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">Hạ tầng đang chạy</h3>
                  </div>
                  <ServerCog className="h-4 w-4 text-violet-500" />
                </div>
                <div className="mt-4 space-y-2.5">
                  {[
                    { label: "Phiên hoạt động", value: data.sessions.active, icon: Users, tone: "sky" },
                    { label: "Terminal socket", value: data.terminalConnections, icon: TerminalSquare, tone: "emerald" },
                    { label: "Services", value: data.system.services.supported ? `${data.system.services.active}/${data.system.services.total}` : "N/A", icon: ServerCog, tone: "violet" },
                    { label: "Processes", value: data.system.processes.supported ? data.system.processes.total : "N/A", icon: Activity, tone: "amber" },
                  ].map(({ label, value, icon: Icon, tone }) => (
                    <div
                      key={label}
                      className="glass-nested grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-[var(--glass-nested-hover)]"
                    >
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${runtimeToneClasses[tone]}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <p className="text-xs font-medium text-[var(--text-secondary)]">{label}</p>
                      <strong className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">{value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-[0.72fr_1.28fr]">
              <div className="glass-tier-2 flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="app-kicker">Data layer</p>
                      <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">SQLite fleet</h3>
                    </div>
                    <Database className="h-5 w-5 text-[var(--ios-success)]" />
                  </div>
                  <div className="mt-6 flex items-end gap-3">
                    <strong className="text-5xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {data.databases.managed}
                    </strong>
                    <span className="mb-1 text-xs text-[var(--text-muted)]">database được quản lý</span>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="glass-nested relative rounded-xl p-3.5">
                      <span className="absolute top-3.5 right-3.5 h-2 w-2 rounded-full bg-[var(--ios-success)] shadow-[0_0_8px_var(--ios-success)]" />
                      <strong className="block text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                        {data.databases.healthy}
                      </strong>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Khỏe mạnh
                      </p>
                    </div>
                    <div className="glass-nested relative rounded-xl p-3.5">
                      <span className="absolute top-3.5 right-3.5 h-2 w-2 rounded-full bg-[var(--ios-danger)] shadow-[0_0_8px_var(--ios-danger)]" />
                      <strong className="block text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                        {data.databases.unhealthy}
                      </strong>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Cần kiểm tra
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenJobs}
                  className="glass-btn-primary mt-5 flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <span>Mở tác vụ SQLite</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="glass-tier-2 overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-hairline)] px-5 py-4">
                  <div>
                    <p className="app-kicker">Security pulse</p>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">Dòng sự kiện gần đây</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="glass-badge rounded-lg border-rose-500/25 bg-rose-500/12 px-2 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--ios-danger)]">
                      {data.audit.critical} critical
                    </span>
                    <span className="glass-badge rounded-lg border-amber-500/28 bg-amber-500/12 px-2 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--ios-warning)]">
                      {data.audit.warning} warning
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-[var(--glass-hairline)]">
                  {data.audit.recent.map((event) => (
                    <div
                      key={event.id}
                      className="grid grid-cols-[auto_1fr] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--glass-nested-hover)] sm:grid-cols-[auto_1fr_auto]"
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          event.level === "critical"
                            ? "bg-[var(--ios-danger)]"
                            : event.level === "warning"
                              ? "bg-[var(--ios-warning)]"
                              : "bg-[var(--ios-accent)]"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[var(--text-primary)]">{event.event}</p>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                          {event.category} / {event.action}
                        </span>
                      </div>
                      <time className="hidden font-mono text-[10px] tabular-nums text-[var(--text-muted)] sm:block">
                        {new Date(event.timestamp).toLocaleTimeString("vi-VN")}
                      </time>
                    </div>
                  ))}
                  {data.audit.recent.length === 0 && (
                    <div className="p-8 text-center">
                      <ShieldCheck className="mx-auto h-6 w-6 text-[var(--ios-success)]" />
                      <p className="mt-3 text-xs text-[var(--text-muted)]">Chưa có sự kiện kiểm toán.</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </motion.div>
  );
}
