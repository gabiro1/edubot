import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  getActiveSessionId,
  getConversationMessages,
  getRecentConversations,
  getTheme,
  saveActiveSessionId,
  saveConversationMessages,
  saveRecentConversation,
  saveTheme
} from '../lib/storage.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(getTheme);
  const [activeSessionId, setActiveSessionIdState] = useState(getActiveSessionId);
  const [recentConversations, setRecentConversations] = useState(getRecentConversations);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  function setTheme(nextTheme) {
    setThemeState(nextTheme === 'dark' ? 'dark' : 'light');
  }

  function setActiveSessionId(sessionId) {
    setActiveSessionIdState(sessionId || null);
    saveActiveSessionId(sessionId || null);
  }

  function getMessages(sessionId = activeSessionId) {
    return getConversationMessages(sessionId);
  }

  function saveMessages(sessionId, messages) {
    saveConversationMessages(sessionId, messages);
  }

  const loadRecentConversations = useCallback((conversations) => {
    setRecentConversations(Array.isArray(conversations) ? conversations : []);
  }, []);

  function rememberConversation(sessionId, firstMessage) {
    if (!sessionId) {
      return;
    }

    const nextConversation = {
      sessionId,
      title: firstMessage.length > 42 ? `${firstMessage.slice(0, 42)}...` : firstMessage,
      updatedAt: new Date().toISOString()
    };
    saveRecentConversation(nextConversation);
    setRecentConversations(getRecentConversations());
  }

  function startNewConversation() {
    setActiveSessionId(null);
  }

  const value = useMemo(() => ({
    theme,
    setTheme,
    activeSessionId,
    setActiveSessionId,
    recentConversations,
    getMessages,
    saveMessages,
    loadRecentConversations,
    rememberConversation,
    startNewConversation
  }), [theme, activeSessionId, recentConversations, loadRecentConversations]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error('useApp must be used inside AppProvider.');
  }

  return context;
}
