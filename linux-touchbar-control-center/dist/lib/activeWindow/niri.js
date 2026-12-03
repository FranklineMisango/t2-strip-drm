"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.niri = void 0;
exports.findNiriSocket = findNiriSocket;
const net_1 = __importDefault(require("net"));
const fs_1 = __importDefault(require("fs"));
const types_1 = require("./types");
// Locate the niri IPC socket. $NIRI_SOCKET is the fast path; fall back to
// scanning the runtime dir (sudo strips the env var) for niri's
// `niri.<wayland-display>.<pid>.sock` naming. Also used by detect.ts as the
// "is niri running" probe.
function findNiriSocket() {
    const sock = process.env.NIRI_SOCKET;
    if (sock) {
        try {
            fs_1.default.accessSync(sock);
            return sock;
        }
        catch { /**/ }
    }
    const runtime = process.env.XDG_RUNTIME_DIR ?? '/run/user/1000';
    try {
        const match = fs_1.default.readdirSync(runtime).find(f => /^niri\..*\.sock$/.test(f));
        if (match)
            return `${runtime}/${match}`;
    }
    catch { /**/ }
    return null;
}
function toActive(w) {
    return { class: w.app_id ?? '', title: w.title ?? '', pid: w.pid ?? 0 };
}
exports.niri = {
    name: 'niri',
    async start(push) {
        const sockPath = findNiriSocket();
        if (!sockPath)
            return null;
        let alive = true;
        // A single EventStream connection carries everything: niri replies
        // {"Ok":"Handled"}, dumps every window via WindowsChanged (each flagged
        // is_focused), then streams WindowOpenedOrChanged / WindowClosed /
        // WindowFocusChanged. Tracking the window map locally means focus changes
        // never need a follow-up query — title and pid are already in hand.
        const sock = net_1.default.createConnection(sockPath);
        sock.write('"EventStream"\n');
        const windows = new Map();
        let focusedId = null;
        let carry = '';
        const emit = () => {
            if (!alive)
                return;
            const w = focusedId != null ? windows.get(focusedId) : undefined;
            push(w ? toActive(w) : types_1.EMPTY);
        };
        sock.on('data', (chunk) => {
            carry += chunk.toString('utf8');
            const lines = carry.split('\n');
            carry = lines.pop() ?? '';
            for (const line of lines) {
                if (!line.trim())
                    continue;
                let msg;
                try {
                    msg = JSON.parse(line);
                }
                catch {
                    continue;
                }
                if (msg.WindowsChanged) {
                    windows.clear();
                    focusedId = null;
                    for (const w of msg.WindowsChanged.windows) {
                        windows.set(w.id, w);
                        if (w.is_focused)
                            focusedId = w.id;
                    }
                    emit();
                }
                else if (msg.WindowOpenedOrChanged) {
                    const w = msg.WindowOpenedOrChanged.window;
                    windows.set(w.id, w);
                    if (w.is_focused)
                        focusedId = w.id;
                    if (w.id === focusedId)
                        emit(); // title/app_id of the focused window may have changed
                }
                else if (msg.WindowClosed) {
                    const id = msg.WindowClosed.id;
                    windows.delete(id);
                    if (id === focusedId) {
                        focusedId = null;
                        emit();
                    }
                }
                else if (msg.WindowFocusChanged) {
                    focusedId = msg.WindowFocusChanged.id ?? null;
                    emit();
                }
            }
        });
        sock.on('error', () => { if (alive)
            push(types_1.EMPTY); });
        return () => { alive = false; sock.destroy(); };
    },
};
