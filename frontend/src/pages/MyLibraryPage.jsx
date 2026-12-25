import { useMemo, useRef, useState } from "react";
import {
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  MessageSquareText,
  Search,
  Star,
  Trash2,
  UploadCloud
} from "lucide-react";
import { useDebounce } from "../hooks/useDebounce.js";
import { formatBytes, formatDate, formatStatusLabel, getFileExtension } from "../utils/format.js";
import ConfirmModal from "../components/ConfirmModal.jsx";

const PAGE_SIZE = 12;

function getStatusBadgeClass(status) {
  switch (status) {
    case "READY":
      return "badge-success";
    case "PROCESSING":
    case "UPLOADED":
      return "badge-warning";
    case "FAILED":
      return "badge-error";
    default:
      return "";
  }
}

export default function MyLibraryPage({
  mode = "library",
  documents,
  loading,
  selectedIds,
  favoriteIds,
  uploadQueue,
  onUploadFiles,
  onDeleteDocument,
  onToggleSelect,
  onToggleFavorite,
  onOpenDocument,
  onAskDocument,
  onRefresh
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const debouncedSearch = useDebounce(search, 200);

  const filteredDocuments = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    let list = [...documents];

    if (mode === "favorites") {
      list = list.filter((doc) => favoriteIds.includes(doc.id));
    }

    if (q) {
      list = list.filter((doc) => doc.filename.toLowerCase().includes(q));
    }

    if (statusFilter !== "ALL") {
      list = list.filter((doc) => doc.status === statusFilter);
    }

    if (typeFilter !== "ALL") {
      list = list.filter((doc) => getFileExtension(doc.filename) === typeFilter);
    }

    list.sort((a, b) => {
      if (mode === "recent" && sortBy === "newest") {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
      switch (sortBy) {
        case "name":
          return a.filename.localeCompare(b.filename);
        case "size":
          return (b.fileSize || 0) - (a.fileSize || 0);
        case "chunks":
          return (b.chunkCount || 0) - (a.chunkCount || 0);
        case "newest":
        default:
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
    });

    return mode === "recent" ? list.slice(0, 20) : list;
  }, [documents, mode, favoriteIds, debouncedSearch, statusFilter, typeFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDocuments = filteredDocuments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) onUploadFiles(files);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteDocument(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const pageTitle =
    mode === "recent" ? "Recent Documents" : mode === "favorites" ? "Favorites" : "My Library";
  const pageSubtitle =
    mode === "recent"
      ? "Most recently uploaded documents in your workspace."
      : mode === "favorites"
        ? "Documents starred for quick access and focused research."
        : "Upload, organize, and manage source documents for citation-backed Q&A.";

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>{pageTitle}</h1>
          <p>{pageSubtitle}</p>
        </div>

        <div className="page-meta-bar">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud size={15} />
            Upload documents
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt"
            multiple
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length) onUploadFiles(files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {/* Drag & Drop Vault Strip */}
      {mode === "library" && (
        <div
          className={`drop-strip ${dragging ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="metric-icon" style={{ width: 36, height: 36 }}>
              <UploadCloud size={16} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                Drop PDF or TXT files here to index them
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Up to 20 MB per file · Automatically chunked and indexed for BM25 retrieval
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse files
          </button>
        </div>
      )}

      {/* Active Upload Queue */}
      {uploadQueue.length > 0 && (
        <div className="upload-queue" aria-live="polite">
          {uploadQueue.map((item) => (
            <div key={item.id} className="card upload-item">
              <FileText size={16} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
              <div style={{ minWidth: 140, maxWidth: 240 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {item.name}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {item.phase === "error"
                    ? item.error
                    : item.phase === "processing"
                      ? "Processing & indexing on server..."
                      : item.phase === "done"
                        ? "Indexed & ready"
                        : `Uploading ${item.progress}%`}
                </div>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${item.progress}%`,
                    background:
                      item.phase === "error"
                        ? "var(--status-error)"
                        : item.phase === "done"
                          ? "var(--status-success)"
                          : "var(--accent-primary)"
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Library Container */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div className="library-toolbar">
          <div className="toolbar-group">
            <div className="search-input-wrap">
              <Search size={14} />
              <label htmlFor="library-search" className="sr-only">
                Search documents
              </label>
              <input
                id="library-search"
                className="input"
                placeholder="Search by filename..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              aria-label="Filter by status"
              className="select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All statuses</option>
              <option value="READY">Ready</option>
              <option value="PROCESSING">Processing</option>
              <option value="EMPTY">Empty</option>
              <option value="FAILED">Failed</option>
            </select>

            <select
              aria-label="Filter by file type"
              className="select"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All types</option>
              <option value="PDF">PDF</option>
              <option value="TXT">TXT</option>
            </select>
          </div>

          <div className="toolbar-group">
            <select
              aria-label="Sort documents"
              className="select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="name">Name (A–Z)</option>
              <option value="size">Largest file</option>
              <option value="chunks">Most chunks</option>
            </select>

            <div style={{ display: "inline-flex", gap: 4 }}>
              <button
                type="button"
                className={`icon-btn ${viewMode === "table" ? "active" : ""}`}
                onClick={() => setViewMode("table")}
                aria-label="Table view"
                title="Table view"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                className={`icon-btn ${viewMode === "grid" ? "active" : ""}`}
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                title="Grid view"
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="skeleton" style={{ height: 42, width: "100%" }} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredDocuments.length === 0 && (
          <div className="empty-box">
            <div className="empty-icon">
              <FolderOpen size={20} />
            </div>
            <h3>
              {documents.length === 0
                ? "No documents in your library"
                : mode === "favorites" && favoriteIds.length === 0
                  ? "No favorite documents yet"
                  : "No matching documents"}
            </h3>
            <p>
              {documents.length === 0
                ? "Upload PDF or TXT files to build your searchable, citation-ready knowledge base."
                : mode === "favorites" && favoriteIds.length === 0
                  ? "Star documents in My Library to pin them here."
                  : "Try clearing your search query or adjusting the active filters."}
            </p>
            {documents.length === 0 ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload first document
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setTypeFilter("ALL");
                  onRefresh();
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Table View (Desktop) + Card List (Mobile) */}
        {!loading && filteredDocuments.length > 0 && viewMode === "table" && (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <span className="sr-only">Select for Q&amp;A</span>
                    </th>
                    <th>Document</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Size</th>
                    <th>Passages</th>
                    <th>Uploaded</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedDocuments.map((doc) => {
                    const isFav = favoriteIds.includes(doc.id);
                    const isSelected = selectedIds.includes(doc.id);
                    return (
                      <tr key={doc.id}>
                        <td>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelect(doc.id)}
                            aria-label={`Include ${doc.filename} in Ask Documents scope`}
                            style={{ accentColor: "var(--accent-primary)", cursor: "pointer" }}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="doc-title-btn"
                            onClick={() => onOpenDocument(doc.id)}
                          >
                            {doc.filename}
                          </button>
                        </td>
                        <td>
                          <span className={`badge ${getFileExtension(doc.filename) === "PDF" ? "badge-pdf" : "badge-txt"}`}>
                            {getFileExtension(doc.filename)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(doc.status)}`}>
                            {formatStatusLabel(doc.status)}
                          </span>
                        </td>
                        <td className="tabular" style={{ color: "var(--text-muted)" }}>{formatBytes(doc.fileSize)}</td>
                        <td className="tabular" style={{ color: "var(--text-muted)" }}>
                          {doc.pageCount ?? "—"}p · {doc.chunkCount ?? 0}
                        </td>
                        <td className="tabular" style={{ color: "var(--text-muted)" }}>{formatDate(doc.createdAt)}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => onToggleFavorite(doc.id)}
                              aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                              title={isFav ? "Remove from favorites" : "Add to favorites"}
                            >
                              <Star
                                size={14}
                                style={isFav ? { color: "var(--accent-primary)", fill: "var(--accent-primary)" } : undefined}
                              />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => onAskDocument(doc.id)}
                              aria-label={`Ask about ${doc.filename}`}
                              title="Ask about this document"
                            >
                              <MessageSquareText size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => setDeleteTarget(doc)}
                              aria-label={`Delete ${doc.filename}`}
                              title="Delete document"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-doc-list">
              {pagedDocuments.map((doc) => {
                const isFav = favoriteIds.includes(doc.id);
                return (
                  <div key={doc.id} className="doc-card">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <button
                        type="button"
                        className="doc-title-btn"
                        onClick={() => onOpenDocument(doc.id)}
                        style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                      >
                        {doc.filename}
                      </button>
                      <span className={`badge ${getStatusBadgeClass(doc.status)}`}>
                        {formatStatusLabel(doc.status)}
                      </span>
                    </div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {getFileExtension(doc.filename)} · {formatBytes(doc.fileSize)} ·{" "}
                      {doc.chunkCount ?? 0} chunks · {formatDate(doc.createdAt)}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAskDocument(doc.id)}
                      >
                        <MessageSquareText size={13} />
                        Ask
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onToggleFavorite(doc.id)}
                        aria-label="Toggle favorite"
                      >
                        <Star
                          size={14}
                          style={isFav ? { color: "var(--accent-primary)", fill: "var(--accent-primary)" } : undefined}
                        />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setDeleteTarget(doc)}
                        aria-label="Delete document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Grid View */}
        {!loading && filteredDocuments.length > 0 && viewMode === "grid" && (
          <div className="doc-grid">
            {pagedDocuments.map((doc) => {
              const isFav = favoriteIds.includes(doc.id);
              const isSelected = selectedIds.includes(doc.id);
              const ext = getFileExtension(doc.filename);
              return (
                <article key={doc.id} className="doc-card">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span className={`badge ${ext === "PDF" ? "badge-pdf" : "badge-txt"}`}>{ext}</span>
                    <span className={`badge ${getStatusBadgeClass(doc.status)}`}>
                      {formatStatusLabel(doc.status)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="doc-title-btn"
                    onClick={() => onOpenDocument(doc.id)}
                    style={{ fontSize: 15, wordBreak: "break-word" }}
                  >
                    {doc.filename}
                  </button>

                  <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {formatBytes(doc.fileSize)} · {doc.pageCount ?? "—"} page(s) ·{" "}
                    {doc.chunkCount ?? 0} chunks
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                    Uploaded {formatDate(doc.createdAt)}
                  </div>

                  <div
                    style={{
                      marginTop: "auto",
                      paddingTop: 12,
                      borderTop: "1px solid var(--border-subtle)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6
                    }}
                  >
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer", color: "var(--text-secondary)" }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(doc.id)}
                        style={{ accentColor: "var(--accent-primary)" }}
                      />
                      Scope
                    </label>
                    <div style={{ display: "flex", gap: 5 }}>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onToggleFavorite(doc.id)}
                        aria-label="Toggle favorite"
                      >
                        <Star
                          size={14}
                          style={isFav ? { color: "var(--accent-primary)", fill: "var(--accent-primary)" } : undefined}
                        />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onAskDocument(doc.id)}
                        aria-label="Ask about document"
                      >
                        <MessageSquareText size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setDeleteTarget(doc)}
                        aria-label="Delete document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && filteredDocuments.length > PAGE_SIZE && (
          <div className="pagination-bar">
            <span className="tabular">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredDocuments.length)} of{" "}
              {filteredDocuments.length}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete document"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.filename}" and all ${deleteTarget.chunkCount ?? 0} indexed chunks? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete document"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
