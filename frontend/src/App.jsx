import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen, FileText, Search, Sparkles, UploadCloud, MessageSquareText,
  ShieldCheck, ArrowUpRight, Plus, Menu, Trash2, LoaderCircle, Send,
  CheckCircle2, AlertCircle, ExternalLink, RefreshCw, X
} from "lucide-react";

const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
const API = rawApiUrl ? (rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api`) : "/api";
const formatSize = (bytes = 0) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const prettyStatus = (status) => (status || "UNKNOWN").toLowerCase().replace(/^./, c => c.toUpperCase());

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const message = data && typeof data === "object"
      ? data.message || data.error || data.detail || `Request failed (${response.status})`
      : data || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export default function App() {
  const [question, setQuestion] = useState("");
  const [documents, setDocuments] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState("Connecting to your CiteWise workspace…");
  const [noticeType, setNoticeType] = useState("info");
  const [apiOnline, setApiOnline] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInput = useRef(null);
  const chatEnd = useRef(null);

  const readyCount = useMemo(() => documents.filter(d => d.status === "READY").length, [documents]);

  const notify = (message, type = "info") => {
    setNotice(message);
    setNoticeType(type);
  };

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const [health, docs] = await Promise.all([
        apiRequest("/health"),
        apiRequest("/documents")
      ]);
      setApiOnline(health?.status === "UP");
      setDocuments(Array.isArray(docs) ? docs : []);
      setSelectedIds(current => current.filter(id => (docs || []).some(d => d.id === id)));
      notify(`Connected · ${(docs || []).length} document(s) in your library.`, "success");
    } catch (error) {
      setApiOnline(false);
      notify(`Cannot reach the backend. Start Spring Boot on port 8080. ${error.message}`, "error");
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => { loadDocuments(); }, [loadDocuments]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, asking]);

  async function uploadFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    let uploaded = 0;
    const failures = [];
    for (const file of files) {
      const form = new FormData();
      form.append("file", file);
      try {
        await apiRequest("/documents", { method: "POST", body: form });
        uploaded++;
      } catch (error) {
        failures.push(`${file.name}: ${error.message}`);
      }
    }
    await loadDocuments();
    setUploading(false);
    if (failures.length) notify(`${uploaded} uploaded; ${failures.length} failed. ${failures.join(" | ")}`, "error");
    else notify(`${uploaded} document(s) uploaded and indexed successfully.`, "success");
    event.target.value = "";
  }

  async function deleteDocument(document) {
    if (!window.confirm(`Delete "${document.filename}" and its indexed chunks?`)) return;
    try {
      await apiRequest(`/documents/${document.id}`, { method: "DELETE" });
      setDocuments(current => current.filter(d => d.id !== document.id));
      setSelectedIds(current => current.filter(id => id !== document.id));
      notify(`Deleted ${document.filename}.`, "success");
    } catch (error) {
      notify(`Could not delete document: ${error.message}`, "error");
    }
  }

  function toggleDocument(id) {
    setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }

  async function ask(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || asking) return;
    if (!apiOnline) {
      notify("Backend is offline. Start the Spring Boot application and refresh the workspace.", "error");
      return;
    }
    setQuestion("");
    setMessages(current => [...current, { role: "user", content: prompt }]);
    setAsking(true);
    try {
      const payload = { query: prompt, limit: 5 };
      if (selectedIds.length) payload.documentIds = selectedIds;
      const result = await apiRequest("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      setMessages(current => [...current, {
        role: "assistant",
        content: result?.answer || "CiteWise returned an empty answer.",
        grounded: Boolean(result?.grounded),
        citations: Array.isArray(result?.citations) ? result.citations : []
      }]);
      notify(result?.grounded ? "Answer generated using retrieved document evidence." : "No relevant evidence was found in the selected documents.", result?.grounded ? "success" : "info");
    } catch (error) {
      setMessages(current => [...current, { role: "error", content: error.message || "The chat request failed." }]);
      notify(`Chat request failed: ${error.message}`, "error");
    } finally {
      setAsking(false);
    }
  }

  return <div className="shell">
    <aside className={menuOpen ? "sidebar open" : "sidebar"}>
      <a className="brand" href="#"><span className="brand-mark"><BookOpen size={20}/></span><span>CiteWise<small>DOCUMENT INTELLIGENCE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      <button className="nav active" onClick={() => setMenuOpen(false)}><MessageSquareText size={17}/>Ask documents</button>
      <button className="nav" onClick={() => { document.getElementById("document-library")?.scrollIntoView({ behavior: "smooth" }); setMenuOpen(false); }}><FileText size={17}/>My library <span className="count">{documents.length}</span></button>
      <div className="side-bottom">
        <div className="privacy"><ShieldCheck size={18}/><span><b>Your sources stay yours</b><small>Answers grounded in your files</small></span></div>
        <div className="profile"><span className="avatar">CW</span><span><b>My workspace</b><small>Document assistant</small></span></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Menu size={19}/></button>
        <div>Workspace <span>/</span> <b>Ask documents</b></div>
        <div className="top-status"><i className={apiOnline ? "online" : "offline"}/>{apiOnline ? "Backend connected" : "Backend offline"}<button onClick={loadDocuments} title="Refresh workspace"><RefreshCw size={16}/></button></div>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> YOUR DOCUMENTS, UNDERSTOOD</div>
        <h1>Answers you can <em>verify.</em></h1>
        <p>Ask questions across your documents. Get clear answers with citations that take you straight to the source.</p>
        <form className="askbox" onSubmit={ask}>
          <Search size={19}/>
          <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask anything about your documents…" disabled={asking}/>
          <button disabled={asking || !question.trim()}>{asking ? <><LoaderCircle className="spin" size={16}/>Thinking…</> : <>Ask CiteWise <ArrowUpRight size={16}/></>}</button>
        </form>
        <div className="suggestions"><span>TRY ASKING</span>{["Summarize the key points","Explain the main concepts","What are the important dates?"].map(item => <button key={item} onClick={() => setQuestion(item)}>{item}</button>)}</div>
      </section>

      <section className="grid">
        <div className="library" id="document-library">
          <div className="section-head">
            <div><span className="eyebrow muted">YOUR KNOWLEDGE BASE</span><h2>Document library</h2></div>
            <label className={uploading ? "upload disabled" : "upload"}><UploadCloud size={16}/>{uploading ? "Uploading…" : "Add documents"}<input ref={fileInput} type="file" accept=".pdf,.txt" multiple onChange={uploadFiles} disabled={uploading}/></label>
          </div>
          <div className="library-tools">
            <span>{readyCount} ready · {documents.length} total</span>
            <button onClick={loadDocuments} disabled={loadingDocs}><RefreshCw size={13}/> Refresh</button>
          </div>
          <div className="files">
            {loadingDocs && <div className="empty-state"><LoaderCircle className="spin" size={18}/>Loading your documents…</div>}
            {!loadingDocs && documents.length === 0 && <div className="empty-state"><FileText size={21}/><b>No documents yet</b><span>Upload a PDF or TXT file to build your searchable knowledge base.</span></div>}
            {!loadingDocs && documents.map(doc => <div className="file-row" key={doc.id}>
              <label className="doc-select" title="Include this document in chat"><input type="checkbox" checked={selectedIds.includes(doc.id)} onChange={() => toggleDocument(doc.id)}/></label>
              <span className="file-icon"><FileText size={19}/></span>
              <span className="file-info"><b>{doc.filename}</b><small>{formatSize(doc.fileSize)} · {doc.pageCount ?? "—"} page(s) · {doc.chunkCount ?? 0} chunks</small></span>
              <span className={`file-state ${doc.status === "READY" ? "ready" : "pending"}`}><i/>{prettyStatus(doc.status)}</span>
              <button className="icon-button delete-doc" onClick={() => deleteDocument(doc)} title="Delete document"><Trash2 size={15}/></button>
            </div>)}
          </div>
          <div className="library-foot">{documents.length} files in this workspace <span>PDF · TXT</span></div>
        </div>

        <aside className="right-col">
          <div className="trust"><span className="trust-icon"><ShieldCheck size={19}/></span><h3>Every answer has a source.</h3><p>CiteWise retrieves relevant passages before generating an answer. Review the cited excerpts to verify the response.</p><div className="trust-foot">● SOURCE-TRACEABLE BY DESIGN</div></div>
          <div className="how"><span className="eyebrow muted">HOW IT WORKS</span><h3>From file to insight</h3>{[["01","Upload","Extract and index your documents"],["02","Retrieve","Find the most relevant passages"],["03","Verify","Review answers with citations"]].map(step => <div className="step" key={step[0]}><b>{step[0]}</b><span><strong>{step[1]}</strong><small>{step[2]}</small></span></div>)}</div>
        </aside>
      </section>

      <section className="conversation">
        <div className="conversation-head"><div><span className="eyebrow muted">CITEWISE ASSISTANT</span><h2>Conversation</h2></div><span>{selectedIds.length ? `${selectedIds.length} selected source(s)` : "Searching all ready documents"}</span></div>
        {messages.length === 0 && <div className="conversation-empty"><MessageSquareText size={22}/><b>Your document conversation starts here</b><span>Upload a document, then ask a question. Answers will include source citations.</span></div>}
        <div className="messages">
          {messages.map((message, index) => <article className={`message ${message.role}`} key={index}>
            <div className="message-label">{message.role === "user" ? "YOU" : message.role === "error" ? "REQUEST ERROR" : "CITEWISE"}{message.role === "assistant" && <span className={message.grounded ? "grounded" : "ungrounded"}>{message.grounded ? <><CheckCircle2 size={12}/> Evidence retrieved</> : <><AlertCircle size={12}/> Insufficient evidence</>}</span>}</div>
            <p>{message.content}</p>
            {message.citations?.length > 0 && <div className="citations"><b>Sources used</b>{message.citations.map(citation => <div className="citation" key={citation.sourceId || citation.chunkId}>
              <div><span className="source-tag">[{citation.sourceId}]</span><strong>{citation.filename}</strong><small>Page {citation.pageNumber ?? "—"} · Chunk {citation.chunkId}</small></div>
              <p>{citation.excerpt}</p>
            </div>)}</div>}
          </article>)}
          {asking && <article className="message assistant"><div className="message-label">CITEWISE</div><p className="thinking"><LoaderCircle className="spin" size={16}/> Searching your documents and preparing an answer…</p></article>}
          <div ref={chatEnd}/>
        </div>
      </section>

      <div className={`notice ${noticeType}`}><i/>{notice}</div>
      <footer>© 2026 CiteWise <span>Built for answers you can trust.</span></footer>
    </main>
  </div>;
}
