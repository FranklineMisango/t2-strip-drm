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
exports.Piano = Piano;
const react_1 = __importStar(require("react"));
const child_process_1 = require("child_process");
const fs_1 = __importDefault(require("fs"));
const react_drm_1 = require("react-drm");
const suspend_1 = require("../lib/services/suspend");
const react_drm_2 = require("react-drm");
const log = (0, react_drm_2.createLogger)('piano');
// ── Audio ─────────────────────────────────────────────────────────────────────
const SF2_PATHS = [
    '/usr/share/soundfonts/FluidR3_GM.sf2',
    '/usr/share/sounds/sf2/FluidR3_GM.sf2',
    '/usr/share/soundfonts/default.sf2',
];
const PULSE_ENV = {
    ...process.env,
    XDG_RUNTIME_DIR: '/run/user/1000',
    PULSE_SERVER: 'unix:/run/user/1000/pulse/native',
};
class FluidSynth {
    proc = null;
    ready = false;
    queue = [];
    constructor(sf2) {
        try {
            this.proc = (0, child_process_1.spawn)('fluidsynth', ['-a', 'pulseaudio', '-g', '2.0', '-R', '0.6', '-C', '0', '-q', sf2], {
                stdio: ['pipe', 'ignore', 'ignore'],
                env: PULSE_ENV,
            });
            this.proc.on('error', () => { this.proc = null; });
            this.proc.on('exit', () => { this.proc = null; });
            setTimeout(() => {
                this.ready = true;
                this.write('prog 0 0');
                this.queue.forEach(c => this.write(c));
                this.queue = [];
            }, 350);
        }
        catch {
            this.proc = null;
        }
    }
    write(line) { this.proc?.stdin?.write(line + '\n'); }
    send(line) { if (!this.ready) {
        this.queue.push(line);
        return;
    } this.write(line); }
    on(midi, vel = 100) { this.send(`noteon 0 ${midi} ${vel}`); }
    off(midi) { this.send(`noteoff 0 ${midi} 0`); }
    destroy() { this.proc?.stdin?.end(); this.proc?.kill(); }
}
const sf2 = SF2_PATHS.find(p => { try {
    fs_1.default.accessSync(p);
    return true;
}
catch {
    return false;
} });
if (!sf2)
    log.warn('no soundfont found — running silently');
// fluidsynth holds a running PipeWire stream to the T2 speakers (apple_bce) for
// its whole life, and any open stream during suspend-fix-t2's `rmmod -f apple-bce`
// oopses the kernel (pipewire in iowrite32, observed 2026-06-12). Spawn it only
// while a Piano is mounted — never at import time. Refcounted because layer
// transitions keep the outgoing panel instance alive while the next one mounts.
let synth = null;
let synthUsers = 0;
function acquireSynth() {
    synthUsers++;
    if (!synth && sf2)
        synth = new FluidSynth(sf2);
}
function releaseSynth() {
    synthUsers--;
    if (synthUsers > 0)
        return;
    synthUsers = 0;
    synth?.destroy();
    synth = null;
}
// A piano open across a system suspend would keep its PipeWire stream alive
// into the apple-bce teardown (kernel Oops) — kill the synth before sleep and
// bring it back for the still-mounted piano on resume.
(0, suspend_1.registerSuspendHooks)('piano-audio', {
    onSleep: () => { synth?.destroy(); synth = null; },
    onResume: () => { if (synthUsers > 0 && !synth && sf2)
        synth = new FluidSynth(sf2); },
});
const RELEASE_MS = 500;
// ── Piano geometry ────────────────────────────────────────────────────────────
//
//  Key dimensions scale to fill `width` across 21 white keys (local coordinates).
//  White key:  keyW × 58 px  (KEY_Y=1 → 1px top/bottom strip)
//  Black key:  bkW  × 36 px  (~40% of white key width)
//
//  Hit test uses local coordinates (0-based from Piano's left edge).
const OCT_START = 3;
const OCT_COUNT = 3; // C3 – B5  (21 white keys)
const KEY_H = 58;
const KEY_Y = 1;
const BK_H = 36;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMA = [
    [0, true], [1, false], [2, true], [3, false], [4, true],
    [5, true], [6, false], [7, true], [8, false], [9, true], [10, false], [11, true],
];
function buildKeys(pianoX, keyW, bkW) {
    const keys = [];
    for (let oct = OCT_START; oct < OCT_START + OCT_COUNT; oct++) {
        const wb = (oct - OCT_START) * 7;
        let wi = 0;
        for (const [semi, white] of CHROMA) {
            const midi = (oct + 1) * 12 + semi;
            const label = NOTE_NAMES[semi] + oct;
            if (white) {
                keys.push({ label, midi, white: true,
                    x: pianoX + (wb + wi) * keyW, w: keyW - 1, h: KEY_H });
                wi++;
            }
            else {
                const prevX = pianoX + (wb + wi - 1) * keyW;
                keys.push({ label, midi, white: false,
                    x: prevX + keyW - Math.floor(bkW / 2), w: bkW, h: BK_H });
            }
        }
    }
    return keys;
}
function hitTest(whiteKeys, blackKeys, x, y) {
    if (y > KEY_Y + BK_H) {
        for (const k of whiteKeys)
            if (x >= k.x && x < k.x + k.w)
                return k;
        return null;
    }
    for (const k of blackKeys)
        if (x >= k.x && x < k.x + k.w)
            return k;
    for (const k of whiteKeys)
        if (x >= k.x && x < k.x + k.w)
            return k;
    return null;
}
// ── Component ─────────────────────────────────────────────────────────────────
function Piano({ width, height }) {
    const keyW = Math.floor(width / 21);
    const bkW = Math.round(keyW * 0.4);
    const pianoX = Math.floor((width - 21 * keyW) / 2);
    const allKeys = (0, react_1.useMemo)(() => buildKeys(pianoX, keyW, bkW), [pianoX, keyW, bkW]);
    const whiteKeys = (0, react_1.useMemo)(() => allKeys.filter(k => k.white), [allKeys]);
    const blackKeys = (0, react_1.useMemo)(() => allKeys.filter(k => !k.white), [allKeys]);
    // Used to convert screen touch coordinates → local (Piano-relative) coordinates.
    const rootRef = (0, react_1.useRef)(null);
    const layoutCtx = (0, react_1.useContext)(react_drm_1.LayoutContext);
    const [active, setActive] = (0, react_1.useState)(new Set());
    const touchMidi = (0, react_1.useRef)(null);
    const decayTimer = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        acquireSynth();
        return releaseSynth;
    }, []);
    const noteOn = (0, react_1.useCallback)((midi) => {
        if (decayTimer.current) {
            clearTimeout(decayTimer.current);
            decayTimer.current = null;
        }
        synth?.on(midi);
        setActive(new Set([midi]));
    }, []);
    const noteOff = (0, react_1.useCallback)((midi) => {
        setActive(new Set());
        if (decayTimer.current)
            clearTimeout(decayTimer.current);
        decayTimer.current = setTimeout(() => {
            synth?.off(midi);
            decayTimer.current = null;
        }, RELEASE_MS);
    }, []);
    const toLocal = (0, react_1.useCallback)((screenX) => {
        const lb = rootRef.current ? layoutCtx.current.get(rootRef.current) : null;
        return screenX - (lb?.x ?? 0);
    }, [layoutCtx]);
    const press = (0, react_1.useCallback)((sx, y) => {
        const key = hitTest(whiteKeys, blackKeys, toLocal(sx), y);
        if (!key)
            return;
        touchMidi.current = key.midi;
        noteOn(key.midi);
    }, [whiteKeys, blackKeys, toLocal, noteOn]);
    const slide = (0, react_1.useCallback)((sx, y) => {
        const key = hitTest(whiteKeys, blackKeys, toLocal(sx), y);
        if (!key || key.midi === touchMidi.current)
            return;
        if (touchMidi.current !== null)
            noteOff(touchMidi.current);
        touchMidi.current = key.midi;
        noteOn(key.midi);
    }, [whiteKeys, blackKeys, toLocal, noteOn, noteOff]);
    const release = (0, react_1.useCallback)(() => {
        if (touchMidi.current !== null)
            noteOff(touchMidi.current);
        touchMidi.current = null;
    }, [noteOff]);
    (0, react_1.useEffect)(() => () => {
        if (decayTimer.current)
            clearTimeout(decayTimer.current);
    }, []);
    // ── Render ──────────────────────────────────────────────────────────────────
    return (react_1.default.createElement(react_drm_1.Box, { ref: rootRef, style: { flex: 1 }, color: "#080810" },
        whiteKeys.map(k => {
            const on = active.has(k.midi);
            const lx = (sz) => Math.max(2, Math.floor((k.w - k.label.length * sz) / 2));
            return (react_1.default.createElement(react_drm_1.Box, { key: k.label, x: k.x, y: KEY_Y, width: k.w, height: k.h, color: on ? '#f59e0b' : '#c8cdd4', borderColor: on ? '#b45309' : '#7a8899', borderWidth: 1 },
                react_1.default.createElement(react_drm_1.Text, { x: lx(on ? 10 : 8), y: on ? Math.floor(KEY_H / 2) - 9 : KEY_H - 16, color: on ? '#7c2d12' : '#6b7280', fontSize: on ? 16 : 13, fontFamily: "monospace" }, k.label)));
        }),
        blackKeys.map(k => {
            const on = active.has(k.midi);
            return (react_1.default.createElement(react_1.default.Fragment, { key: k.label },
                react_1.default.createElement(react_drm_1.Box, { x: k.x, y: KEY_Y, width: k.w, height: k.h, color: on ? '#7c3aed' : '#0c0c14', borderColor: on ? '#a78bfa' : '#22223a', borderWidth: 1 }),
                react_1.default.createElement(react_drm_1.Box, { x: k.x + 1, y: KEY_Y + 1, width: k.w - 2, height: 2, color: on ? '#9d4ff7' : '#1e1e2e' }),
                react_1.default.createElement(react_drm_1.Text, { x: k.x + Math.max(1, Math.floor((k.w - k.label.length * 6.5) / 2)), y: KEY_Y + BK_H - 13, color: on ? '#e9d5ff' : '#4a4a80', fontSize: 11, fontFamily: "monospace" }, k.label)));
        }),
        react_1.default.createElement(react_drm_1.Button, { style: { position: 'absolute', left: 0, top: 0 }, width: width, height: height, color: "transparent", activeColor: "transparent", onTouchStart: press, onTouchMove: slide, onTouchEnd: release })));
}
