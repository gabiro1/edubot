import { BookOpenText } from 'lucide-react';

export function BrandLogo({ compact = false }) {
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[var(--text)] text-[var(--bg)] shadow-[0_8px_20px_rgba(29,37,39,0.12)]">
        <BookOpenText size={19} strokeWidth={2.1} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[15px] font-bold tracking-[-0.025em] text-[var(--text)]">EduBot</span>
          <span className="block text-[11px] font-medium text-[var(--text-tertiary)]">A calmer way to study</span>
        </span>
      )}
    </span>
  );
}
