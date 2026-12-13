export function LoadingDots({ label = 'EduBot is thinking' }) {
  return (
    <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]" role="status" aria-live="polite">
      <span className="flex items-center gap-1" aria-hidden="true">
        <span className="size-1.5 animate-pulse rounded-full bg-[var(--primary-500)]" />
        <span className="size-1.5 animate-pulse rounded-full bg-[var(--primary-500)] [animation-delay:120ms]" />
        <span className="size-1.5 animate-pulse rounded-full bg-[var(--primary-500)] [animation-delay:240ms]" />
      </span>
      <span>{label}</span>
    </div>
  );
}
