import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'bg-[var(--primary-600)] text-white shadow-[0_8px_18px_rgba(207,83,57,0.18)] hover:bg-[var(--primary-700)] focus-visible:outline-[var(--primary-300)]',
  secondary: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary-300)] hover:bg-[var(--primary-100)] hover:text-[var(--primary-700)]',
  quiet: 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]',
  danger: 'border border-[var(--danger)]/30 bg-[var(--danger-bg)] text-[var(--danger)] hover:border-[var(--danger)]'
};

export function Button({
  children,
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      disabled={loading || disabled}
      {...props}
    >
      {loading ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : Icon && <Icon size={17} strokeWidth={2} aria-hidden="true" />}
      {children}
    </button>
  );
}
