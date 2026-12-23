import { useEffect } from 'react';

export default function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="overlay top" onClick={onCancel}>
      <div className="modal confirm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="controls end">
          <button className="ghost" onClick={onCancel}>
            Cancel
          </button>
          <button className={danger ? 'danger-fill' : ''} onClick={onConfirm} autoFocus>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}