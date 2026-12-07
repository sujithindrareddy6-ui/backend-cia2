import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ICON_BY_TYPE = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export default function ToastBanner({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const Icon = ICON_BY_TYPE[toast.type] || Info;
        return (
          <div
            key={toast.id}
            className={`toast-item toast-item--${toast.type || 'info'}`}
            role="status"
          >
            <Icon className="toast-icon" size={18} aria-hidden="true" />
            <div className="toast-body">
              <p className="toast-title">{toast.title}</p>
              {toast.message && <p className="toast-message">{toast.message}</p>}
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

