"use strict";
/**
 * Touch Bar Media Controller
 *
 * Ultra-wide transport/timeline UI for a 2008x60 DRM display.
 *
 * Run with:
 *   sudo npx tsx linux-touchbar-control-center/media.tsx
 *
 * Controls:
 *   - Touch: previous / play-pause / next / seek bar / volume +/-
 *   - Keyboard (TTY):
 *       space = play/pause
 *       j,l   = previous/next track
 *       arrows left/right = seek -/+5s
 *       arrows up/down    = volume +/-5
 *       +/-   = volume +/-5
 *       Ctrl+C = exit
 */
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
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const TRACKS = [
    { title: 'Neon Drive', artist: 'Arc Fade', duration: 192 },
    { title: 'Glass Harbor', artist: 'Sine District', duration: 244 },
    { title: 'City Voltage', artist: 'After Frame', duration: 218 },
    { title: 'Magnetic Rain', artist: 'Delta Bloom', duration: 206 },
];
const SEEK_STEP_SEC = 5;
const VOLUME_STEP = 5;
function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}
function fmtTime(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, '0')}`;
}
function MediaBar({ width, height }) {
    const [trackIdx, setTrackIdx] = (0, react_1.useState)(0);
    const [playing, setPlaying] = (0, react_1.useState)(true);
    const [positionSec, setPositionSec] = (0, react_1.useState)(38);
    const [volume, setVolume] = (0, react_1.useState)(72);
    const [flashZone, setFlashZone] = (0, react_1.useState)(null);
    const touchReaderRef = (0, react_1.useRef)(null);
    const flashTimerRef = (0, react_1.useRef)(null);
    const lastTapRef = (0, react_1.useRef)(0);
    const track = TRACKS[trackIdx];
    const setFlash = (0, react_1.useCallback)((id) => {
        if (flashTimerRef.current)
            clearTimeout(flashTimerRef.current);
        setFlashZone(id);
        flashTimerRef.current = setTimeout(() => {
            setFlashZone(null);
            flashTimerRef.current = null;
        }, 120);
    }, []);
    const prevTrack = (0, react_1.useCallback)(() => {
        setTrackIdx(prev => (prev - 1 + TRACKS.length) % TRACKS.length);
        setPositionSec(0);
        setFlash('prev');
    }, [setFlash]);
    const nextTrack = (0, react_1.useCallback)(() => {
        setTrackIdx(prev => (prev + 1) % TRACKS.length);
        setPositionSec(0);
        setFlash('next');
    }, [setFlash]);
    const togglePlay = (0, react_1.useCallback)(() => {
        setPlaying(prev => !prev);
        setFlash('play');
    }, [setFlash]);
    const seekBy = (0, react_1.useCallback)((delta) => {
        setPositionSec(prev => clamp(prev + delta, 0, track.duration));
        setFlash(delta < 0 ? 'seek_back' : 'seek_fwd');
    }, [track.duration, setFlash]);
    const setProgressByX = (0, react_1.useCallback)((x, seekX, seekW) => {
        const ratio = clamp((x - seekX) / seekW, 0, 1);
        setPositionSec(Math.round(ratio * track.duration));
        setFlash('seek_bar');
    }, [track.duration, setFlash]);
    const adjustVolume = (0, react_1.useCallback)((delta) => {
        setVolume(prev => clamp(prev + delta, 0, 100));
        setFlash(delta < 0 ? 'vol_down' : 'vol_up');
    }, [setFlash]);
    // Playback progression
    (0, react_1.useEffect)(() => {
        if (!playing)
            return;
        const id = setInterval(() => {
            setPositionSec(prev => {
                if (prev >= track.duration) {
                    setTrackIdx(idx => (idx + 1) % TRACKS.length);
                    return 0;
                }
                return prev + 0.25;
            });
        }, 250);
        return () => clearInterval(id);
    }, [playing, track.duration]);
    (0, react_1.useEffect)(() => {
        setPositionSec(prev => clamp(prev, 0, track.duration));
    }, [track.duration]);
    const ui = (0, react_1.useMemo)(() => {
        const leftW = 530;
        const btnW = 86;
        const btnH = 44;
        const btnY = 8;
        const prevX = 238;
        const playX = prevX + btnW + 8;
        const nextX = playX + btnW + 8;
        const seekX = 560;
        const seekY = 22;
        const seekW = 1038;
        const seekH = 16;
        const rightX = 1620;
        const volBtnW = 76;
        const volBtnH = 44;
        const volY = 8;
        const volDownX = rightX + 168;
        const volUpX = volDownX + volBtnW + 6;
        return {
            leftW,
            prevX,
            playX,
            nextX,
            btnW,
            btnH,
            btnY,
            seekX,
            seekY,
            seekW,
            seekH,
            rightX,
            volDownX,
            volUpX,
            volBtnW,
            volBtnH,
            volY,
        };
    }, []);
    const hitZones = (0, react_1.useMemo)(() => [
        { id: 'prev', x: ui.prevX, y: ui.btnY, w: ui.btnW, h: ui.btnH, onPress: prevTrack },
        { id: 'play', x: ui.playX, y: ui.btnY, w: ui.btnW, h: ui.btnH, onPress: togglePlay },
        { id: 'next', x: ui.nextX, y: ui.btnY, w: ui.btnW, h: ui.btnH, onPress: nextTrack },
        {
            id: 'seek_bar',
            x: ui.seekX,
            y: ui.seekY - 8,
            w: ui.seekW,
            h: ui.seekH + 16,
            onPress: () => { },
        },
        { id: 'vol_down', x: ui.volDownX, y: ui.volY, w: ui.volBtnW, h: ui.volBtnH, onPress: () => adjustVolume(-VOLUME_STEP) },
        { id: 'vol_up', x: ui.volUpX, y: ui.volY, w: ui.volBtnW, h: ui.volBtnH, onPress: () => adjustVolume(VOLUME_STEP) },
    ], [ui, prevTrack, togglePlay, nextTrack, adjustVolume]);
    const onTouch = (0, react_1.useCallback)((x, y) => {
        const now = Date.now();
        if (now - lastTapRef.current < 80)
            return;
        lastTapRef.current = now;
        for (const z of hitZones) {
            if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) {
                if (z.id === 'seek_bar') {
                    setProgressByX(x, ui.seekX, ui.seekW);
                }
                else {
                    z.onPress();
                }
                return;
            }
        }
    }, [hitZones, setProgressByX, ui.seekX, ui.seekW]);
    // Touch input
    (0, react_1.useEffect)(() => {
        try {
            const reader = new react_drm_1.TouchReader();
            touchReaderRef.current = reader;
            reader.start(onTouch);
        }
        catch (_) {
            touchReaderRef.current = null;
        }
        return () => {
            touchReaderRef.current?.stop();
            touchReaderRef.current = null;
        };
    }, [onTouch]);
    // Keyboard input fallback
    (0, react_1.useEffect)(() => {
        if (!process.stdin.isTTY)
            return;
        process.stdin.setRawMode(true);
        process.stdin.resume();
        const handler = (chunk) => {
            if (chunk[0] === 3)
                process.exit(0); // Ctrl+C
            // Arrow keys: ESC [ A/B/C/D
            if (chunk.length === 3 && chunk[0] === 27 && chunk[1] === 91) {
                if (chunk[2] === 65)
                    adjustVolume(VOLUME_STEP); // up
                if (chunk[2] === 66)
                    adjustVolume(-VOLUME_STEP); // down
                if (chunk[2] === 67)
                    seekBy(SEEK_STEP_SEC); // right
                if (chunk[2] === 68)
                    seekBy(-SEEK_STEP_SEC); // left
                return;
            }
            const key = chunk.toString('utf8');
            if (key === ' ')
                togglePlay();
            else if (key === 'j' || key === 'J')
                prevTrack();
            else if (key === 'l' || key === 'L')
                nextTrack();
            else if (key === '+' || key === '=')
                adjustVolume(VOLUME_STEP);
            else if (key === '-' || key === '_')
                adjustVolume(-VOLUME_STEP);
            else if (key === 'h' || key === 'H')
                seekBy(-SEEK_STEP_SEC);
            else if (key === 'k' || key === 'K')
                seekBy(SEEK_STEP_SEC);
        };
        process.stdin.on('data', handler);
        return () => { process.stdin.off('data', handler); };
    }, [adjustVolume, prevTrack, nextTrack, seekBy, togglePlay]);
    (0, react_1.useEffect)(() => {
        return () => {
            if (flashTimerRef.current)
                clearTimeout(flashTimerRef.current);
        };
    }, []);
    const progressRatio = clamp(positionSec / track.duration, 0, 1);
    const progressW = Math.round(ui.seekW * progressRatio);
    const btnColor = (id, base, active) => {
        if (flashZone === id)
            return active;
        return base;
    };
    const playGlyph = playing ? '||' : '>';
    return (react_1.default.createElement(react_drm_1.Box, { x: 0, y: 0, width: width, height: height, color: "#0b1020" },
        react_1.default.createElement(react_drm_1.Box, { x: 0, y: 0, width: width, height: height, color: "#111827" }),
        react_1.default.createElement(react_drm_1.Box, { x: 0, y: 0, width: width, height: 3, color: "#22d3ee" }),
        react_1.default.createElement(react_drm_1.Box, { x: 0, y: height - 3, width: width, height: 3, color: "#fb7185" }),
        react_1.default.createElement(react_drm_1.Box, { x: 0, y: 0, width: ui.leftW, height: height, color: "#1f2937" }),
        react_1.default.createElement(react_drm_1.Text, { x: 12, y: 6, color: "#cccccc", fontSize: 18, fontFamily: "monospace" }, "NOW"),
        react_1.default.createElement(react_drm_1.Text, { x: 64, y: 6, color: "#f59e0b", fontSize: 18, fontFamily: "monospace" }, track.title),
        react_1.default.createElement(react_drm_1.Text, { x: 12, y: 30, color: "#93c5fd", fontSize: 16, fontFamily: "monospace" }, track.artist),
        react_1.default.createElement(react_drm_1.Box, { x: ui.prevX, y: ui.btnY, width: ui.btnW, height: ui.btnH, color: btnColor('prev', '#111827', '#0f766e') },
            react_1.default.createElement(react_drm_1.Text, { x: 24, y: 20, color: "#d1fae5", fontSize: 20, fontFamily: "monospace" }, '<<')),
        react_1.default.createElement(react_drm_1.Box, { x: ui.playX, y: ui.btnY, width: ui.btnW, height: ui.btnH, color: btnColor('play', '#111827', '#a855f7') },
            react_1.default.createElement(react_drm_1.Text, { x: 30, y: 20, color: "#f5d0fe", fontSize: 20, fontFamily: "monospace" }, playGlyph)),
        react_1.default.createElement(react_drm_1.Box, { x: ui.nextX, y: ui.btnY, width: ui.btnW, height: ui.btnH, color: btnColor('next', '#111827', '#0f766e') },
            react_1.default.createElement(react_drm_1.Text, { x: 24, y: 20, color: "#d1fae5", fontSize: 20, fontFamily: "monospace" }, '>>')),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX - 2, y: 0, width: ui.seekW + 4, height: height, color: "#0f172a" }),
        react_1.default.createElement(react_drm_1.Text, { x: ui.seekX + 6, y: 4, color: "#cbd5e1", fontSize: 14, fontFamily: "monospace" }, `${fmtTime(positionSec)} / ${fmtTime(track.duration)}`),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX, y: ui.seekY, width: ui.seekW, height: ui.seekH, color: "#1e293b" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX, y: ui.seekY, width: progressW, height: ui.seekH, color: btnColor('seek_bar', '#22d3ee', '#f43f5e') }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX + progressW - 2, y: ui.seekY - 2, width: 4, height: ui.seekH + 4, color: "#f8fafc" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX + Math.floor(ui.seekW * 0.25), y: ui.seekY, width: 1, height: ui.seekH, color: "#334155" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX + Math.floor(ui.seekW * 0.50), y: ui.seekY, width: 1, height: ui.seekH, color: "#334155" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.seekX + Math.floor(ui.seekW * 0.75), y: ui.seekY, width: 1, height: ui.seekH, color: "#334155" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.rightX, y: 0, width: width - ui.rightX, height: height, color: "#111827" }),
        react_1.default.createElement(react_drm_1.Text, { x: ui.rightX + 10, y: 8, color: "#cccccc", fontSize: 18, fontFamily: "monospace" }, "VOL"),
        react_1.default.createElement(react_drm_1.Text, { x: ui.rightX + 70, y: 8, color: "#fda4af", fontSize: 18, fontFamily: "monospace" }, `${volume}%`),
        react_1.default.createElement(react_drm_1.Box, { x: ui.rightX + 10, y: 34, width: 150, height: 10, color: "#1e293b" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.rightX + 10, y: 34, width: Math.round(150 * (volume / 100)), height: 10, color: "#fb7185" }),
        react_1.default.createElement(react_drm_1.Box, { x: ui.volDownX, y: ui.volY, width: ui.volBtnW, height: ui.volBtnH, color: btnColor('vol_down', '#1f2937', '#7c2d12') },
            react_1.default.createElement(react_drm_1.Text, { x: 30, y: 20, color: "#ffedd5", fontSize: 22, fontFamily: "monospace" }, "-")),
        react_1.default.createElement(react_drm_1.Box, { x: ui.volUpX, y: ui.volY, width: ui.volBtnW, height: ui.volBtnH, color: btnColor('vol_up', '#1f2937', '#166534') },
            react_1.default.createElement(react_drm_1.Text, { x: 30, y: 20, color: "#dcfce7", fontSize: 22, fontFamily: "monospace" }, "+"))));
}
