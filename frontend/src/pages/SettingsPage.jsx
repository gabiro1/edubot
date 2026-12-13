import { CheckCircle2, LogOut, Moon, Server, Sun, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { systemApi } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/Button.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

export function SettingsPage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useApp();
  const { isGuest, isAuthenticated, user, leaveGuestMode } = useAuth();
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);

  async function checkBackend() {
    setChecking(true);
    try {
      const response = await systemApi.health();
      setHealth({ type: 'success', message: `Backend is ${response.status}; database is ${response.database.status}.` });
    } catch (error) {
      setHealth({ type: 'error', message: error.message });
    } finally {
      setChecking(false);
    }
  }

  function leave() {
    leaveGuestMode();
    navigate('/');
  }

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-2">
      <header><p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--primary-600)]">Settings</p><h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-[var(--text)]">Make EduBot feel like yours.</h1><p className="mt-4 max-w-xl text-base leading-7 text-[var(--text-secondary)]">Choose how the app looks and check the connection to your learning services.</p></header>
      <div className="mt-10 space-y-4">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6" aria-labelledby="appearance-heading"><div className="flex items-start gap-4"><span className="grid size-10 place-items-center rounded-xl bg-[var(--primary-100)] text-[var(--primary-700)]">{theme === 'dark' ? <Moon size={19} aria-hidden="true" /> : <Sun size={19} aria-hidden="true" />}</span><div className="flex-1"><h2 id="appearance-heading" className="font-bold text-[var(--text)]">Appearance</h2><p className="mt-1 text-sm text-[var(--text-secondary)]">Dark mode uses a pure black background for comfortable evening study.</p><div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose appearance"><button type="button" onClick={() => setTheme('light')} aria-pressed={theme === 'light'} className={`min-h-11 rounded-lg border px-4 text-sm font-semibold transition-colors ${theme === 'light' ? 'border-[var(--primary-600)] bg-[var(--primary-100)] text-[var(--primary-700)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary-300)]'}`}><Sun size={16} className="mr-2 inline" aria-hidden="true" />Light</button><button type="button" onClick={() => setTheme('dark')} aria-pressed={theme === 'dark'} className={`min-h-11 rounded-lg border px-4 text-sm font-semibold transition-colors ${theme === 'dark' ? 'border-[var(--primary-500)] bg-[var(--primary-100)] text-[var(--primary-700)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary-300)]'}`}><Moon size={16} className="mr-2 inline" aria-hidden="true" />Dark</button></div></div></div></section>
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6" aria-labelledby="connection-heading"><div className="flex items-start gap-4"><span className="grid size-10 place-items-center rounded-xl bg-[var(--primary-100)] text-[var(--primary-700)]"><Server size={19} aria-hidden="true" /></span><div className="flex-1"><h2 id="connection-heading" className="font-bold text-[var(--text)]">Learning service</h2><p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">Check whether the EduBot API and its database are ready.</p><Button variant="secondary" className="mt-5" onClick={checkBackend} loading={checking} icon={Server}>Check connection</Button>{health && <StatusMessage className="mt-4" type={health.type}>{health.message}</StatusMessage>}</div></div></section>
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6" aria-labelledby="account-heading"><div className="flex items-start gap-4"><span className="grid size-10 place-items-center rounded-xl bg-[var(--surface-muted)] text-[var(--text-secondary)]"><UserRound size={19} aria-hidden="true" /></span><div className="flex-1"><h2 id="account-heading" className="font-bold text-[var(--text)]">Account</h2>{isGuest ? <><p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">You are learning as a guest.</p><div className="mt-5 flex flex-wrap gap-2"><Link to="/register" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--primary-600)] px-4 text-sm font-semibold text-white hover:bg-[var(--primary-700)]">Create an account</Link><Button variant="quiet" onClick={leave} icon={LogOut}>Leave guest mode</Button></div></> : isAuthenticated ? <><p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{user?.email}</p><Button variant="quiet" className="mt-5" onClick={leave} icon={LogOut}>Sign out</Button></> : <Link to="/sign-in" className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-[var(--border)] px-4 text-sm font-semibold text-[var(--text)] hover:border-[var(--primary-300)]">Sign in</Link>}</div></div></section>
      </div>
      <div className="mt-8 flex items-center gap-2 text-xs text-[var(--text-tertiary)]"><CheckCircle2 size={14} aria-hidden="true" />Your preferences are saved locally in this browser.</div>
    </div>
  );
}
