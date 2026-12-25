import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Moon,
  RefreshCw,
  Search,
  Sun,
  UploadCloud
} from "lucide-react";
import {
  checkHealth,
  deleteDocument as apiDeleteDocument,
  fetchDocuments,
  uploadDocumentWithProgress
} from "./api/client.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import ConstellationBackdrop from "./components/ConstellationBackdrop.jsx";
import MediaCarousel from "./components/MediaCarousel.jsx";
import ToastStack from "./components/ToastStack.jsx";
import CommandPaletteModal from "./components/CommandPaletteModal.jsx";

const AskDocumentsPage = lazy(() => import("./pages/AskDocumentsPage.jsx"));
const MyLibraryPage = lazy(() => import("./pages/MyLibraryPage.jsx"));
const DocumentDetailsPage = lazy(() => import("./pages/DocumentDetailsPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (raw.startsWith("documents/")) {
    const id = Number(raw.slice("documents/".length));
    if (Number.isFinite(id) && id > 0) return { view: "document", documentId: id };
  }
  if (["ask", "library", "recent", "favorites", "settings"].includes(raw)) {
    return { view: raw, documentId: null };
  }
  return { view: "ask", documentId: null };
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function PageFallback() {
  return (
    <div className="card" style={{ padding: 24 }}>
      <div className="skeleton" style={{ height: 22, width: 200, marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 14, width: "60%", marginBottom: 20 }} />
      <div className="skeleton" style={{ height: 110, width: "100%" }} />
    </div>
  );
}

const PILL_TABS = [
  { id: "ask", label: "Ask" },
  { id: "library", label: "Library", showCount: true },
  { id: "favorites", label: "Saved", showFavCount: true },
  { id: "settings", label: "Settings" }
];

export default function App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [commandOpen, setCommandOpen] = useState(false);

  const [theme, setTheme] = useState(() => {
    const saved = readStorage("cw_theme", null);
    return saved === "dark" ? "dark" : "light";
  });

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(() => readStorage("cw_favorites", []));
  const [retrievalLimit, setRetrievalLimit] = useState(() => readStorage("cw_limit", 5));
  const [researchResults, setResearchResults] = useState([]);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [toasts, setToasts] = useState([]);

  const syncAbortRef = useRef(null);
  const globalUploadRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("cw_theme", JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const notify = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((view, documentId = null) => {
    const targetHash = view === "document" && documentId ? `#/documents/${documentId}` : `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ view, documentId });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const syncWorkspace = useCallback(
    async ({ silent = false } = {}) => {
      syncAbortRef.current?.abort();
      const controller = new AbortController();
      syncAbortRef.current = controller;

      setSyncing(true);
      try {
        const [health, docs] = await Promise.all([
          checkHealth(controller.signal),
          fetchDocuments(controller.signal)
        ]);
        const docList = Array.isArray(docs) ? docs : [];
        const docIdSet = new Set(docList.map((d) => d.id));

        setApiOnline(health?.status === "UP");
        setDocuments(docList);
        setSelectedIds((prev) => prev.filter((id) => docIdSet.has(id)));
        setFavoriteIds((prev) => {
          const pruned = prev.filter((id) => docIdSet.has(id));
          try {
            localStorage.setItem("cw_favorites", JSON.stringify(pruned));
          } catch {
            // ignore
          }
          return pruned;
        });

        if (!silent) {
          notify(`Synchronized · ${docList.length} document(s) in library.`, "success");
        }
      } catch (error) {
        if (error.name === "AbortError") return;
        setApiOnline(false);
        if (!silent) {
          notify(`Backend unreachable: ${error.message}`, "error");
        }
      } finally {
        if (syncAbortRef.current === controller) {
          setLoadingDocs(false);
          setSyncing(false);
        }
      }
    },
    [notify]
  );

  useEffect(() => {
    syncWorkspace({ silent: true });
    return () => syncAbortRef.current?.abort();
  }, [syncWorkspace]);

  const handleToggleSelect = useCallback((id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }, []);

  const handleSelectAllReady = useCallback(() => {
    setSelectedIds(documents.filter((d) => d.status === "READY").map((d) => d.id));
  }, [documents]);

  const handleToggleFavorite = useCallback((id) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id];
      try {
        localStorage.setItem("cw_favorites", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleChangeRetrievalLimit = useCallback((limit) => {
    setRetrievalLimit(limit);
    try {
      localStorage.setItem("cw_limit", JSON.stringify(limit));
    } catch {
      // ignore
    }
  }, []);

  const handleUploadFiles = useCallback(
    async (files) => {
      for (const file of files) {
        const itemId = `${Date.now()}-${file.name}-${Math.random().toString(36).slice(2, 6)}`;
        setUploadQueue((prev) => [
          ...prev,
          { id: itemId, name: file.name, progress: 0, phase: "uploading", error: null }
        ]);

        try {
          await uploadDocumentWithProgress(file, (percent, phase) => {
            setUploadQueue((prev) =>
              prev.map((item) => (item.id === itemId ? { ...item, progress: percent, phase } : item))
            );
          });
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemId ? { ...item, progress: 100, phase: "done" } : item
            )
          );
          notify(`Uploaded and indexed "${file.name}".`, "success");
          await syncWorkspace({ silent: true });
        } catch (error) {
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemId
                ? { ...item, phase: "error", error: error.message || "Upload failed" }
                : item
            )
          );
          notify(`Failed to upload "${file.name}": ${error.message}`, "error");
        } finally {
          setTimeout(() => {
            setUploadQueue((prev) => prev.filter((item) => item.id !== itemId));
          }, 4000);
        }
      }
    },
    [notify, syncWorkspace]
  );

  const handleDeleteDocument = useCallback(
    async (doc) => {
      try {
        await apiDeleteDocument(doc.id);
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
        setSelectedIds((prev) => prev.filter((id) => id !== doc.id));
        setFavoriteIds((prev) => prev.filter((id) => id !== doc.id));
        notify(`Deleted "${doc.filename}".`, "success");
      } catch (error) {
        notify(`Could not delete "${doc.filename}": ${error.message}`, "error");
        throw error;
      }
    },
    [notify]
  );

  const handleAskDocument = useCallback(
    (docId) => {
      setSelectedIds([docId]);
      navigate("ask");
    },
    [navigate]
  );

  const handleAskWithPrompt = useCallback(
    (docId, prompt) => {
      setSelectedIds([docId]);
      setPendingPrompt(prompt);
      navigate("ask");
    },
    [navigate]
  );

  const activeDocument = useMemo(
    () => (route.view === "document" ? documents.find((d) => d.id === route.documentId) || null : null),
    [route, documents]
  );

  const readyCount = useMemo(
    () => documents.filter((d) => d.status === "READY").length,
    [documents]
  );

  const handleTriggerQuickUpload = useCallback(() => {
    globalUploadRef.current?.click();
  }, []);

  const handleGlobalUploadChange = useCallback(
    (event) => {
      const files = Array.from(event.target.files || []);
      if (files.length) {
        navigate("library");
        handleUploadFiles(files);
      }
      event.target.value = "";
    },
    [navigate, handleUploadFiles]
  );

  return (
    <div className="split-stage">
      <ConstellationBackdrop theme={theme} />

      <input
        ref={globalUploadRef}
        type="file"
        accept=".pdf,.txt"
        multiple
        className="sr-only"
        onChange={handleGlobalUploadChange}
      />

      <div className="split-card">
        {/* LEFT EDITORIAL MEDIA CAROUSEL */}
        <MediaCarousel
          documentCount={documents.length}
          readyCount={readyCount}
          apiOnline={apiOnline}
        />

        {/* RIGHT INTERACTIVE WORKSPACE */}
        <div className="split-workspace-panel">
          <div className="workspace-top-row">
            <div className="workspace-utility-group">
              <button
                type="button"
                className="icon-btn"
                onClick={handleTriggerQuickUpload}
                title="Upload PDF or TXT"
                aria-label="Upload documents"
              >
                <UploadCloud size={15} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCommandOpen(true)}
                title="Quick jump (Ctrl+K)"
                aria-label="Open quick command palette"
              >
                <Search size={15} />
              </button>
            </div>

            <div className="workspace-brand-center">
              <span className="brand-dot-mark" aria-hidden="true">
                <BookOpen size={14} strokeWidth={2.3} />
              </span>
              <span className="brand-wordmark">CiteWise</span>
            </div>

            <div className="workspace-utility-group">
              <button
                type="button"
                className="icon-btn"
                onClick={() => syncWorkspace()}
                disabled={syncing}
                title="Sync with backend"
                aria-label="Synchronize workspace"
              >
                <RefreshCw size={14} className={syncing ? "spin" : ""} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={handleToggleTheme}
                title={theme === "dark" ? "Switch to Warm Cream Light Mode" : "Switch to Deep Pine Dark Mode"}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            </div>
          </div>

          {/* Centered Reference-Style Pill Switcher */}
          <nav className="pill-nav-wrap" aria-label="Workspace sections">
            <div className="pill-nav-track" role="tablist">
              {PILL_TABS.map((tab) => {
                const isActive =
                  route.view === tab.id ||
                  (route.view === "document" && tab.id === "library") ||
                  (route.view === "recent" && tab.id === "library");
                const count = tab.showCount
                  ? documents.length
                  : tab.showFavCount && favoriteIds.length > 0
                    ? favoriteIds.length
                    : null;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`pill-nav-btn ${isActive ? "is-active" : ""}`}
                    onClick={() => navigate(tab.id)}
                  >
                    <span>{tab.label}</span>
                    {count !== null && <span className="pill-count">{count}</span>}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Scrollable Active Panel */}
          <main className="workspace-scroll-body">
            <ErrorBoundary onReset={() => navigate("ask")}>
              <Suspense fallback={<PageFallback />}>
                {route.view === "ask" && (
                  <AskDocumentsPage
                    documents={documents}
                    selectedIds={selectedIds}
                    onToggleSelect={handleToggleSelect}
                    onSelectAllReady={handleSelectAllReady}
                    onClearSelection={() => setSelectedIds([])}
                    apiOnline={apiOnline}
                    retrievalLimit={retrievalLimit}
                    results={researchResults}
                    onAddResult={(entry) => setResearchResults((prev) => [entry, ...prev])}
                    pendingPrompt={pendingPrompt}
                    onConsumePendingPrompt={() => setPendingPrompt(null)}
                    onOpenDocument={(id) => navigate("document", id)}
                    onNavigate={(view) => navigate(view)}
                    onQuickUpload={handleTriggerQuickUpload}
                    notify={notify}
                  />
                )}

                {(route.view === "library" ||
                  route.view === "recent" ||
                  route.view === "favorites") && (
                  <MyLibraryPage
                    mode={route.view}
                    documents={documents}
                    loading={loadingDocs}
                    selectedIds={selectedIds}
                    favoriteIds={favoriteIds}
                    uploadQueue={uploadQueue}
                    onUploadFiles={handleUploadFiles}
                    onDeleteDocument={handleDeleteDocument}
                    onToggleSelect={handleToggleSelect}
                    onToggleFavorite={handleToggleFavorite}
                    onOpenDocument={(id) => navigate("document", id)}
                    onAskDocument={handleAskDocument}
                    onRefresh={() => syncWorkspace()}
                  />
                )}

                {route.view === "document" && (
                  <DocumentDetailsPage
                    document={activeDocument}
                    isFavorite={favoriteIds.includes(route.documentId)}
                    onToggleFavorite={handleToggleFavorite}
                    onBack={() => navigate("library")}
                    onAskWithPrompt={handleAskWithPrompt}
                    onDeleteDocument={handleDeleteDocument}
                    notify={notify}
                  />
                )}

                {route.view === "settings" && (
                  <SettingsPage
                    retrievalLimit={retrievalLimit}
                    onChangeRetrievalLimit={handleChangeRetrievalLimit}
                    theme={theme}
                    onChangeTheme={setTheme}
                    apiOnline={apiOnline}
                    syncing={syncing}
                    onRefresh={() => syncWorkspace()}
                    documentCount={documents.length}
                  />
                )}
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        documents={documents}
        onNavigate={(view) => navigate(view)}
        onOpenDocument={(id) => navigate("document", id)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
