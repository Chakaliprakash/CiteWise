import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderOpen,
  MessageSquareText,
  Settings,
  Star,
  UploadCloud,
  X
} from "lucide-react";
import { SANZO_WADA_PALETTES } from "../styles/palettes.js";

const NAV_ITEMS = [
  { id: "ask", label: "Ask Documents", icon: MessageSquareText },
  { id: "library", label: "My Library", icon: FolderOpen, showCount: true },
  { id: "recent", label: "Recent", icon: Clock },
  { id: "favorites", label: "Favorites", icon: Star, showFavCount: true },
  { id: "settings", label: "Settings", icon: Settings }
];

export default function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  documentCount,
  favoriteCount,
  apiOnline,
  onQuickUpload,
  paletteId
}) {
  const activePalette =
    SANZO_WADA_PALETTES.find((p) => p.id === paletteId) || SANZO_WADA_PALETTES[0];
  return (
    <>
      <div
        className={`mobile-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-header">
          <a
            href="#/ask"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("ask");
            }}
            title="CiteWise"
          >
            <span className="brand-mark">
              <BookOpen size={17} />
            </span>
            {!collapsed && (
              <span className="brand-text">
                <span className="brand-title-row">
                  <strong>CiteWise</strong>
                  <span className="brand-tier">PRO</span>
                </span>
                <span className="brand-sub">Document Intelligence</span>
              </span>
            )}
          </a>

          <button
            type="button"
            className="collapse-btn"
            onClick={mobileOpen ? onCloseMobile : onToggleCollapse}
            aria-label={
              mobileOpen ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {mobileOpen ? (
              <X size={15} />
            ) : collapsed ? (
              <ChevronRight size={15} />
            ) : (
              <ChevronLeft size={15} />
            )}
          </button>
        </div>

        <div className="sidebar-cta-wrap">
          <button
            type="button"
            className="sidebar-upload-btn"
            onClick={() => {
              onQuickUpload();
              onCloseMobile();
            }}
            title="Upload documents"
          >
            <UploadCloud size={15} />
            {!collapsed && <span>Upload documents</span>}
          </button>
        </div>

        <nav className="sidebar-nav">
          {!collapsed && <div className="nav-section-label">Workspace</div>}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.id || (activeRoute === "document" && item.id === "library");
            const badge = item.showCount
              ? documentCount
              : item.showFavCount && favoriteCount > 0
                ? favoriteCount
                : null;

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={17} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && badge !== null && <span className="nav-badge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {!collapsed && (
            <div className="sidebar-specimen" title={`${activePalette.combination}: ${activePalette.name}`}>
              <div className="sidebar-specimen-bars" aria-hidden="true">
                {activePalette.swatches.map((s) => (
                  <span key={s.label} style={{ backgroundColor: s.hex }} />
                ))}
              </div>
              <div className="sidebar-specimen-meta">
                <span>{activePalette.combination}</span>
                <span>{activePalette.name}</span>
              </div>
            </div>
          )}

          {!collapsed && (
            <div className="sidebar-status-box">
              <i className={`status-dot ${apiOnline ? "online" : "offline"}`} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 11.5, color: "var(--sidebar-text-bright)" }}>
                  {apiOnline ? "Engine Ready" : "Engine Offline"}
                </div>
                <div style={{ fontSize: 10.5, color: "var(--sidebar-muted)" }}>
                  {documentCount} indexed file{documentCount === 1 ? "" : "s"}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="profile-btn"
            onClick={() => {
              onNavigate("settings");
              onCloseMobile();
            }}
            title="Workspace settings"
          >
            <span className="avatar">CW</span>
            {!collapsed && (
              <span className="profile-meta">
                <strong>Default Workspace</strong>
                <span>Local Environment</span>
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
