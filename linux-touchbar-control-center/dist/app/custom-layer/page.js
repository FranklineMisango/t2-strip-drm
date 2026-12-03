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
exports.layerConfig = void 0;
exports.default = CustomLayerPage;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const react_drm_2 = require("react-drm");
const md_1 = require("react-icons/md");
const fa_1 = require("react-icons/fa");
const BackButton_1 = require("../../components/BackButton");
const customLayer_1 = require("../../lib/customLayer");
const Clock_1 = require("../../widgets/Clock");
const CapsLock_1 = require("../../widgets/CapsLock");
const ActiveWindowTitle_1 = require("../../widgets/ActiveWindowTitle");
const Clipboard_1 = require("../../widgets/Clipboard");
const ri_1 = require("react-icons/ri");
exports.layerConfig = {
    leaving: { outAnim: 'slide-down' },
    entering: { inAnim: 'slide-up' },
};
function clamp(value, min, max) {
    return Math.min(Math.max(value, min), Math.max(min, max));
}
// How far past the bar's right edge a widget has to be dragged, horizontally,
// before release removes it instead of snapping back — a deliberate
// swipe-off-the-edge rather than the vertical "swipe up" gesture normally
// used for this, which would fight the horizontal-only drag axis on a bar
// this short. Only the right edge does this (matches the trash hint pinned
// there) — the left edge stays a hard clamp. Also doubles as the max the
// widget is allowed to visually overshoot the edge by, so the drag itself is
// the removal's only feedback.
const EDGE_REMOVE_THRESHOLD = 40;
/**
 * One placed widget. Doubles as the on-device drag surface once editing:
 * a long-press (Button's built-in onLongPress) enters edit mode and picks
 * the widget up in the same continuous touch; once editing is already true
 * (from any source — an in-progress config-gui drag counts too, via the
 * `editing` flag derived in CustomLayerPage), touching a widget drags it
 * immediately. Release commits the new position straight to the store,
 * which persists it — no separate on-device Save step.
 */
function DraggableWidget({ widget, editing, barWidth, barHeight, leftInset, onEnterEdit, onCommit, onRemove, onResize }) {
    // Widgets fill the bar's full height and drag horizontally only (see
    // onTouchMove) — a single row, so there's no y to track beyond the fixed
    // 0 every widget renders at.
    const [liveX, setLiveX] = (0, react_1.useState)(null);
    const [pastEdge, setPastEdge] = (0, react_1.useState)(false);
    const [liveWidth, setLiveWidth] = (0, react_1.useState)(null);
    const grabRef = (0, react_1.useRef)({ dx: 0 });
    const draggingRef = (0, react_1.useRef)(false);
    const pastEdgeRef = (0, react_1.useRef)(false);
    const resizingRef = (0, react_1.useRef)(false);
    const resizeGrabRef = (0, react_1.useRef)(0);
    const x = liveX ?? widget.x;
    const dragging = liveX !== null;
    const renderWidth = liveWidth ?? widget.width;
    return (react_1.default.createElement(react_drm_1.Button, { x: x + leftInset, y: 0, width: renderWidth, height: barHeight, color: pastEdge ? '#ef444455' : editing ? '#3b4354' : '#00000000', activeColor: "#57606f", borderColor: pastEdge ? '#ef4444' : editing ? '#575757' : '#00000000', borderWidth: editing ? 1.5 : 1, opacity: dragging ? (pastEdge ? 0.4 : 0.6) : 1, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, longPressDelay: 500, onLongPress: () => {
            draggingRef.current = true;
            if (!editing)
                onEnterEdit();
        }, onTouchStart: (tx) => {
            grabRef.current = { dx: tx - x - leftInset };
            draggingRef.current = editing;
            if (editing)
                setLiveX(x);
        }, onTouchMove: (tx) => {
            if (!draggingRef.current)
                return;
            const raw = (0, react_drm_1.snapToGrid)(tx - grabRef.current.dx - leftInset);
            const maxX = barWidth - widget.width;
            const overshoot = Math.max(raw - maxX, 0);
            const past = overshoot >= EDGE_REMOVE_THRESHOLD;
            pastEdgeRef.current = past;
            setPastEdge(past);
            setLiveX(clamp(raw, leftInset, maxX + EDGE_REMOVE_THRESHOLD));
        }, onTouchEnd: () => {
            if (!draggingRef.current)
                return;
            draggingRef.current = false;
            const shouldRemove = pastEdgeRef.current;
            pastEdgeRef.current = false;
            setPastEdge(false);
            setLiveX(current => {
                if (current !== null) {
                    if (shouldRemove)
                        onRemove(widget.id);
                    else
                        onCommit(widget.id, clamp(current, leftInset, barWidth - widget.width), 0);
                }
                return null;
            });
        }, onTouchCancel: () => {
            draggingRef.current = false;
            pastEdgeRef.current = false;
            setPastEdge(false);
            setLiveX(null);
        } },
        widget.type === 'clock' ? react_1.default.createElement(Clock_1.Clock, null)
            : widget.type === 'capslock' ? react_1.default.createElement(CapsLock_1.CapsLock, null)
                : widget.type === 'activewindow' ? react_1.default.createElement(ActiveWindowTitle_1.ActiveWindowTitle, null)
                    : widget.type === 'clipboard' ? react_1.default.createElement(Clipboard_1.Clipboard, null)
                        : widget.type === 'separator' ? (
                        // Hairline divider spanning the bar's inner height.
                        react_1.default.createElement(react_drm_1.Box, { style: { width: 2, height: barHeight - 12, borderRadius: 1,
                                backgroundColor: '#6b7280' } }))
                            : react_1.default.createElement(react_drm_1.Text, { style: { color: '#e5e7eb', fontSize: 14 } }, react_drm_2.CUSTOM_WIDGET_LABELS[widget.type]),
        editing && (
        // A drag handle, not a tap target — grabbing it grows/shrinks the
        // widget from its right edge without moving it. Registers as a
        // nested touch region (see TouchRegistry.touchStart: the innermost
        // bounds match wins), so a touch starting here never also reaches
        // the outer Button's own reposition/remove handling below.
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', right: 0, top: 0 } },
            react_1.default.createElement(react_drm_1.Button, { width: 14, height: barHeight, color: "#57606f66", activeColor: "#57606f", style: { alignItems: 'center', justifyContent: 'center' }, onTouchStart: (tx) => {
                    resizingRef.current = true;
                    resizeGrabRef.current = tx;
                    setLiveWidth(renderWidth);
                }, onTouchMove: (tx) => {
                    if (!resizingRef.current)
                        return;
                    setLiveWidth(clamp((0, react_drm_1.snapToGrid)(widget.width + (tx - resizeGrabRef.current)), react_drm_2.CUSTOM_WIDGET_MIN_WIDTH, react_drm_2.CUSTOM_WIDGET_MAX_WIDTH));
                }, onTouchEnd: () => {
                    if (!resizingRef.current)
                        return;
                    resizingRef.current = false;
                    setLiveWidth(current => {
                        if (current !== null)
                            onResize(widget.id, current);
                        return null;
                    });
                }, onTouchCancel: () => { resizingRef.current = false; setLiveWidth(null); } },
                react_1.default.createElement(react_drm_1.Text, { style: { color: '#cbd5e1', fontSize: 12 } }, "\u22EE"))))));
}
/**
 * Prototype "Custom Layer" screen. Renders the store's committed pending
 * widgets, a live drag ghost while config-gui is dragging one in, and
 * supports repositioning/removing existing widgets directly on-device
 * (long-press to enter edit mode). Purely additive: never touches
 * config.ts / config.blueprint.ts, and the store is this screen's only
 * dependency beyond existing react-drm primitives.
 */
function CustomLayerPage({ width, height }) {
    const [state, setState] = (0, react_1.useState)(() => (0, customLayer_1.getCustomLayerStore)().getState());
    const [editingLocally, setEditingLocally] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => (0, customLayer_1.getCustomLayerStore)().subscribe(setState), []);
    // dirty ("there's something unsaved") is deliberately not part of this —
    // it can stay true long after any actual editing activity has stopped
    // (e.g. a config-gui drag committed but not yet Saved), which made the
    // whole screen look permanently stuck in edit mode. Edit-mode styling
    // should only reflect an interaction happening right now.
    const editing = editingLocally || state.ghost !== null;
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, height } },
        react_1.default.createElement(react_drm_1.Box, { style: {
                backgroundColor: "red"
            } },
            react_1.default.createElement(BackButton_1.BackButton, { animation: "slide-down" })),
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', borderRadius: 10, zIndex: -2, left: 0, top: 0, backgroundColor: editing ? '#ffffff22' : 'transparent', width: width, height: height } }),
        editing && (state.widgets.length > 0 || state.ghost !== null) && react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', zIndex: -1, left: (width / 2) - 16, top: (height / 2) - 16, width: 32, height: 32 } },
            react_1.default.createElement(ri_1.RiDragMove2Line, { style: { width: 32, height: 32 }, fill: "#575757", stroke: "none" })),
        state.widgets.map(w => (react_1.default.createElement(DraggableWidget, { key: w.id, widget: w, editing: editing, barWidth: width, barHeight: height, leftInset: state.leftInset, onEnterEdit: () => setEditingLocally(true), onCommit: (id, x, y) => (0, customLayer_1.getCustomLayerStore)().moveExisting(id, x, y), onRemove: id => (0, customLayer_1.getCustomLayerStore)().removeAndPersist(id), onResize: (id, w) => (0, customLayer_1.getCustomLayerStore)().resizeExisting(id, w) }))),
        state.ghost && (
        // Same palette as an editing DraggableWidget above — a widget being
        // dragged in from config-gui is in the same "being placed" state as
        // one already on the bar mid-edit, so it should read as the same
        // object rather than its own one-off blue.
        react_1.default.createElement(react_drm_1.Box, { x: state.ghost.x + state.leftInset, y: 0, width: react_drm_2.CUSTOM_WIDGET_WIDTHS[state.ghost.widgetType], height: height, color: "#3b4354", borderColor: "#575757", borderWidth: 1.5, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 8 } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: '#e5e7eb', fontSize: 14 } }, react_drm_2.CUSTOM_WIDGET_LABELS[state.ghost.widgetType]))),
        state.widgets.length === 0 && !state.ghost && (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: '#475569', fontSize: 14 } }, "No custom widgets yet \u2014 drag one in from the Config GUI"))),
        editing && (
        // The one way to leave edit mode, period — a single fixed control
        // instead of a "✓" repeated on every widget. Pinned to a corner
        // rather than following a widget: it means the same thing and lives
        // in the same place no matter which widget you were just touching.
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 0, top: 0, width, height } },
            react_1.default.createElement(react_drm_1.Button, { width: 92, height: height, color: "#373737", activeColor: "#474747", borderColor: "#474747", borderWidth: 1, style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, onClick: () => setEditingLocally(false) },
                react_1.default.createElement(md_1.MdCheck, { style: { width: 16, height: 16 }, fill: "#fff", stroke: "none" }),
                react_1.default.createElement(react_drm_1.Text, { style: { color: '#fff', fontSize: 13 } }, "Done")))),
        editing && (
        // Static hint, not a drop target of its own — DraggableWidget's
        // onTouchMove/onTouchEnd already remove a widget dragged past this
        // (right) edge of the bar; this just makes that otherwise invisible
        // gesture discoverable. Left edge is a hard clamp, no removal there.
        react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', right: 0, top: 0,
                width: 44, height,
                alignItems: 'center', justifyContent: 'center',
                // backgroundColor: '#ef4444d9', borderColor: '#fecaca55', borderWidth: 1,
                borderRadius: 8,
            } },
            react_1.default.createElement(fa_1.FaTrash, { style: { width: 18, height: 18 }, fill: "#ef4444d9", stroke: "none" })))));
}
