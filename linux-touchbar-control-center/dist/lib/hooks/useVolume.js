"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRACK_W = exports.readVolume = void 0;
exports.clampVolume = clampVolume;
exports.useVolumeControl = useVolumeControl;
const react_1 = require("react");
const jotai_1 = require("jotai");
const volume_1 = require("../../store/volume");
const volume_2 = require("../../lib/services/volume");
var volume_3 = require("../../lib/services/volume");
Object.defineProperty(exports, "readVolume", { enumerable: true, get: function () { return volume_3.readVolume; } });
/** Finger-px of horizontal travel that swings volume across its full 0–1 range. */
exports.TRACK_W = 700;
function clampVolume(v) {
    return Math.max(0, Math.min(1, v));
}
/**
 * Live volume plus a debounced writer to the audio backend. Shared via
 * `volumeAtom` so the audio slider layer and the splitted layer's volume
 * button (long-press-and-drag) stay in sync regardless of which one is
 * driving the change.
 */
function useVolumeControl() {
    const [vol, setVol] = (0, jotai_1.useAtom)(volume_1.volumeAtom);
    const busyRef = (0, react_1.useRef)(false);
    const queuedRef = (0, react_1.useRef)(null);
    function flush() {
        if (busyRef.current || queuedRef.current === null)
            return;
        const value = queuedRef.current;
        queuedRef.current = null;
        busyRef.current = true;
        (0, volume_2.applyVolume)(value, () => {
            busyRef.current = false;
            flush();
        });
    }
    function setVolume(v) {
        const clamped = clampVolume(v);
        setVol(clamped);
        queuedRef.current = clamped;
        flush();
    }
    // Reflects a value already applied externally (keyboard shortcut, another
    // app) — updates local/shared state only, no write-back to the backend.
    function syncVolume(v) {
        setVol(clampVolume(v));
    }
    return { vol, setVolume, syncVolume };
}
