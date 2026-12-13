import { useEffect, useRef } from 'react';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const googleScriptUrl = 'https://accounts.google.com/gsi/client';

export function GoogleSignInButton({ onCredential, onError }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!googleClientId) {
      return undefined;
    }

    let script = document.querySelector(`script[src="${googleScriptUrl}"]`);

    const renderButton = () => {
      if (!window.google?.accounts?.id || !buttonRef.current) {
        onError?.('Google sign-in could not load.');
        return;
      }

      buttonRef.current.replaceChildren();
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => onCredential(response.credential),
        ux_mode: 'popup'
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text: 'continue_with',
        shape: 'rectangular'
      });
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return undefined;
    }

    if (!script) {
      script = document.createElement('script');
      script.src = googleScriptUrl;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', renderButton);
    script.addEventListener('error', () => onError?.('Google sign-in could not load.'));

    return () => script.removeEventListener('load', renderButton);
  }, [onCredential, onError]);

  if (!googleClientId) {
    return <button type="button" onClick={() => onError?.('Google sign-in is not configured yet.')} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]">Continue with Google</button>;
  }

  return <div ref={buttonRef} className="flex min-h-10 justify-center" aria-label="Continue with Google" />;
}
