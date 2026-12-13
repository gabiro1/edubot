import { Check, Copy, Share2, ThumbsDown, ThumbsUp, Volume2, VolumeX, Bot, FileText, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';

import { MarkdownContent } from './MarkdownContent.jsx';

export function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => () => {
    window.speechSynthesis?.cancel();
  }, []);

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_600);
    } catch {
      setCopied(false);
    }
  }

  function toggleSpeech() {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(message.content);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  }

  async function shareAnswer() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'EduBot answer', text: message.content });
      } else {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1_600);
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setCopied(false);
      }
    }
  }

  return (
    <article className={`motion-rise flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--primary-100)] text-[var(--primary-700)]" aria-hidden="true">
          <Bot size={17} />
        </span>
      )}
      <div className={`max-w-[min(760px,calc(100%-2.75rem))] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`rounded-2xl px-4 py-3 ${isUser ? 'rounded-br-md bg-[var(--primary-600)] text-white' : 'rounded-bl-md border border-[var(--border)] bg-[var(--surface)]'}`}>
          {isUser && message.attachment && <div className="mb-2 flex items-center gap-2 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs"><FileText size={13} aria-hidden="true" /><span className="max-w-52 truncate">{message.attachment.filename}</span></div>}
          {isUser ? <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p> : <MarkdownContent content={message.content} />}
        </div>
        {!isUser && <div className="mt-2 flex items-center gap-1 text-[var(--text-tertiary)]">
          <button type="button" onClick={copyAnswer} className="message-action-button" aria-label={copied ? 'Answer copied' : 'Copy answer'} title={copied ? 'Copied' : 'Copy'}>
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => setFeedback(feedback === 'up' ? null : 'up')} className={`message-action-button ${feedback === 'up' ? 'message-action-active' : ''}`} aria-label="Helpful answer" aria-pressed={feedback === 'up'} title="Helpful">
            <ThumbsUp size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setFeedback(feedback === 'down' ? null : 'down')} className={`message-action-button ${feedback === 'down' ? 'message-action-active' : ''}`} aria-label="Unhelpful answer" aria-pressed={feedback === 'down'} title="Not helpful">
            <ThumbsDown size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={toggleSpeech} className={`message-action-button ${isSpeaking ? 'message-action-active' : ''}`} aria-label={isSpeaking ? 'Stop reading answer' : 'Read answer aloud'} aria-pressed={isSpeaking} title={isSpeaking ? 'Stop reading' : 'Read aloud'}>
            {isSpeaking ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          </button>
          <button type="button" onClick={shareAnswer} className="message-action-button" aria-label="Share answer" title="Share">
            <Share2 size={15} aria-hidden="true" />
          </button>
        </div>}
        <div className={`mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)] ${isUser ? 'justify-end' : 'justify-start'}`}>
          {isUser ? <UserRound size={12} aria-hidden="true" /> : <Bot size={12} aria-hidden="true" />}
          <time dateTime={message.timestamp}>{isUser ? 'You' : 'EduBot'}</time>
        </div>
      </div>
    </article>
  );
}
