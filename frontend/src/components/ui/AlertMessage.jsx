import { AlertCircle, CheckCircle2 } from 'lucide-react';

const AlertMessage = ({ message, variant = 'error' }) => {
  if (!message) return null;

  const isSuccess = variant === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start gap-2.5 rounded-none border p-3 text-sm sm:items-center sm:justify-center ${
        isSuccess
          ? 'border-border bg-secondary text-foreground'
          : 'border-foreground bg-muted text-foreground'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 sm:mt-0" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0 sm:mt-0" />
      )}
      <span className="min-w-0 text-left break-words sm:text-center">
        {message}
      </span>
    </div>
  );
};

export default AlertMessage;
