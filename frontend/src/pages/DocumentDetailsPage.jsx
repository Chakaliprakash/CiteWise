import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  FileText,
  LoaderCircle,
  MessageSquareText,
  Search,
  Send,
  Star,
  Trash2
} from "lucide-react";
import { searchPassages } from "../api/client.js";
import { formatBytes, formatDate, formatStatusLabel, getFileExtension } from "../utils/format.js";
import ConfirmModal from "../components/ConfirmModal.jsx";

export default function DocumentDetailsPage({
  document: doc,
  isFavorite,
  onToggleFavorite,
  onBack,
  onAskWithPrompt,
  onDeleteDocument,
  notify
}) {
  const [passageQuery, setPassageQuery] = useState("");
  const [passages, setPassages] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [quickQuestion, setQuickQuestion] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const abortRef = useRef(null);

  useEffect(() => {
    setPassages([]);
    setPassageQuery("");
    setHasSearched(false);
    return () => abortRef.current?.abort();
  }, [doc?.id]);

  if (!doc) {
    return (
      <div className="card empty-box">
        <div className="empty-icon">
          <FileText size={20} />
        </div>
        <h3>Document not found</h3>
        <p>This document may have been deleted or is no longer in your workspace.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={onBack}>
          <ArrowLeft size={14} />
          Back to My Library
        </button>
      </div>
    );
  }

  async function handleSearchPassages(event) {
    event.preventDefault();
    const q = passageQuery.trim();
    if (!q || searching) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearching(true);
    try {
      const results = await searchPassages(
        { query: q, documentIds: [doc.id], limit: 10 },
        controller.signal
      );
      setPassages(Array.isArray(results) ? results : []);
      setHasSearched(true);
    } catch (error) {
      if (error.name !== "AbortError") {
        notify(error.message || "Passage search failed.", "error");
      }
    } finally {
      if (abortRef.current === controller) {
        setSearching(false);
      }
    }
  }

  function handleQuickAsk(event) {
    event.preventDefault();
    const prompt = quickQuestion.trim();
    if (!prompt) return;
    onAskWithPrompt(doc.id, prompt);
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDeleteDocument(doc);
      setConfirmOpen(false);
      onBack();
    } finally {
      setDeleting(false);
    }
  }

  const ext = getFileExtension(doc.filename);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBack}
            style={{ marginBottom: 12 }}
          >
            <ArrowLeft size={14} />
            Back to Library
          </button>
          <h1 style={{ wordBreak: "break-word" }}>{doc.filename}</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <span className={`badge ${ext === "PDF" ? "badge-pdf" : "badge-txt"}`}>{ext}</span>
            <span className="badge badge-gold">{formatBytes(doc.fileSize)}</span>
            <span className="badge">{doc.pageCount ?? "—"} page(s)</span>
            <span className="badge">{doc.chunkCount ?? 0} indexed chunks</span>
          </div>
        </div>

        <div className="page-meta-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onToggleFavorite(doc.id)}
          >
            <Star
              size={14}
              style={isFavorite ? { color: "var(--accent-primary)", fill: "var(--accent-primary)" } : undefined}
            />
            {isFavorite ? "Favorited" : "Favorite"}
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      </div>

      <div className="details-layout">
        {/* Extracted Passage Explorer */}
        <section className="card" style={{ padding: 24 }}>
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Document Passages</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              Search inside this file to inspect relevant indexed excerpts.
            </p>
          </div>

          <form className="inline-search-bar" onSubmit={handleSearchPassages}>
            <Search size={16} style={{ color: "var(--text-muted)" }} />
            <label htmlFor="doc-passage-search" className="sr-only">
              Search passages inside this document
            </label>
            <input
              id="doc-passage-search"
              className="inline-search-input"
              value={passageQuery}
              onChange={(e) => setPassageQuery(e.target.value)}
              placeholder="Search keywords or phrases in this document..."
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={searching || !passageQuery.trim()}>
              {searching ? <LoaderCircle size={14} className="spin" /> : "Search"}
            </button>
          </form>

          {!hasSearched && !searching && (
            <div className="empty-box" style={{ padding: "32px 12px" }}>
              <div className="empty-icon">
                <Search size={18} />
              </div>
              <h3>Explore document content</h3>
              <p>
                Enter a keyword above to view matching passages from <strong>{doc.filename}</strong>.
              </p>
            </div>
          )}

          {hasSearched && !searching && passages.length === 0 && (
            <div className="empty-box" style={{ padding: "32px 12px" }}>
              <h3>No matching passages</h3>
              <p>Try different keywords from the document.</p>
            </div>
          )}

          {passages.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {passages.map((item) => (
                <div key={item.chunkId} className="source-passage-card">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span className="badge badge-gold">
                      {item.pageNumber != null ? `Page ${item.pageNumber}` : "Extracted passage"}
                    </span>
                  </div>
                  <p className="source-passage-excerpt">{item.excerpt}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Metadata & Quick Ask Sidebar */}
        <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 600 }}>Document Metadata</h2>
            <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "110px 1fr", rowGap: 11, fontSize: 13 }}>
              <dt style={{ color: "var(--text-muted)" }}>Status</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{formatStatusLabel(doc.status)}</dd>

              <dt style={{ color: "var(--text-muted)" }}>Content Type</dt>
              <dd style={{ margin: 0, fontFamily: "var(--font-mono)", fontSize: 12 }}>{doc.contentType || "—"}</dd>

              <dt style={{ color: "var(--text-muted)" }}>File Size</dt>
              <dd className="tabular" style={{ margin: 0 }}>{formatBytes(doc.fileSize)}</dd>

              <dt style={{ color: "var(--text-muted)" }}>Pages</dt>
              <dd className="tabular" style={{ margin: 0 }}>{doc.pageCount ?? "—"}</dd>

              <dt style={{ color: "var(--text-muted)" }}>Chunks</dt>
              <dd className="tabular" style={{ margin: 0 }}>{doc.chunkCount ?? 0}</dd>

              <dt style={{ color: "var(--text-muted)" }}>Uploaded</dt>
              <dd className="tabular" style={{ margin: 0 }}>{formatDate(doc.createdAt)}</dd>
            </dl>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <MessageSquareText size={16} style={{ color: "var(--accent-text)" }} />
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Ask this document</h2>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "var(--text-muted)" }}>
              Opens Research Studio scoped exclusively to {doc.filename}.
            </p>
            <form onSubmit={handleQuickAsk} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label htmlFor="quick-doc-ask" className="sr-only">
                Question about {doc.filename}
              </label>
              <input
                id="quick-doc-ask"
                className="input"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="Ask a question about this file..."
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={!quickQuestion.trim()}>
                <Send size={13} />
                Ask CiteWise
              </button>
            </form>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete document"
        description={`Permanently delete "${doc.filename}" and its ${doc.chunkCount ?? 0} indexed chunks?`}
        confirmLabel="Delete document"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
