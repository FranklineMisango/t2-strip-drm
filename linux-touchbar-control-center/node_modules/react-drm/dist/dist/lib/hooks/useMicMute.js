"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMicMute = useMicMute;
const react_1 = require("react");
const mic_1 = require("../../lib/services/mic");
const POLL_MS = 2000;
/**
 * Mic mute state plus a toggle — polls so it stays in sync with mute changes
 * from elsewhere (a keyboard shortcut, another app), same idea as volume's
 * syncVolume. The toggle updates local state optimistically so the tap feels
 * immediate rather than waiting on the next poll.
 */
function useMicMute() {
    const [muted, setMuted] = (0, react_1.useState)(() => (0, mic_1.readMicMuted)());
    const busyRef = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        const id = setInterval(() => {
            if (!busyRef.current)
                setMuted((0, mic_1.readMicMuted)());
        }, POLL_MS);
        return () => clearInterval(id);
    }, []);
    function toggle() {
        if (busyRef.current)
            return;
        busyRef.current = true;
        setMuted(m => !m);
        (0, mic_1.toggleMicMute)(() => { busyRef.current = false; });
    }
    return { muted, toggle };
}
