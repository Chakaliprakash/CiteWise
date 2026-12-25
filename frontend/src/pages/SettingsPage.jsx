import { Check, Keyboard, Moon, RefreshCw, ShieldCheck, SlidersHorizontal, Sun } from "lucide-react";

const THEME_OPTIONS = [
  {
    id: "light",
    title: "Warm Ivory",
    subtitle: "Daylight paper canvas with deep forest ink and brushed gold accents.",
    swatches: ["#FBF9F4", "#F3EFE4", "#132A1F", "#C9A962"],
    icon: Sun
  },
  {
    id: "dark",
    title: "Deep Pine Night",
    subtitle: "Low-glare forest canopy surfaces with warm ivory text and brushed gold highlights.",
    swatches: ["#0D1C15", "#132A1F", "#193729", "#C9A962"],
    icon: Moon
  }
];

export default function SettingsPage({
  retrievalLimit,
  onChangeRetrievalLimit,
  theme,
  onChangeTheme,
  apiOnline,
  syncing,
  onRefresh,
  documentCount
}) {
  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Settings</h1>
          <p>Personalize your reading theme, retrieval depth, and workspace connectivity.</p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Appearance Card */}
        <section className="card" style={{ padding: 22, gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <Sun size={16} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>Appearance & Theme</h2>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-muted)" }}>
            Crafted with the signature Forest Green, Brushed Gold & Warm Ivory palette in balanced 60-30-10 proportion.
          </p>

          <div className="theme-preview-grid" role="radiogroup" aria-label="Color theme">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`theme-preview-card ${isActive ? "active" : ""}`}
                  onClick={() => onChangeTheme(opt.id)}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 600, fontSize: 14, color: "var(--text-primary)" }}>
                      <Icon size={15} style={{ color: "var(--accent-text)" }} />
                      {opt.title}
                    </span>
                    {isActive && (
                      <span className="badge badge-gold">
                        <Check size={11} />
                        Active
                      </span>
                    )}
                  </div>
                  <div className="theme-swatch-row" aria-hidden="true">
                    {opt.swatches.map((hex) => (
                      <span key={hex} style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.45 }}>
                    {opt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Retrieval Depth */}
        <section className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <SlidersHorizontal size={16} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Retrieval & Citation Depth</h2>
          </div>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>
            Maximum number of top-ranked BM25 chunks sent to Gemini per question (capped at 10 by the backend).
          </p>

          <label
            htmlFor="retrieval-limit-select"
            style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 8, color: "var(--text-secondary)" }}
          >
            Default Top-K passages
          </label>
          <select
            id="retrieval-limit-select"
            className="select"
            value={retrievalLimit}
            onChange={(e) => onChangeRetrievalLimit(Number(e.target.value))}
            style={{ width: "100%" }}
          >
            {[3, 5, 8, 10].map((val) => (
              <option key={val} value={val}>
                Top {val} passages
              </option>
            ))}
          </select>
        </section>

        {/* Backend Connectivity */}
        <section className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <ShieldCheck size={16} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Backend Connectivity</h2>
          </div>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>
            Live status of the Spring Boot API and indexed document repository.
          </p>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
            <span className={`badge ${apiOnline ? "badge-success" : "badge-error"}`}>
              <i className={`status-dot ${apiOnline ? "online" : "offline"}`} />
              {apiOnline ? "Connected (port 8080)" : "Offline"}
            </span>
            <span className="tabular" style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
              {documentCount} document{documentCount === 1 ? "" : "s"}
            </span>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh} disabled={syncing}>
            <RefreshCw size={14} className={syncing ? "spin" : ""} />
            {syncing ? "Checking..." : "Test connection"}
          </button>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="card" style={{ padding: 22, gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Keyboard size={16} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Keyboard Shortcuts</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}>
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Quick command palette</span>
              <kbd className="kbd">Ctrl + K</kbd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}>
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Submit question</span>
              <kbd className="kbd">Enter</kbd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}>
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>New line in query</span>
              <kbd className="kbd">Shift + Enter</kbd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "var(--radius-md)", background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}>
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Close modal or drawer</span>
              <kbd className="kbd">Esc</kbd>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
