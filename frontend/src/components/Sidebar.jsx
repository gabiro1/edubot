import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  BookOpenText,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  History,
  House,
  ListChecks,
  LogIn,
  LogOut,
  Plus,
  Settings,
  X
} from 'lucide-react';

import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navItems = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/quiz', label: 'Quiz me', icon: ListChecks }
];

function navigationClass(isActive, collapsed = false) {
  return `flex min-h-10 items-center rounded-lg text-[13px] font-medium transition-colors ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${isActive ? 'bg-[var(--sidebar-active)] text-[var(--sidebar-text)]' : 'text-[var(--sidebar-muted-strong)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]'}`;
}

export function Sidebar({ onClose, collapsed = false, onToggleCollapse }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const { activeSessionId, recentConversations, setActiveSessionId, startNewConversation } = useApp();
  const { isGuest, isAuthenticated, user, leaveGuestMode } = useAuth();

  function handleNewChat() {
    startNewConversation();
    navigate('/');
    onClose?.();
  }

  function openConversation(sessionId) {
    setActiveSessionId(sessionId);
    navigate('/');
    onClose?.();
  }

  function handleLogout() {
    leaveGuestMode();
    setAccountMenuOpen(false);
    navigate('/');
    onClose?.();
  }

  return (
    <div className={`relative flex h-full flex-col bg-[var(--sidebar-bg)] py-4 text-[var(--sidebar-text)] ${collapsed ? 'px-2' : 'px-3 sm:px-4'}`}>
      <div className={`flex items-center ${collapsed ? 'justify-between' : 'gap-1'}`}>
        <button type="button" onClick={() => setAccountMenuOpen((open) => !open)} aria-haspopup="menu" aria-expanded={accountMenuOpen} aria-label="Open account menu" title={collapsed ? 'Your account' : undefined} className={`group flex min-w-0 items-center rounded-xl py-2 text-left transition-colors hover:bg-[var(--sidebar-hover)] ${collapsed ? 'justify-center px-0' : 'flex-1 gap-3 px-2'}`}>
        <span className="relative grid size-9 shrink-0 place-items-center rounded-[10px] bg-[var(--sidebar-mark)] text-[var(--sidebar-text)]">
          <BookOpenText size={18} strokeWidth={2} aria-hidden="true" />
          <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-2 border-[var(--sidebar-bg)] bg-[var(--sidebar-dot)]" aria-hidden="true" />
        </span>
        {!collapsed && <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[14px] font-bold tracking-[-0.02em]">EduBot</span><span className="block truncate text-[11px] text-[var(--sidebar-muted)]">{isGuest ? 'Guest learner' : 'Study space'}</span></span>}
        {!collapsed && <ChevronsUpDown size={16} className="shrink-0 text-[var(--sidebar-muted)]" aria-hidden="true" />}
        </button>
        {onToggleCollapse && <button type="button" onClick={onToggleCollapse} className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--sidebar-muted)] transition-colors hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronsRight size={17} aria-hidden="true" /> : <ChevronsLeft size={17} aria-hidden="true" />}</button>}
      </div>

      {accountMenuOpen && <div className={`absolute z-50 rounded-xl border border-[var(--sidebar-dropdown-border)] bg-[var(--sidebar-dropdown)] p-2 shadow-[0_18px_45px_rgba(0,0,0,0.18)] ${collapsed ? 'left-full top-3 ml-2 w-64' : 'left-3 right-3 top-[4.5rem]'}`} role="menu" aria-label="Account menu">
        <div className="px-3 py-2">
          <p className="text-[13px] font-semibold text-[var(--sidebar-text)]">Your account</p>
          <p className="mt-0.5 text-[11px] leading-5 text-[var(--sidebar-muted)]">{isGuest ? 'You are learning as a guest.' : user?.email || 'Sign in to save your work.'}</p>
        </div>
        {isAuthenticated ? (
          <button type="button" onClick={handleLogout} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-medium text-[var(--sidebar-muted-strong)] transition-colors hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]" role="menuitem">
            <LogOut size={16} aria-hidden="true" />
            <span>Log out</span>
          </button>
        ) : (
          <NavLink to="/sign-in" onClick={() => { setAccountMenuOpen(false); onClose?.(); }} className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-[var(--sidebar-muted-strong)] transition-colors hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]" role="menuitem">
            <LogIn size={16} aria-hidden="true" />
            <span>{isGuest ? 'View account options' : 'Sign in or create account'}</span>
          </NavLink>
        )}
      </div>}

      <button type="button" onClick={handleNewChat} className={`mt-6 flex min-h-10 items-center rounded-lg bg-[var(--sidebar-surface)] text-[13px] font-semibold text-[var(--sidebar-text)] transition-colors hover:bg-[var(--sidebar-active)] ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'}`} aria-label="Start a new session" title={collapsed ? 'Start a new session' : undefined}>
        <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        {!collapsed && <span>Start a new session</span>}
      </button>

      <nav className="mt-7" aria-label="Main navigation">
        {!collapsed && <p className="px-3 text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--sidebar-muted)]">Main</p>}
        <div className="mt-2 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} title={collapsed ? label : undefined} className={({ isActive }) => navigationClass(isActive, collapsed)}>
              <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </div>
      </nav>

      <section className="mt-7 min-h-0 flex-1 overflow-hidden border-t border-[var(--sidebar-border)] pt-5" aria-labelledby="recent-heading">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-3'}`}>
          {!collapsed && <h2 id="recent-heading" className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--sidebar-muted)]">Recent</h2>}
          <History size={14} className="text-[var(--sidebar-muted)]" aria-hidden="true" />
        </div>
        {!collapsed && <div className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
          {recentConversations.length > 0 ? recentConversations.map((conversation) => (
            <button key={conversation.sessionId} type="button" onClick={() => openConversation(conversation.sessionId)} className={`w-full truncate rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors ${location.pathname === '/' && conversation.sessionId === activeSessionId ? 'bg-[var(--sidebar-active)] text-[var(--sidebar-text)]' : 'text-[var(--sidebar-muted-strong)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)]'}`} title={conversation.title}>
              {conversation.title}
            </button>
          )) : (
            <p className="px-3 py-3 text-xs leading-5 text-[var(--sidebar-muted)]">No recent sessions yet.</p>
          )}
        </div>}
      </section>

      <div className="shrink-0 space-y-1 border-t border-[var(--sidebar-border)] pt-4">
        <NavLink to="/settings" onClick={onClose} title={collapsed ? 'Settings' : undefined} className={({ isActive }) => navigationClass(isActive, collapsed)}>
          <Settings size={16} strokeWidth={1.9} aria-hidden="true" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </div>

      <button type="button" onClick={onClose} className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-text)] lg:hidden" aria-label="Close navigation">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
