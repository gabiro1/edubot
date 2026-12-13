import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const styles = {
  error: {
    icon: AlertCircle,
    className: 'border-[var(--danger)]/25 bg-[var(--danger-bg)] text-[var(--danger)]'
  },
  success: {
    icon: CheckCircle2,
    className: 'border-[var(--success)]/25 bg-[var(--success-bg)] text-[var(--success)]'
  },
  info: {
    icon: Info,
    className: 'border-[var(--primary-300)]/60 bg-[var(--primary-100)] text-[var(--primary-700)]'
  }
};

export function StatusMessage({ type = 'error', children, className = '' }) {
  const style = styles[type];
  const Icon = style.icon;

  return (
    <div className={`flex items-start gap-2 rounded-lg border px-3 py-3 text-sm ${style.className} ${className}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
