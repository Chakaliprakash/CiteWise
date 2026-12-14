import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  checkHealth,
  deleteDocument as apiDeleteDocument,
  fetchDocuments,
  uploadDocumentWithProgress
} from "./api/client.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TopBar from "./components/TopBar.jsx";
import ToastStack from "./components/ToastStack.jsx";
import CommandPaletteModal from "./components/CommandPaletteModal.jsx";
import { DEFAULT_PALETTE_ID, SANZO_WADA_PALETTES } from "./styles/palettes.js";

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
      <div className="skeleton" style={{ height: 22, width: 220, marginBottom: 14 }} />
      <div className="skeleton" style={{ height: 14, width: "60%", marginBottom: 24 }} />
      <div className="skeleton" style={{ height: 120, width: "100%" }} />
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(() => readStorage("cw_favorites", []));
  const [retrievalLimit, setRetrievalLimit] = useState(() => readStorage("cw_limit", 5));
  const [paletteId, setPaletteId] = useState(() => {
    const saved = readStorage("cw_palette", DEFAULT_PALETTE_ID);
    return SANZO_WADA_PALETTES.some((p) => p.id === saved) ? saved : DEFAULT_PALETTE_ID;
  });
  const [researchResults, setResearchResults] = useState([]);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [toasts, setToasts] = useState([]);

  const syncAbortRef = useRef(null);
  const globalUploadRef = useRef(null);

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
            // ignore storage quota errors
          }
          return pruned;
        });

        if (!silent) {
          notify(`Synchronized · ${docList.length} document(s) in library.`, "success");
        }
      } catch (error) {
        if (error.name === "AbortError") return;
        setApiOnline(false);
        notify(`Backend unreachable: ${error.message}`, "error");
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

  useEffect(() => {
    if (paletteId === DEFAULT_PALETTE_ID) {
      delete document.documentElement.dataset.palette;
    } else {
      document.documentElement.dataset.palette = paletteId;
    }
  }, [paletteId]);

  const handleChangePalette = useCallback((nextId) => {
    setPaletteId(nextId);
    try {
      localStorage.setItem("cw_palette", JSON.stringify(nextId));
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

  const breadcrumbs = useMemo(() => {
    const base = [{ label: "Default Workspace", route: "ask" }];
    switch (route.view) {
      case "library":
        return [...base, { label: "My Library" }];
      case "recent":
        return [...base, { label: "Recent" }];
      case "favorites":
        return [...base, { label: "Favorites" }];
      case "settings":
        return [...base, { label: "Settings" }];
      case "document":
        return [
          ...base,
          { label: "My Library", route: "library" },
          { label: activeDocument?.filename || `Document #${route.documentId}` }
        ];
      case "ask":
      default:
        return [...base, { label: "Ask Documents" }];
    }
  }, [route, activeDocument]);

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
    <div className="app-shell">
      <input
        ref={globalUploadRef}
        type="file"
        accept=".pdf,.txt"
        multiple
        className="sr-only"
        onChange={handleGlobalUploadChange}
      />

      <Sidebar
        activeRoute={route.view}
        onNavigate={(view) => navigate(view)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        documentCount={documents.length}
        favoriteCount={favoriteIds.length}
        apiOnline={apiOnline}
        onQuickUpload={handleTriggerQuickUpload}
        paletteId={paletteId}
      />

      <div className="main-area">
        <TopBar
          breadcrumbs={breadcrumbs}
          onNavigate={(view) => navigate(view)}
          apiOnline={apiOnline}
          syncing={syncing}
          onRefresh={() => syncWorkspace()}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          paletteId={paletteId}
          onChangePalette={handleChangePalette}
        />

        <main className="page-content">
          <ErrorBoundary onReset={() => navigate("ask")}>
            <Suspense fallback={<PageFallback />}>
              {route.view === "ask" && (
                <AskDocumentsPage
                  documents={documents}
                  selectedIds={selectedIds}
                  onToggleSelect={handleToggleSelect}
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
                  paletteId={paletteId}
                  onChangePalette={handleChangePalette}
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
