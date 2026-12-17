import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type || 'info'}`}>
          {t.type === 'error' ? (
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
          ) : t.type === 'success' ? (
            <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
          ) : (
            <Info size={17} style={{ flexShrink: 0 }} />
          )}
          <span style={{ flex: 1 }}>{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255,255,255,0.7)',
              cursor: 'pointer',
              padding: 2,
              display: 'flex',
            }}
            aria-label="关闭提示"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
