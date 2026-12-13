import { FileText, ImagePlus, Lightbulb, LoaderCircle, MessageCircle, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { documentsApi, tutorApi } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ChatMessage } from '../components/ChatMessage.jsx';
import { Composer } from '../components/Composer.jsx';
import { LoadingDots } from '../components/LoadingDots.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

const suggestions = [
  'Explain photosynthesis in simple terms.',
  'How do quadratic equations work?',
  'What is artificial intelligence?',
  'Explain the water cycle.'
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_FILE_EXTENSIONS = ['pdf', 'txt', 'md', 'csv', 'json', 'html', 'htm', 'xml', 'log', 'jpg', 'jpeg', 'png', 'webp', 'gif'];
const ACCEPTED_FILE_TYPES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'text/html',
  'application/xml',
  'text/xml',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];

function getFileExtension(filename) {
  return filename.toLowerCase().split('.').pop() || '';
}

function isSupportedFile(file) {
  return ACCEPTED_FILE_TYPES.includes(file.type) || ACCEPTED_FILE_EXTENSIONS.includes(getFileExtension(file.name));
}

function formatFileSize(size) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function createMessage(role, content, attachment) {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    content,
    timestamp: new Date().toISOString(),
    ...(attachment ? { attachment } : {})
  };
}

export function TutorPage() {
  const transcriptRef = useRef(null);
  const uploadInputRef = useRef(null);
  const { isAuthenticated, continueAsGuest } = useAuth();
  const {
    activeSessionId,
    getMessages,
    rememberConversation,
    saveMessages,
    setActiveSessionId
  } = useApp();
  const [messages, setMessages] = useState(() => getMessages());
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [document, setDocument] = useState(null);
  const [isAttachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMessages(getMessages(activeSessionId));

    if (!isAuthenticated || !activeSessionId) {
      return undefined;
    }

    let cancelled = false;

    tutorApi.getConversation(activeSessionId)
      .then((response) => {
        if (cancelled) {
          return;
        }

        const remoteMessages = (response.messages || []).map((message, index) => ({
          ...message,
          id: message.id || `${activeSessionId}-${index}`
        }));
        setMessages(remoteMessages);
        saveMessages(activeSessionId, remoteMessages);
      })
      .catch((requestError) => {
        if (!cancelled && requestError.status !== 404) {
          setError(requestError.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSessionId, isAuthenticated]);

  useEffect(() => {
    transcriptRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  async function sendMessage(event) {
    event?.preventDefault();
    const message = draft.trim() || (document ? 'Please help me learn this uploaded file.' : '');

    if (!message || isSending) {
      return;
    }

    const attachedDocument = document;
    const userMessage = createMessage('user', message, attachedDocument ? { filename: attachedDocument.filename } : undefined);
    const optimisticMessages = [...messages, userMessage];
    setMessages(optimisticMessages);
    setDraft('');
    setError('');
    setIsSending(true);

    try {
      let sessionForRequest = activeSessionId;
      if (!isAuthenticated && !sessionForRequest) {
        sessionForRequest = await continueAsGuest();
      }

      const response = await tutorApi.sendMessage({
        message,
        ...(sessionForRequest ? { sessionId: sessionForRequest } : {}),
        ...(attachedDocument ? { documentId: attachedDocument.documentId } : {})
      });
      const nextSessionId = response.sessionId;
      const finalMessages = [...optimisticMessages, createMessage('assistant', response.reply)];

      setActiveSessionId(nextSessionId);
      setMessages(finalMessages);
      saveMessages(nextSessionId, finalMessages);
      rememberConversation(nextSessionId, message);
      if (attachedDocument) {
        clearAttachment();
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSending(false);
    }
  }

  function chooseSuggestion(suggestion) {
    setDraft(suggestion);
  }

  function clearAttachment() {
    setAttachment(null);
    setDocument(null);
    setUploadProgress(0);
    setError('');
    if (uploadInputRef.current) {
      uploadInputRef.current.value = '';
    }
  }

  async function handleAttachment(file) {
    if (!file || isUploading) {
      return;
    }

    if (!isSupportedFile(file)) {
      setError('Choose a PDF, text, spreadsheet, document, or image file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('That file is larger than 10 MB. Please choose a smaller file.');
      return;
    }

    setAttachment({ name: file.name, size: file.size });
    setDocument(null);
    setError('');
    setUploadProgress(0);
    setIsAttachmentMenuOpen(false);
    setIsUploading(true);

    try {
      const response = await documentsApi.upload(file, (event) => {
        if (event.total) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      setDocument({ documentId: response.documentId, filename: response.filename });
      setUploadProgress(100);
    } catch (requestError) {
      setAttachment(null);
      setError(requestError.message);
    } finally {
      setIsUploading(false);
    }
  }

  function handleAttachmentInput(event) {
    handleAttachment(event.target.files?.[0]);
  }

  function handleComposerDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (event.dataTransfer.types?.includes('Files')) {
      setIsDragging(true);
    }
  }

  function handleComposerDragEnter(event) {
    event.preventDefault();
    if (event.dataTransfer.types?.includes('Files')) {
      setIsDragging(true);
    }
  }

  function handleComposerDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  }

  function handleComposerDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleAttachment(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-[1120px] flex-col overflow-hidden px-4 sm:px-6 lg:px-8">
      <section className="flex min-h-0 flex-1 flex-col">
        <div ref={transcriptRef} className="min-h-0 flex-1 overflow-y-auto py-6" aria-live="polite">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-start px-2 pb-8 pt-[clamp(1.5rem,8vh,5rem)]">
              <div className="w-full max-w-xl text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--primary-100)] text-[var(--primary-600)]"><MessageCircle size={22} aria-hidden="true" /></span>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-tertiary)]">New study session</p>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-[var(--text)] sm:text-3xl">What are you working on?</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--text-secondary)]">Ask a question, paste a problem, or tell me where you got stuck. We&apos;ll take it one step at a time.</p>
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => chooseSuggestion(suggestion)} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--primary-300)] hover:bg-[var(--primary-100)] hover:text-[var(--primary-700)]">{suggestion}</button>)}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((message) => <ChatMessage key={message.id} message={message} />)}
              {isSending && <div className="motion-rise pl-11"><LoadingDots /></div>}
            </div>
          )}
        </div>
      </section>

      <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg)]/95 py-3 backdrop-blur-sm sm:py-4">
        {error && <StatusMessage className="mb-3" type="error">{error}</StatusMessage>}
        <Composer
          value={draft}
          onChange={setDraft}
          onSubmit={sendMessage}
          loading={isSending || isUploading}
          disabled={isUploading}
          placeholder={document ? `Ask about ${document.filename}...` : isUploading ? `Uploading ${uploadProgress}%...` : 'Ask EduBot anything about your schoolwork...'}
          onAttach={() => setAttachmentMenuOpen((open) => !open)}
          attachment={attachment && <span className="flex min-w-0 items-center gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-[var(--primary-100)] text-[var(--primary-700)]">{attachment.name.match(/\.(jpe?g|png|webp|gif)$/i) ? <ImagePlus size={13} aria-hidden="true" /> : <FileText size={13} aria-hidden="true" />}</span><span className="truncate">{document ? `Ready · ${document.filename}` : isUploading ? `Uploading ${uploadProgress}% · ${attachment.name}` : attachment.name}</span></span>}
          onRemoveAttachment={clearAttachment}
          isDragging={isDragging}
          onDragEnter={handleComposerDragEnter}
          onDragOver={handleComposerDragOver}
          onDragLeave={handleComposerDragLeave}
          onDrop={handleComposerDrop}
          attachmentMenu={isAttachmentMenuOpen && <div className="absolute bottom-[4.25rem] left-2 z-30 w-[min(300px,calc(100%-1rem))] rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2 shadow-[0_18px_45px_rgba(23,23,37,0.16)]">
            <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-tertiary)]">Add to your question</p>
            <button type="button" onClick={() => uploadInputRef.current?.click()} disabled={isUploading} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-60">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-100)] text-[var(--primary-700)]">{isUploading ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <ImagePlus size={19} aria-hidden="true" />}</span>
              <span className="min-w-0"><span className="block text-sm font-semibold text-[var(--text)]">Add photo &amp; file</span><span className="mt-0.5 block text-xs leading-5 text-[var(--text-secondary)]">PDF, text, CSV, or image · max 10 MB</span></span>
            </button>
            <p className="px-3 pb-2 pt-1 text-[11px] text-[var(--text-tertiary)]">You can also drop a file anywhere on the composer.</p>
            <input ref={uploadInputRef} type="file" accept=".pdf,.txt,.md,.csv,.json,.html,.htm,.xml,.log,.jpg,.jpeg,.png,.webp,.gif,application/pdf,text/plain,text/markdown,text/csv,application/json,text/html,application/xml,image/*" className="sr-only" onChange={handleAttachmentInput} />
          </div>}
        />
      </div>
    </div>
  );
}
