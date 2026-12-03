import { type RouteChild } from '../../lib/routes/loadRoutes';
/** Children for one app/ route segment, discovered from its subfolders. `null`
 *  until the (near-instant, local-disk) scan resolves. */
export declare function useAppRoutes(...segments: string[]): RouteChild[] | null;
