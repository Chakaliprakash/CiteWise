import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, FolderOpen, MessageSquareText, Search, Settings, Star, X } from "lucide-react";

export default function CommandPaletteModal({ open, onClose, documents, onNavigate, onOpenDocument }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const actions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navItems = [
      { id: "nav-ask", label: "Go to Ask Documents", meta: "Research studio", icon: MessageSquareText, run: () => onNavigate("ask") },
      { id: "nav-library", label: "Go to My Library", meta: "Manage files", icon: FolderOpen, run: () => onNavigate("library") },
      { id: "nav-recent", label: "Go to Recent Documents", meta: "Latest uploads", icon: FileText, run: () => onNavigate("recent") },
      { id: "nav-favorites", label: "Go to Favorites", meta: "Starred items", icon: Star, run: () => onNavigate("favorites") },
      { id: "nav-settings", label: "Go to Settings", meta: "Theme & retrieval", icon: Settings, run: () => onNavigate("settings") }
    ].filter((item) => !q || item.label.toLowerCase().includes(q));

    const docItems = (documents || [])
      .filter((doc) => !q || doc.filename.toLowerCase().includes(q))
      .slice(0, 8)
      .map((doc) => ({
        id: `doc-${doc.id}`,
        label: doc.filename,
        meta: `${doc.status} · ${doc.chunkCount ?? 0} chunks`,
        icon: FileText,
        run: () => onOpenDocument(doc.id)
      }));

    return [...navItems, ...docItems];
  }, [query, documents, onNavigate, onOpenDocument]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev - 1 + actions.length) % actions.length : 0));
      } else if (event.key === "Enter" && actions[activeIndex]) {
        event.preventDefault();
        actions[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, actions, activeIndex]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 560, padding: 0, overflow: "hidden" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "14px 16px",
            borderBottom: "1px solid var(--border-subtle)"
          }}
        >
          <Search size={16} style={{ color: "var(--accent-text)" }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view or search indexed documents..."
            style={{
              flex: 1,
              border: 0,
              outline: 0,
              background: "transparent",
              fontSize: 14,
              color: "var(--text-primary)"
            }}
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close command palette">
            <X size={15} />
          </button>
        </div>

        <div style={{ maxHeight: 340, overflowY: "auto", padding: 8 }}>
          {actions.length === 0 ? (
            <div style={{ padding: "28px 12px", textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
              No matching views or documents.
            </div>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    border: isHighlighted ? "1px solid var(--accent-border)" : "1px solid transparent",
                    borderRadius: "var(--radius-md)",
                    background: isHighlighted ? "var(--accent-soft)" : "transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    color: "var(--text-primary)",
                    fontSize: 13,
                    transition: "background 120ms ease"
                  }}
                >
                  <Icon
                    size={15}
                    style={{
                      color: isHighlighted ? "var(--accent-text)" : "var(--text-muted)",
                      flexShrink: 0
                    }}
                  />
                  <span
                    style={{
                      flex: 1,
                      fontWeight: 500,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {item.label}
                  </span>
                  {item.meta && (
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 10.5,
                        color: "var(--text-muted)"
                      }}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div
          style={{
            padding: "9px 14px",
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-muted)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 11,
            color: "var(--text-muted)"
          }}
        >
          <span>
            <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> navigate ·{" "}
            <kbd className="kbd">Enter</kbd> open
          </span>
          <span>
            <kbd className="kbd">Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
