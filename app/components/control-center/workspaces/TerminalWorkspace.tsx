import { useEffect, useRef, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { Download, Maximize, Minimize, Minus, PanelTopClose, PanelTopOpen, Plus, Trash2 } from "lucide-react";

interface TerminalWorkspaceProps {
  terminalRef: RefObject<HTMLDivElement | null>;
  autoScroll: boolean;
  fontSize: number;
  onInsertCommand: (command: string) => void;
  onSendInput?: (data: string) => void;
  onAutoScrollChange: (enabled: boolean) => void;
  onExportHistory: () => void;
  onClear: () => void;
  onDecreaseFontSize: () => void;
  onIncreaseFontSize: () => void;
}

const mobileKeys: Array<{ label: string; seq: string }> = [
  { label: "ESC", seq: "\x1b" },
  { label: "TAB", seq: "\t" },
  { label: "CTRL+C", seq: "\x03" },
  { label: "CTRL+Z", seq: "\x1a" },
  { label: "CTRL+D", seq: "\x04" },
  { label: "CTRL+L", seq: "\x0c" },
  { label: "↑", seq: "\x1b[A" },
  { label: "↓", seq: "\x1b[B" },
  { label: "←", seq: "\x1b[D" },
  { label: "→", seq: "\x1b[C" },
  { label: "HOME", seq: "\x1b[H" },
  { label: "END", seq: "\x1b[F" },
  { label: "/", seq: "/" },
  { label: "-", seq: "-" },
  { label: "|", seq: "|" },
  { label: "~", seq: "~" },
];

export function TerminalWorkspace({
  terminalRef,
  autoScroll,
  fontSize,
  onInsertCommand,
  onSendInput,
  onAutoScrollChange,
  onExportHistory,
  onClear,
  onDecreaseFontSize,
  onIncreaseFontSize,
}: TerminalWorkspaceProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [minimal, setMinimal] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenPending, setFullscreenPending] = useState(false);
  const [displayError, setDisplayError] = useState<string | null>(null);

  useEffect(() => {
    const syncFullscreen = () => {
      setFullscreen(document.fullscreenElement === panelRef.current);
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    const panel = panelRef.current;
    if (!panel || fullscreenPending) return;
    setDisplayError(null);
    if (!panel.requestFullscreen || !document.fullscreenEnabled) {
      setDisplayError("Trình duyệt không hỗ trợ hoặc không cho phép toàn màn hình. Bạn vẫn có thể dùng giao diện tối giản.");
      return;
    }
    setFullscreenPending(true);
    try {
      if (document.fullscreenElement === panel) {
        await document.exitFullscreen();
      } else {
        await panel.requestFullscreen();
      }
    } catch {
      if (panel.isConnected) {
        setDisplayError("Không thể chuyển chế độ toàn màn hình. Vui lòng thử lại hoặc dùng giao diện tối giản.");
      }
    } finally {
      if (panel.isConnected) setFullscreenPending(false);
    }
  };

  return (
    <motion.div
      ref={panelRef}
      key="terminal-tab"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`workspace-screen w-full h-full min-h-0 flex flex-col fullscreen:bg-[var(--app-bg)] fullscreen:p-2 fullscreen:sm:p-4 ${minimal ? "p-2" : "p-3 sm:p-6"}`}
    >
      <div role="toolbar" aria-label="Chế độ hiển thị terminal" className="flex flex-wrap items-center justify-end gap-2 pb-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setMinimal((previous) => !previous)}
          aria-pressed={minimal}
          className={`flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
            minimal ? "glass-btn-primary" : "glass-btn-secondary"
          }`}
          title={minimal ? "Khôi phục giao diện đầy đủ" : "Ẩn lệnh nhanh, hướng dẫn và điều khiển phụ"}
        >
          {minimal ? <PanelTopOpen aria-hidden="true" className="h-4 w-4" /> : <PanelTopClose aria-hidden="true" className="h-4 w-4" />}
          {minimal ? "Thoát tối giản" : "Giao diện tối giản"}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-pressed={fullscreen}
          disabled={fullscreenPending}
          className={`flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold disabled:opacity-50 disabled:cursor-wait cursor-pointer ${
            fullscreen ? "glass-btn-primary" : "glass-btn-secondary"
          }`}
          title={fullscreen ? "Thoát toàn màn hình (Esc)" : "Mở toàn màn hình terminal"}
        >
          {fullscreen ? <Minimize aria-hidden="true" className="h-4 w-4" /> : <Maximize aria-hidden="true" className="h-4 w-4" />}
          {fullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
        </button>
      </div>
      {displayError && (
        <p role="alert" className="glass-tier-2 mb-2.5 shrink-0 rounded-xl border-amber-500/28 bg-amber-500/12 px-3 py-2 text-xs font-medium text-[var(--ios-warning)]">
          {displayError}
        </p>
      )}

      {/* Liquid Glass Terminal Window Frame */}
      <div className="glass-tier-2 flex-1 min-h-0 flex flex-col rounded-2xl overflow-hidden shadow-2xl">
        {/* macOS / iOS Refined Titlebar & Quick Commands */}
        <div
          className={`${minimal ? "hidden" : "flex"} flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] px-4 py-3 gap-3 shrink-0`}
        >
          <div className="flex items-center gap-3 font-mono text-xs text-[var(--text-primary)]">
            <span aria-hidden="true" className="hidden sm:inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57] shadow-inner" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e] shadow-inner" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840] shadow-inner" />
            </span>
            <span className="h-2 w-2 rounded-full bg-[var(--ios-success)] animate-pulse" />
            <span className="font-semibold">Phiên dòng lệnh chuẩn (tty)</span>
          </div>

          {/* Quick Commands Selector */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] font-mono whitespace-nowrap">
              Lệnh nhanh:
            </span>
            <select
              onChange={(event) => {
                const value = event.target.value;
                if (value) {
                  onInsertCommand(value);
                  event.target.value = "";
                }
              }}
              className="glass-input w-full sm:w-64 rounded-xl px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)] cursor-pointer"
              defaultValue=""
              id="select-quick-commands"
            >
              <option value="" disabled>
                -- Chọn lệnh nhanh --
              </option>
              <optgroup label="Hệ Thống & Tài Nguyên">
                <option value="top">top (Giám sát quy trình)</option>
                <option value="nano">nano (Mở trình chỉnh sửa)</option>
                <option value="df -h">df -h (Xem dung lượng đĩa)</option>
                <option value="free -m">free -m (Xem RAM trống)</option>
                <option value="uname -a">uname -a (Thông tin kernel)</option>
                <option value="uptime">uptime (Thời gian hoạt động)</option>
              </optgroup>
              <optgroup label="Tệp Tin & Thư Mục">
                <option value="ls -la">ls -la (Liệt kê tệp chi tiết)</option>
                <option value="pwd">pwd (Đường dẫn hiện tại)</option>
              </optgroup>
              <optgroup label="Mạng & Kết Nối">
                <option value="ping -c 4 google.com">ping -c 4 google.com (Kiểm tra mạng)</option>
                <option value="ifconfig">ifconfig (Cấu hình mạng)</option>
                <option value="netstat -tuln">netstat -tuln (Cổng đang mở)</option>
              </optgroup>
              <optgroup label="Phát Triển & Quản Lý">
                <option value="node -v">node -v (Phiên bản Node.js)</option>
                <option value="npm -v">npm -v (Phiên bản NPM)</option>
                <option value="git status">git status (Trạng thái Git)</option>
              </optgroup>
            </select>
          </div>
        </div>

        {/* xterm.js Frosted-Glass Gradient Viewport (preserves configured terminal theme & ANSI legibility) */}
        <div className="terminal-glass-viewport flex-1 min-h-0 overflow-hidden relative p-2 sm:p-4">
          <div
            ref={terminalRef}
            className="relative z-[1] w-full h-full [&_.xterm-viewport]:!overflow-y-auto"
            title="Chuột phải: sao chép vùng chọn hoặc dán | Ctrl+Shift+C / Ctrl+Shift+V"
          />
        </div>
      </div>

      {/* Mobile Virtual Shortcut Key Bar */}
      {onSendInput && (
        <div role="toolbar" aria-label="Phím tắt terminal trên điện thoại" className="mt-2.5 flex md:hidden items-center gap-1.5 overflow-x-auto pb-1 shrink-0 select-none">
          {mobileKeys.map((key) => (
            <button
              key={key.label}
              type="button"
              onClick={() => onSendInput(key.seq)}
              className="glass-btn-secondary shrink-0 rounded-xl px-2.5 py-2 font-mono text-[11px] font-bold"
            >
              {key.label}
            </button>
          ))}
        </div>
      )}

      <div className={`glass-tier-2 mt-3 rounded-2xl px-4 py-2.5 ${minimal ? "hidden" : "flex"} flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] text-[var(--text-secondary)] font-mono gap-2.5 shrink-0`}>
        <span className="hidden sm:inline text-[var(--ios-success)] font-semibold">
          [TTY TƯƠNG TÁC] top: P CPU, M RAM, q thoát | nano: Ctrl+O lưu,
          Ctrl+X thoát | Clipboard: Ctrl+Shift+C / Ctrl+Shift+V
        </span>
        <div className="flex items-center gap-2.5 flex-wrap">
          <label
            className="flex items-center gap-1.5 select-none cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            id="label-autoscroll"
          >
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(event) => onAutoScrollChange(event.target.checked)}
              className="w-3.5 h-3.5 rounded cursor-pointer accent-[var(--ios-accent)]"
              id="toggle-autoscroll"
            />
            <span>Tự động cuộn</span>
          </label>
          <span className="text-[var(--glass-hairline)]">|</span>
          <button
            type="button"
            onClick={onExportHistory}
            className="glass-btn-secondary flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[var(--ios-accent)] font-semibold cursor-pointer"
            title="Xuất lịch sử terminal"
            id="btn-export-terminal"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất log</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="glass-btn-danger flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
            title="Xóa sạch màn hình terminal"
            id="btn-clear-terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa màn hình</span>
          </button>
          <span className="text-[var(--glass-hairline)]">|</span>
          <button
            type="button"
            onClick={onDecreaseFontSize}
            className="glass-btn-secondary p-1.5 rounded-lg cursor-pointer"
            title="Giảm cỡ chữ"
            id="btn-decrease-font"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="tabular-nums text-[var(--text-primary)] font-medium">
            Cỡ chữ: {fontSize}px
          </span>
          <button
            type="button"
            onClick={onIncreaseFontSize}
            className="glass-btn-secondary p-1.5 rounded-lg cursor-pointer"
            title="Tăng cỡ chữ"
            id="btn-increase-font"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
