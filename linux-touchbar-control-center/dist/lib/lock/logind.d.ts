import dbus from 'dbus-next';
/** Raw snapshot of the org.freedesktop.login1.Session properties we care about. */
export interface LogindSessionProps {
    id: string;
    active: boolean;
    remote: boolean;
    klass: string;
    type: string;
    lockedHint: boolean;
}
/** The subset of a session's properties delivered by a PropertiesChanged signal. */
export interface LogindSessionChanges {
    active?: boolean;
    lockedHint?: boolean;
}
/** A handle onto one logind session object (id, path, properties, signals). */
export interface LogindSessionHandle {
    readonly id: string;
    readonly path: string;
    /** Full fresh property snapshot from the bus. */
    read(): Promise<LogindSessionProps>;
    /** Fires { active, lockedHint } deltas; returns an unsubscribe function. */
    onPropertiesChanged(cb: (changes: LogindSessionChanges) => void): () => void;
    close(): void;
}
export interface LogindAdapter {
    /** All currently known sessions. */
    listSessions(): Promise<LogindSessionHandle[]>;
    /** Fires when a new session appears; returns an unsubscribe function. */
    onSessionAdded(cb: (handle: LogindSessionHandle) => void): () => void;
    /** Fires when a session disappears; returns an unsubscribe function. */
    onSessionRemoved(cb: (id: string) => void): () => void;
    close(): void;
}
export declare function createLogindAdapter(bus?: dbus.MessageBus): LogindAdapter;
