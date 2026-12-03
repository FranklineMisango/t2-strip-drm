"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PW_ENV = void 0;
exports.readVolume = readVolume;
exports.getVolumeLastWriteAt = getVolumeLastWriteAt;
exports.applyVolume = applyVolume;
const child_process_1 = require("child_process");
// When running as root the session socket isn't inherited — pass it explicitly.
exports.PW_ENV = {
    ...process.env,
    XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR ?? '/run/user/1000',
    PIPEWIRE_REMOTE: process.env.PIPEWIRE_REMOTE ?? '/run/user/1000/pipewire-0',
};
function hasWpctl() {
    try {
        (0, child_process_1.execFileSync)('wpctl', ['--help'], { encoding: 'utf8', env: exports.PW_ENV });
        return true;
    }
    catch {
        return false;
    }
}
const USE_WPCTL = hasWpctl();
function readVolume() {
    try {
        if (USE_WPCTL) {
            const out = (0, child_process_1.execFileSync)('wpctl', ['get-volume', '@DEFAULT_AUDIO_SINK@'], { encoding: 'utf8', env: exports.PW_ENV });
            // "Volume: 0.50" or "Volume: 0.50 [MUTED]"
            const m = out.match(/Volume:\s*([\d.]+)/);
            return m ? Math.min(1, parseFloat(m[1])) : 0.5;
        }
        else {
            const out = (0, child_process_1.execFileSync)('pactl', ['get-sink-volume', '@DEFAULT_SINK@'], { encoding: 'utf8' });
            // "Volume: front-left: 65536 /  100% / ..."
            const m = out.match(/(\d+)%/);
            return m ? Math.min(1, parseInt(m[1]) / 100) : 0.5;
        }
    }
    catch {
        return 0.5;
    }
}
// Timestamp of the last slider write. The pactl-subscribe handler dead-bands
// against it: PipeWire/PulseAudio emits a sink-change event for our OWN
// writes, and the tail of a drag's queued write chain lands AFTER onTouchEnd
// cleared the drag guard — without the settle window the subscribe handler
// reads the not-yet-final value and snaps the slider back (jump-back bug).
let volumeLastWriteAt = 0;
function getVolumeLastWriteAt() { return volumeLastWriteAt; }
function applyVolume(pct, done) {
    volumeLastWriteAt = Date.now();
    const finish = (err) => {
        if (err)
            console.error(USE_WPCTL ? '[volume] wpctl:' : '[volume] pactl:', err.message);
        done();
    };
    // Unlike the keyboard volume keys, raw volume setters don't clear the mute
    // flag, so dragging the slider while muted would be silent. Unmute like the
    // DE mixer does (a drag to 0 stays mute, matching macOS).
    if (pct <= 0) {
        if (USE_WPCTL) {
            (0, child_process_1.execFile)('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', '0'], { env: exports.PW_ENV }, finish);
        }
        else {
            (0, child_process_1.execFile)('pactl', ['set-sink-volume', '@DEFAULT_SINK@', '0%'], finish);
        }
        return;
    }
    if (USE_WPCTL) {
        (0, child_process_1.execFile)('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', pct.toFixed(4)], { env: exports.PW_ENV }, (err) => {
            if (err)
                return finish(err);
            (0, child_process_1.execFile)('wpctl', ['set-mute', '@DEFAULT_AUDIO_SINK@', '0'], { env: exports.PW_ENV }, finish);
        });
    }
    else {
        (0, child_process_1.execFile)('pactl', ['set-sink-volume', '@DEFAULT_SINK@', `${Math.round(pct * 100)}%`], (err) => {
            if (err)
                return finish(err);
            (0, child_process_1.execFile)('pactl', ['set-sink-mute', '@DEFAULT_SINK@', '0'], finish);
        });
    }
}
