export declare const LOCK_LAYER = "lock";
export declare const HOME_LAYER = "splitted";
/**
 * Full route of the deepest registered branch rooted at the app root, e.g.
 * 'splitted/browser' — the exact place to restore after an unlock. Each
 * branch's LayerHost is registered under its own path (RouteBranch), so
 * walking `router.current` down the tree yields the current layer at every
 * level, not just the root one.
 */
export declare function currentRoute(): string;
export type LockNavigation = {
    kind: 'lock';
    goto: string;
    remember: string | null;
} | {
    kind: 'unlock';
    goto: string;
};
/**
 * Pure lock→layer mapping, tested independently of React. On lock, remember
 * the current layer (unless it already is the lock layer) before redirecting.
 * On unlock, restore the remembered layer, falling back to the home layer.
 */
export declare function resolveLockNavigation(isLocked: boolean, previous: string | null, current: string): LockNavigation;
