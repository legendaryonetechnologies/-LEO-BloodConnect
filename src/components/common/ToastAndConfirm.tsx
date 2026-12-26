import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useBloodStore } from '../../store/useBloodStore';
import { Modal } from './Modal';
import { cn } from '../../utils/format';

export const ToastContainer: React.FC = () => {
  const toasts = useBloodStore((s) => s.toasts);
  const dismissToast = useBloodStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const Icon =
          t.variant === 'success'
            ? CheckCircle2
            : t.variant === 'error'
              ? XCircle
              : t.variant === 'warning'
                ? AlertTriangle
                : Info;
        const borderClass =
          t.variant === 'success'
            ? 'border-emerald-200 bg-white dark:border-emerald-800 dark:bg-slate-900'
            : t.variant === 'error'
              ? 'border-red-200 bg-white dark:border-red-800 dark:bg-slate-900'
              : t.variant === 'warning'
                ? 'border-amber-200 bg-white dark:border-amber-800 dark:bg-slate-900'
                : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';
        const iconColor =
          t.variant === 'success'
            ? 'text-emerald-600'
            : t.variant === 'error'
              ? 'text-red-600'
              : t.variant === 'warning'
                ? 'text-amber-600'
                : 'text-burgundy-700';

        return (
          <div
            key={t.id}
            role="status"
            className={cn(
              'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 shadow-lg',
              borderClass
            )}
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-xs font-medium text-white',
              danger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-burgundy-700 hover:bg-burgundy-800'
            )}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    </Modal>
  );
};
