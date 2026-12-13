import { Children, isValidElement, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function getTextContent(children) {
  return Children.toArray(children).map((child) => {
    if (typeof child === 'string') {
      return child;
    }

    if (isValidElement(child)) {
      return getTextContent(child.props.children);
    }

    return '';
  }).join('');
}

function getLanguage(children) {
  const codeElement = Children.toArray(children).find((child) => isValidElement(child));
  const languageClass = codeElement?.props.className || '';
  const language = languageClass.match(/language-(\w+)/)?.[1];

  return language ? language.toUpperCase() : 'CODE';
}

function CopyableCodeBlock({ children }) {
  const [copied, setCopied] = useState(false);
  const code = getTextContent(children).replace(/\n$/, '');
  const language = getLanguage(children);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-card">
      <div className="code-card-header">
        <span>{language}</span>
        <button type="button" onClick={copyCode} className="code-copy-button" aria-label={copied ? 'Code copied' : 'Copy code'}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

export function MarkdownContent({ content }) {
  return <div className="markdown-content"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre: CopyableCodeBlock }}>{content}</ReactMarkdown></div>;
}
