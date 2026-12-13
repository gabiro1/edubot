import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, MicOff, Plus, X } from 'lucide-react';

export function Composer({ value, onChange, onSubmit, loading = false, disabled = false, placeholder, onAttach, attachLabel = 'Add photo & file', attachment, onRemoveAttachment, attachmentMenu, isDragging = false, onDragEnter, onDragOver, onDragLeave, onDrop }) {
  const recognitionRef = useRef(null);
  const valueRef = useRef(value);
  const voiceBaseValueRef = useRef('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
  }, []);

  function handleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice input is not supported here. Try Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognitionRef.current = recognition;
    voiceBaseValueRef.current = valueRef.current.trimEnd();
    setVoiceError('');

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript || '';

        if (result.isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interimTranscript += `${transcript} `;
        }
      }

      const transcript = `${finalTranscript}${interimTranscript}`.trim();

      if (transcript) {
        const baseValue = voiceBaseValueRef.current;
        onChange(baseValue ? `${baseValue} ${transcript}` : transcript);
      }
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        const errorMessages = {
          'audio-capture': 'No microphone was found. Connect a microphone and try again.',
          'network': 'Voice recognition could not connect. Check your internet connection.',
          'no-speech': 'No speech was detected. Try speaking closer to the microphone.',
          'not-allowed': 'Allow microphone access for EduBot to use voice input.',
          'service-not-allowed': 'Voice recognition is blocked by this browser. Try Chrome or Edge.'
        };
        setVoiceError(errorMessages[event.error] || 'Voice input is unavailable right now.');
      }
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setVoiceError('Voice input could not start. Check microphone permission and try again.');
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit(event);
    }
  }

  return (
    <form onSubmit={onSubmit} onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop} className={`relative rounded-2xl border bg-[var(--surface)] p-2 shadow-[0_12px_35px_rgba(23,23,37,0.06)] transition-[background-color,border-color,box-shadow] ${isDragging ? 'border-[var(--primary-500)] bg-[var(--primary-100)] shadow-[0_0_0_4px_var(--primary-200)]' : 'border-[var(--border)] focus-within:border-[var(--primary-400)] focus-within:shadow-[0_12px_35px_rgba(81,67,217,0.12)]'}`}>
      {isDragging && <div className="pointer-events-none absolute inset-1 z-20 grid place-items-center rounded-[13px] border-2 border-dashed border-[var(--primary-500)] bg-[var(--surface)]/90 text-sm font-bold text-[var(--primary-700)]"><span className="inline-flex items-center gap-2"><Plus size={17} aria-hidden="true" /> Drop to attach</span></div>}
      {attachmentMenu}
      {attachment && <div className="mb-1 flex items-center gap-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
        <span className="min-w-0 flex-1 truncate">{attachment}</span>
        {onRemoveAttachment && <button type="button" onClick={onRemoveAttachment} className="grid size-6 shrink-0 place-items-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--surface)] hover:text-[var(--text)]" aria-label="Remove attachment"><X size={14} aria-hidden="true" /></button>}
      </div>}
      <label className="sr-only" htmlFor="message-composer">Your question</label>
      <textarea
        id="message-composer"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        placeholder={placeholder}
        className="block max-h-32 min-h-14 w-full resize-none border-0 bg-transparent px-3 py-2 pr-12 text-sm leading-7 text-[var(--text)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus-visible:outline-none focus-visible:ring-0"
        disabled={loading || disabled}
      />
      <div className="flex items-center justify-between px-1 pb-1">
        {onAttach ? (
          <button
            type="button"
            onClick={onAttach}
            className="grid size-9 place-items-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
            aria-label={attachLabel}
            title={attachLabel}
          >
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        ) : <span />}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleVoiceInput}
            disabled={loading || disabled}
            className={`grid size-9 place-items-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isListening ? 'bg-[var(--danger-bg)] text-[var(--danger)] hover:bg-[var(--danger-bg)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'}`}
            aria-label={isListening ? 'Stop voice input' : 'Use voice input'}
            aria-pressed={isListening}
            title={isListening ? 'Stop voice input' : 'Use voice input'}
          >
            {isListening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
          </button>
          <button
            type="submit"
            disabled={loading || disabled || (!value.trim() && !attachment)}
            className="grid size-9 place-items-center rounded-lg bg-[var(--primary-600)] text-white transition-colors hover:bg-[var(--primary-700)] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <ArrowUp size={18} strokeWidth={2.3} aria-hidden="true" />
          </button>
        </div>
      </div>
      {voiceError && <p className="px-2 pb-1 text-xs text-[var(--danger)]" role="status">{voiceError}</p>}
    </form>
  );
}
