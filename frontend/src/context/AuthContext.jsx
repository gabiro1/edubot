import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { authApi, tutorApi } from '../lib/api.js';
import { saveActiveSessionId } from '../lib/storage.js';
import { useApp } from './AppContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setActiveSessionId, loadRecentConversations } = useApp();
  const [accessMode, setAccessMode] = useState(() => {
    try {
      return window.localStorage.getItem('edubot:access-mode') || 'visitor';
    } catch {
      return 'visitor';
    }
  });
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('edubot:user') || 'null');
    } catch {
      return null;
    }
  });
  const [isStartingGuest, setIsStartingGuest] = useState(false);

  useEffect(() => {
    if (accessMode !== 'authenticated' || !user) {
      return undefined;
    }

    let cancelled = false;

    tutorApi.getRecentConversations()
      .then((response) => {
        if (!cancelled) {
          loadRecentConversations(response.conversations);
        }
      })
      .catch(() => {
        // Keep the local cache visible when the backend is temporarily unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [accessMode, user, loadRecentConversations]);

  async function continueAsGuest() {
    if (accessMode === 'guest') {
      return;
    }

    setIsStartingGuest(true);

    try {
      const response = await tutorApi.createConversation();
      window.localStorage.setItem('edubot:access-mode', 'guest');
      saveActiveSessionId(response.sessionId);
      setActiveSessionId(response.sessionId);
      setAccessMode('guest');
      return response.sessionId;
    } finally {
      setIsStartingGuest(false);
    }
  }

  function saveAuthenticatedSession(response) {
    window.localStorage.setItem('edubot:auth-token', response.token);
    window.localStorage.setItem('edubot:user', JSON.stringify(response.user));
    window.localStorage.setItem('edubot:access-mode', 'authenticated');
    setUser(response.user);
    setAccessMode('authenticated');
  }

  async function register(credentials) {
    const response = await authApi.register(credentials);
    saveAuthenticatedSession(response);
    return response.user;
  }

  async function signIn(credentials) {
    const response = await authApi.signIn(credentials);
    saveAuthenticatedSession(response);
    return response.user;
  }

  async function signInWithGoogle(credential) {
    const response = await authApi.google(credential);
    saveAuthenticatedSession(response);
    return response.user;
  }

  function leaveGuestMode() {
    window.localStorage.removeItem('edubot:access-mode');
    window.localStorage.removeItem('edubot:auth-token');
    window.localStorage.removeItem('edubot:user');
    setActiveSessionId(null);
    setUser(null);
    setAccessMode('visitor');
  }

  const value = useMemo(() => ({
    accessMode,
    isGuest: accessMode === 'guest',
    user,
    isAuthenticated: accessMode === 'authenticated',
    authAvailable: true,
    isStartingGuest,
    continueAsGuest,
    register,
    signIn,
    signInWithGoogle,
    leaveGuestMode
  }), [accessMode, isStartingGuest, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
