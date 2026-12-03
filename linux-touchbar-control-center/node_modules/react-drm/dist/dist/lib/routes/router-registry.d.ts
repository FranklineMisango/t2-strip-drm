import type { LayerHostHandle } from '../../layers';
import type { LayerAnimation, SwitchOptions } from 'react-drm';
export declare function registerRouter(path: string, router: LayerHostHandle | null): void;
/** The live handle for one path, or undefined if that branch isn't mounted. */
export declare function routerAt(path: string): LayerHostHandle | undefined;
/**
 * Navigate anywhere in the route tree by full path, e.g. go('splitted/browser')
 * or go('dock') for a root-level sibling. Switches each level's own host in
 * turn; any level that isn't registered yet — including the very first one —
 * is waited for and retried once it is. This matters even for prefix '' (root):
 * a page rendered as one of root's own children (e.g. a redirect-on-mount
 * page.tsx) has its effects fire *before* its ancestor RouteBranch's own
 * registration effect (React fires effects bottom-up), so root's router can
 * still be unregistered at the moment such a page calls go() on its very
 * first render.
 */
export declare function go(path: string, opts?: LayerAnimation | SwitchOptions): void;
