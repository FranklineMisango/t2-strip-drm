"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useAppLayout = useAppLayout;
const react_1 = require("react");
const loadRoutes_1 = require("../../lib/routes/loadRoutes");
/** A segment's own layout.tsx. `undefined` while loading, `null` if the
 *  segment is a leaf with no layout.tsx of its own. */
function useAppLayout(...segments) {
    const [layout, setLayout] = (0, react_1.useState)(undefined);
    const key = segments.join('/');
    (0, react_1.useEffect)(() => {
        let cancelled = false;
        setLayout(undefined);
        (0, loadRoutes_1.loadLayout)(...segments).then(l => { if (!cancelled)
            setLayout(l); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return layout;
}
