import { RefreshCw, ShieldCheck } from "lucide-react";

export default function SettingsPage({
  retrievalLimit,
  onChangeRetrievalLimit,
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
          <p>Configure retrieval defaults and inspect workspace connectivity.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "var(--cw-navy)" }}>
            Retrieval & Citation Depth
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--cw-slate)" }}>
            Maximum number of top-ranked BM25 chunks sent to Gemini per question (capped at 10 by the backend).
          </p>

          <label
            htmlFor="retrieval-limit-select"
            style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6 }}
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

        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "var(--cw-navy)" }}>
            Backend Connectivity
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--cw-slate)" }}>
            Live status of the Spring Boot API and indexed H2/MySQL document store.
          </p>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
            <span className={`badge ${apiOnline ? "badge-success" : "badge-error"}`}>
              <i className={`status-dot ${apiOnline ? "online" : "offline"}`} />
              {apiOnline ? "Connected (port 8080)" : "Offline"}
            </span>
            <span style={{ fontSize: 12, color: "var(--cw-slate)" }}>{documentCount} document(s)</span>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh} disabled={syncing}>
            <RefreshCw size={14} className={syncing ? "spin" : ""} />
            {syncing ? "Checking..." : "Test connection"}
          </button>
        </section>

        <section className="card" style={{ padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <ShieldCheck size={16} style={{ color: "var(--cw-gold-dark)" }} />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "var(--cw-navy)" }}>
              Grounding & Keyboard Shortcuts
            </h2>
          </div>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--cw-slate)" }}>
            CiteWise answers only from retrieved evidence and returns an insufficient-evidence response if no passages match.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Quick command palette</span>
              <kbd className="kbd">Ctrl + K</kbd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Submit question</span>
              <kbd className="kbd">Enter</kbd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Close modal or drawer</span>
              <kbd className="kbd">Esc</kbd>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
