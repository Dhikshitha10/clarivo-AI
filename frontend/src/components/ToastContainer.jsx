import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLES = {
  success: {
    border: 'border-clarivo-cyan/50',
    icon: CheckCircle2,
    iconColor: 'text-clarivo-cyan',
  },
  error: {
    border: 'border-red-500/50',
    icon: AlertCircle,
    iconColor: 'text-red-400',
  },
  info: {
    border: 'border-clarivo-violet/50',
    icon: Info,
    iconColor: 'text-clarivo-violet',
  },
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const config = STYLES[toast.type] || STYLES.info;
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            className={`glass-card flex items-start gap-3 p-4 ${config.border} shadow-neon-purple transition-all duration-300`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconColor}`} />
            <div className="min-w-0 flex-1">
              {toast.title && (
                <p className="text-xs font-semibold text-clarivo-text">
                  {toast.title}
                </p>
              )}
              <p className="mt-0.5 text-xs leading-relaxed text-clarivo-muted">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-clarivo-muted hover:text-clarivo-text"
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

export default ToastContainer;
