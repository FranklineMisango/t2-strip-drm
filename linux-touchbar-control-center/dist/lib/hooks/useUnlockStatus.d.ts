/** Derivable unlock state shared by the root-layout TouchIdGate and the lock
 *  page — the same status machine backed by a single store, so both always
 *  agree (and either can write it, e.g. debug buttons on the lock page). */
export type UnlockStatus = {
    isActive: boolean;
    status: 'fail' | 'success' | 'loading' | undefined;
    tries: number;
    message: undefined | string;
};
export interface UnlockStatusApi extends UnlockStatus {
    /** Directly set any bit of the shared status (debug/override use). */
    setStatus(patch: Partial<UnlockStatus>): void;
}
/** The one state machine for Touch ID — turns the raw D-Bus prompt state into
 *  the shared UI status/tries/message set. Consumed by TouchIdGate and the
 *  lock page so their feedback always matches. */
export declare function useUnlockStatus(): UnlockStatusApi;
