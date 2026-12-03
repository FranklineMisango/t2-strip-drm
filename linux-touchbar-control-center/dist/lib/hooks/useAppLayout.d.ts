import { type LoadedLayout } from '../../lib/routes/loadRoutes';
/** A segment's own layout.tsx. `undefined` while loading, `null` if the
 *  segment is a leaf with no layout.tsx of its own. */
export declare function useAppLayout(...segments: string[]): LoadedLayout | null | undefined;
