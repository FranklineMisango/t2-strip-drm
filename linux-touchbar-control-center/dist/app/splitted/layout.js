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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = SplittedLayout;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const jotai_1 = require("jotai");
const fa6_1 = require("react-icons/fa6");
const md_1 = require("react-icons/md");
const ci_1 = require("react-icons/ci");
const bs_1 = require("react-icons/bs");
const fa6_2 = require("react-icons/fa6");
const useActiveWindow_1 = require("../../lib/hooks/useActiveWindow");
const useMediaPlayers_1 = require("../../lib/hooks/useMediaPlayers");
const mediaMprisList_1 = require("../../store/mediaMprisList");
const useVolume_1 = require("../../lib/hooks/useVolume");
const useBrightness_1 = require("../../lib/hooks/useBrightness");
const audioTrackAnchor_1 = require("../../store/audioTrackAnchor");
const loadRoutes_1 = require("../../lib/routes/loadRoutes");
const router_registry_1 = require("../../lib/routes/router-registry");
const configLoader_1 = require("../../lib/utils/configLoader");
const theme_1 = require("../../lib/theme");
const keyInjector_1 = require("../../lib/services/keyInjector");
const path_1 = __importDefault(require("path"));
// How splitted itself transitions within the root layer host.
exports.layerConfig = {
    leaving: { outAnim: 'fade' },
    entering: { inAnim: 'fade' },
};
const BROWSER_CLASSES = [
    'firefox', 'firefox-esr',
    'google-chrome', 'google-chrome-stable', 'google-chrome-beta',
    'chromium', 'chromium-browser',
    'brave-browser', 'brave',
    'microsoft-edge', 'microsoft-edge-stable',
    'opera', 'opera-stable',
    'vivaldi-stable', 'vivaldi',
    'thorium-browser',
    'waterfox', 'librewolf', 'floorp',
];
// Matches VS Code's own DOCK.apps entry (config.ts) — 'code' covers both the
// stable and Insiders Linux packages, 'code-oss' the distro-packaged open
// source build.
const CODE_CLASSES = ['code', 'code-oss', 'codium', 'vscodium'];
function resolveLeftSideLayerByClass(activeClass) {
    const cls = activeClass.toLowerCase();
    if (cls && BROWSER_CLASSES.some(b => cls.includes(b)))
        return 'browser';
    if (cls.includes('konsole'))
        return 'konsole';
    if (cls.includes('vlc'))
        return 'vlc';
    if (cls.includes('dolphin'))
        return 'dolphin';
    if (cls.includes('gwenview'))
        return 'gwenview';
    if (cls && CODE_CLASSES.some(c => cls.includes(c)))
        return 'vscode';
    return loadRoutes_1.DEFAULT_CHILD_NAME;
}
// ── Media control ─────────────────────────────────────────────────────────────
const ICON_SIZE = 32;
// app/splitted/layout.tsx sits two levels under its own root in both trees
// (linux-touchbar-control-center/app/splitted in dev, dist/app/splitted once
// built, with assets/ copied alongside dist/ at build time) — same relative
// depth either way, so one formula covers both instead of a dev/built branch.
const KBD_ILLUM_DOWN_ICON = path_1.default.join(__dirname, '..', '..', 'assets', 'kbd_illum_down.svg');
const KBD_ILLUM_UP_ICON = path_1.default.join(__dirname, '..', '..', 'assets', 'kbd_illum_up.svg');
// The four tool groups reused from /app/media/page.tsx, rendered inline when
// the right cluster expands — same look, but as an in-place expanding panel
// rather than a full-screen page swap.
function MediaToolBtn({ onClick, children }) {
    return (react_1.default.createElement(react_drm_1.Button, { color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: onClick }, children));
}
// All the /app/media/page tool buttons, rendered inline with the same surface
// (bordered rounded tiles, grouped by flexGrow exactly like the media page)
// when the right cluster expands — same buttons and same look, as an in-place
// expanding panel rather than a page swap.
function MediaToolPanel({ iconSize }) {
    const icon = (node) => react_1.default.createElement(react_drm_1.Box, { style: { width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' } }, node);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, gap: 30, backgroundColor: "#000" } },
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 2, gap: 6 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.BRIGHTNESSDOWN) }, icon(react_1.default.createElement(md_1.MdBrightness4, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.BRIGHTNESSUP) }, icon(react_1.default.createElement(md_1.MdBrightness7, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.MICMUTE) }, icon(react_1.default.createElement(md_1.MdMicOff, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.SEARCH) }, icon(react_1.default.createElement(md_1.MdSearch, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 2, gap: 6 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMDOWN) }, icon(react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_DOWN_ICON, width: iconSize, height: iconSize }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMUP) }, icon(react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_UP_ICON, width: iconSize, height: iconSize })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 3, gap: 6 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.PREVIOUSSONG) }, icon(react_1.default.createElement(md_1.MdSkipPrevious, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.PLAYPAUSE) }, icon(react_1.default.createElement(md_1.MdPlayArrow, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.NEXTSONG) }, icon(react_1.default.createElement(md_1.MdSkipNext, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 3, gap: 6 } },
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.MUTE) }, icon(react_1.default.createElement(md_1.MdVolumeOff, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEDOWN) }, icon(react_1.default.createElement(md_1.MdVolumeDown, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(MediaToolBtn, { onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEUP) }, icon(react_1.default.createElement(md_1.MdVolumeUp, { style: { width: iconSize, height: iconSize }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))))));
}
/** Thin vertical divider between collapsed cluster buttons. */
function Separator() {
    return react_1.default.createElement(react_drm_1.Box, { style: { width: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border } });
}
/** A single collapsed-cluster button, with selectable rounded corners. */
function ClusterBtn({ btn, leftRound, rightRound, width }) {
    return (react_1.default.createElement(react_drm_1.Button, { width: width, color: btn.color, activeColor: btn.activeColor, onClick: btn.onClick, onLongPress: btn.onLongPress, onTouchStart: btn.onTouchStart, onTouchMove: btn.onTouchMove, onTouchEnd: btn.onTouchEnd, style: {
            flexGrow: width ? undefined : 1,
            alignItems: 'center',
            justifyContent: 'center',
        } }, btn.icon));
}
const BASE_BTNS = [
    { key: 'back', icon: react_1.default.createElement(fa6_1.FaChevronLeft, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), width: 40, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant },
    { key: 'volume', icon: react_1.default.createElement(md_1.MdVolumeUp, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), width: 120, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant },
    { key: 'brightness', icon: react_1.default.createElement(md_1.MdWbSunny, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), width: 120, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant },
    { key: 'linux', icon: react_1.default.createElement(ci_1.CiWavePulse1, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), width: 120, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant },
    { key: 'playpause', icon: react_1.default.createElement(bs_1.BsWindowDock, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), width: 120, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant },
];
const EQ_BAR_W = 4;
const EQ_BARS = [
    { h: 12, dur: 540, delay: 0 },
    { h: 24, dur: 700, delay: 120 },
    { h: 18, dur: 600, delay: 60 },
    { h: 28, dur: 480, delay: 180 },
];
function EqBar({ h, dur, delay, playing }) {
    const op = (0, react_drm_1.useSpringValue)(1);
    (0, react_1.useEffect)(() => {
        if (playing) {
            op.start({ to: 0.3, loop: { reverse: true }, config: { duration: dur }, delay });
        }
        else {
            op.stop();
            op.start({ to: 1, config: { duration: 200 } });
        }
        return () => { op.stop(); };
    }, [playing, op, dur, delay]);
    return react_1.default.createElement(react_drm_1.animated.Box, { style: { width: EQ_BAR_W, height: h, opacity: op, backgroundColor: theme_1.SELECTED_THEME.textPrimary, borderRadius: 2 } });
}
function EqualizerIcon({ playing }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, height: ICON_SIZE } }, EQ_BARS.map((b, i) => react_1.default.createElement(EqBar, { key: i, ...b, playing: playing }))));
}
// ── Component ─────────────────────────────────────────────────────────────────
function SplittedLayout({ width, height, children, path }) {
    const { class: activeClass } = (0, useActiveWindow_1.useActiveWindow)();
    const { show: showMedia, loading: mediaLoading, players } = (0, useMediaPlayers_1.useMediaPlayers)();
    const [isMediaMprisListPinned, setIsMediaMprisListPinned] = (0, jotai_1.useAtom)(mediaMprisList_1.mediaMprisListPinnedAtom);
    const mediaPlaying = (0, react_1.useMemo)(() => players.some(p => p.state.status === 'Playing'), [players]);
    const { setVolume, syncVolume } = (0, useVolume_1.useVolumeControl)();
    const { setBrightness } = (0, useBrightness_1.useDisplayBrightnessControl)();
    const setAudioTrackAnchor = (0, jotai_1.useSetAtom)(audioTrackAnchor_1.audioTrackAnchorAtom);
    const [isAnimating, setIsAnimating] = (0, react_1.useState)(false);
    // Long-press-and-drag on the volume/brightness buttons: the touch never
    // leaves the button's registered gesture (layer swaps don't retarget an
    // in-progress touch), so the whole hold-then-slide-left/right gesture is
    // driven from here even after the corresponding slider layer is on screen.
    const volDragRef = (0, react_1.useRef)(null);
    const volTouchXRef = (0, react_1.useRef)(0);
    const brightDragRef = (0, react_1.useRef)(null);
    const brightTouchXRef = (0, react_1.useRef)(0);
    const [mediaExpanded, setMediaExpanded] = (0, react_1.useState)(false);
    const mediaBtns = (0, react_1.useMemo)(() => {
        // Dispatch each button's action by its key, not its position, so reordering
        // BASE_BTNS can't silently wire a button to the wrong action.
        const actions = {
            back: () => setMediaExpanded(e => !e),
            linux: () => (0, router_registry_1.go)('systembar', 'slide-up'),
            volume: () => { setAudioTrackAnchor(null); (0, router_registry_1.go)('audio-slider', 'fade'); },
            brightness: () => (0, router_registry_1.go)('brightness-slider', 'fade'),
            playpause: () => (0, router_registry_1.go)('dock', 'slide-up'),
        };
        const base = BASE_BTNS.map(b => ({ ...b, onClick: actions[b.key] ?? (() => { }) }));
        const volumeBtn = base.find(b => b.key === 'volume');
        if (volumeBtn) {
            // Enters the anchored live-drag: reads the current volume, anchors the
            // track to the touch point, and switches to audio-slider near-instantly
            // (a live drag can't wait out a leisurely fade — every touchmove that
            // lands during a slow transition updates volume on a layer that isn't
            // visible yet, so the drag's start goes unseen). Called from onLongPress
            // (finger held still) and, faster, from onTouchMove the moment real drag
            // intent is detected — whichever happens first.
            const enterVolumeDrag = (touchX) => {
                const startVol = (0, useVolume_1.readVolume)();
                volDragRef.current = { x: touchX, v: startVol };
                // The shared volume atom only refreshes on live pactl events while
                // AudioSliderLayer is mounted — if volume changed externally while
                // it wasn't (e.g. a hardware key), the atom can be stale here. Sync
                // it to the freshly-read value so SliderTrack's fill (which drives
                // where the knob actually renders) agrees with the anchor math below
                // — otherwise the knob lands wherever the stale fill puts it, not on
                // the touch point.
                syncVolume(startVol);
                // Anchor the track so its knob (at fill*ANCHOR_TRACK_W along the
                // track) lands exactly on the touch point: trackLeft = touchX -
                // vol*ANCHOR_TRACK_W. Set once — stays correct for the whole drag
                // since the knob's own fill-driven position already absorbs the
                // finger's movement. Sensitivity here must match ANCHOR_TRACK_W (not
                // the default TRACK_W) since that's the width the anchored track
                // actually renders at.
                // 5.5 is half of the inset safe x of pixel shifting
                setAudioTrackAnchor({ x: touchX - (startVol * audioTrackAnchor_1.ANCHOR_TRACK_W) - 5.5 });
                (0, router_registry_1.go)('audio-slider', {
                    fromLayerSwitch: { outAnim: 'fade', duration: 5 },
                    toLayerSwitch: { inAnim: 'fade', duration: 500, showAfter: 0 },
                });
            };
            volumeBtn.onTouchStart = (x) => { volTouchXRef.current = x; };
            volumeBtn.onLongPress = () => {
                if (volDragRef.current)
                    return; // already entered via an early drag-move
                enterVolumeDrag(volTouchXRef.current);
            };
            volumeBtn.onTouchMove = (x) => {
                if (!volDragRef.current) {
                    // Finger started moving before the long-press timer fired — real
                    // drag intent doesn't wait; enter as soon as it's past tap jitter.
                    if (Math.abs(x - volTouchXRef.current) < 8)
                        return;
                    enterVolumeDrag(volTouchXRef.current);
                }
                const nv = (0, useVolume_1.clampVolume)(volDragRef.current.v + (x - volDragRef.current.x) / audioTrackAnchor_1.ANCHOR_TRACK_W);
                setVolume(nv);
                volDragRef.current = { x, v: nv };
            };
            volumeBtn.onTouchEnd = () => { volDragRef.current = null; };
        }
        const brightnessBtn = base.find(b => b.key === 'brightness');
        if (brightnessBtn) {
            // See enterVolumeDrag above — same reasoning: a live drag can't wait out
            // a leisurely transition, so switch fast and let onTouchMove trigger
            // this itself the moment real drag intent is detected, not just onLongPress.
            const enterBrightnessDrag = (touchX) => {
                brightDragRef.current = { x: touchX, v: (0, useBrightness_1.readBrightness)(useBrightness_1.DISPLAY_DEVICE) };
                (0, router_registry_1.go)('brightness-slider', {
                    fromLayerSwitch: { outAnim: 'slide-up', duration: 100 },
                    toLayerSwitch: { inAnim: 'slide-up', duration: 100, showAfter: 0 },
                });
            };
            brightnessBtn.onTouchStart = (x) => { brightTouchXRef.current = x; };
            brightnessBtn.onLongPress = () => {
                if (brightDragRef.current)
                    return; // already entered via an early drag-move
                enterBrightnessDrag(brightTouchXRef.current);
            };
            brightnessBtn.onTouchMove = (x) => {
                if (!brightDragRef.current) {
                    if (Math.abs(x - brightTouchXRef.current) < 8)
                        return; // still just tap jitter
                    enterBrightnessDrag(brightTouchXRef.current);
                }
                const nv = (0, useBrightness_1.clamp01)(brightDragRef.current.v + (x - brightDragRef.current.x) / useBrightness_1.TRACK_W);
                setBrightness(nv);
                brightDragRef.current = { x, v: nv };
            };
            brightnessBtn.onTouchEnd = () => { brightDragRef.current = null; };
        }
        if (showMedia) {
            base.splice(1, 0, {
                key: 'media',
                icon: react_1.default.createElement(EqualizerIcon, { playing: mediaPlaying }),
                width: 120,
                color: isMediaMprisListPinned ? theme_1.SELECTED_THEME.overlay : theme_1.SELECTED_THEME.surface,
                activeColor: isMediaMprisListPinned ? theme_1.SELECTED_THEME.surfaceVariant : theme_1.SELECTED_THEME.surfaceVariant,
                // Just toggle the pin — the navigation effect below reacts to the
                // change and drives the left panel (no manual go() here, which would
                // fire the fade twice).
                onClick: () => setIsMediaMprisListPinned(p => !p),
            });
        }
        if (configLoader_1.CUSTOM_LAYER.showButton) {
            base.push({
                key: 'customlayer',
                icon: react_1.default.createElement(fa6_2.FaGrip, { style: { width: 36, height: 36 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }),
                width: 50,
                color: theme_1.SELECTED_THEME.surface,
                activeColor: theme_1.SELECTED_THEME.surfaceVariant,
                onClick: () => (0, router_registry_1.go)('custom-layer', 'slide-up'),
            });
        }
        return base;
    }, [showMedia, isMediaMprisListPinned, activeClass, mediaPlaying]);
    // Right panel width depends on the visible buttons + 3px gaps. When the media
    // tools are expanded it springs out to fill whatever the left panel leaves.
    const wrapperPad = theme_1.SELECTED_THEME.borderWidth;
    const rightW = wrapperPad * 2 + mediaBtns.reduce((sum, b) => sum + b.width, 0) + (mediaBtns.length - 1) * 2;
    const leftW = width - rightW - 20;
    const leftTargetRef = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        // Pinned → stay on the list; otherwise resolve from the active window.
        const target = isMediaMprisListPinned
            ? 'mediaMprisList'
            : resolveLeftSideLayerByClass(activeClass);
        // When the media panel finished animating back (isAnimating → false) the
        // routed left host may have swapped layers behind `children(leftW, height)`
        // while it was hidden behind the expanded panel — `leftTargetRef` still
        // matches the intended target, so the guard below would skip navigating.
        // Reconcile against the host's LIVE current layer: if it drifted from the
        // target, steer it back. Deferred a tick so the sibling RouteBranch's
        // re-registration effect (which runs after ours) has re-registered the
        // fresh host first.
        if (target === leftTargetRef.current && !isAnimating) {
            const t = setTimeout(() => {
                const current = (0, router_registry_1.routerAt)(path)?.current;
                if (current && current !== target)
                    (0, router_registry_1.go)(`${path}/${target}`, 'fade');
            }, 0);
            return () => clearTimeout(t);
        }
        // Skip redundant navigation: while pinned the target stays put across
        // window changes, and two windows of the same kind resolve to one layer.
        if (target === leftTargetRef.current)
            return;
        leftTargetRef.current = target;
        // go() queues this until the target actually mounts if it hasn't yet
        // (e.g. this very first run, before splitted's own nested host has
        // registered itself) — no need to wait for it here ourselves.
        (0, router_registry_1.go)(`${path}/${target}`, 'fade');
    }, [activeClass, isMediaMprisListPinned, path, isAnimating]);
    (0, react_1.useEffect)(() => {
        if (mediaLoading)
            return;
        if (showMedia)
            return;
        if (!isMediaMprisListPinned)
            return;
        setIsMediaMprisListPinned(false);
    }, [showMedia, mediaLoading, isMediaMprisListPinned]);
    const btnByKey = (key) => mediaBtns.find(b => b.key === key);
    return (react_1.default.createElement(react_drm_1.Box, { style: { justifyContent: 'space-between', flex: 1, gap: mediaExpanded ? 0 : 0 } },
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 2, flex: 1 } }, children(leftW, height)),
        react_1.default.createElement(react_drm_1.Box, { style: { overflow: 'hidden',
                flexDirection: 'row',
                width: mediaExpanded ? width : width / 1.7,
                justifyContent: 'flex-end'
            } },
            react_1.default.createElement(react_drm_1.motion.Box, { initial: { width: 0 }, animate: { width: mediaExpanded ? [0, (width / 1.7), width] : [0] }, transition: { duration: [150, mediaExpanded ? 150 : 0, 150] }, style: { backgroundColor: "#000", height: height, position: "absolute", right: 2, top: 0, zIndex: -1
                } },
                react_1.default.createElement(react_drm_1.Button, { width: 60, color: "#000", activeColor: "#000", onClick: () => setMediaExpanded(false), style: { marginHorizontal: 20, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 10, borderBottomLeftRadius: 10 } },
                    react_1.default.createElement(md_1.MdCancel, { style: { width: 48, height: 48 }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
                react_1.default.createElement(MediaToolPanel, { iconSize: 40 })),
            react_1.default.createElement(react_drm_1.motion.Box, { initial: { width: rightW, opacity: 1 }, animate: {
                    width: mediaExpanded ? [width / 1.7, 120, width / 1.7] : [rightW],
                    opacity: mediaExpanded ? [0.1, 0] : [1],
                }, animateOnMount: false, transition: [
                    { tension: 400, friction: 28 },
                    { tension: 400, friction: 28 },
                    { duration: 0 },
                ], onAnimationStart: () => setIsAnimating(true), onAnimationComplete: () => setIsAnimating(false), style: {
                    borderWidth: theme_1.SELECTED_THEME.borderWidth,
                    padding: theme_1.SELECTED_THEME.borderWidth,
                    borderRadius: 10,
                    borderColor: theme_1.SELECTED_THEME.border,
                    overflow: "hidden",
                    flexDirection: 'row',
                    justifyContent: "flex-end",
                    // display:!isAnimating&&mediaExpanded? "none":undefined ,
                    backgroundColor: theme_1.SELECTED_THEME.surface,
                    ...(mediaExpanded && !isAnimating ? { zIndex: -10,
                        position: "absolute",
                        height,
                        right: 2, } : {})
                } },
                react_1.default.createElement(ClusterBtn, { width: 40, btn: btnByKey('back'), leftRound: true }),
                react_1.default.createElement(Separator, null),
                react_1.default.createElement(ClusterBtn, { btn: btnByKey('volume') }),
                react_1.default.createElement(Separator, null),
                react_1.default.createElement(ClusterBtn, { btn: btnByKey('brightness') }),
                react_1.default.createElement(Separator, null),
                react_1.default.createElement(ClusterBtn, { btn: btnByKey('linux') }),
                react_1.default.createElement(Separator, null),
                react_1.default.createElement(ClusterBtn, { btn: btnByKey('playpause'), width: mediaExpanded ? 120 : undefined, rightRound: mediaBtns.length === 5 }),
                btnByKey('media') && (react_1.default.createElement(react_1.default.Fragment, null,
                    react_1.default.createElement(Separator, null),
                    react_1.default.createElement(ClusterBtn, { btn: btnByKey('media'), rightRound: mediaBtns.length === 6 }))),
                btnByKey('customlayer') && (react_1.default.createElement(react_1.default.Fragment, null,
                    react_1.default.createElement(Separator, null),
                    react_1.default.createElement(ClusterBtn, { btn: btnByKey('customlayer'), rightRound: true })))))));
}
