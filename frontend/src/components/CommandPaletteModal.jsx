import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, FolderOpen, MessageSquareText, Search, Settings, Star, X } from "lucide-react";

export default function CommandPaletteModal({ open, onClose, documents, onNavigate, onOpenDocument }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const actions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navItems = [
      { id: "nav-ask", label: "Go to Ask Documents", icon: MessageSquareText, run: () => onNavigate("ask") },
      { id: "nav-library", label: "Go to My Library", icon: FolderOpen, run: () => onNavigate("library") },
      { id: "nav-recent", label: "Go to Recent Documents", icon: FileText, run: () => onNavigate("recent") },
      { id: "nav-favorites", label: "Go to Favorites", icon: Star, run: () => onNavigate("favorites") },
      { id: "nav-settings", label: "Go to Settings", icon: Settings, run: () => onNavigate("settings") }
    ].filter((item) => !q || item.label.toLowerCase().includes(q));

    const docItems = (documents || [])
      .filter((doc) => !q || doc.filename.toLowerCase().includes(q))
      .slice(0, 6)
      .map((doc) => ({
        id: `doc-${doc.id}`,
        label: doc.filename,
        meta: `${doc.status} · ${doc.chunkCount ?? 0} chunks`,
        icon: FileText,
        run: () => onOpenDocument(doc.id)
      }));

    return [...navItems, ...docItems];
  }, [query, documents, onNavigate, onOpenDocument]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={onClose}
    >
      <div className="modal-panel" style={{ maxWidth: 540, padding: 0, overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderBottom: "1px solid var(--cw-border)" }}>
          <Search size={16} style={{ color: "var(--cw-slate)" }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view or document..."
            style={{ flex: 1, border: 0, outline: 0, fontSize: 14, color: "var(--cw-text-primary)" }}
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close command palette">
            <X size={15} />
          </button>
        </div>

        <div style={{ maxHeight: 320, overflowY: "auto", padding: 8 }}>
          {actions.length === 0 ? (
            <div style={{ padding: "24px 12px", textAlign: "center", color: "var(--cw-slate)", fontSize: 13 }}>
              No matching views or documents.
            </div>
          ) : (
            actions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 10px",
                    border: 0,
                    borderRadius: "var(--cw-radius-md)",
                    background: "transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    color: "var(--cw-text-primary)",
                    fontSize: 13
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--cw-ivory)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <Icon size={15} style={{ color: "var(--cw-slate)", flexShrink: 0 }} />
                  <span style={{ flex: 1, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.label}
                  </span>
                  {item.meta && (
                    <span style={{ fontSize: 11, color: "var(--cw-slate)" }}>{item.meta}</span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
