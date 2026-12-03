"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startCustomLayerBridge = startCustomLayerBridge;
const node_net_1 = __importDefault(require("node:net"));
const node_fs_1 = __importDefault(require("node:fs"));
const react_drm_1 = require("react-drm");
const store_1 = require("./store");
const router_registry_1 = require("../../lib/routes/router-registry");
const log = (0, react_drm_1.createLogger)('custom-layer-bridge');
/**
 * Local Unix-socket server config-gui's main process connects to as a
 * client — the transport for the "virtual mouse" drag stream (config-gui
 * has no on-screen Touch Bar of its own; this is how a drag it starts
 * becomes a ghost widget moving on the real Touch Bar). Mirrors the shape of
 * src/dev/preview-server.ts's WS server, just over a Unix socket instead of
 * TCP since both ends are always on the same machine.
 */
function startCustomLayerBridge() {
    const store = (0, store_1.getCustomLayerStore)();
    const socketPath = (0, react_drm_1.customLayerSocketPath)();
    // A stale socket file from an unclean shutdown blocks a fresh listen.
    try {
        node_fs_1.default.unlinkSync(socketPath);
    }
    catch { /* didn't exist */ }
    const clients = new Set();
    function stateMessage() {
        return { type: 'state', ...store.getState() };
    }
    function broadcastState() {
        const frame = (0, react_drm_1.encodeMessage)(stateMessage());
        for (const client of clients)
            client.write(frame);
    }
    const unsubscribe = store.subscribe(broadcastState);
    const server = node_net_1.default.createServer(socket => {
        clients.add(socket);
        socket.write((0, react_drm_1.encodeMessage)(stateMessage()));
        const feed = (0, react_drm_1.createMessageReader)(message => {
            switch (message.type) {
                case 'requestState':
                    socket.write((0, react_drm_1.encodeMessage)(stateMessage()));
                    break;
                case 'dragStart':
                    store.dragStart(message.widgetType);
                    // The Touch Bar is the only visible surface for this drag —
                    // config-gui has no on-screen preview of its own — so jump there
                    // if some other screen currently happens to be showing.
                    (0, router_registry_1.go)('custom-layer');
                    break;
                case 'dragMove':
                    store.dragMove(message.x, message.y);
                    break;
                case 'dragEnd':
                    store.dragEnd(message.commit);
                    break;
                case 'remove':
                    store.remove(message.id);
                    break;
                case 'resize':
                    store.resize(message.id, message.width);
                    break;
                case 'save':
                    store.save();
                    break;
                case 'reset':
                    store.reset();
                    break;
            }
        });
        socket.on('data', feed);
        socket.on('error', () => { });
        socket.on('close', () => clients.delete(socket));
    });
    server.on('error', e => log.error('custom-layer bridge error:', e instanceof Error ? e.message : e));
    server.listen(socketPath, () => log.info(`custom-layer bridge listening at ${socketPath}`));
    return {
        stop() {
            unsubscribe();
            for (const client of clients)
                client.destroy();
            server.close();
            try {
                node_fs_1.default.unlinkSync(socketPath);
            }
            catch { /* already gone */ }
        },
    };
}
