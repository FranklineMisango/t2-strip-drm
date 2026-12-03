import type { LogindAdapter, LogindSessionProps } from './logind';
import type { LockEventKind, SystemLockState } from './types';
/** True when logind considers this an active, local, user graphical session. */
export declare function isActiveGraphical(s: LogindSessionProps): boolean;
export type LockWatcherListener = (state: SystemLockState, kind: LockEventKind) => void;
/**
 * Event-driven lock-state tracker whose single source of truth is
 * systemd-logind's LockedHint property.
 *
 * It picks the active graphical session (Active=yes, Remote=no, Class=user,
 * Type in wayland/x11/mir), reads its LockedHint for the initial state, and
 * subscribes to that session's PropertiesChanged. A LockedHint delta becomes
 * a lock/unlock event; an Active=false delta (or a SessionNew/SessionRemoved
 * on the manager) re-elects the active session — unsubscribing the previous
 * session and subscribing to the new one, then re-reading its LockedHint.
 * When there is no active graphical session the state is `null`, never false.
 *
 * Purely event-driven; nothing polls loginctl or spawns shell commands.
 */
export declare class SystemLockWatcher {
    private readonly adapter;
    private readonly emit;
    private readonly handles;
    private state;
    private currentId;
    private unsubscribeCurrent;
    private stopAdded;
    private stopRemoved;
    private started;
    constructor(adapter: LogindAdapter, emit: LockWatcherListener);
    getState(): SystemLockState;
    start(): Promise<void>;
    dispose(): Promise<void>;
    /** Re-elect the active graphical session and (re)subscribe to it. */
    private reselect;
    private readActiveSession;
    private subscribe;
    private onActiveSessionChanged;
    private publish;
}
