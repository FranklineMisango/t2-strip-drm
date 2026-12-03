export interface CustomLayerBridgeHandle {
    stop(): void;
}
/**
 * Local Unix-socket server config-gui's main process connects to as a
 * client — the transport for the "virtual mouse" drag stream (config-gui
 * has no on-screen Touch Bar of its own; this is how a drag it starts
 * becomes a ghost widget moving on the real Touch Bar). Mirrors the shape of
 * src/dev/preview-server.ts's WS server, just over a Unix socket instead of
 * TCP since both ends are always on the same machine.
 */
export declare function startCustomLayerBridge(): CustomLayerBridgeHandle;
