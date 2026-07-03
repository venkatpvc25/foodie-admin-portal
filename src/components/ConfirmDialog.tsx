interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busy = false,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div>
          <p className="eyebrow">Confirm action</p>
          <h2 id="confirm-title">{title}</h2>
        </div>
        <p className="muted">{message}</p>
        <div className="dialog-actions">
          <button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          <LoadingButton
            type="button"
            className={destructive ? 'danger-button' : undefined}
            isLoading={busy}
            loadingLabel="Working..."
            onClick={onConfirm}
          >
            {confirmLabel}
          </LoadingButton>
        </div>
      </section>
    </div>
  );
}
import { LoadingButton } from './LoadingButton';
