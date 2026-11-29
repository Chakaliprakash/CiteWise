import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || "info"}`}>
          {toast.type === "success" ? (
            <CheckCircle2 size={16} style={{ color: "var(--cw-success)", flexShrink: 0, marginTop: 2 }} />
          ) : toast.type === "error" ? (
            <AlertCircle size={16} style={{ color: "var(--cw-error)", flexShrink: 0, marginTop: 2 }} />
          ) : (
            <Info size={16} style={{ color: "var(--cw-gold-dark)", flexShrink: 0, marginTop: 2 }} />
          )}
          <span style={{ flex: 1, color: "var(--cw-text-primary)", lineHeight: 1.45 }}>
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            style={{
              border: 0,
              background: "transparent",
              color: "var(--cw-slate)",
              cursor: "pointer",
              padding: 2
            }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
