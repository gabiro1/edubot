const ACTIVE_SESSION_KEY = 'edubot:active-session';
const RECENT_CONVERSATIONS_KEY = 'edubot:recent-conversations';
const THEME_KEY = 'edubot:theme';
const CONVERSATION_PREFIX = 'edubot:conversation:';

function readJson(key, fallback) {
  try {
    const storedValue = window.localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallback;
  } catch {
    return fallback;
  }
}

export function getTheme() {
  const storedTheme = window.localStorage.getItem(THEME_KEY);
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme) {
  window.localStorage.setItem(THEME_KEY, theme);
}

export function getActiveSessionId() {
  return window.localStorage.getItem(ACTIVE_SESSION_KEY);
}

export function saveActiveSessionId(sessionId) {
  if (sessionId) {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
  } else {
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
  }
}

export function getConversationMessages(sessionId) {
  return sessionId ? readJson(`${CONVERSATION_PREFIX}${sessionId}`, []) : [];
}

export function saveConversationMessages(sessionId, messages) {
  if (!sessionId) {
    return;
  }

  window.localStorage.setItem(`${CONVERSATION_PREFIX}${sessionId}`, JSON.stringify(messages));
}

export function getRecentConversations() {
  return readJson(RECENT_CONVERSATIONS_KEY, []);
}

export function saveRecentConversation(conversation) {
  const conversations = getRecentConversations().filter((item) => item.sessionId !== conversation.sessionId);
  window.localStorage.setItem(
    RECENT_CONVERSATIONS_KEY,
    JSON.stringify([conversation, ...conversations].slice(0, 8))
  );
}
