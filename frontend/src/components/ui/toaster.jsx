import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  dismissToast,
  getToasts,
  pauseToastTimer,
  resumeToastTimer,
  subscribeToasts,
} from '@/lib/toast';
import { cn } from '@/lib/utils';

function ToastIcon({ variant }) {
  if (variant === 'success') {
    return <CheckCircle2 className="mt-0.5 size-4 shrink-0" />;
  }
  if (variant === 'error') {
    return <AlertCircle className="mt-0.5 size-4 shrink-0" />;
  }
  return <Info className="mt-0.5 size-4 shrink-0" />;
}

export function Toaster() {
  const [items, setItems] = useState(getToasts);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notificações"
      className="no-print pointer-events-none fixed right-4 bottom-4 left-4 z-[100] flex flex-col gap-2.5 sm:top-5 sm:right-5 sm:bottom-auto sm:left-auto sm:w-[380px]"
    >
      {items.map((item) => {
        const isError = item.variant === 'error';
        const isSuccess = item.variant === 'success';

        return (
          <div
            key={item.id}
            role={isError ? 'alert' : 'status'}
            data-state={item.closing ? 'closed' : 'open'}
            onMouseEnter={() => pauseToastTimer(item.id)}
            onMouseLeave={() => resumeToastTimer(item.id)}
            className={cn(
              'ui-toast-motion bg-card text-card-foreground pointer-events-auto flex items-start gap-3 rounded-none border p-3.5 text-sm shadow-[0_8px_24px_rgb(0_0_0_/_0.12)]',
              isError
                ? 'border-foreground border-l-2'
                : isSuccess
                  ? 'border-border border-l-foreground border-l-2'
                  : 'border-border'
            )}
          >
            <ToastIcon variant={item.variant} />
            <p className="min-w-0 flex-1 leading-snug break-words">
              {item.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Fechar notificação"
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 -mt-0.5 -mr-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-none outline-none focus-visible:ring-2"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
