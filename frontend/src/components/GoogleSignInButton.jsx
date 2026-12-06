import { useEffect, useRef, useState } from 'react';

const scriptUrl = 'https://accounts.google.com/gsi/client';

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${scriptUrl}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = scriptUrl;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', resolve, { once: true });
    script.addEventListener('error', () => reject(new Error('Google sign-in could not be loaded.')), { once: true });
  });
}

export function GoogleSignInButton({ onCredential, disabled = false }) {
  const containerRef = useRef(null);
  const credentialHandler = useRef(onCredential);
  const [unavailable, setUnavailable] = useState(!import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [loadError, setLoadError] = useState('');
  credentialHandler.current = onCredential;

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !containerRef.current) return undefined;
    let active = true;
    loadGoogleIdentity()
      .then(() => {
        if (!active || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            if (credential) void credentialHandler.current(credential);
          },
          auto_select: false,
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.max(containerRef.current.clientWidth, 240),
        });
        setUnavailable(false);
      })
      .catch((error) => setLoadError(error.message));
    return () => { active = false; };
  }, []);

  if (unavailable) {
    return <button className="google-signin-unavailable" type="button" disabled title="Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in">
      <span aria-hidden="true">G</span> Google sign-in requires configuration
    </button>;
  }

  return <div className={`google-signin${disabled ? ' google-signin-disabled' : ''}`}>
    <div ref={containerRef} />
    {loadError && <p className="field-error" role="alert">{loadError}</p>}
  </div>;
}
