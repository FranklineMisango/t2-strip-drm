/**
 * Drives lock → layer navigation from the system lock state.
 *
 * Lives in a hook but is meant to be called from a component that stays
 * mounted while children switch (the root layout): the layout survives
 * navigation, so this real subscription outlives any single layer — a page or
 * layer-scoped hook would unmount the moment it navigates away and miss lock
 * events. go() waits for the registration of any level's host, so calling it
 * on the very first render is safe.
 */
export declare function useSystemLockNavigation(): {
    isLocked: boolean | null;
};
