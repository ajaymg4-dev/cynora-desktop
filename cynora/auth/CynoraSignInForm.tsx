// The Cynora sign-in / sign-up form (plan §F2.2).
//
// Both login routes render this, so there is one implementation of the thing
// that must not be got wrong twice. It talks only to `useCynoraAuth`, which
// talks only to the main process — no credential is held in this tree.

import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';

import { useCynoraAuth } from './CynoraAuthProvider';
import { getServerUrl, setServerUrl } from './cynoraClient';
import GoogleSignInButton, { googleSignInSupported } from './GoogleSignInButton';

type Mode = 'signin' | 'signup';

const inputClass =
  'w-full rounded-lg border border-ds-border-neutral-default-default bg-ds-bg-neutral-default-default px-3 py-2 text-label-md text-ds-text-neutral-default-default outline-none focus:border-ds-border-information-default-default';

export default function CynoraSignInForm({
  mode,
  onSuccess,
  onSwitchMode,
}: {
  mode: Mode;
  onSuccess: (identity: { email: string; full_name: string }) => void;
  onSwitchMode?: () => void;
}) {
  const { signIn, revokedReason } = useCynoraAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [accountType, setAccountType] = useState<'company' | 'individual'>('company');
  const [server, setServer] = useState('');
  const [showServer, setShowServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getServerUrl()
      .then((url) => {
        setServer(url);
        // First run has no server; the field opens by itself rather than
        // failing later with an unexplained "unreachable".
        if (!url) setShowServer(true);
      })
      .catch(() => setShowServer(true));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!server.trim()) {
      setError('Enter the address of your Cynora server.');
      setShowServer(true);
      return;
    }

    setBusy(true);
    try {
      await setServerUrl(server);
      const payload =
        mode === 'signup'
          ? {
              email,
              password,
              full_name: fullName,
              account_type: accountType,
              ...(accountType === 'company' ? { organization_name: organizationName } : {}),
            }
          : { email, password };

      const result = await signIn(mode === 'signup' ? 'register' : 'password', payload);
      if (!result.ok) {
        setError(result.error || 'Sign-in failed.');
        return;
      }
      onSuccess({ email, full_name: fullName || email });
    } finally {
      setBusy(false);
    }
  };

  const onGoogleCredential = async (credential: string) => {
    setError('');
    setBusy(true);
    try {
      await setServerUrl(server);
      const result = await signIn('google', {
        credential,
        account_type: accountType,
        ...(accountType === 'company' && organizationName
          ? { organization_name: organizationName }
          : {}),
      });
      if (!result.ok) {
        setError(result.error || 'Google sign-in failed.');
        return;
      }
      onSuccess({ email, full_name: fullName || email });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="flex w-full flex-col gap-3" onSubmit={submit}>
      {revokedReason && (
        <p className="rounded-lg bg-ds-bg-status-error-subtle-default px-3 py-2 text-label-sm text-ds-text-status-error-strong-default">
          {revokedReason}
        </p>
      )}

      {googleSignInSupported() && (
        <GoogleSignInButton
          onCredential={onGoogleCredential}
          text={mode === 'signup' ? 'signup_with' : 'signin_with'}
        />
      )}

      {mode === 'signup' && (
        <>
          <input
            className={inputClass}
            placeholder="Full name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <div className="flex gap-2">
            {(['company', 'individual'] as const).map((type) => (
              <Button
                key={type}
                type="button"
                size="sm"
                variant={accountType === type ? 'primary' : 'ghost'}
                className="flex-1 rounded-full capitalize"
                onClick={() => setAccountType(type)}
              >
                {type}
              </Button>
            ))}
          </div>
          {accountType === 'company' && (
            <input
              className={inputClass}
              placeholder="Organisation name"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              required
            />
          )}
        </>
      )}

      <input
        className={inputClass}
        type="email"
        placeholder="Work email"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        className={inputClass}
        type="password"
        placeholder="Password"
        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={mode === 'signup' ? 8 : undefined}
      />

      {showServer ? (
        <input
          className={inputClass}
          placeholder="Cynora server address (https://cynora.your-org.uk)"
          value={server}
          onChange={(e) => setServer(e.target.value)}
        />
      ) : (
        <button
          type="button"
          className="self-start text-label-sm text-ds-text-neutral-muted-default underline"
          onClick={() => setShowServer(true)}
        >
          Connected to {server || 'no server'} — change
        </button>
      )}

      {error && (
        <p className="text-label-sm text-ds-text-status-error-strong-default">{error}</p>
      )}

      <Button
        type="submit"
        size="lg"
        variant="primary"
        className="w-full rounded-full"
        disabled={busy}
      >
        <span className="flex-1">
          {busy ? 'Signing in…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </span>
      </Button>

      {onSwitchMode && (
        <button
          type="button"
          className="text-label-sm text-ds-text-neutral-muted-default underline"
          onClick={onSwitchMode}
        >
          {mode === 'signup' ? 'I already have an account' : 'Create a Cynora account'}
        </button>
      )}
    </form>
  );
}
