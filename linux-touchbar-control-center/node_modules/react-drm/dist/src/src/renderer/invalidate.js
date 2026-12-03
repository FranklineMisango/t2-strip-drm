"use strict";
// Repaint hook for out-of-band scene mutations — used by the react-spring
// adapter (src/spring.ts), which writes animated values straight into scene
// nodes each frame instead of going through a React commit.
Object.defineProperty(exports, "__esModule", { value: true });
exports.setRepaint = setRepaint;
exports.invalidate = invalidate;
let repaint = null;
let scheduled = false;
let scheduledNeedsLayout = false;
function setRepaint(fn) {
    repaint = fn;
}
/** Request a repaint after mutating scene nodes directly. Batched per tick. */
function invalidate(needsLayout = false) {
    if (!repaint)
        return;
    scheduledNeedsLayout = scheduledNeedsLayout || needsLayout;
    if (scheduled)
        return;
    scheduled = true;
    queueMicrotask(() => {
        scheduled = false;
        const nl = scheduledNeedsLayout;
        scheduledNeedsLayout = false;
        repaint?.(nl);
    });
}
