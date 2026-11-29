import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Database,
  FileSearch,
  FileText,
  GitCompare,
  Layers,
  LoaderCircle,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X
} from "lucide-react";
import { askDocuments } from "../api/client.js";
import EditorialAnswer from "../components/EditorialAnswer.jsx";

const STARTER_PROMPTS = [
  {
    title: "Executive summary",
    prompt: "Summarize the key points across the uploaded documents.",
    icon: Sparkles
  },
  {
    title: "Dates & milestones",
    prompt: "Find important dates, timelines, and deadlines.",
    icon: CalendarClock
  },
  {
    title: "Cross-document compare",
    prompt: "Compare key concepts and differences across documents.",
    icon: GitCompare
  },
  {
    title: "Deep-dive explanation",
    prompt: "Explain the main technical concepts in detail.",
    icon: FileSearch
  }
];

export default function AskDocumentsPage({
  documents,
  selectedIds,
  onToggleSelect,
  onClearSelection,
  apiOnline,
  retrievalLimit,
  results,
  onAddResult,
  pendingPrompt,
  onConsumePendingPrompt,
  onOpenDocument,
  onNavigate,
  onQuickUpload,
  notify
}) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [drawerState, setDrawerState] = useState(null);

  const abortRef = useRef(null);
  const textareaRef = useRef(null);

  const readyDocs = useMemo(
    () => documents.filter((doc) => doc.status === "READY"),
    [documents]
  );

  const totalPassages = useMemo(
    () => documents.reduce((acc, doc) => acc + (doc.chunkCount || 0), 0),
    [documents]
  );

  useEffect(() => {
    if (!drawerState) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDrawerState(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerState]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (pendingPrompt && !asking && apiOnline) {
      const promptText = pendingPrompt;
      onConsumePendingPrompt();
      submitQuestion(promptText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt, apiOnline]);

  async function submitQuestion(rawPrompt) {
    const prompt = (rawPrompt ?? question).trim();
    if (!prompt || asking) return;
    if (!apiOnline) {
      notify("Backend is offline. Verify the Spring Boot API on port 8080.", "error");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAsking(true);
    setQuestion("");

    try {
      const data = await askDocuments(
        { query: prompt, documentIds: selectedIds, limit: retrievalLimit },
        controller.signal
      );

      onAddResult({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        query: prompt,
        answer: data?.answer || "No answer returned by the backend.",
        grounded: Boolean(data?.grounded),
        citations: Array.isArray(data?.citations) ? data.citations : [],
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      onAddResult({
        id: `${Date.now()}-err`,
        query: prompt,
        error: error.message || "Request failed.",
        grounded: false,
        citations: [],
        createdAt: new Date().toISOString()
      });
      notify(error.message || "Could not complete query.", "error");
    } finally {
      if (abortRef.current === controller) {
        setAsking(false);
      }
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitQuestion();
    }
  }

  function handleCancelRequest() {
    abortRef.current?.abort();
    setAsking(false);
    notify("Query cancelled.", "info");
  }

  async function handleCopyAnswer(entry) {
    try {
      await navigator.clipboard.writeText(entry.answer || "");
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 1800);
    } catch {
      notify("Clipboard access was denied by the browser.", "error");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Ask Documents</h1>
          <p>
            Research across your indexed documents with verifiable source attribution.
          </p>
        </div>

        <div className="page-meta-bar">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onQuickUpload}>
            <UploadCloud size={14} />
            Upload files
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("library")}>
            <BookOpen size={14} />
            Open Library
          </button>
        </div>
      </div>

      {/* Live Workspace Metrics Strip */}
      <div className="metrics-strip">
        <div className="metric-tile">
          <div>
            <div className="metric-label">Documents</div>
            <div className="metric-value">{documents.length}</div>
          </div>
          <div className="metric-icon">
            <FileText size={16} />
          </div>
        </div>

        <div className="metric-tile">
          <div>
            <div className="metric-label">Ready for Q&A</div>
            <div className="metric-value">{readyDocs.length}</div>
          </div>
          <div className="metric-icon">
            <ShieldCheck size={16} />
          </div>
        </div>

        <div className="metric-tile">
          <div>
            <div className="metric-label">Indexed Passages</div>
            <div className="metric-value">{totalPassages}</div>
          </div>
          <div className="metric-icon">
            <Layers size={16} />
          </div>
        </div>

        <div className="metric-tile">
          <div>
            <div className="metric-label">Active Scope</div>
            <div className="metric-value" style={{ fontSize: 16 }}>
              {selectedIds.length > 0 ? `${selectedIds.length} selected` : "All ready"}
            </div>
          </div>
          <div className="metric-icon">
            <Database size={16} />
          </div>
        </div>
      </div>

      {/* Two-Column Studio: Research Canvas + Context Scope Inspector */}
      <div className="studio-grid">
        <div className="studio-main">
          <div className="composer-card">
            <label htmlFor="ask-query-input" className="sr-only">
              Ask a question across your knowledge base
            </label>
            <textarea
              id="ask-query-input"
              ref={textareaRef}
              className="composer-textarea"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question across your knowledge base..."
              disabled={asking}
            />

            <div className="composer-footer">
              <span style={{ fontSize: 12, color: "var(--cw-slate)" }}>
                Press <kbd className="kbd">Enter</kbd> to ask · <kbd className="kbd">Shift + Enter</kbd> for new line
              </span>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {asking ? (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleCancelRequest}>
                    <X size={14} />
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!question.trim() || !apiOnline}
                    onClick={() => submitQuestion()}
                  >
                    <Send size={14} />
                    Ask CiteWise
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Starter Prompt Cards when idle */}
          {results.length === 0 && !asking && (
            <div className="prompt-cards-grid" aria-label="Suggested research prompts">
              {STARTER_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    className="prompt-card"
                    onClick={() => {
                      setQuestion(item.prompt);
                      textareaRef.current?.focus();
                    }}
                  >
                    <div className="prompt-card-icon">
                      <Icon size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.prompt}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Editorial Answer Stream */}
          {(asking || results.length > 0) && (
            <section className="answer-stream" aria-label="Answers">
              {asking && (
                <div className="answer-card" role="status" aria-live="polite">
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                    <LoaderCircle size={16} className="spin" style={{ color: "var(--cw-gold-dark)" }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--cw-slate)" }}>
                      Synthesizing answer from your documents...
                    </span>
                  </div>
                  <div className="skeleton" style={{ height: 14, width: "92%", marginBottom: 9 }} />
                  <div className="skeleton" style={{ height: 14, width: "82%", marginBottom: 9 }} />
                  <div className="skeleton" style={{ height: 14, width: "64%" }} />
                </div>
              )}

              {results.map((entry) => {
                const uniqueDocs = [];
                const seenDocIds = new Set();
                for (const c of entry.citations || []) {
                  if (!seenDocIds.has(c.documentId)) {
                    seenDocIds.add(c.documentId);
                    uniqueDocs.push({ documentId: c.documentId, filename: c.filename });
                  }
                }

                return (
                  <article key={entry.id} className="answer-card">
                    <div className="answer-question-header">
                      <h2 className="answer-question">{entry.query}</h2>
                    </div>

                    {entry.error ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--cw-error-dark)", fontSize: 14 }}>
                        <AlertCircle size={16} />
                        <span>{entry.error}</span>
                      </div>
                    ) : (
                      <EditorialAnswer
                        text={entry.answer}
                        citations={entry.citations}
                        onInspectSource={(sourceId) =>
                          setDrawerState({ entry, highlightedSourceId: sourceId })
                        }
                      />
                    )}

                    {!entry.error && (
                      <div className="answer-attribution">
                        <div className="source-pills">
                          {uniqueDocs.length > 0 ? (
                            uniqueDocs.map((doc) => (
                              <button
                                key={doc.documentId}
                                type="button"
                                className="source-doc-pill"
                                onClick={() => onOpenDocument(doc.documentId)}
                                title={`Open ${doc.filename}`}
                              >
                                <FileText size={12} style={{ color: "var(--cw-gold-dark)" }} />
                                <span>{doc.filename}</span>
                              </button>
                            ))
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--cw-slate)" }}>
                              No matching source passages found
                            </span>
                          )}
                        </div>

                        <div className="answer-actions">
                          {entry.citations.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setDrawerState({ entry, highlightedSourceId: null })}
                            >
                              View sources ({entry.citations.length})
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleCopyAnswer(entry)}
                          >
                            {copiedId === entry.id ? <Check size={13} /> : <Copy size={13} />}
                            {copiedId === entry.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </div>

        {/* Right Column: Knowledge Scope Inspector */}
        <aside className="context-panel" aria-label="Knowledge scope">
          <div className="context-panel-head">
            <h2>Knowledge Scope</h2>
            {selectedIds.length > 0 ? (
              <button
                type="button"
                onClick={onClearSelection}
                style={{
                  border: 0,
                  background: "transparent",
                  color: "var(--cw-gold-dark)",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Use all ({readyDocs.length})
              </button>
            ) : (
              <span className="badge badge-gold">All ready</span>
            )}
          </div>

          <p style={{ margin: "10px 0 0", fontSize: 12, color: "var(--cw-slate)" }}>
            {selectedIds.length > 0
              ? `Queries are scoped to ${selectedIds.length} selected document(s).`
              : "Queries search across all ready documents. Select files below to narrow scope."}
          </p>

          {documents.length === 0 ? (
            <div style={{ padding: "24px 8px", textAlign: "center" }}>
              <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "var(--cw-slate)" }}>
                No documents uploaded yet.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onQuickUpload}>
                <UploadCloud size={13} />
                Upload PDF or TXT
              </button>
            </div>
          ) : (
            <div className="context-doc-list">
              {documents.map((doc) => {
                const isSelected = selectedIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className={`context-doc-item ${isSelected ? "selected" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(doc.id)}
                      style={{ accentColor: "var(--cw-gold)" }}
                    />
                    <span
                      style={{
                        flex: 1,
                        fontWeight: 500,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}
                      title={doc.filename}
                    >
                      {doc.filename}
                    </span>
                    <span className="badge" style={{ fontSize: 10 }}>
                      {doc.status === "READY" ? "Ready" : doc.status}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* On-Demand Source Drawer */}
      {drawerState && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Source passages"
          onClick={() => setDrawerState(null)}
        >
          <aside className="source-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="source-drawer-header">
              <div>
                <h2>Source Passages</h2>
                <span style={{ fontSize: 12, color: "var(--cw-slate)" }}>
                  {drawerState.entry.citations.length} referenced excerpt(s)
                </span>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawerState(null)}
                aria-label="Close sources"
              >
                <X size={15} />
              </button>
            </div>

            <div className="source-drawer-body">
              {drawerState.entry.citations.map((citation) => {
                const isHighlighted = drawerState.highlightedSourceId === citation.sourceId;
                const indexNum = (citation.sourceId || "").replace("S", "");
                return (
                  <div
                    key={`${citation.sourceId}-${citation.chunkId}`}
                    className={`source-passage-card ${isHighlighted ? "highlighted" : ""}`}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <span className="badge badge-gold">{indexNum || citation.sourceId}</span>
                        <button
                          type="button"
                          className="doc-title-btn"
                          onClick={() => {
                            setDrawerState(null);
                            onOpenDocument(citation.documentId);
                          }}
                          style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        >
                          {citation.filename}
                        </button>
                      </div>
                      {citation.pageNumber != null && (
                        <span style={{ fontSize: 11, color: "var(--cw-slate)", flexShrink: 0 }}>
                          Page {citation.pageNumber}
                        </span>
                      )}
                    </div>
                    <p className="source-passage-excerpt">{citation.excerpt}</p>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
