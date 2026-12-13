import {
  getActiveSessionId,
  getConversationMessages,
  getRecentConversations,
  getTheme,
  saveActiveSessionId,
  saveConversationMessages,
  saveRecentConversation,
  saveTheme
} from './storage.js';

describe('EduBot local guest state', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists the selected theme and active session', () => {
    saveTheme('dark');
    saveActiveSessionId('session_test');

    expect(getTheme()).toBe('dark');
    expect(getActiveSessionId()).toBe('session_test');
  });

  it('persists messages by session without mixing conversations', () => {
    const messages = [{ role: 'user', content: 'Explain gravity' }];

    saveConversationMessages('session_one', messages);

    expect(getConversationMessages('session_one')).toEqual(messages);
    expect(getConversationMessages('session_two')).toEqual([]);
  });

  it('keeps recent conversations newest first and capped', () => {
    for (let index = 0; index < 10; index += 1) {
      saveRecentConversation({
        sessionId: `session_${index}`,
        title: `Question ${index}`,
        updatedAt: new Date(index).toISOString()
      });
    }

    const recent = getRecentConversations();
    expect(recent).toHaveLength(8);
    expect(recent[0].sessionId).toBe('session_9');
  });
});
