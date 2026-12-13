import { Check, FileText, UploadCloud, X } from 'lucide-react';
import { useRef, useState } from 'react';

import { documentsApi } from '../lib/api.js';
import { Button } from '../components/Button.jsx';
import { ChatMessage } from '../components/ChatMessage.jsx';
import { Composer } from '../components/Composer.jsx';
import { LoadingDots } from '../components/LoadingDots.jsx';
import { StatusMessage } from '../components/StatusMessage.jsx';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function createMessage(role, content) {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    content,
    timestamp: new Date().toISOString()
  };
}

export function NotesPage() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  function validateFile(nextFile) {
    if (!nextFile) {
      return;
    }

    if (nextFile.type !== 'application/pdf' || !nextFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.');
      return;
    }

    if (nextFile.size > MAX_FILE_SIZE) {
      setError('That PDF is larger than 10 MB. Please choose a smaller file.');
      return;
    }

    setError('');
    setFile(nextFile);
    setDocument(null);
    setMessages([]);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    validateFile(event.dataTransfer.files?.[0]);
  }

  async function uploadSelectedFile() {
    if (!file || isUploading) {
      return;
    }

    setError('');
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await documentsApi.upload(file, (event) => {
        if (event.total) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      setDocument({
        documentId: response.documentId,
        filename: response.filename,
        fileSize: file.size
      });
      setMessages([createMessage('assistant', `Your notes are ready. Ask me anything about **${response.filename}**.`)]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function askQuestion(event) {
    event?.preventDefault();
    const nextQuestion = question.trim();

    if (!document || !nextQuestion || isAsking) {
      return;
    }

    const userMessage = createMessage('user', nextQuestion);
    setMessages((current) => [...current, userMessage]);
    setQuestion('');
    setError('');
    setIsAsking(true);

    try {
      const response = await documentsApi.ask({ documentId: document.documentId, question: nextQuestion });
      setMessages((current) => [...current, createMessage('assistant', response.answer)]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsAsking(false);
    }
  }

  function resetDocument() {
    setFile(null);
    setDocument(null);
    setMessages([]);
    setQuestion('');
    setError('');
    setUploadProgress(0);
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-2">
      <header className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.13em] text-[var(--primary-600)]">Explain My Notes</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-[var(--text)] sm:text-4xl">Make your notes easier to understand.</h1>
        <p className="mt-4 text-base leading-7 text-[var(--text-secondary)]">Upload a text-based PDF and ask focused questions. EduBot will prioritize what is in your material.</p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(280px,360px)_1fr] lg:items-start">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5" aria-labelledby="upload-heading">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="upload-heading" className="text-lg font-bold text-[var(--text)]">Your learning material</h2>
              <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">PDF only, up to 10 MB.</p>
            </div>
            {document && <button type="button" onClick={resetDocument} className="grid size-9 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]" aria-label="Remove document"><X size={17} aria-hidden="true" /></button>}
          </div>

          {!document ? (
            <>
              <button
                type="button"
                className={`mt-6 flex min-h-52 w-full flex-col items-center justify-center rounded-xl border border-dashed px-5 text-center transition-colors ${isDragging ? 'border-[var(--primary-600)] bg-[var(--primary-100)]' : 'border-[var(--border-strong)] bg-[var(--surface-muted)] hover:border-[var(--primary-400)] hover:bg-[var(--primary-100)]'}`}
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <span className="grid size-12 place-items-center rounded-xl bg-[var(--surface)] text-[var(--primary-600)] shadow-sm"><UploadCloud size={23} aria-hidden="true" /></span>
                <span className="mt-4 text-sm font-bold text-[var(--text)]">Drop your PDF here</span>
                <span className="mt-1 text-xs text-[var(--text-secondary)]">or choose a file from your device</span>
              </button>
              <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(event) => validateFile(event.target.files?.[0])} />
              {file && (
                <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-lg bg-[var(--primary-100)] text-[var(--primary-700)]"><FileText size={17} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[var(--text)]">{file.name}</span><span className="block text-xs text-[var(--text-tertiary)]">{(file.size / 1024 / 1024).toFixed(2)} MB</span></span>
                  </div>
                  <Button className="mt-3 w-full" loading={isUploading} onClick={uploadSelectedFile} icon={UploadCloud}>{isUploading ? `Uploading ${uploadProgress}%` : 'Process notes'}</Button>
                  {isUploading && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--border)]"><div className="h-full rounded-full bg-[var(--primary-600)] transition-[width] duration-200" style={{ width: `${uploadProgress}%` }} /></div>}
                </div>
              )}
            </>
          ) : (
            <div className="mt-6 rounded-xl border border-[var(--success)]/25 bg-[var(--success-bg)] p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-9 place-items-center rounded-lg bg-[var(--surface)] text-[var(--success)]"><Check size={18} aria-hidden="true" /></span>
                <div className="min-w-0"><p className="truncate text-sm font-bold text-[var(--text)]">{document.filename}</p><p className="mt-1 text-xs text-[var(--success)]">Ready for questions</p></div>
              </div>
            </div>
          )}

          {error && <StatusMessage className="mt-4" type="error">{error}</StatusMessage>}
        </section>

        <section className="flex min-h-[520px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-labelledby="notes-chat-heading">
          <div className="border-b border-[var(--border)] pb-4">
            <h2 id="notes-chat-heading" className="text-lg font-bold text-[var(--text)]">Ask about your notes</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{document ? 'Answers are grounded in the document sections.' : 'Upload a document to begin a focused conversation.'}</p>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto py-5" aria-live="polite">
            {messages.length > 0 ? messages.map((message) => <ChatMessage key={message.id} message={message} />) : (
              <div className="grid min-h-64 place-items-center text-center">
                <div className="max-w-xs"><span className="mx-auto grid size-11 place-items-center rounded-xl bg-[var(--primary-100)] text-[var(--primary-700)]"><FileText size={20} aria-hidden="true" /></span><p className="mt-4 text-sm font-semibold text-[var(--text)]">Your document conversation will appear here.</p><p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">Upload notes, then ask for a summary or explanation.</p></div>
              </div>
            )}
            {isAsking && <LoadingDots label="Reading your notes" />}
          </div>
          <Composer value={question} onChange={setQuestion} onSubmit={askQuestion} loading={isAsking} disabled={!document} placeholder={document ? 'Ask a question about this document...' : 'Upload a PDF before asking a question'} />
        </section>
      </div>
    </div>
  );
}
