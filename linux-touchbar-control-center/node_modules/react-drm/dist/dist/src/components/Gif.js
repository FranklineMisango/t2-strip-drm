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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toPremultBGRA = toPremultBGRA;
exports.Gif = Gif;
const react_1 = __importStar(require("react"));
const fs_1 = __importDefault(require("fs"));
const gifuct_js_1 = require("gifuct-js");
const invalidate_1 = require("../renderer/invalidate");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('Gif');
// Convert a straight RGBA canvas to the premultiplied BGRA that Cairo's ARGB32
// expects on little-endian (memory order B,G,R,A). GIF alpha is effectively
// 1-bit (0 or 255), so the common paths are exact copies; the general branch
// covers the rare partially-transparent pixel correctly.
function toPremultBGRA(rgba, w, h) {
    const out = Buffer.allocUnsafe(w * h * 4);
    for (let i = 0; i < w * h; i++) {
        const s = i * 4;
        const a = rgba[s + 3];
        if (a === 0) {
            out.writeUInt32LE(0, s);
        }
        else if (a === 255) {
            out[s] = rgba[s + 2]; // B
            out[s + 1] = rgba[s + 1]; // G
            out[s + 2] = rgba[s]; // R
            out[s + 3] = 255;
        }
        else {
            out[s] = Math.round(rgba[s + 2] * a / 255);
            out[s + 1] = Math.round(rgba[s + 1] * a / 255);
            out[s + 2] = Math.round(rgba[s] * a / 255);
            out[s + 3] = a;
        }
    }
    return out;
}
// Decode a GIF to full-canvas frames. GIF frames are patches over a persistent
// canvas with a per-frame disposal method, so we composite each patch and
// snapshot the whole canvas — playback is then a plain buffer swap.
function decodeGif(buf) {
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const gif = (0, gifuct_js_1.parseGIF)(ab);
    const w = gif.lsd.width;
    const h = gif.lsd.height;
    const raw = (0, gifuct_js_1.decompressFrames)(gif, true);
    const canvas = new Uint8Array(w * h * 4); // transparent
    let prev = null;
    const frames = [];
    for (const f of raw) {
        if (f.disposalType === 3)
            prev = canvas.slice(); // restore-to-previous: save first
        const { width: pw, height: ph, top, left } = f.dims;
        const patch = f.patch;
        for (let row = 0; row < ph; row++) {
            const srcOff = row * pw * 4;
            const dstBase = ((top + row) * w + left) * 4;
            for (let col = 0; col < pw; col++) {
                const sp = srcOff + col * 4;
                const a = patch[sp + 3];
                if (a === 0)
                    continue; // transparent: keep the pixel underneath
                const dp = dstBase + col * 4;
                canvas[dp] = patch[sp];
                canvas[dp + 1] = patch[sp + 1];
                canvas[dp + 2] = patch[sp + 2];
                canvas[dp + 3] = a;
            }
        }
        frames.push({ data: toPremultBGRA(canvas, w, h), delay: f.delay > 0 ? f.delay : 100 });
        if (f.disposalType === 2) {
            // restore-to-background: clear just the patch region back to transparent
            for (let row = 0; row < ph; row++) {
                const o = ((top + row) * w + left) * 4;
                canvas.fill(0, o, o + pw * 4);
            }
        }
        else if (f.disposalType === 3 && prev) {
            canvas.set(prev);
        }
    }
    return { w, h, frames };
}
/**
 * Plays an animated GIF on the bar. Decoded once on mount; playback swaps the
 * current frame straight into the scene node and requests a repaint (the same
 * out-of-band path the spring adapter uses), so it never goes through React.
 *
 * A playing GIF deliberately does NOT count as user activity — the screen
 * saver can still dim/blank over it. While the screen is off, repaints are
 * dropped by the renderer, so the only cost is the (cheap) buffer swap.
 */
function Gif(props) {
    const { src, width, height, x, y, loop = true, playing = true, style } = props;
    const nodeRef = (0, react_1.useRef)(null);
    // Load, decode, and play in one effect so playback ALWAYS begins at frame 0:
    // the frame index lives in this run's closure, not a ref that survives
    // remounts/hot-reloads, and the loop is kicked off the moment decoding
    // finishes rather than racing a separate polling timer.
    (0, react_1.useEffect)(() => {
        let cancelled = false;
        let timer = null;
        const draw = (dec, i) => {
            const node = nodeRef.current;
            if (!node)
                return;
            const fr = dec.frames[i];
            node.frame = fr.data;
            node.frameW = dec.w;
            node.frameH = dec.h;
            (0, invalidate_1.invalidate)(false);
        };
        // Self-scheduling by each frame's own delay (GIFs aren't a fixed rate).
        const play = (dec, i) => {
            if (cancelled)
                return;
            draw(dec, i);
            const next = i + 1;
            if (next >= dec.frames.length && !loop)
                return; // hold on the last frame
            timer = setTimeout(() => play(dec, next % dec.frames.length), dec.frames[i].delay);
        };
        fs_1.default.promises.readFile(src)
            .then(buf => {
            if (cancelled)
                return;
            const dec = decodeGif(buf);
            if (dec.frames.length === 0)
                return;
            if (playing)
                play(dec, 0);
            else
                draw(dec, 0); // paused: show the first frame
        })
            .catch(e => log.warn('failed to load', src, e.message));
        return () => { cancelled = true; if (timer)
            clearTimeout(timer); };
    }, [src, playing, loop]);
    return react_1.default.createElement('gif_image', { ref: nodeRef, x, y, width, height, style });
}
