"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useAppRoutes = useAppRoutes;
const react_1 = require("react");
const loadRoutes_1 = require("../../lib/routes/loadRoutes");
/** Children for one app/ route segment, discovered from its subfolders. `null`
 *  until the (near-instant, local-disk) scan resolves. */
function useAppRoutes(...segments) {
    const [children, setChildren] = (0, react_1.useState)(null);
    const key = segments.join('/');
    (0, react_1.useEffect)(() => {
        let cancelled = false;
        (0, loadRoutes_1.loadRouteChildren)(...segments).then(c => { if (!cancelled)
            setChildren(c); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return children;
}
