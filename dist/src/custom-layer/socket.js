"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.customLayerSocketPath = customLayerSocketPath;
exports.encodeMessage = encodeMessage;
exports.createMessageReader = createMessageReader;
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
/**
 * Local-only IPC between config-gui's main process and the Touch Bar
 * process's Custom Layer bridge — a Unix domain socket rather than a TCP
 * port, since neither side needs to be reachable off-machine. XDG_RUNTIME_DIR
 * is per-user and tmpfs-backed (cleaned up on logout); os.tmpdir() covers
 * environments where it isn't set.
 */
function customLayerSocketPath() {
    const runtimeDir = process.env.XDG_RUNTIME_DIR || node_os_1.default.tmpdir();
    return node_path_1.default.join(runtimeDir, 'react-drm-custom-layer.sock');
}
/** Encodes one message as a newline-delimited JSON frame. */
function encodeMessage(message) {
    return `${JSON.stringify(message)}\n`;
}
/**
 * Buffers arbitrary chunk boundaries back into whole newline-delimited JSON
 * messages. Returns a function to feed chunks into; parsed messages are
 * reported via onMessage as they complete. Malformed lines are dropped
 * rather than tearing down the connection.
 */
function createMessageReader(onMessage) {
    let buffer = '';
    return (chunk) => {
        buffer += chunk.toString('utf8');
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, newlineIndex);
            buffer = buffer.slice(newlineIndex + 1);
            if (!line)
                continue;
            try {
                onMessage(JSON.parse(line));
            }
            catch {
                // Ignore a malformed frame rather than dropping the connection.
            }
        }
    };
}
