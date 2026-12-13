import { Component, lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AppProvider } from './context/AppContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AppShell } from './components/AppShell.jsx';
const AccountUnavailablePage = lazy(() => import('./pages/AccountUnavailablePage.jsx').then((module) => ({ default: module.AccountUnavailablePage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx').then((module) => ({ default: module.NotFoundPage })));
const QuizPage = lazy(() => import('./pages/QuizPage.jsx').then((module) => ({ default: module.QuizPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx').then((module) => ({ default: module.SettingsPage })));
const TutorPage = lazy(() => import('./pages/TutorPage.jsx').then((module) => ({ default: module.TutorPage })));

function RouteLoader() {
  return <div className="grid min-h-[calc(100dvh-4rem)] place-items-center bg-[var(--bg)] text-sm font-semibold text-[var(--text-secondary)]">Loading your learning space...</div>;
}

class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="grid min-h-dvh place-items-center bg-[var(--bg)] px-5 py-10 text-center text-[var(--text)]">
        <section className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-[0_14px_36px_rgba(23,23,37,0.06)]">
          <h1 className="text-2xl font-bold tracking-[-0.03em]">EduBot needs a refresh</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">The learning space could not finish loading. Refresh the page and try again.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--primary-600)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-700)]">Refresh page</button>
        </section>
      </main>
    );
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteLoader />}>
              <Routes>
                <Route element={<AppShell />}>
                  <Route path="/" element={<TutorPage />} />
                  <Route path="/notes" element={<Navigate to="/" replace />} />
                  <Route path="/quiz" element={<QuizPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
                <Route path="/sign-in" element={<AccountUnavailablePage />} />
                <Route path="/register" element={<AccountUnavailablePage />} />
                <Route path="/forgot-password" element={<AccountUnavailablePage />} />
                <Route path="/reset-password" element={<AccountUnavailablePage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </AppProvider>
    </AppErrorBoundary>
  );
}
