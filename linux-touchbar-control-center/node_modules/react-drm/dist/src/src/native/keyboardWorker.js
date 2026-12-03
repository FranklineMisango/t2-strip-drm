"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const worker_threads_1 = require("worker_threads");
const keyboard_1 = require("./keyboard");
try {
    const keyboard = new keyboard_1.KeyboardReader(worker_threads_1.workerData.devicePath);
    keyboard.onKey((code, value) => {
        worker_threads_1.parentPort?.postMessage({ code, value });
    });
}
catch (err) {
    try {
        worker_threads_1.parentPort?.postMessage({ error: err instanceof Error ? err.message : String(err) });
    }
    catch { }
    process.exitCode = 1;
}
