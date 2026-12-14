"use client";

import { Moon, Sun } from "lucide-react";
import { useUiTheme } from "@/hooks/useUiTheme";

export function UiThemeToggle({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { resolvedTheme, toggleTheme } = useUiTheme();
  const isLight = resolvedTheme === "light";

  const label = isLight
    ? "Chuyển sang giao diện tối (Dark Mode)"
    : "Chuyển sang giao diện sáng (Light Mode)";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-testid="ui-theme-toggle"
      data-theme-state={resolvedTheme}
      className={`ui-theme-toggle ${compact ? "is-compact" : ""} ${className}`.trim()}
    >
      <span className="ui-theme-toggle-track" aria-hidden="true">
        <span className={`ui-theme-toggle-icon ${isLight ? "is-active" : ""}`}>
          <Sun className="h-3.5 w-3.5" strokeWidth={2.1} />
        </span>
        <span className={`ui-theme-toggle-icon ${!isLight ? "is-active" : ""}`}>
          <Moon className="h-3.5 w-3.5" strokeWidth={2.1} />
        </span>
      </span>
      {!compact && (
        <span className="ui-theme-toggle-label">
          {isLight ? "Sáng" : "Tối"}
        </span>
      )}
    </button>
  );
}
