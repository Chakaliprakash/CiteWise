import { ChevronRight, Menu, RefreshCw, Search } from "lucide-react";
import { SANZO_WADA_PALETTES } from "../styles/palettes.js";

export default function TopBar({
  breadcrumbs,
  onNavigate,
  apiOnline,
  syncing,
  onRefresh,
  onOpenMobileMenu,
  onOpenCommandPalette,
  paletteId,
  onChangePalette
}) {
  const currentIndex = Math.max(
    0,
    SANZO_WADA_PALETTES.findIndex((p) => p.id === paletteId)
  );
  const currentPalette = SANZO_WADA_PALETTES[currentIndex] || SANZO_WADA_PALETTES[0];
  const nextPalette = SANZO_WADA_PALETTES[(currentIndex + 1) % SANZO_WADA_PALETTES.length];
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
                {index > 0 && <ChevronRight size={14} style={{ color: "var(--cw-slate)" }} />}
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
          className="palette-cycle-btn"
          onClick={() => onChangePalette(nextPalette.id)}
          aria-label={`Active palette: ${currentPalette.combination} ${currentPalette.name}. Click to switch to ${nextPalette.name}`}
          title={`${currentPalette.combination}: ${currentPalette.name} — Click to cycle`}
        >
          <span className="palette-dots" aria-hidden="true">
            {currentPalette.swatches.map((s) => (
              <span key={s.label} className="palette-dot" style={{ backgroundColor: s.hex }} />
            ))}
          </span>
          <span className="palette-cycle-label">{currentPalette.combination.replace("Combination ", "")}</span>
        </button>

        <div
          className="status-pill"
          role="status"
          aria-live="polite"
          title={apiOnline ? "Spring Boot API connected" : "Backend unreachable on port 8080"}
        >
          <i className={`status-dot ${apiOnline ? "online" : "offline"}`} />
          <span>{apiOnline ? "API Connected" : "API Offline"}</span>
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
