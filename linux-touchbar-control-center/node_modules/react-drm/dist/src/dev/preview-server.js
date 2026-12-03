"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startPreviewServer = startPreviewServer;
const http_1 = __importDefault(require("http"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const ws_1 = require("ws");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('preview-server');
// Wire protocol: every WS message is binary — a 16-byte header (width,
// height, stride, format as uint32 LE) followed by raw pixel bytes. Format 1
// = RGBA8888, already converted from Cairo's native byte order by
// PreviewDisplay/getFrameBuffer (see native/src/binding.cpp). Self-describing
// so the browser never has to guess dimensions or assume ARGB == RGBA.
const FORMAT_RGBA8888 = 1;
const HEADER_BYTES = 16;
// A frame is dropped for a client rather than queued once its socket buffer
// backs up past this — bounded memory over exact frame delivery.
const MAX_BUFFERED_BYTES = 1 << 20;
const PAGE_PATH = path_1.default.join(__dirname, 'preview-page.html');
/**
 * Serves the browser dev-preview page and streams PreviewDisplay's Cairo
 * framebuffer to it over WebSocket, forwarding the browser's simulated
 * touch input back into the same touchStart/Move/End API real Touch Bar
 * hardware drives (RenderResult from render()/renderHot()).
 */
function startPreviewServer(display, input, options = {}) {
    const port = options.port ?? (Number(process.env.REACT_DRM_PREVIEW_PORT) || 8787);
    const host = options.host ?? '127.0.0.1';
    const page = fs_1.default.readFileSync(PAGE_PATH);
    const httpServer = http_1.default.createServer((req, res) => {
        if (req.url === '/' || req.url === '/index.html') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(page);
            return;
        }
        res.writeHead(404);
        res.end('not found');
    });
    const wss = new ws_1.WebSocketServer({ server: httpServer, path: '/ws' });
    let lastFrame = null;
    function frameMessage(rgba, width, height) {
        const header = Buffer.alloc(HEADER_BYTES);
        header.writeUInt32LE(width, 0);
        header.writeUInt32LE(height, 4);
        header.writeUInt32LE(width * 4, 8); // PreviewDisplay buffers are always tightly packed
        header.writeUInt32LE(FORMAT_RGBA8888, 12);
        return Buffer.concat([header, rgba]);
    }
    // Fires once per completed native render — renderer.ts already rate-caps
    // and dedups blits upstream (RenderOptions.flushFps), so there's no need
    // for a second throttle here; this only guards against a slow WS client.
    display.onFrame = (rgba, width, height) => {
        const msg = frameMessage(rgba, width, height);
        lastFrame = msg;
        for (const client of wss.clients) {
            if (client.readyState !== ws_1.WebSocket.OPEN)
                continue;
            if (client.bufferedAmount > MAX_BUFFERED_BYTES)
                continue;
            client.send(msg, { binary: true });
        }
    };
    wss.on('connection', (ws) => {
        if (lastFrame)
            ws.send(lastFrame, { binary: true });
        ws.on('message', (data) => {
            let msg;
            try {
                msg = JSON.parse(data.toString());
            }
            catch {
                return;
            }
            if (typeof msg.x !== 'number' || typeof msg.y !== 'number')
                return;
            const x = Math.max(0, Math.min(display.width - 1, Math.round(msg.x)));
            const y = Math.max(0, Math.min(display.height - 1, Math.round(msg.y)));
            switch (msg.type) {
                case 'touchstart':
                    input.touchStart(x, y);
                    break;
                case 'touchmove':
                    input.touchMove(x, y);
                    break;
                case 'touchend':
                    input.touchEnd(x, y);
                    break;
            }
        });
    });
    httpServer.listen(port, host, () => {
        log.info(`running at http://${host}:${port}`);
    });
    return {
        url: `http://${host}:${port}`,
        stop() {
            display.onFrame = undefined;
            for (const client of wss.clients)
                client.terminate();
            wss.close();
            httpServer.close();
        },
    };
}
