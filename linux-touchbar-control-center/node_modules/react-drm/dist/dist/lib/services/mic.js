"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readMicMuted = readMicMuted;
exports.toggleMicMute = toggleMicMute;
const child_process_1 = require("child_process");
const volume_1 = require("./volume");
// Same wpctl-preferred/pactl-fallback pattern as volume.ts, targeting the
// default input (source) instead of the default output (sink).
function hasWpctl() {
    try {
        (0, child_process_1.execFileSync)('wpctl', ['--help'], { encoding: 'utf8', env: volume_1.PW_ENV });
        return true;
    }
    catch {
        return false;
    }
}
const USE_WPCTL = hasWpctl();
function readMicMuted() {
    try {
        if (USE_WPCTL) {
            const out = (0, child_process_1.execFileSync)('wpctl', ['get-volume', '@DEFAULT_AUDIO_SOURCE@'], { encoding: 'utf8', env: volume_1.PW_ENV });
            return out.includes('[MUTED]');
        }
        else {
            const out = (0, child_process_1.execFileSync)('pactl', ['get-source-mute', '@DEFAULT_SOURCE@'], { encoding: 'utf8' });
            return /Mute:\s*yes/.test(out);
        }
    }
    catch {
        return false;
    }
}
function toggleMicMute(done) {
    if (USE_WPCTL) {
        (0, child_process_1.execFile)('wpctl', ['set-mute', '@DEFAULT_AUDIO_SOURCE@', 'toggle'], { env: volume_1.PW_ENV }, (err) => { if (err)
            console.error('[mic] wpctl:', err.message); done(); });
    }
    else {
        (0, child_process_1.execFile)('pactl', ['set-source-mute', '@DEFAULT_SOURCE@', 'toggle'], (err) => { if (err)
            console.error('[mic] pactl:', err.message); done(); });
    }
}
