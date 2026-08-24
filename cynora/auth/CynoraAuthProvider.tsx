// Cynora account session for the renderer (plan §F2.2).
//
// Replaces the F1 `PlaceholderAuthProvider` behind the same boundary the
// placeholder was created to hold open: the login routes never moved, only the
// value behind this context changed.
//
// The session lives in the main process. This context is a *view* of it — it
// holds an identity and never a brain credential — so signing out is a real
// keychain deletion rather than a state reset a reload could undo.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  type CynoraIdentity,
  type SignInMode,
  isDesk,
  onSessionRevoked,
  restoreSession,
  signIn as clientSignIn,
  signOut as clientSignOut,
} from './cynoraClient';

type CynoraAuthContextValue = {
  /** Null while the launch-time keychain restore is still running. */
  identity: CynoraIdentity | null;
  loading: boolean;
  signedIn: boolean;
  /** True when the session token is bound to this device (§F2b.1). */
  deviceBound: boolean;
  deviceId: string | null;
  /** Set when the brain revoked this desk; the UI should say why. */
  revokedReason: string | null;
  signIn: (
    mode: SignInMode,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  isDesk: boolean;
};

const CynoraAuthContext = createContext<CynoraAuthContextValue>({
  identity: null,
  loading: true,
  signedIn: false,
  deviceBound: false,
  deviceId: null,
  revokedReason: null,
  signIn: async () => ({ ok: false, error: 'Auth provider is not mounted.' }),
  signOut: async () => {},
  isDesk: false,
});

export function CynoraAuthProvider({ children }: { children: React.ReactNode }) {
  const [identity, setIdentity] = useState<CynoraIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [deviceBound, setDeviceBound] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [revokedReason, setRevokedReason] = useState<string | null>(null);

  // Launch: ask the main process whether the keychain still holds a session
  // the brain accepts. A stored token that the brain rejects is not a session.
  useEffect(() => {
    let cancelled = false;
    restoreSession()
      .then((result) => {
        if (cancelled) return;
        if (result.signedIn && result.identity) {
          setIdentity(result.identity);
          setDeviceId(result.deviceId ?? null);
          setDeviceBound(!!result.deviceId);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Revocation is pushed by the heartbeat, not discovered on the next click.
  useEffect(
    () =>
      onSessionRevoked((payload) => {
        setIdentity(null);
        setDeviceBound(false);
        setRevokedReason(payload?.reason || 'This device has been revoked.');
      }),
    []
  );

  const signIn = useCallback(
    async (mode: SignInMode, payload: Record<string, unknown>) => {
      setRevokedReason(null);
      const result = await clientSignIn(mode, payload);
      if (!result.ok || !result.identity) {
        return { ok: false, error: result.error || 'Sign-in failed.' };
      }
      setIdentity(result.identity);
      setDeviceId(result.deviceId ?? null);
      setDeviceBound(!!result.deviceBound);
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    await clientSignOut();
    setIdentity(null);
    setDeviceBound(false);
    setDeviceId(null);
  }, []);

  const value = useMemo<CynoraAuthContextValue>(
    () => ({
      identity,
      loading,
      signedIn: !!identity,
      deviceBound,
      deviceId,
      revokedReason,
      signIn,
      signOut,
      isDesk: isDesk(),
    }),
    [identity, loading, deviceBound, deviceId, revokedReason, signIn, signOut]
  );

  return (
    <CynoraAuthContext.Provider value={value}>{children}</CynoraAuthContext.Provider>
  );
}

export function useCynoraAuth() {
  return useContext(CynoraAuthContext);
}
