"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.RouteBranch = RouteBranch;
const react_1 = __importStar(require("react"));
const layers_1 = require("../../layers");
const useAppRoutes_1 = require("../../lib/hooks/useAppRoutes");
const useAppLayout_1 = require("../../lib/hooks/useAppLayout");
const router_registry_1 = require("../../lib/routes/router-registry");
/**
 * Renders one app/ route segment: its own layout.tsx (if any) wrapping a
 * LayerHost switching between its children, where each branch child (a
 * folder with its own layout.tsx) recurses into another RouteBranch instead
 * of being rendered as a plain leaf component. Keyboard access comes from
 * KeyboardContext (provided once at the true root in App.tsx) rather than a
 * prop threaded through every level — LayerHost already falls back to it.
 * This branch's own nested host is registered into router-registry.ts under
 * its path, so anything anywhere can drive it via go(path) — a layout.tsx
 * never needs its own ref/prop/context plumbing to reach it.
 */
function RouteBranch({ segments, width, height }) {
    const rawChildren = (0, useAppRoutes_1.useAppRoutes)(...segments);
    const layout = (0, useAppLayout_1.useAppLayout)(...segments);
    const path = segments.join('/');
    // Captured from the LayerHost `renderHost` builds below — it only exists as
    // a descendant of the Layout we're about to render (below), so a ref is the
    // only way to reach it in the first place; registerRouter below is what
    // makes it reachable from anywhere else.
    const [router, setRouter] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        (0, router_registry_1.registerRouter)(path, router);
        return () => (0, router_registry_1.registerRouter)(path, null);
    }, [path, router]);
    // Memoized so its identity only changes when the actual route list changes
    // — LayerHost's own ctx memo (layers/index.tsx) is keyed on this reference,
    // and a fresh array every render here would defeat that, re-triggering the
    // ref callback below on every render and looping.
    const layers = (0, react_1.useMemo)(() => (rawChildren ?? []).map((c) => c.isBranch
        ? {
            name: c.name,
            component: ({ width: w, height: h }) => (react_1.default.createElement(RouteBranch, { segments: [...segments, c.name], width: w, height: h })),
            ...c.config,
        }
        : { name: c.name, component: c.component, ...c.config }), 
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawChildren]);
    if (rawChildren === null || layout === undefined)
        return null; // still loading
    const renderHost = (w, h) => (react_1.default.createElement(layers_1.LayerHost, { ref: inst => { if (inst && inst !== router)
            setRouter(inst); }, layers: layers, width: w, height: h }));
    if (!layout)
        return renderHost(width, height);
    const Layout = layout.component;
    return react_1.default.createElement(Layout, { width: width, height: height, path: path, current: router?.current ?? '' }, renderHost);
}
