import { ChevronRight, Menu, Moon, RefreshCw, Search, Sun } from "lucide-react";

export default function TopBar({
  breadcrumbs,
  onNavigate,
  apiOnline,
  syncing,
  onRefresh,
  onOpenMobileMenu,
  onOpenCommandPalette,
  theme,
  onToggleTheme
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <nav className="breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <span key={crumb.label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {index > 0 && <ChevronRight size={14} style={{ color: "var(--text-muted)" }} />}
                {isLast || !crumb.route ? (
                  <span className="crumb-current">{crumb.label}</span>
                ) : (
                  <button type="button" onClick={() => onNavigate(crumb.route)}>
                    {crumb.label}
                  </button>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="cmd-trigger"
          onClick={onOpenCommandPalette}
          aria-label="Open quick command palette"
          title="Quick jump (Ctrl+K)"
        >
          <Search size={14} />
          <span>Quick jump</span>
          <kbd className="kbd">Ctrl K</kbd>
        </button>

        <button
          type="button"
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Switch to Warm Ivory light mode" : "Switch to Deep Pine dark mode"}
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div
          className="status-pill"
          role="status"
          aria-live="polite"
          title={apiOnline ? "Spring Boot API connected" : "Backend unreachable on port 8080"}
        >
          <i className={`status-dot ${apiOnline ? "online" : "offline"}`} />
          <span>{apiOnline ? "API Ready" : "Offline"}</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          disabled={syncing}
          aria-label="Synchronize workspace"
          title="Synchronize with backend"
        >
          <RefreshCw size={15} className={syncing ? "spin" : ""} />
        </button>
      </div>
    </header>
  );
}
