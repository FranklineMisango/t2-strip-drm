"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TouchRegistryContext = exports.TouchRegistry = void 0;
const react_1 = require("react");
const logger_1 = require("../logger");
const touchLog = (0, logger_1.createLogger)('touch');
const touchDebug = process.env.REACT_DRM_LOG_LEVEL === 'debug';
class TouchRegistry {
    getRoot;
    regions = new Map();
    swipeRegions = new Map();
    activeRegion = null;
    touchOrigin = null;
    shiftX = 0;
    shiftY = 0;
    locked = false;
    constructor(getRoot = () => null) {
        this.getRoot = getRoot;
    }
    // Scroll gesture tracking
    activeScrollKey = null;
    scrollStartX = 0;
    prevScrollX = 0;
    prevScrollTime = 0;
    lastScrollX = 0;
    lastScrollTime = 0;
    /** Keep in sync with the pixel-shift orbit so hit-tests use layout coordinates. */
    setShift(dx, dy) { this.shiftX = dx; this.shiftY = dy; }
    /** Block new gesture starts (e.g. during layer transitions). */
    setLocked(v) { this.locked = v; }
    // ── Tap regions (backward compat) ──────────────────────────────────────────
    register(id, region) {
        this.regions.set(id, {
            x: region.x, y: region.y, width: region.width, height: region.height,
            onClick: region.handler,
        });
    }
    unregister(id) { this.regions.delete(id); }
    // ── Gesture regions ────────────────────────────────────────────────────────
    registerGesture(id, region) {
        this.regions.set(id, region);
    }
    unregisterGesture(id) { this.regions.delete(id); }
    // ── Swipe regions ──────────────────────────────────────────────────────────
    registerSwipe(id, region) {
        this.swipeRegions.set(id, region);
    }
    unregisterSwipe(id) { this.swipeRegions.delete(id); }
    // ── Touch lifecycle ────────────────────────────────────────────────────────
    touchStart(x, y) {
        if (this.locked)
            return;
        // Undo pixel shift so hit-test coordinates match unshifted layout positions.
        const lx = x - this.shiftX;
        const ly = y - this.shiftY;
        this.touchOrigin = { x: lx, y: ly };
        this.activeRegion = null;
        this.activeScrollKey = null;
        // Hit-test from the display top down in TRUE paint (z) order, mirroring the
        // serializer: at each box, children paint as [negative-z absolutes (z asc)],
        // then flow (tree order), then non-negative-z absolutes (z asc) — so the
        // topmost element is the last one painted. The scene tree, not registration
        // order, decides: a layer mounting later (e.g. a media list toggled on top
        // of the control cluster) still sits *under* an earlier-mounting absolutely
        // positioned panel that is painted above it, so the panel must win.
        const root = this.getRoot();
        const byNode = new Map();
        const noNode = [];
        for (const r of this.regions.values()) {
            if (r.node)
                byNode.set(r.node, r);
            else
                noNode.push(r);
        }
        const paths = touchDebug ? debugPaths(root) : undefined;
        if (touchDebug) {
            touchLog.debug(`tap (${lx.toFixed(1)}, ${ly.toFixed(1)}) shift=(${this.shiftX}, ${this.shiftY}) ` +
                `regions=${this.regions.size} swipe=${this.swipeRegions.size}` +
                (root ? ` root children=${root.children.length}` : ' no-root'));
            for (const [i, r] of [...this.regions.values()].entries()) {
                const b = safeBounds(r);
                const p = r.node && paths ? paths.get(r.node) : '(fixed)';
                touchLog.debug(`  #${i} ${p} '${r.node && p ? nodeLabel(r.node, p) : ''}' ` +
                    `bounds=${b ? `(${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.width.toFixed(1)}x${b.height.toFixed(1)})` : '?'} ` +
                    `hit=${b ? hits(r, lx, ly) : '-'}`);
            }
        }
        let region;
        if (root) {
            const found = hitTestScene(root, byNode, lx, ly, (n, r, hit) => {
                if (touchDebug && paths) {
                    const b = r ? safeBounds(r) : undefined;
                    touchLog.debug(`    visit ${nodeLabel(n, paths.get(n) ?? '?')} ` +
                        `region=${r ? 'yes' : 'no'} ` +
                        `bounds=${b ? `(${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.width.toFixed(1)}x${b.height.toFixed(1)})` : '?'} ` +
                        `hit=${hit}`);
                }
            });
            region = found;
            if (!region)
                region = firstHitting(noNode, lx, ly);
        }
        else {
            // No scene tree available (standalone use) — fall back to order heuristics.
            region = firstHitting([...this.regions.values()], lx, ly);
        }
        if (touchDebug) {
            touchLog.debug(`  => ${region ? `${winnerLabel(region, paths)} wins` : 'NO REGION'}`);
        }
        if (region) {
            this.activeRegion = region;
            region.onTouchStart?.(lx, ly);
        }
        // Find scroll region (regions with onScrollMove get live tracking instead of discrete swipes)
        for (const [key, r] of this.swipeRegions.entries()) {
            if (!r.onScrollMove)
                continue;
            if (lx >= r.x && lx < r.x + r.width) {
                this.activeScrollKey = key;
                this.scrollStartX = lx;
                this.prevScrollX = lx;
                this.prevScrollTime = Date.now();
                this.lastScrollX = lx;
                this.lastScrollTime = Date.now();
                r.onScrollStart?.();
                break;
            }
        }
    }
    touchMove(x, y) {
        const lx = x - this.shiftX;
        const ly = y - this.shiftY;
        if (touchDebug) {
            touchLog.debug(`move (${lx.toFixed(1)}, ${ly.toFixed(1)}) active=${this.activeRegion ? winnerLabel(this.activeRegion, debugPaths(this.getRoot())) : 'none'}` +
                (this.activeScrollKey !== null ? ' scrolling' : ''));
        }
        // Cancel pending taps once the finger travels — a drag (scroll/swipe) must not
        // click the button it started on. Regions with their own onTouchMove are
        // drag-intent (sliders) and keep tracking.
        if (this.activeRegion?.onClick && !this.activeRegion.onTouchMove && this.touchOrigin) {
            const moved = Math.hypot(lx - this.touchOrigin.x, ly - this.touchOrigin.y);
            if (moved > 12) {
                const r = this.activeRegion;
                this.activeRegion = null;
                if (touchDebug)
                    touchLog.debug(`  drag>12px -> cancel tap on ${winnerLabel(r, debugPaths(this.getRoot()))}`);
                if (r.onTouchCancel)
                    r.onTouchCancel();
                else
                    r.onTouchEnd?.(lx, ly); // legacy regions reset pressed state here
            }
        }
        this.activeRegion?.onTouchMove?.(lx, ly);
        if (this.activeScrollKey !== null) {
            const r = this.swipeRegions.get(this.activeScrollKey);
            if (r?.onScrollMove) {
                this.prevScrollX = this.lastScrollX;
                this.prevScrollTime = this.lastScrollTime;
                this.lastScrollX = lx;
                this.lastScrollTime = Date.now();
                r.onScrollMove(lx - this.scrollStartX);
            }
        }
    }
    touchEnd(x, y) {
        const lx = x - this.shiftX;
        const ly = y - this.shiftY;
        const region = this.activeRegion;
        if (touchDebug) {
            touchLog.debug(`end (${lx.toFixed(1)}, ${ly.toFixed(1)})` +
                (region ? ` active=${winnerLabel(region, debugPaths(this.getRoot()))}` : ' active=none'));
        }
        region?.onTouchEnd?.(lx, ly);
        this.activeRegion = null;
        // Fire tap only if the finger lifted within the button's bounds — prevents
        // accidental triggers when sliding across the bar.
        if (region) {
            const b = region.getBounds?.() ?? region;
            const slop = region.hitSlop ?? 8;
            const inside = lx >= b.x - slop && lx < b.x + b.width + slop;
            if (touchDebug)
                touchLog.debug(`  tap in-bounds=${inside} b=(${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.width.toFixed(1)}x${b.height.toFixed(1)}) slop=${slop}`);
            if (inside) {
                region.onClick?.();
            }
        }
        // Dispatch scroll end with momentum velocity
        if (this.activeScrollKey !== null) {
            const r = this.swipeRegions.get(this.activeScrollKey);
            if (r?.onScrollEnd) {
                const dt = this.lastScrollTime - this.prevScrollTime;
                // px/frame at ~60fps; ignore velocity if last two samples are too close in time
                const velocityX = dt > 5 ? (this.lastScrollX - this.prevScrollX) / dt * 16 : 0;
                r.onScrollEnd(velocityX);
            }
            this.activeScrollKey = null;
        }
        if (!this.touchOrigin)
            return;
        const { x: sx } = this.touchOrigin; // already corrected
        this.touchOrigin = null;
        const dx = lx - sx; // both corrected — delta is accurate
        const regions = [...this.swipeRegions.values()];
        for (const r of regions) {
            const b = r;
            if (sx < b.x || sx >= b.x + b.width)
                continue;
            const threshold = b.threshold ?? 80;
            if (Math.abs(dx) < threshold)
                continue;
            if (dx < 0)
                b.onSwipeLeft?.(Math.abs(dx));
            else
                b.onSwipeRight?.(dx);
        }
    }
    /** Legacy one-shot hit-test — fires tap/onClick only, no gesture tracking. */
    hitTest(x, y) {
        this.touchStart(x, y);
    }
}
exports.TouchRegistry = TouchRegistry;
function hits(region, lx, ly) {
    const b = region.getBounds?.() ?? region;
    const slop = region.hitSlop ?? 8;
    return lx >= b.x - slop && lx < b.x + b.width + slop &&
        ly >= b.y - slop && ly < b.y + b.height + slop;
}
/** Bounds at touch time, tolerating nodes whose layout hasn't been computed yet. */
function safeBounds(region) {
    try {
        return region.getBounds?.() ?? { x: region.x, y: region.y, width: region.width, height: region.height };
    }
    catch {
        return undefined;
    }
}
/** "root[1].children[0]" style paths for every box node — used to name regions in logs. */
function debugPaths(root) {
    const map = new Map();
    if (!root)
        return map;
    function walk(n, path) {
        if (n.type === 'box')
            map.set(n, path);
        for (let i = 0; i < n.children.length; i++)
            walk(n.children[i], `${path}[${i}]`);
    }
    for (let i = 0; i < root.children.length; i++)
        walk(root.children[i], `root[${i}]`);
    return map;
}
function nodeLabel(n, path) {
    const abs = sceneIsAbsolute(n);
    const z = sceneZIndex(n);
    const pos = `${n.style?.position ?? 'flow'}${abs ? '→abs' : ''}`;
    const xy = n.x !== undefined || n.y !== undefined ? ` x=${n.x ?? ''} y=${n.y ?? ''}` : '';
    return `${path} ${pos} z=${z}${xy}`;
}
/** Topmost-first hit-test over regions without a scene node (fixed rectangles). */
function firstHitting(regions, lx, ly) {
    for (let i = regions.length - 1; i >= 0; i--) {
        const r = regions[i];
        if (hits(r, lx, ly))
            return r;
    }
    return undefined;
}
function winnerLabel(region, paths) {
    if (region.node && paths) {
        const p = paths.get(region.node);
        if (p)
            return nodeLabel(region.node, p);
    }
    return '(fixed rect)';
}
function sceneZIndex(n) {
    return n.style?.zIndex ?? 0;
}
function sceneIsAbsolute(n) {
    return n.style?.position === 'absolute' || n.x !== undefined || n.y !== undefined;
}
/**
 * Returns the topmost region whose node's bounds contain the (already shifted)
 * point, determined by walking the scene tree in reverse paint order — the
 * exact inverse of the serializer's draw sequence.
 */
function hitTestScene(root, byNode, lx, ly, onVisit) {
    function visit(n) {
        const box = n;
        if (box.children && box.children.length > 0) {
            const absNeg = [];
            const flow = [];
            const absPos = [];
            for (const child of box.children) {
                const abs = sceneIsAbsolute(child);
                const z = sceneZIndex(child);
                (abs ? (z < 0 ? absNeg : absPos) : flow).push(child);
            }
            absNeg.sort((a, b) => sceneZIndex(a) - sceneZIndex(b));
            absPos.sort((a, b) => sceneZIndex(a) - sceneZIndex(b));
            // Children that paint last are on top — visit them (and their subtrees) first.
            for (let i = absPos.length - 1; i >= 0; i--) {
                const r = visit(absPos[i]);
                if (r)
                    return r;
            }
            for (let i = flow.length - 1; i >= 0; i--) {
                const r = visit(flow[i]);
                if (r)
                    return r;
            }
            for (let i = absNeg.length - 1; i >= 0; i--) {
                const r = visit(absNeg[i]);
                if (r)
                    return r;
            }
        }
        // A node's own surface paints below all of its children (which were just
        // visited above), so check it last.
        if (n.type === 'box') {
            const region = byNode.get(n);
            const hit = region ? hits(region, lx, ly) : false;
            onVisit?.(n, region, hit);
            if (region && hit)
                return region;
        }
        return undefined;
    }
    for (let i = root.children.length - 1; i >= 0; i--) {
        const r = visit(root.children[i]);
        if (r)
            return r;
    }
    return undefined;
}
const _G = global;
const _K = '__react_drm_TouchRegistryContext__';
if (!_G[_K])
    _G[_K] = (0, react_1.createContext)(null);
exports.TouchRegistryContext = _G[_K];
