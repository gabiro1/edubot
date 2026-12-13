import { Moon, Sun } from 'lucide-react';

import { useApp } from '../context/AppContext.jsx';

export function ThemeToggle({ className = '' }) {
  const { theme, setTheme } = useApp();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={`group inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--primary-300)] hover:text-[var(--primary-700)] ${className}`}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}
