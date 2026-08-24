// Google Identity Services button, mirroring
// brain:frontend/src/auth/GoogleSignInButton.tsx (plan §F2.2).
//
// One difference from the web original, and it is not cosmetic. GIS refuses to
// initialise on an origin it cannot verify, and a packaged Electron renderer
// loads from `file://` — there is no origin to register. The button therefore
// renders only when the page is served over http(s) (`dev:web`, or a
// dev-server run), and stays hidden in the packaged desk, where email/password
// is the working path. Google sign-in on a packaged desk needs the
// system-browser + `cynora://` deep-link flow, which requires a brain-side
// desktop OAuth endpoint that does not exist yet.

import { useEffect, useRef, useState } from 'react';

import { apiFetch } from './cynoraClient';

let gisScriptPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if ((window as any).google?.accounts?.id) return Promise.resolve();
  if (!gisScriptPromise) {
    gisScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load Google sign-in'));
      document.head.appendChild(s);
    });
  }
  return gisScriptPromise;
}

/** GIS cannot verify a `file://` origin, so the button is pointless there. */
export function googleSignInSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  );
}

export default function GoogleSignInButton({
  onCredential,
  text = 'continue_with',
}: {
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;

  useEffect(() => {
    if (!googleSignInSupported()) return;
    let cancelled = false;

    apiFetch({ path: '/api/auth/config' })
      .then(async (result) => {
        const clientId = (result.data as { google_client_id?: string } | null)
          ?.google_client_id;
        if (!result.ok || !clientId || cancelled) return;
        await loadGisScript();
        if (cancelled || !ref.current) return;
        const google = (window as any).google;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp: { credential: string }) =>
            onCredentialRef.current(resp.credential),
        });
        google.accounts.id.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          width: 300,
          text,
        });
        setReady(true);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <div className={ready ? 'w-full space-y-3' : 'hidden'}>
      <div className="flex justify-center" ref={ref} />
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-ds-border-neutral-default-default" />
        <span className="text-label-sm uppercase tracking-wider text-ds-text-neutral-muted-default">
          or
        </span>
        <span className="h-px flex-1 bg-ds-border-neutral-default-default" />
      </div>
    </div>
  );
}
