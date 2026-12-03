import type { SystemLockState } from '../../lib/lock/types';
export type { SystemLockState };
export interface SystemLockApi {
    /** true = locked, false = unlocked, null = no active graphical session. */
    isLocked: boolean | null;
    /** The active graphical logind session id, or null. */
    sessionId: string | null;
    /** Subscribe to the lock transition; returns an unsubscribe function. */
    onLock(cb: () => void): () => void;
    /** Subscribe to the unlock transition; returns an unsubscribe function. */
    onUnlock(cb: () => void): () => void;
    /** Subscribe to any state change; returns an unsubscribe function. */
    onChange(cb: (state: SystemLockState) => void): () => void;
}
/**
 * Lock state of the current active graphical Linux session, read from
 * systemd-logind's LockedHint over D-Bus. All consumers share one logind
 * connection (see lib/lock/).
 */
export declare function useSystemLock(): SystemLockApi;
