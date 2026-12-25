import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  Copy,
  Database,
  FileSearch,
  FileText,
  GitCompare,
  Layers,
  LoaderCircle,
  Search,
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
  onSelectAllReady,
  onClearSelection,
  apiOnline,
  retrievalLimit,
  results,
  onAddResult,
  pendingPrompt,
  onConsumePendingPrompt,
  onOpenDocument,
  onQuickUpload,
  notify
}) {
  const [question, setQuestion] = useState("");
  const [scopeQuery, setScopeQuery] = useState("");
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

  const filteredScopeDocs = useMemo(() => {
    const q = scopeQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => doc.filename.toLowerCase().includes(q));
  }, [documents, scopeQuery]);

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
          <h1>Ask Your Knowledge Base!</h1>
          <p>Source-grounded answers with clickable passage citations.</p>
        </div>
      </div>

      {/* Compact KPI Strip */}
      <div className="metrics-strip">
        <div className="metric-tile">
          <div>
            <div className="metric-label">Docs</div>
            <div className="metric-value">{documents.length}</div>
          </div>
          <div className="metric-icon">
            <FileText size={14} />
          </div>
        </div>
        <div className="metric-tile">
          <div>
            <div className="metric-label">Ready</div>
            <div className="metric-value">{readyDocs.length}</div>
          </div>
          <div className="metric-icon">
            <ShieldCheck size={14} />
          </div>
        </div>
        <div className="metric-tile">
          <div>
            <div className="metric-label">Chunks</div>
            <div className="metric-value">{totalPassages}</div>
          </div>
          <div className="metric-icon">
            <Layers size={14} />
          </div>
        </div>
        <div className="metric-tile">
          <div>
            <div className="metric-label">Scope</div>
            <div className="metric-value" style={{ fontSize: 15 }}>
              {selectedIds.length > 0 ? `${selectedIds.length} picked` : "All"}
            </div>
          </div>
          <div className="metric-icon">
            <Database size={14} />
          </div>
        </div>
      </div>

      {/* Composer */}
      <div className="studio-main">
        <div className="composer-card">
          <div className="composer-scope-row">
            <span className="badge badge-gold">
              {selectedIds.length > 0
                ? `${selectedIds.length} selected`
                : `All ${readyDocs.length} ready`}
            </span>
            <span className="badge">Top {retrievalLimit}</span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ height: 22, padding: "0 8px", fontSize: 11 }}
                onClick={onClearSelection}
              >
                Reset
              </button>
            )}
          </div>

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
            placeholder="Enter your question here..."
            disabled={asking}
          />

          <div className="composer-footer">
            <span className="composer-hint">
              <kbd className="kbd">Enter</kbd> to ask · <kbd className="kbd">Shift+Enter</kbd> newline
            </span>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {asking ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCancelRequest}>
                  <X size={13} />
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!question.trim() || !apiOnline}
                  onClick={() => submitQuestion()}
                >
                  <Send size={13} />
                  Ask CiteWise
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Reference-style OR divider & quick starters */}
        {results.length === 0 && !asking && (
          <>
            <div className="or-divider">or try a prompt</div>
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
                      <Icon size={14} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <strong>{item.title}</strong>
                      <span>{item.prompt}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Answer Stream */}
        {(asking || results.length > 0) && (
          <section className="answer-stream" aria-label="Answers">
            {asking && (
              <div className="answer-card" role="status" aria-live="polite">
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
                  <LoaderCircle size={15} className="spin" style={{ color: "var(--accent-gold-text)" }} />
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink-muted)" }}>
                    Synthesizing grounded answer...
                  </span>
                </div>
                <div className="skeleton" style={{ height: 12, width: "90%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 12, width: "76%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 12, width: "55%" }} />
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
                    {!entry.error && (
                      <span className={`badge ${entry.grounded ? "badge-success" : "badge-warning"}`}>
                        {entry.grounded ? "Grounded" : "Limited"}
                      </span>
                    )}
                  </div>

                  {entry.error ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--status-error-dark)", fontSize: 13 }}>
                      <AlertCircle size={15} />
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
                            >
                              <FileText size={11} style={{ color: "var(--accent-gold-text)" }} />
                              <span>{doc.filename}</span>
                            </button>
                          ))
                        ) : (
                          <span style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                            No matching passages
                          </span>
                        )}
                      </div>

                      <div className="answer-actions">
                        {entry.citations.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setDrawerState({ entry, highlightedSourceId: null })}
                          >
                            Sources ({entry.citations.length})
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleCopyAnswer(entry)}
                        >
                          {copiedId === entry.id ? <Check size={12} /> : <Copy size={12} />}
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

        {/* Inline Knowledge Scope Selector */}
        <section className="context-panel" aria-label="Knowledge scope">
          <div className="context-panel-head">
            <h2>Knowledge Scope</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {documents.length > 3 && (
                <div className="search-input-wrap">
                  <Search size={12} />
                  <input
                    className="input"
                    style={{ width: 145, height: 28, fontSize: 11.5, paddingLeft: 28 }}
                    placeholder="Filter..."
                    value={scopeQuery}
                    onChange={(e) => setScopeQuery(e.target.value)}
                  />
                </div>
              )}
              {selectedIds.length > 0 ? (
                <button
                  type="button"
                  onClick={onClearSelection}
                  style={{ border: 0, background: "transparent", color: "var(--accent-gold-text)", fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}
                >
                  Clear
                </button>
              ) : (
                readyDocs.length > 0 && (
                  <button
                    type="button"
                    onClick={onSelectAllReady}
                    style={{ border: 0, background: "transparent", color: "var(--accent-gold-text)", fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}
                  >
                    Select all
                  </button>
                )
              )}
            </div>
          </div>

          {documents.length === 0 ? (
            <div style={{ padding: "14px 4px 4px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                No documents uploaded yet. Upload a PDF or TXT to begin.
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onQuickUpload}>
                <UploadCloud size={13} />
                Upload files
              </button>
            </div>
          ) : (
            <div className="context-doc-list">
              {filteredScopeDocs.map((doc) => {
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
                      style={{ accentColor: "var(--accent-gold)" }}
                    />
                    <span
                      style={{ flex: 1, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                      title={doc.filename}
                    >
                      {doc.filename}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Slide-Over Source Drawer */}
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
                <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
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
                        <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-muted)" }}>
                          p. {citation.pageNumber}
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
