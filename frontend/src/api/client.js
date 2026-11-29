const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
export const API_BASE = rawApiUrl
  ? rawApiUrl.endsWith("/api")
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : "/api";

const DEFAULT_TIMEOUT_MS = 15000;
const CHAT_TIMEOUT_MS = 60000;

export async function apiRequest(path, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!response.ok) {
      const message =
        data && typeof data === "object"
          ? data.message || data.error || data.detail || `Request failed (${response.status})`
          : data || `Request failed (${response.status})`;
      throw new Error(message);
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      if (externalSignal?.aborted) {
        const abortErr = new Error("Request cancelled");
        abortErr.name = "AbortError";
        throw abortErr;
      }
      throw new Error("Request timed out. Verify the backend is responsive and try again.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export function checkHealth(signal) {
  return apiRequest("/health", { signal }, 8000);
}

export function fetchDocuments(signal) {
  return apiRequest("/documents", { signal });
}

export function deleteDocument(id, signal) {
  return apiRequest(`/documents/${id}`, { method: "DELETE", signal });
}

export function askDocuments({ query, documentIds, limit = 5 }, signal) {
  const payload = { query, limit };
  if (Array.isArray(documentIds) && documentIds.length > 0) {
    payload.documentIds = documentIds;
  }
  return apiRequest(
    "/chat",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal
    },
    CHAT_TIMEOUT_MS
  );
}

export function searchPassages({ query, documentIds, limit = 10 }, signal) {
  const payload = { query, limit };
  if (Array.isArray(documentIds) && documentIds.length > 0) {
    payload.documentIds = documentIds;
  }
  return apiRequest(
    "/retrieval/search",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal
    },
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * Uploads a document using XMLHttpRequest so the UI can display real upload transfer progress
 * without fabricating server-side processing completion.
 */
export function uploadDocumentWithProgress(file, onProgress, signal) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/documents`);
    xhr.timeout = 120000;

    const onAbort = () => xhr.abort();
    if (signal) {
      if (signal.aborted) {
        reject(new DOMException("Upload cancelled", "AbortError"));
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent, percent === 100 ? "processing" : "uploading");
      }
    };

    xhr.onload = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        const message =
          data && typeof data === "object"
            ? data.message || data.error || `Upload failed (${xhr.status})`
            : data || `Upload failed (${xhr.status})`;
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      reject(new Error("Network error during upload. Check backend connectivity."));
    };

    xhr.ontimeout = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      reject(new Error("Upload timed out while processing the document."));
    };

    xhr.onabort = () => {
      if (signal) signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Upload cancelled", "AbortError"));
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}
