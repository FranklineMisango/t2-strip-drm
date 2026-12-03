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
exports.Clipboard = Clipboard;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const fa_1 = require("react-icons/fa");
const child_process_1 = require("child_process");
const POLL_MS = 2_000;
const MAX_LEN = 30;
function readClipboard() {
    return new Promise((resolve) => {
        const sudoUser = process.env.SUDO_USER;
        const sudoUid = process.env.SUDO_UID;
        const uid = typeof process.getuid === 'function' ? process.getuid() : 1000;
        if (uid === 0 && sudoUser && sudoUid) {
            const runtimeDir = `/run/user/${sudoUid}`;
            const env = [
                `XDG_RUNTIME_DIR=${runtimeDir}`,
                `DBUS_SESSION_BUS_ADDRESS=unix:path=${runtimeDir}/bus`,
                `DISPLAY=${process.env.DISPLAY ?? ':0'}`,
            ];
            const wayland = process.env.WAYLAND_DISPLAY;
            if (wayland)
                env.push(`WAYLAND_DISPLAY=${wayland}`);
            (0, child_process_1.execFile)('runuser', ['-u', sudoUser, '--', 'env', ...env, 'npx', 'clipboardy'], { timeout: 3000 }, (err, stdout) => {
                resolve(err ? '' : stdout.trim());
            });
        }
        else {
            (0, child_process_1.execFile)('npx', ['clipboardy'], { timeout: 3000 }, (err, stdout) => {
                resolve(err ? '' : stdout.trim());
            });
        }
    });
}
function Clipboard() {
    const [text, setText] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        let active = true;
        const poll = () => {
            readClipboard().then(t => { if (active)
                setText(t); });
        };
        poll();
        const id = setInterval(poll, POLL_MS);
        return () => { active = false; clearInterval(id); };
    }, []);
    const display = text.length > MAX_LEN ? text.slice(0, MAX_LEN) + '...' : text;
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(fa_1.FaClipboard, { style: { width: 14, height: 14 }, fill: "#94a3b8", stroke: "none" })),
        react_1.default.createElement(react_drm_1.Text, { style: { color: '#e5e7eb', fontSize: 13 } }, display || 'Empty')));
}
