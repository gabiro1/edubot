import { Bot, FileText, UserRound } from 'lucide-react';

import { MarkdownContent } from './MarkdownContent.jsx';

export function ChatMessage({ message }) {
  const isUser = message.role === 'user';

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
        <div className={`mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)] ${isUser ? 'justify-end' : 'justify-start'}`}>
          {isUser ? <UserRound size={12} aria-hidden="true" /> : <Bot size={12} aria-hidden="true" />}
          <time dateTime={message.timestamp}>{isUser ? 'You' : 'EduBot'}</time>
        </div>
      </div>
    </article>
  );
}
