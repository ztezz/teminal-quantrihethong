import { useState, type FormEventHandler, type PointerEvent } from "react";
import { motion } from "motion/react";
import { UiThemeToggle } from "@/app/components/UiThemeToggle";
import {
  NoelLoginAuthBadge,
  NoelLoginBackdrop,
  NoelLoginBrandLogo,
  NoelLoginCardDecor,
  NoelLoginOnlineWreath,
  NoelLoginStatIcon,
  NoelLoginTerminalSprig,
} from "@/app/components/festive/NoelLoginExperience";
import {
  TetLoadingSpinner,
  TetLoginAuthBadge,
  TetLoginBackdrop,
  TetLoginBrandLogo,
  TetLoginCardDecor,
  TetLoginGreeting,
  TetLoginOnlineFrame,
  TetLoginStatIcon,
  TetLoginTerminalFiligree,
} from "@/app/components/festive/TetLoginExperience";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
  Key,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  User,
  Wifi,
} from "lucide-react";

export function LoadingScreen() {
  return (
    <div className="festive-loading-scene relative flex flex-col items-center justify-center min-h-screen bg-transparent text-[var(--text-primary)] font-sans p-4 overflow-hidden">
      <NoelLoginBackdrop />
      <TetLoginBackdrop />
      <div className="fixed top-4 right-4 z-[60]">
        <UiThemeToggle />
      </div>
      <div className="festive-loading-card glass-tier-3 relative z-10 rounded-3xl flex flex-col items-center px-10 py-8">
        <div className="relative mb-5">
          <div className="festive-loading-glow absolute inset-0 rounded-full bg-[var(--ios-accent-soft)] blur-xl" />
          <RefreshCw className="festive-loading-default-spinner relative w-8 h-8 text-[var(--ios-accent)] animate-spin" />
          <TetLoadingSpinner />
        </div>
        <p className="festive-loading-kicker-default app-kicker mb-2">Secure handshake</p>
        <p className="tet-loading-kicker app-kicker mb-2">Khai xuân kết nối</p>
        <p className="festive-loading-copy-default text-sm text-[var(--text-secondary)]">
          Đang xác thực phiên bảo mật...
        </p>
        <p className="tet-loading-copy text-sm">
          Đang mở phiên điều khiển đầu xuân...
        </p>
      </div>
    </div>
  );
}

interface LoginScreenProps {
  username: string;
  password: string;
  rememberAccount: boolean;
  twoFactorChallenge: boolean;
  twoFactorCode: string;
  error: string | null;
  loading: boolean;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberAccountChange: (checked: boolean) => void;
  onTwoFactorCodeChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onCancelTwoFactor: () => void;
}

export function LoginScreen({
  username,
  password,
  rememberAccount,
  twoFactorChallenge,
  twoFactorCode,
  error,
  loading,
  onUsernameChange,
  onPasswordChange,
  onRememberAccountChange,
  onTwoFactorCodeChange,
  onSubmit,
  onCancelTwoFactor,
}: LoginScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const updateSpotlight = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--login-pointer-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--login-pointer-y", `${event.clientY - bounds.top}px`);
  };

  return (
    <motion.div
      key="login"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      onPointerMove={updateSpotlight}
      className="noel-login-scene fixed inset-0 flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto bg-transparent text-[var(--text-primary)]"
    >
      <NoelLoginBackdrop />
      <TetLoginBackdrop />
      <div className="fixed top-4 right-4 z-[62]">
        <UiThemeToggle />
      </div>
      <div className="noel-login-stage relative w-full max-w-5xl my-auto">
        <NoelLoginCardDecor />
        <TetLoginCardDecor />
        <div className="noel-login-card glass-tier-3 grid w-full rounded-3xl lg:grid-cols-[1.12fr_0.88fr] overflow-hidden">
          <section className="noel-login-left relative hidden lg:flex flex-col justify-between p-10 xl:p-12 border-r border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)]">
            <div>
              <div className="flex items-center justify-between">
                <div className="noel-login-brand inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.18em] text-[var(--text-primary)] uppercase">
                  <span className="noel-login-brand-default inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--ios-accent)_30%,transparent)] bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]">
                    <Terminal className="w-4 h-4" />
                  </span>
                  <NoelLoginBrandLogo />
                  <TetLoginBrandLogo />
                  NodeShell
                </div>
                <span className="noel-login-online-pill glass-pill relative inline-flex items-center gap-2 px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                  <NoelLoginOnlineWreath />
                  <TetLoginOnlineFrame />
                  <i className="h-2 w-2 rounded-full bg-[var(--ios-success)] animate-pulse" />
                  System online
                </span>
              </div>
              <p className="noel-login-kicker mt-14 text-[11px] font-mono font-semibold uppercase tracking-[0.26em] text-[var(--ios-accent)]">
                Operations / Access gateway
              </p>
              <h1 className="noel-login-headline mt-5 max-w-xl text-5xl xl:text-[3.25rem] font-semibold leading-[1.08] tracking-[-0.04em] text-[var(--text-primary)]">
                Hệ thống của bạn.
                <br />
                Một điểm kiểm soát.
              </h1>
              <p className="noel-login-lead mt-5 max-w-lg text-[15px] leading-7 text-[var(--text-secondary)]">
                Theo dõi tài nguyên, điều khiển terminal và quản trị dữ liệu trong một không gian vận hành được bảo vệ xuyên suốt.
              </p>
            </div>
            <div className="space-y-4 mt-8">
              <div className="noel-login-terminal-wrap relative">
                <NoelLoginTerminalSprig />
                <TetLoginTerminalFiligree />
                <div className="noel-login-terminal glass-nested rounded-2xl border border-[var(--glass-hairline)] overflow-hidden">
                  <div className="flex h-10 items-center gap-2 border-b border-[var(--glass-hairline)] px-4">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <p className="ml-2 text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                      nodeshell / secure-channel
                    </p>
                    <Wifi className="noel-login-terminal-wifi ml-auto h-3.5 w-3.5 text-[var(--ios-success)]" />
                  </div>
                  <div className="space-y-2.5 p-5 font-mono text-[11px]">
                    <p className="text-[var(--text-primary)]">
                      <span className="text-[var(--ios-accent)] font-bold noel-login-prompt-default">$</span>
                      <span className="noel-login-prompt-festive text-emerald-400 font-bold">✓</span>{" "}
                      nodeshell status --secure{" "}
                      <span className="noel-login-holiday-tag text-amber-200/85">[holiday encryption active]</span>
                      <span className="tet-login-holiday-tag text-amber-200/90">[tet mode active]</span>
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <span className="text-[var(--ios-success)] font-bold">✓</span> encrypted transport established
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <span className="text-[var(--ios-success)] font-bold">✓</span> audit stream ready
                    </p>
                    <p className="text-[var(--text-primary)]">
                      <span className="text-[var(--ios-accent)] font-bold noel-login-prompt-default">›</span>
                      <span className="noel-login-prompt-festive text-emerald-400 font-bold">✓</span>{" "}
                      awaiting operator authentication
                      <span className="login-cursor" />
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="noel-login-stat glass-nested rounded-2xl border border-[var(--glass-hairline)] p-3.5">
                  <Activity className="noel-login-stat-default-icon h-4 w-4 mb-3 text-[var(--ios-accent)]" />
                  <NoelLoginStatIcon kind="monitoring" />
                  <TetLoginStatIcon kind="monitoring" />
                  <span className="block text-[9px] font-mono uppercase tracking-widest text-[var(--text-muted)]">Realtime</span>
                  <strong className="block mt-1 text-xs font-semibold text-[var(--text-primary)]">Monitoring</strong>
                </div>
                <div className="noel-login-stat glass-nested rounded-2xl border border-[var(--glass-hairline)] p-3.5">
                  <ShieldCheck className="noel-login-stat-default-icon h-4 w-4 mb-3 text-[var(--ios-accent)]" />
                  <NoelLoginStatIcon kind="audit" />
                  <TetLoginStatIcon kind="audit" />
                  <span className="block text-[9px] font-mono uppercase tracking-widest text-[var(--text-muted)]">Protected</span>
                  <strong className="block mt-1 text-xs font-semibold text-[var(--text-primary)]">Audit trail</strong>
                </div>
                <div className="noel-login-stat glass-nested rounded-2xl border border-[var(--glass-hairline)] p-3.5">
                  <Database className="noel-login-stat-default-icon h-4 w-4 mb-3 text-[var(--ios-accent)]" />
                  <NoelLoginStatIcon kind="data" />
                  <TetLoginStatIcon kind="data" />
                  <span className="block text-[9px] font-mono uppercase tracking-widest text-[var(--text-muted)]">Integrated</span>
                  <strong className="block mt-1 text-xs font-semibold text-[var(--text-primary)]">Data studio</strong>
                </div>
              </div>
            </div>
          </section>
          <section className="noel-login-right relative flex flex-col justify-center p-6 sm:p-10 xl:p-12">
            <div className="mb-10 flex items-center justify-between lg:hidden">
              <div className="noel-login-brand inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-[var(--text-primary)] uppercase">
                <span className="noel-login-brand-default inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--ios-accent)_30%,transparent)] bg-[var(--ios-accent-soft)] text-[var(--ios-accent)]">
                  <Terminal className="w-4 h-4" />
                </span>
                <NoelLoginBrandLogo />
                <TetLoginBrandLogo />
                NodeShell
              </div>
              <span className="noel-login-online-pill glass-pill relative inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                <i className="h-1.5 w-1.5 rounded-full bg-[var(--ios-success)] animate-pulse" /> Online
              </span>
            </div>
            <motion.div
              key={twoFactorChallenge ? "two-factor" : "credentials"}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              className="mx-auto w-full max-w-sm"
            >
              <div className="noel-login-form-header mb-8">
                <div className="noel-login-auth-default relative inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--ios-accent)_30%,transparent)] bg-[var(--ios-accent-soft)] text-[var(--ios-accent)] mb-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
                  {twoFactorChallenge ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[var(--ios-success)] ring-2 ring-[var(--glass-nested-bg)]" />
                </div>
                <NoelLoginAuthBadge twoFactor={twoFactorChallenge} />
                <TetLoginAuthBadge twoFactor={twoFactorChallenge} />
                <p className="noel-login-form-kicker text-[10px] font-mono font-semibold uppercase tracking-[0.24em] text-[var(--ios-accent)]">
                  Secure operator access
                </p>
                <h2 className="noel-login-title mt-2.5 text-3xl font-semibold text-[var(--text-primary)] tracking-[-0.035em]">
                  {twoFactorChallenge ? "Xác minh danh tính" : "Chào mừng trở lại"}
                </h2>
                <p className="noel-login-subtitle text-sm leading-6 text-[var(--text-secondary)] mt-2">
                  {twoFactorChallenge
                    ? "Nhập mã 6 số từ ứng dụng xác thực hoặc sử dụng mã khôi phục."
                    : "Đăng nhập để mở phiên điều khiển server được mã hóa."}
                </p>
              </div>
              <form onSubmit={onSubmit} method="post" className="space-y-5">
                {!twoFactorChallenge && (
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block mb-2 text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Tên đăng nhập
                    </label>
                    <div className="noel-login-input glass-input flex h-12 items-center gap-3 rounded-xl px-3.5 text-[var(--text-muted)] focus-within:text-[var(--ios-accent)]">
                      <Server className="noel-login-input-icon-default w-4 h-4 shrink-0" />
                      <User className="noel-login-input-icon-festive w-4 h-4 shrink-0" />
                      <input
                        id="login-username"
                        name="username"
                        type="text"
                        required
                        value={username}
                        onChange={(event) => onUsernameChange(event.target.value)}
                        placeholder="Nhập tên đăng nhập"
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        autoFocus={!username}
                        className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label
                    htmlFor={twoFactorChallenge ? "login-2fa-code" : "login-password"}
                    className="block mb-2 text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {twoFactorChallenge ? "Mã xác thực" : "Mật khẩu"}
                  </label>
                  <div className="noel-login-input glass-input flex h-12 items-center gap-3 rounded-xl px-3.5 text-[var(--text-muted)] focus-within:text-[var(--ios-accent)]">
                    <Key className="noel-login-input-icon-default w-4 h-4 shrink-0" />
                    {twoFactorChallenge ? (
                      <Key className="noel-login-input-icon-festive w-4 h-4 shrink-0" />
                    ) : (
                      <Lock className="noel-login-input-icon-festive w-4 h-4 shrink-0" />
                    )}
                    <input
                      id={twoFactorChallenge ? "login-2fa-code" : "login-password"}
                      name={twoFactorChallenge ? "one-time-code" : "password"}
                      type={twoFactorChallenge || showPassword ? "text" : "password"}
                      required
                      inputMode={twoFactorChallenge ? "numeric" : undefined}
                      placeholder={twoFactorChallenge ? "000 000" : "Nhập mật khẩu bảo mật"}
                      value={twoFactorChallenge ? twoFactorCode : password}
                      onChange={(event) =>
                        twoFactorChallenge ? onTwoFactorCodeChange(event.target.value) : onPasswordChange(event.target.value)
                      }
                      className={`min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none ${
                        twoFactorChallenge ? "tracking-[0.3em] font-mono" : ""
                      }`}
                      autoComplete={twoFactorChallenge ? "one-time-code" : "current-password"}
                      enterKeyHint="done"
                      autoFocus={twoFactorChallenge || Boolean(username)}
                    />
                    {!twoFactorChallenge && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        aria-pressed={showPassword}
                        className="inline-flex p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg transition"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </div>
                {!twoFactorChallenge && (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="inline-flex items-center gap-2.5 min-h-[32px]">
                      <input
                        id="login-remember-account"
                        name="rememberAccount"
                        type="checkbox"
                        checked={rememberAccount}
                        onChange={(event) => onRememberAccountChange(event.target.checked)}
                        className="h-4 w-4 rounded border border-[var(--glass-hairline)] accent-[var(--ios-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ios-accent)] cursor-pointer"
                      />
                      <label
                        htmlFor="login-remember-account"
                        className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] select-none cursor-pointer transition-colors"
                      >
                        Ghi nhớ tài khoản
                      </label>
                    </div>
                  </div>
                )}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[color-mix(in_srgb,var(--ios-danger)_12%,transparent)] border border-[color-mix(in_srgb,var(--ios-danger)_30%,transparent)] text-[var(--ios-danger)] text-xs font-mono"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </motion.div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="noel-login-submit glass-btn-primary group relative flex w-full h-12 items-center justify-center gap-2.5 rounded-xl text-xs font-semibold tracking-wide disabled:opacity-55"
                >
                  <span className="noel-login-btn-snow" aria-hidden="true" />
                  <span className="noel-login-btn-sparkles" aria-hidden="true" />
                  {loading ? (
                    <>
                      <RefreshCw className="relative z-10 w-4 h-4 animate-spin" />
                      <span className="relative z-10">Đang thiết lập phiên...</span>
                    </>
                  ) : (
                    <>
                      <span className="relative z-10">{twoFactorChallenge ? "Xác nhận truy cập" : "Đăng nhập hệ thống"}</span>
                      <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
                {twoFactorChallenge && (
                  <button
                    type="button"
                    onClick={onCancelTwoFactor}
                    className="glass-btn-ghost w-full py-2 rounded-xl text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Quay lại đăng nhập bằng mật khẩu
                  </button>
                )}
              </form>
              <div className="noel-login-divider mt-8 flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <span className="h-px flex-1 bg-[var(--glass-hairline)]" />
                Phiên được mã hóa và kiểm toán
                <span className="h-px flex-1 bg-[var(--glass-hairline)]" />
              </div>
              <p className="noel-login-greeting" aria-hidden="true">
                <span className="noel-login-greeting-tree">🎄</span>
                <span>MERRY CHRISTMAS • GIÁNG SINH AN LÀNH</span>
              </p>
              <TetLoginGreeting />
            </motion.div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
