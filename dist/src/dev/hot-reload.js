"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderHot = renderHot;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const react_1 = __importDefault(require("react"));
const renderer_1 = require("../renderer/renderer");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('hot-reload');
function findWatchRoot(startDir) {
    let dir = startDir;
    while (true) {
        if (fs_1.default.existsSync(path_1.default.join(dir, 'package.json')))
            return dir;
        const parent = path_1.default.dirname(dir);
        if (parent === dir)
            break; // reached filesystem root
        dir = parent;
    }
    return startDir;
}
const PROJECT = (id) => !id.includes('node_modules') && !id.endsWith('.node');
function invalidate(changed) {
    const cache = require.cache;
    // Invert the dependency graph: for each module id, the set that imports it.
    const importers = new Map();
    let edges = 0;
    for (const id of Object.keys(cache)) {
        for (const child of cache[id]?.children ?? []) {
            edges++;
            let set = importers.get(child.id);
            if (!set)
                importers.set(child.id, (set = new Set()));
            set.add(id);
        }
    }
    if (edges === 0) {
        // No graph to walk — can't know dependents, so clear everything project-local.
        for (const id of Object.keys(cache))
            if (PROJECT(id))
                delete cache[id];
        return;
    }
    const evict = new Set();
    const queue = changed.filter(id => cache[id]);
    while (queue.length) {
        const id = queue.pop();
        if (evict.has(id) || !PROJECT(id))
            continue;
        evict.add(id);
        for (const dep of importers.get(id) ?? [])
            queue.push(dep);
    }
    for (const id of evict)
        delete cache[id];
}
const IGNORED_DIR = /(^|[/\\])(node_modules|\.git|dist|build)([/\\]|$)/;
function watchDir(dir, onChange) {
    let debounce = null;
    const pending = new Set();
    log.info(`watching ${dir}`);
    const watcher = fs_1.default.watch(dir, { recursive: true }, (_event, filename) => {
        if (!filename)
            return;
        const rel = filename.toString();
        if (IGNORED_DIR.test(rel) || !/\.(js|ts|tsx)$/.test(rel))
            return;
        pending.add(path_1.default.resolve(dir, rel));
        if (debounce)
            clearTimeout(debounce);
        debounce = setTimeout(() => {
            debounce = null;
            const changed = [...pending];
            pending.clear();
            onChange(changed);
        }, 150);
    });
    watcher.on('error', () => { });
    return () => watcher.close();
}
function renderHot(appModulePath, display, options) {
    // A monotonically increasing key on the root forces React to *remount* the
    // whole tree on each reload instead of reconciling in place. Reconciliation
    // would preserve component state, so any hook that caches derived tree data
    // (e.g. useAppRoutes/useAppLayout for the file-based router) would keep
    // returning stale module references and edits to route pages/layouts would
    // never show up. Bumping the key resets that state so the fresh `require()`
    // results actually get re-discovered and rendered. Dev-only behavior.
    let reloadSeq = 0;
    function load() {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require(appModulePath);
        const App = (mod.App ?? mod.default);
        if (typeof App !== 'function') {
            throw new Error(`[renderHot] ${appModulePath} must export App or a default component`);
        }
        return react_1.default.createElement(App, { key: reloadSeq, width: display.width, height: display.height, ...options?.appProps });
    }
    const initialEl = load();
    reloadSeq++;
    const result = (0, renderer_1.render)(initialEl, display, options);
    let lastGood = initialEl;
    const uncaughtHandler = (err) => {
        log.error('uncaught exception (process survived):', err);
        try {
            result.update(lastGood);
        }
        catch { /* best-effort restore */ }
    };
    process.on('uncaughtException', uncaughtHandler);
    process.on('unhandledRejection', uncaughtHandler);
    const watch = options?.watch ?? process.env.NODE_ENV !== 'production';
    if (!watch)
        return result;
    const dir = findWatchRoot(path_1.default.dirname(appModulePath));
    watchDir(dir, (changed) => {
        invalidate(changed);
        let el;
        try {
            el = load();
        }
        catch (err) {
            log.error('load failed:', err);
            return; // keep showing last good render
        }
        try {
            result.update(el);
            reloadSeq++;
            lastGood = el;
            process.stdout.write('\r[hot-reload] reloaded\n');
        }
        catch (err) {
            log.error('update failed:', err);
            try {
                result.update(lastGood);
            }
            catch { /* best-effort restore */ }
        }
    });
    return result;
}
