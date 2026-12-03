"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CHILD_NAME = void 0;
exports.loadRouteChildren = loadRouteChildren;
exports.loadLayout = loadLayout;
const node_fs_1 = require("node:fs");
const node_path_1 = __importDefault(require("node:path"));
const APP_ROOT = node_path_1.default.resolve(__dirname, '..', '..', 'app');
const PAGE_RE = /^page\.(tsx|ts|jsx|js)$/;
const LAYOUT_RE = /^layout\.(tsx|ts|jsx|js)$/;
/** Name given to a branch's own sibling page.tsx when it has one — Next.js
 *  addresses that page by "no further path segment"; this engine needs an
 *  actual name since navigation here is always go(name), never a URL. */
exports.DEFAULT_CHILD_NAME = 'index';
// Load page/layout route modules through CommonJS `require()` rather than
// dynamic `import()`. This is what keeps dev hot-reload (lib/dev hot-reload
// walks `require.cache`) able to evict a changed route module: a real dynamic
// `import()` registers cache entries invisible to the `require.cache`
// invalidation walk, so edited route files would never re-evaluate. (Under the
// CJS build tsc's transpiling of `await import(x)` → `require(x)` happened to
// save it, but dev and dist should behave the same.) Plain absolute paths work
// for both require() natively and Node's dynamic import() under tsx.
async function loadPage(dir, file, label) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require(node_path_1.default.join(dir, file));
    if (typeof mod.default !== 'function')
        throw new Error(`${label} has no default export`);
    return { component: mod.default, config: mod.layerConfig ?? {} };
}
async function loadRouteChildren(...segments) {
    const dir = node_path_1.default.join(APP_ROOT, ...segments);
    const dirEntries = (0, node_fs_1.readdirSync)(dir, { withFileTypes: true });
    const routeDirs = dirEntries.filter(e => e.isDirectory());
    const ownFiles = dirEntries.filter(e => e.isFile()).map(e => e.name);
    const children = [];
    // This folder's own sibling page.tsx (if any) is its default child — same
    // page RouteBranch's loadLayout call for this same segment will find a
    // layout.tsx alongside.
    const ownPageFile = ownFiles.find(f => PAGE_RE.test(f));
    if (ownPageFile) {
        const { component, config } = await loadPage(dir, ownPageFile, `app/${[...segments, ownPageFile].join('/')}`);
        children.push({ name: exports.DEFAULT_CHILD_NAME, isBranch: false, component, config });
    }
    const scanned = await Promise.all(routeDirs.map(async (entry) => {
        const routeDir = node_path_1.default.join(dir, entry.name);
        const files = (0, node_fs_1.readdirSync)(routeDir);
        const layoutFile = files.find(f => LAYOUT_RE.test(f));
        const pageFile = files.find(f => PAGE_RE.test(f));
        if (!pageFile && !layoutFile)
            return null; // not a route folder (e.g. shared assets)
        if (layoutFile) {
            // Branch (may also have its own sibling page.tsx — that's handled by
            // this same function when called for *this* child's own segment, not
            // here). Its layerConfig here sets how *it* transitions within this
            // parent — separate from that sibling page.tsx's own layerConfig,
            // which is about how *it* transitions within the branch's own host.
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const mod = require(node_path_1.default.join(routeDir, layoutFile));
            return { name: entry.name, isBranch: true, component: null, config: mod.layerConfig ?? {} };
        }
        const { component, config } = await loadPage(routeDir, pageFile, `app/${[...segments, entry.name, pageFile].join('/')}`);
        return { name: entry.name, isBranch: false, component, config };
    }));
    children.push(...scanned.filter((c) => c !== null));
    return children;
}
/** The segment's own layout.tsx (not its children's) — null if it's a leaf. */
async function loadLayout(...segments) {
    const dir = node_path_1.default.join(APP_ROOT, ...segments);
    const layoutFile = (0, node_fs_1.readdirSync)(dir).find(f => LAYOUT_RE.test(f));
    if (!layoutFile)
        return null;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require(node_path_1.default.join(dir, layoutFile));
    if (typeof mod.default !== 'function') {
        throw new Error(`app/${[...segments, layoutFile].join('/')} has no default export`);
    }
    return { component: mod.default };
}
