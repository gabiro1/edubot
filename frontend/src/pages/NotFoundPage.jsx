import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return <div className="grid min-h-dvh place-items-center bg-[var(--bg)] px-5 text-center"><div><p className="text-sm font-bold text-[var(--primary-600)]">404</p><h1 className="mt-2 text-3xl font-bold text-[var(--text)]">That page is not here.</h1><p className="mt-3 text-sm text-[var(--text-secondary)]">Return to your learning space and keep going.</p><Link to="/" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary-600)] px-4 text-sm font-semibold text-white hover:bg-[var(--primary-700)]"><ArrowLeft size={17} aria-hidden="true" />Back to tutor</Link></div></div>;
}
