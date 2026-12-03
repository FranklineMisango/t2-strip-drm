"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hyprland = void 0;
exports.findHyprDir = findHyprDir;
const net_1 = __importDefault(require("net"));
const fs_1 = __importDefault(require("fs"));
const types_1 = require("./types");
// Auto-discover the Hyprland instance dir — works even when running as root
// (where HYPRLAND_INSTANCE_SIGNATURE may not be in the environment).
// Also used by detect.ts as the "is Hyprland running" probe.
function findHyprDir() {
    const sig = process.env.HYPRLAND_INSTANCE_SIGNATURE;
    const runtime = process.env.XDG_RUNTIME_DIR ?? '/run/user/1000';
    const bases = [`${runtime}/hypr`, '/tmp/hypr'];
    for (const base of bases) {
        // If we know the signature, try it directly first.
        if (sig) {
            const dir = `${base}/${sig}`;
            try {
                fs_1.default.accessSync(`${dir}/.socket2.sock`);
                return dir;
            }
            catch { /**/ }
        }
        // Otherwise scan for the first directory that has a socket.
        try {
            for (const entry of fs_1.default.readdirSync(base)) {
                const dir = `${base}/${entry}`;
                try {
                    fs_1.default.accessSync(`${dir}/.socket2.sock`);
                    return dir;
                }
                catch { /**/ }
            }
        }
        catch { /**/ }
    }
    return null;
}
function queryActiveWindow(dir) {
    return new Promise(resolve => {
        const cmd = net_1.default.createConnection(`${dir}/.socket.sock`);
        let buf = '';
        cmd.write('j/activewindow'); // 'j' prefix = JSON output (like hyprctl -j)
        cmd.on('data', (c) => { buf += c.toString(); });
        cmd.on('end', () => {
            try {
                const json = JSON.parse(buf);
                resolve(json.class !== undefined
                    ? { class: json.class ?? '', title: json.title ?? '', pid: json.pid ?? 0 }
                    : types_1.EMPTY);
            }
            catch {
                resolve(types_1.EMPTY);
            }
        });
        cmd.on('error', () => resolve(types_1.EMPTY));
    });
}
exports.hyprland = {
    name: 'hyprland',
    async start(push) {
        const dir = findHyprDir();
        if (!dir)
            return null;
        let alive = true;
        const refresh = () => queryActiveWindow(dir).then(w => { if (alive)
            push(w); });
        // Fetch the window that is already focused right now.
        refresh();
        // Focus-change events carry class/title but not pid, so each event
        // triggers a one-shot command-socket query for the full picture.
        const ev = net_1.default.createConnection(`${dir}/.socket2.sock`);
        let carry = '';
        ev.on('data', (chunk) => {
            carry += chunk.toString('utf8');
            const lines = carry.split('\n');
            carry = lines.pop() ?? '';
            if (lines.some(l => l.startsWith('activewindow>>') || l.startsWith('windowtitle>>')))
                refresh();
        });
        ev.on('error', () => { });
        return () => { alive = false; ev.destroy(); };
    },
};
