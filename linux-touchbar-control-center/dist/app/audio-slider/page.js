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
exports.default = AudioSliderLayer;
const react_1 = __importStar(require("react"));
const child_process_1 = require("child_process");
const react_drm_1 = require("react-drm");
const jotai_1 = require("jotai");
const md_1 = require("react-icons/md");
const BackButton_1 = require("../../components/BackButton");
const SliderTrack_1 = require("../../components/SliderTrack");
const layers_1 = require("../../layers");
const react_drm_2 = require("react-drm");
const useVolume_1 = require("../../lib/hooks/useVolume");
const volume_1 = require("../../lib/services/volume");
const audioTrackAnchor_1 = require("../../store/audioTrackAnchor");
const theme_1 = require("../../lib/theme");
exports.layerConfig = {
    leaving: { outAnim: 'fade' },
    entering: { inAnim: 'fade' },
};
const log = (0, react_drm_2.createLogger)('audioSlider');
function Sep() {
    return react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: 28, backgroundColor: theme_1.SELECTED_THEME.divider } });
}
// ── Component ─────────────────────────────────────────────────────────────────
function AudioSliderLayer({ width, height }) {
    const { go } = (0, layers_1.useLayers)();
    const { vol, setVolume, syncVolume } = (0, useVolume_1.useVolumeControl)();
    const anchor = (0, jotai_1.useAtomValue)(audioTrackAnchor_1.audioTrackAnchorAtom);
    const drag = (0, react_1.useRef)(null);
    const hideTimer = (0, react_1.useRef)(null);
    function clearHideTimer() {
        if (hideTimer.current) {
            clearTimeout(hideTimer.current);
            hideTimer.current = null;
        }
    }
    function scheduleHide() {
        clearHideTimer();
        hideTimer.current = setTimeout(() => {
            drag.current = null;
            go('splitted', 'fade');
        }, 5000);
    }
    // Reset the inactivity countdown on every volume change — covers both a
    // drag on this layer's own track and one still being driven by the
    // splitted layer's volume button (long-press-and-drag), which never
    // touches this track directly so onTouchStart/onTouchEnd below never fire.
    (0, react_1.useEffect)(() => {
        scheduleHide();
    }, [vol]);
    // Sync when volume changes externally (keyboard shortcut, another app).
    // PipeWire/PulseAudio is socket-based so chokidar can't watch it —
    // pactl subscribe is the audio equivalent of a file watcher.
    (0, react_1.useEffect)(() => {
        const proc = (0, child_process_1.spawn)('pactl', ['subscribe'], { env: volume_1.PW_ENV });
        proc.stdout?.on('data', (chunk) => {
            // Settle guard: don't adopt our own write's readback while the write
            // chain is still settling (1 s after the last slider write).
            if (chunk.toString().includes("'change' on sink")
                && !drag.current && Date.now() - (0, volume_1.getVolumeLastWriteAt)() > 1000) {
                syncVolume((0, useVolume_1.readVolume)());
            }
        });
        proc.on('error', () => { }); // pactl unavailable — wpctl-only system
        return () => {
            clearHideTimer();
            proc.kill();
        };
    }, []);
    // Anchored (long-press) drags a smaller popover track; the default
    // centered slider stays the full TRACK_W. Sensitivity must match whichever
    // one is actually rendered, or a direct drag on the visible track would
    // feel decoupled from how far the finger actually needs to move.
    const activeTrackW = anchor ? audioTrackAnchor_1.ANCHOR_TRACK_W : useVolume_1.TRACK_W;
    function onMove(x) {
        if (!drag.current)
            return;
        const nv = (0, useVolume_1.clampVolume)(drag.current.v + (x - drag.current.x) / activeTrackW);
        setVolume(nv);
        drag.current = { x, v: nv };
    }
    const VolumeIcon = vol < 0.02 ? md_1.MdVolumeOff : vol < 0.5 ? md_1.MdVolumeDown : md_1.MdVolumeUp;
    const PERCENT_W = 52;
    const PERCENT_GAP = 12;
    // Track + its percentage readout, grouped so the text rides along with
    // the track when it's anchored to a touch point instead of centered.
    const trackAndPercentage = (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: PERCENT_GAP } },
        react_1.default.createElement(react_drm_1.Button, { width: activeTrackW, height: height, color: "transparent", activeColor: "transparent", style: { justifyContent: 'center', alignItems: 'center' }, onTouchStart: (x) => {
                clearHideTimer();
                drag.current = { x, v: vol };
            }, onTouchMove: onMove, onTouchEnd: () => {
                drag.current = null;
                scheduleHide();
            } },
            react_1.default.createElement(SliderTrack_1.SliderTrack, { fill: vol, width: activeTrackW, icon: react_1.default.createElement(VolumeIcon, { style: { width: 26, height: 26 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }) })),
        react_1.default.createElement(react_drm_1.Text, { style: { width: PERCENT_W, fontSize: 18, color: theme_1.SELECTED_THEME.textSecondary } }, `${Math.round(vol * 100)}%`)));
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center' } },
        react_1.default.createElement(BackButton_1.BackButton, { to: "splitted", animation: "fade" }),
        react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 } }, anchor
            ? react_1.default.createElement(react_drm_1.Box, { style: { width: activeTrackW + PERCENT_GAP + PERCENT_W, height } })
            : trackAndPercentage),
        anchor && (
        // Opened via long-press-and-drag: the track (and its percentage
        // readout) render where the touch was, not centered, and at the
        // smaller ANCHOR_TRACK_W. Positioned as a direct sibling of
        // BackButton — not nested inside the centered inner Box above — so
        // `left` is measured from this layer's own root origin, the same
        // coordinate space anchor.x was captured in. See
        // store/audioTrackAnchor.ts for why trackLeft = touchX -
        // vol*ANCHOR_TRACK_W lands the knob exactly on the touch point.
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: anchor.x, top: 0, height } }, trackAndPercentage))));
}
