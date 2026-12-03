"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeyboardReaderWorker = void 0;
const worker_threads_1 = require("worker_threads");
const path_1 = require("path");
const workerPath = (0, path_1.join)(__dirname, '..', '..', '..', 'node_modules', 'react-drm', 'dist', 'src', 'native', 'keyboardWorker.js');
/**
 * KeyboardReader that runs in a Worker thread so that blocking evdev reads
 * on /dev/input/eventX cannot freeze the UI thread.
 */
class KeyboardReaderWorker {
    worker;
    listeners = new Set();
    stopped = false;
    constructor(devicePath) {
        this.worker = new worker_threads_1.Worker(workerPath, { workerData: { devicePath } });
        this.worker.on('message', (msg) => {
            if (msg.error) {
                console.error('[keyboardWorker] worker error:', msg.error);
                return;
            }
            if (this.stopped)
                return;
            if (msg.code !== undefined && msg.value !== undefined) {
                this.listeners.forEach((listener) => listener(msg.code, msg.value));
            }
        });
        this.worker.on('error', (err) => {
            console.error('[keyboardWorker] worker error:', err instanceof Error ? err.message : err);
        });
        this.worker.on('exit', (code) => {
            if (code !== 0 && !this.stopped) {
                console.error(`[keyboardWorker] worker exited with code ${code}`);
            }
        });
    }
    /** Subscribe to raw key events. Returns an unsubscribe function. */
    onKey(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    stop() {
        this.stopped = true;
        this.worker.terminate();
        this.listeners.clear();
    }
    isAlive() {
        return !this.stopped;
    }
}
exports.KeyboardReaderWorker = KeyboardReaderWorker;
