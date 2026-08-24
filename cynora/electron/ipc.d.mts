// Types for the Cynora main-process seam, so eigent's TypeScript main process
// can import it without `any` leaking across the boundary.

export declare function registerCynoraIpc(options?: {
  sendToRenderer?: (channel: string, payload: unknown) => void;
  defaultServerUrl?: string;
  getWindow?: () => unknown;
}): Promise<void>;

export declare function handleCynoraDeepLink(
  rawUrl: string,
  sendToRenderer?: (channel: string, payload: unknown) => void
): Promise<{ status: number; ok: boolean; body: unknown } | null>;

export declare function shutdownCynora(): void;

/** Environment for the bundled Python runtime (CYNORA_TOKEN, CYNORA_BRAIN_URL). */
export declare function cynoraBackendEnv(): Record<string, string>;
