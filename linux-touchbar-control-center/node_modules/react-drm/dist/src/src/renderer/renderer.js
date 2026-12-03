"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = render;
const fs_1 = __importDefault(require("fs"));
const os_1 = __importDefault(require("os"));
const worker_threads_1 = require("worker_threads");
const react_1 = __importDefault(require("react"));
const reconciler_1 = require("./reconciler");
const invalidate_1 = require("./invalidate");
const spring_1 = require("../spring");
const serialize_1 = require("../scene/serialize");
const layout_yoga_1 = require("../scene/layout-yoga");
const inherit_1 = require("../scene/inherit");
const touch_registry_1 = require("../input/touch-registry");
const layout_context_1 = require("../scene/layout-context");
const display_context_1 = require("../scene/display-context");
const input_1 = require("../native/input");
const keyboard_1 = require("../native/keyboard");
const hardware_1 = require("../native/hardware");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('renderer');
const backlightLog = (0, logger_1.createLogger)('backlight');
const profileLog = (0, logger_1.createLogger)('profile');
// ── Input device helpers ──────────────────────────────────────────────────────
// Uses net.Socket (epoll-backed) with O_NONBLOCK instead of createReadStream
// (which uses the thread pool and starves when many devices are opened at once).
// Spawns a Worker thread that does a blocking fs.readSync loop on the character
// device.  Worker threads have their own OS thread — blocking there doesn't
// stall the libuv thread pool, so any number of devices can be monitored at once.
// Each read returns exactly one 24-byte input_event; the worker posts it as a
// Buffer to the main thread, which receives it via the normal event loop.
function openEvdevStream(dev, onData, onError, onOpen) {
    let active = true;
    let workerFd = null;
    const worker = new worker_threads_1.Worker(`
    const { workerData, parentPort } = require('worker_threads');
    const fs = require('fs');
    let fd;
    try { fd = fs.openSync(workerData.dev, 'r'); }
    catch (e) { parentPort.postMessage({ error: e.message }); process.exit(0); }
    parentPort.postMessage({ fd });
    const buf = Buffer.alloc(24);
    for (;;) {
      let n;
      try { n = fs.readSync(fd, buf, 0, 24, null); }
      catch { break; }
      if (n !== 24) break;
      const ab = new ArrayBuffer(24);
      new Uint8Array(ab).set(buf);
      parentPort.postMessage(ab, [ab]);
    }
    try { fs.closeSync(fd); } catch {}
  `, { eval: true, workerData: { dev } });
    worker.on('message', (msg) => {
        if (!active)
            return;
        if (msg instanceof ArrayBuffer) {
            onData(Buffer.from(msg));
            return;
        }
        if (typeof msg === 'object' && 'fd' in msg) {
            workerFd = msg.fd;
            onOpen?.();
            return;
        }
        onError(new Error(msg.error));
    });
    worker.on('error', (err) => { if (active)
        onError(err); });
    worker.on('exit', (code) => {
        if (active && code !== 0)
            onError(new Error(`evdev worker for ${dev} exited: ${code}`));
    });
    return () => {
        active = false;
        // Close the fd from the main thread — workers share the process fd table,
        // so this unblocks the readSync with EBADF and lets the worker exit cleanly.
        // Without this, process.exit() hangs waiting for the blocked worker threads.
        if (workerFd !== null) {
            try {
                fs_1.default.closeSync(workerFd);
            }
            catch { }
            workerFd = null;
        }
        worker.terminate();
    };
}
function parseEvdev(carry, chunk, onEvent) {
    const buf = carry.buf.length ? Buffer.concat([carry.buf, chunk]) : chunk;
    const count = Math.floor(buf.length / 24);
    for (let i = 0; i < count; i++) {
        const off = i * 24;
        onEvent(buf.readUInt16LE(off + 16), buf.readUInt16LE(off + 18), buf.readInt32LE(off + 20));
    }
    carry.buf = count * 24 < buf.length ? buf.slice(count * 24) : Buffer.alloc(0);
}
// ── evdev watcher (shared) ────────────────────────────────────────────────────
// watchPointer / watchKeyboard / watchLid were near-identical: enumerate evdev
// nodes, stream each through a worker, combine the stops. They now share this
// helper, which adds reopen retries so a node that hasn't re-enumerated yet after
// an apple-bce resume gets picked up once it appears:
//   • enumeration — if the device list is empty, retry up to INPUT_RETRY_MAX
//                   times on the INPUT_RETRY_MS cadence, then log and give up.
//   • per-device  — if a stream fails to open (or later dies), reopen that one
//                   device, bounded the same way; the budget resets on a clean
//                   open so a device that works then drops gets a fresh quota.
const INPUT_RETRY_MS = 3000; // matches the keyboard's RECONNECT_DELAY_MS
const INPUT_RETRY_MAX = 3; // → ~9s of reopen attempts before giving up
function watchEvdev(label, enumerate, onEvent) {
    const log = (0, logger_1.createLogger)(label);
    let stopped = false;
    let enumRetries = 0;
    let enumTimer = null;
    let hotplugTimer = null;
    let dirWatcher = null;
    const deviceStops = new Map();
    // Stream one device, reopening (bounded) if it fails to open or later dies.
    function openDevice(dev) {
        let attempts = 0;
        let streamStop = null;
        let retryTimer = null;
        function start() {
            if (stopped)
                return;
            const carry = { buf: Buffer.alloc(0) };
            streamStop = openEvdevStream(dev, chunk => parseEvdev(carry, chunk, onEvent), err => {
                if (stopped)
                    return;
                log.warn(`${dev}: ${err.message}`);
                if (streamStop) {
                    streamStop();
                    streamStop = null;
                }
                if (attempts < INPUT_RETRY_MAX) {
                    attempts++;
                    retryTimer = setTimeout(() => { retryTimer = null; start(); }, INPUT_RETRY_MS);
                }
                else {
                    log.warn(`${dev}: giving up after ${attempts} reopen attempts`);
                }
            }, () => { attempts = 0; });
        }
        start();
        deviceStops.set(dev, () => {
            if (retryTimer) {
                clearTimeout(retryTimer);
                retryTimer = null;
            }
            if (streamStop) {
                streamStop();
                streamStop = null;
            }
        });
    }
    // Open devices that have appeared and drop ones that vanished. Runs on initial
    // bring-up and on every /dev/input change, so a mouse plugged in later, dock
    // devices that enumerate after startup, and post-resume renumbering are all
    // picked up — not just whatever existed the instant the watcher started.
    function reconcile(initial) {
        if (stopped)
            return;
        let devices = [];
        try {
            devices = enumerate();
        }
        catch { /**/ }
        if (devices.length === 0) {
            // Nothing yet — retry on the bring-up cadence, but only during the initial
            // window; after that the /dev/input watcher drives re-checks on hotplug.
            if (initial && enumRetries < INPUT_RETRY_MAX) {
                enumRetries++;
                enumTimer = setTimeout(() => { enumTimer = null; reconcile(true); }, INPUT_RETRY_MS);
            }
            else if (initial) {
                log.warn(`no devices found, giving up after ${enumRetries} retries`);
            }
            return;
        }
        enumRetries = 0;
        const want = new Set(devices);
        let changed = false;
        for (const dev of devices) {
            if (!deviceStops.has(dev)) {
                openDevice(dev);
                changed = true;
            }
        }
        for (const dev of [...deviceStops.keys()]) {
            if (!want.has(dev)) {
                deviceStops.get(dev)();
                deviceStops.delete(dev);
                changed = true;
            }
        }
        if (changed) {
            log.info(`monitoring ${[...deviceStops.keys()].join(', ') || '(none)'}`);
        }
    }
    // Re-enumerate when /dev/input gains or loses nodes. Debounced — a single
    // hotplug fires several rename events. Best-effort: if the watch can't be set
    // up we still have the initial enumeration (just no late-add detection).
    try {
        dirWatcher = fs_1.default.watch('/dev/input', () => {
            if (stopped)
                return;
            if (hotplugTimer)
                clearTimeout(hotplugTimer);
            hotplugTimer = setTimeout(() => { hotplugTimer = null; reconcile(false); }, 300);
        });
    }
    catch (e) {
        log.warn(`hotplug watch unavailable: ${e.message}`);
    }
    reconcile(true);
    return () => {
        stopped = true;
        if (enumTimer) {
            clearTimeout(enumTimer);
            enumTimer = null;
        }
        if (hotplugTimer) {
            clearTimeout(hotplugTimer);
            hotplugTimer = null;
        }
        if (dirWatcher) {
            dirWatcher.close();
            dirWatcher = null;
        }
        deviceStops.forEach(stop => stop());
        deviceStops.clear();
    };
}
// Pointer: any non-SYN event from a touchpad/touchscreen/mouse = user activity.
// The Touch Bar surface is excluded — TouchReader already opens it and wakes on
// touch, so watching it here would be a redundant second open + wake. Resolved
// fresh each enumeration so it tracks event-number changes across re-enumeration.
function watchPointer(onActivity) {
    return watchEvdev('watchPointer', () => {
        const touch = (0, input_1.getTouchDevicePath)();
        const devices = (0, keyboard_1.findPointerDevices)();
        return touch ? devices.filter(d => d !== touch) : devices;
    }, (type) => {
        if (type !== 0)
            onActivity();
    });
}
// Keyboard: EV_KEY key-down = user activity. Only used when the caller does not
// supply its own KeyboardReader (which has its own reconnect path).
function watchKeyboard(onActivity) {
    return watchEvdev('watchKeyboard', keyboard_1.findKeyboardDevices, (type, _code, value) => {
        if (type === 1 && value === 1)
            onActivity();
    });
}
// Lid: EV_SW + SW_LID — value 1 = closed, 0 = open. Single-device, wrapped to the
// array contract the helper expects. The lid switch (unlike the keyboard) never
// *fires* an event for the state that exists at startup — it only reports
// transitions — so the initial lid state is read once via readLidClosed() and
// pushed as the baseline before changes are watched.
function watchLid(onLid) {
    let lastState;
    let stateReadWarningShown = false;
    return watchEvdev('watchLid', () => {
        try {
            const device = (0, keyboard_1.findLidDevice)();
            try {
                const closed = (0, keyboard_1.readLidClosed)(device);
                if (closed !== lastState) {
                    lastState = closed;
                    console.log(`[react-drm] lid is ${closed ? 'closed' : 'open'}`);
                    onLid(closed);
                }
            }
            catch (e) {
                if (!stateReadWarningShown) {
                    stateReadWarningShown = true;
                    console.warn('[react-drm] could not read initial lid state:', e.message);
                }
            }
            return [device];
        }
        catch {
            return [];
        }
    }, (type, code, value) => {
        if (type !== 5 || code !== 0)
            return;
        const closed = value === 1;
        if (closed === lastState)
            return;
        lastState = closed;
        onLid(closed);
    });
}
// ── Backlight control ─────────────────────────────────────────────────────────
// Controls the Touch Bar backlight via sysfs so the "off" state actually turns
// the panel off and wake from off reliably restores it.
// TB_BACKLIGHT_NAMES / DISPLAY_BACKLIGHT_NAMES come from native/hardware.ts —
// the per-distro profile (t2linux upstream, or a fork's names via env).
// After resume the appletb_backlight HID interface re-binds late; re-apply and
// verify the level on this cadence until the panel confirms it (or the window
// expires — past that, the self-healing write() fixes it on the next wake/dim).
const SETTLE_INTERVAL_MS = 1000;
const SETTLE_WINDOW_MS = 20_000;
function findBacklightDir(candidates) {
    try {
        const base = '/sys/class/backlight';
        const names = fs_1.default.readdirSync(base);
        for (const candidate of candidates) {
            const name = names.find(n => n === candidate)
                ?? names.find(n => n.includes(candidate));
            if (name)
                return `${base}/${name}`;
        }
        return null;
    }
    catch {
        return null;
    }
}
function readInt(path) {
    try {
        return parseInt(fs_1.default.readFileSync(path, 'utf8').trim(), 10) || 0;
    }
    catch {
        return 0;
    }
}
class Backlight {
    tbDir;
    tbFile;
    tbMax;
    dispFile;
    dispMax;
    lidClosed = false;
    activeHwLevel = 2; // raw level currently written while active
    settleTimer = null;
    constructor() {
        this.tbDir = findBacklightDir(hardware_1.TB_BACKLIGHT_NAMES);
        this.tbFile = this.tbDir ? `${this.tbDir}/brightness` : null;
        this.tbMax = this.tbDir ? readInt(`${this.tbDir}/max_brightness`) : 0;
        const dispDir = findBacklightDir(hardware_1.DISPLAY_BACKLIGHT_NAMES);
        this.dispFile = dispDir ? `${dispDir}/brightness` : null;
        this.dispMax = dispDir ? readInt(`${dispDir}/max_brightness`) : 0;
    }
    // Re-resolve the Touch Bar backlight node. After S3 resume the
    // appletb_backlight HID interface re-binds a beat after the appletbdrm card
    // attachTouchBar() waits for, so the cached path can be null or stale.
    resolveTb() {
        this.tbDir = findBacklightDir(hardware_1.TB_BACKLIGHT_NAMES);
        this.tbFile = this.tbDir ? `${this.tbDir}/brightness` : null;
        this.tbMax = this.tbDir ? readInt(`${this.tbDir}/max_brightness`) : 0;
    }
    write(value) {
        // Self-heal: if the node is absent (not yet re-enumerated after resume) try
        // to re-resolve it before giving up, so writes start landing the instant the
        // HID backlight interface re-appears instead of no-op'ing until next resume.
        if (!this.tbFile || !fs_1.default.existsSync(this.tbFile))
            this.resolveTb();
        if (!this.tbFile)
            return;
        try {
            fs_1.default.writeFileSync(this.tbFile, String(Math.round(value)));
        }
        catch (e) {
            this.tbFile = null; // drop the stale path so the next write re-resolves
            backlightLog.warn('write failed (need root?):', e.code);
        }
    }
    // Scale display brightness to Touch Bar brightness (sqrt for perceptual linearity)
    adaptiveLevel() {
        if (!this.dispFile || !this.dispMax || !this.tbMax)
            return this.tbMax;
        const normalized = readInt(this.dispFile) / this.dispMax;
        return Math.min(this.tbMax, Math.round(Math.sqrt(normalized) * this.tbMax) + 1);
    }
    setLid(closed) {
        this.lidClosed = closed;
        if (closed)
            this.write(0);
    }
    // level: 0 | 1 | 2 — raw hardware level (3 states only)
    on(adaptive, level = 2) {
        if (this.lidClosed)
            return;
        const target = adaptive ? this.adaptiveLevel() : level;
        this.activeHwLevel = Math.max(1, Math.min(this.tbMax || 2, target));
        this.write(this.activeHwLevel);
    }
    /**
     * Dim via hardware LED to level 1. Returns false (no-op) when activeBrightness
     * is already at or below the dim level so the user's chosen level is respected.
     */
    dim() {
        if (this.lidClosed)
            return false;
        const dimLevel = Math.max(1, Math.round((this.tbMax || 2) * 0.2)); // = 1 for tbMax=2
        if (this.activeHwLevel <= dimLevel)
            return false; // already at or below dim level
        this.write(dimLevel);
        return true;
    }
    off() {
        this.activeHwLevel = 0;
        this.write(0);
    }
    /**
     * Re-resolve the backlight sysfs paths after the device re-enumerated
     * (e.g. after S3 suspend/resume).  The DRM card re-uses DrmDisplay.reopen();
     * the backlight needs the same treatment so the cached tbFile/dispFile paths
     * don't point at a stale or not-yet-available node.
     */
    reopen() {
        this.resolveTb();
        const dispDir = findBacklightDir(hardware_1.DISPLAY_BACKLIGHT_NAMES);
        this.dispFile = dispDir ? `${dispDir}/brightness` : null;
        this.dispMax = dispDir ? readInt(`${dispDir}/max_brightness`) : 0;
        this.activeHwLevel = 2; // reset tracking — hardware state is unknown after re-enumeration
    }
    /**
     * Apply the active level after resume and keep re-applying until the panel
     * confirms it. The appletb_backlight node may still be absent (write no-ops)
     * or get reset to its probe default (level 1 = "50%") as the HID interface
     * re-enumerates during attachTouchBar()'s config reprobes. A single on() in
     * resume() therefore races the re-bind and can leave the backlight stuck at
     * the default. Verify against actual_brightness and retry on a short schedule.
     */
    onVerified(adaptive, level) {
        this.stopSettle();
        const deadline = Date.now() + SETTLE_WINDOW_MS;
        const apply = () => {
            this.on(adaptive, level);
            const actual = this.tbDir ? readInt(`${this.tbDir}/actual_brightness`) : -1;
            const settled = !!this.tbFile && actual === this.activeHwLevel;
            // Stop once the panel confirms the level, or after the window expires.
            // Past the window the self-healing write() is the safety net: the next
            // wake()/dim() re-resolves the node and lands the write anyway.
            if (settled || Date.now() > deadline)
                this.stopSettle();
        };
        apply();
        if (!this.settleTimer)
            this.settleTimer = setInterval(apply, SETTLE_INTERVAL_MS);
    }
    stopSettle() {
        if (this.settleTimer) {
            clearInterval(this.settleTimer);
            this.settleTimer = null;
        }
    }
    stop() { this.stopSettle(); }
}
// ── Pixel shift (AMOLED burn-in protection) ───────────────────────────────────
// Smooth bidirectional sweep: X travels ±11 px over pixelShiftSecs, Y follows a
// sinusoidal path. Pauses ~1 s at each endpoint before reversing direction.
// Larger range than a tight orbit — covers more pixel area with no visible jump.
// The shift is folded into toBinaryBuffer() at encode time (no separate pass).
// ── Renderer ──────────────────────────────────────────────────────────────────
function render(element, display, options = {}) {
    // Resolve timing — support deprecated screenSaverSecs as alias for dimSecs
    const dimMs = ((options.dimSecs ?? options.screenSaverSecs) ?? 0) * 1000;
    const offMs = ((options.offSecs ?? options.dimSecs ?? options.screenSaverSecs) ?? 0) * 1000;
    const adaptive = options.adaptiveBrightness ?? false;
    const activeLevel = options.activeBrightness ?? 2;
    const touchEnabled = options.touchEnabled ?? true;
    const backlight = new Backlight();
    const container = {
        type: 'root',
        children: [],
        width: display.width,
        height: display.height,
    };
    const registry = new touch_registry_1.TouchRegistry(() => container);
    const layoutRef = { current: new Map() };
    let layoutValid = false;
    // ── Pixel shift ───────────────────────────────────────────────────────────
    // Same formula/movement as originally shipped — sweepPhase advances by a
    // fixed step each tick, X linear, Y sinusoidal, pause at each endpoint.
    // Only the tick interval changed: 60s instead of 200ms. This is anti-burn-in
    // drift, not animation, so sub-minute timing has no perceptible effect, and
    // a real (rounded) position change happens at most every several seconds
    // anyway — a 60s poll just means the CPU wakes for it once a minute instead
    // of five times a second.
    const MAX_X_SHIFT = 11;
    const MAX_Y_SHIFT = 2;
    const SWEEP_STEP_MS = 60000;
    const SWEEP_PAUSE_MS = 1000;
    const randPhaseY = Math.random() * Math.PI * 2;
    const psMs = (options.pixelShiftSecs ?? 300) * 1000; // one-direction sweep duration
    let sweepPhase = 0.5; // 0 = leftmost (−MAX_X), 1 = rightmost (+MAX_X)
    let sweepDir = 1;
    let sweepPauseMs = 0;
    // Seeded from the true value at sweepPhase, not (0,0) — with a 60s tick,
    // waiting for the first interval fire to self-correct would leave the
    // wrong Y offset on screen for up to a minute after every app start
    // (X is always exactly 0 here regardless; only Y depends on randPhaseY).
    let shiftX = Math.round((sweepPhase * 2 - 1) * MAX_X_SHIFT);
    let shiftY = Math.round(Math.sin(sweepPhase * Math.PI * 4 + randPhaseY) * MAX_Y_SHIFT);
    function updateSweep() {
        if (sweepPauseMs > 0) {
            sweepPauseMs = Math.max(0, sweepPauseMs - SWEEP_STEP_MS);
            return false;
        }
        sweepPhase += sweepDir * (SWEEP_STEP_MS / psMs);
        if (sweepPhase >= 1.0) {
            sweepPhase = 1.0;
            sweepDir = -1;
            sweepPauseMs = SWEEP_PAUSE_MS;
        }
        else if (sweepPhase <= 0.0) {
            sweepPhase = 0.0;
            sweepDir = 1;
            sweepPauseMs = SWEEP_PAUSE_MS;
        }
        const nx = Math.round((sweepPhase * 2 - 1) * MAX_X_SHIFT);
        const ny = Math.round(Math.sin(sweepPhase * Math.PI * 4 + randPhaseY) * MAX_Y_SHIFT);
        if (nx === shiftX && ny === shiftY)
            return false;
        shiftX = nx;
        shiftY = ny;
        return true;
    }
    let shiftTimer = null;
    function startShiftTimer() {
        if (psMs <= 0 || shiftTimer)
            return;
        shiftTimer = setInterval(() => {
            // Nothing is on screen to protect while off/suspended — belt-and-
            // suspenders check; the timer is also fully stopped/started around
            // these transitions below, so this shouldn't normally trigger.
            if (suspended || state === 'off')
                return;
            if (!updateSweep())
                return;
            renderCurrent(); // update display first
            registry.setShift(shiftX, shiftY); // then sync touch coords
        }, SWEEP_STEP_MS);
    }
    function stopShiftTimer() {
        if (shiftTimer) {
            clearInterval(shiftTimer);
            shiftTimer = null;
        }
    }
    registry.setShift(shiftX, shiftY); // keep touch hit-testing in sync with the seeded value above
    startShiftTimer(); // no-op if pixelShiftSecs is 0
    let state = 'active';
    let suspended = false;
    let lastCmds = [];
    let dimTimer = null;
    let offTimer = null;
    let lastTimerArmAt = 0;
    // Blit deduplication: skip display.render() when the frame is byte-identical
    // to what's already on screen (same commands + same pixel-shift). Makes idle
    // output free at the DRM level — cava silence, resting springs, no-op commits.
    let lastSig = '\0'; // sentinel: never matches a real frame
    let lastShiftX = NaN;
    let lastShiftY = NaN;
    // Flush-rate cap. appletbdrm runs a synchronous USB request/response handshake
    // per flush with a 1000ms timeout; driven too fast under load the device misses
    // the window, the response stream desyncs, and it cascades into a freeze. Cap
    // blits to FLUSH_FPS_CAP and coalesce bursts (e.g. 60fps spring frames) into a
    // single trailing flush, so the latest frame still lands without overrunning
    // the device's handshake.
    const MIN_FLUSH_MS = 1000 / (options.flushFps ?? 30); // flush-rate cap (default 30fps)
    // Spring ticks follow the same rate: faster ticks would compute frames the
    // flush cap discards (wasted CPU), slower ones would limit animation
    // smoothness on hardware that flushes faster (T2 at 60fps).
    (0, spring_1.setAnimationFrameRate)(options.flushFps ?? 30);
    let lastFlushAt = 0;
    let pendingFlush = null;
    // Opt-in partial flush (off by default — partial DirtyFB desyncs appletbdrm
    // under load → freeze; see RenderOptions.partialFlush). When on, flush only
    // the changed region; a pixel-shift change forces whole-FB.
    const PARTIAL = options.partialFlush ?? false;
    let prevCmds = null;
    let prevShiftX = NaN;
    let prevShiftY = NaN;
    // Frame profiler — set REACT_DRM_PROFILE=1 to log a per-second breakdown of
    // where each frame's time goes (commits/s, blits/s, layout/serialize/blit ms,
    // draw_svg count). Pairs with the native [native] breakdown (cairo_renderer.cpp,
    // binding.cpp). Off by default; kept as a standing diagnostic tool.
    const PROFILE = !!process.env.REACT_DRM_PROFILE;
    const cpuCores = Math.max(1, os_1.default.cpus().length);
    let cpuPrev = process.cpuUsage();
    let wallPrev = performance.now();
    const cpuWindow = [];
    const prof = {
        commits: 0,
        blits: 0,
        partialBlits: 0, // blits that flushed a band instead of the whole FB
        bandFracSum: 0, // sum of (band width / display width) over partial blits
        fullLayout: 0,
        skippedLayout: 0,
        layoutMs: 0,
        serMs: 0,
        blitMs: 0,
        svg: 0,
        cmds: 0,
    };
    if (PROFILE)
        setInterval(() => {
            const now = performance.now();
            const cpu = process.cpuUsage(cpuPrev);
            const wallMs = Math.max(1, now - wallPrev);
            const cpuMs = (cpu.user + cpu.system) / 1000;
            const cpuPct1Core = (cpuMs / wallMs) * 100;
            const cpuPctAllCores = cpuPct1Core / cpuCores;
            cpuWindow.push(cpuPct1Core);
            if (cpuWindow.length > 10)
                cpuWindow.shift();
            const cpuAvg10s = cpuWindow.reduce((s, v) => s + v, 0) / cpuWindow.length;
            cpuPrev = process.cpuUsage();
            wallPrev = now;
            const c = prof.commits || 1, b = prof.blits || 1;
            const skipPct = ((prof.skippedLayout / c) * 100).toFixed(0);
            profileLog.info(`commits/s=${prof.commits} blits/s=${prof.blits} | `
                + `layout(full=${prof.fullLayout}, skip=${prof.skippedLayout}, skip%=${skipPct}) | `
                + `layout=${(prof.layoutMs / c).toFixed(2)}ms ser=${(prof.serMs / c).toFixed(2)}ms blit=${(prof.blitMs / b).toFixed(2)}ms | `
                + `draw_svg/frame=${(prof.svg / c).toFixed(1)} cmds/frame=${(prof.cmds / c).toFixed(0)} | `
                + `partial=${prof.partialBlits}/${prof.blits} band=${prof.partialBlits ? ((prof.bandFracSum / prof.partialBlits) * 100).toFixed(0) : '—'}% | `
                + `cpu(1core)=${cpuPct1Core.toFixed(1)}% cpu(10s)=${cpuAvg10s.toFixed(1)}% cpu(all-cores)=${cpuPctAllCores.toFixed(1)}%`);
            prof.commits = 0;
            prof.blits = 0;
            prof.partialBlits = 0;
            prof.bandFracSum = 0;
            prof.fullLayout = 0;
            prof.skippedLayout = 0;
            prof.layoutMs = 0;
            prof.serMs = 0;
            prof.blitMs = 0;
            prof.svg = 0;
            prof.cmds = 0;
        }, 1000);
    // The actual blit (always the current lastCmds + shift). Guarded so a deferred
    // trailing flush can't fire after suspend / screen-off.
    function doBlit() {
        if (pendingFlush) {
            clearTimeout(pendingFlush);
            pendingFlush = null;
        }
        if (suspended || state === 'off')
            return;
        lastFlushAt = performance.now();
        // Whole-FB by default; partial only when opted in AND the pixel-shift is
        // unchanged (a shift moves the whole frame → must repaint all).
        let clips;
        if (PARTIAL && prevCmds && shiftX === prevShiftX && shiftY === prevShiftY) {
            const d = (0, serialize_1.damageRects)(prevCmds, lastCmds);
            if (d && d.length) {
                // Full-screen-HEIGHT band: keep only the changed horizontal extent, span
                // the full height. On the 90°-rotated panel this is a contiguous run of
                // full FB rows — the shape mac-touchbar-plus's full-height clips produce.
                let minX = Infinity, maxX = -Infinity;
                for (const r of d) {
                    if (r.x < minX)
                        minX = r.x;
                    if (r.x + r.w > maxX)
                        maxX = r.x + r.w;
                }
                clips = [{ x: minX + shiftX, y: 0, w: maxX - minX, h: display.height }];
                if (PROFILE) {
                    prof.partialBlits++;
                    prof.bandFracSum += (maxX - minX) / display.width;
                }
            }
            // d === null → whole-FB (clips left undefined)
        }
        prevCmds = lastCmds;
        prevShiftX = shiftX;
        prevShiftY = shiftY;
        if (PROFILE) {
            const t = performance.now();
            display.renderBinary((0, serialize_1.toBinaryBuffer)(lastCmds, shiftX, shiftY), clips);
            prof.blitMs += performance.now() - t;
            prof.blits++;
            prof.svg += lastCmds.reduce((n, c) => n + (c.cmd === 'draw_svg' ? 1 : 0), 0);
            prof.cmds += lastCmds.length;
        }
        else {
            display.renderBinary((0, serialize_1.toBinaryBuffer)(lastCmds, shiftX, shiftY), clips);
        }
    }
    const nativeDraw = {
        drawBars: (o) => {
            if (suspended || state === 'off')
                return;
            if (performance.now() - lastFlushAt < MIN_FLUSH_MS)
                return;
            display.drawBars({ ...o, x0: o.x0 + shiftX, baseY: o.baseY + shiftY });
            lastFlushAt = performance.now();
        },
    };
    function renderCurrent(force = false) {
        if (suspended)
            return; // DRM fd is closed during system sleep
        if (state === 'off')
            return; // screen stays on the black frame already rendered
        const sig = (0, serialize_1.frameSignature)(lastCmds);
        if (!force && sig !== null && sig === lastSig
            && shiftX === lastShiftX && shiftY === lastShiftY) {
            return; // identical frame already on screen — skip the blit
        }
        lastSig = sig;
        lastShiftX = shiftX;
        lastShiftY = shiftY;
        // Rate cap: flush now if enough time has passed (or forced); otherwise
        // schedule a single trailing flush. A burst collapses to one flush that
        // picks up the latest lastCmds when it fires.
        const since = performance.now() - lastFlushAt;
        if (force || since >= MIN_FLUSH_MS) {
            doBlit();
        }
        else if (!pendingFlush) {
            pendingFlush = setTimeout(doBlit, MIN_FLUSH_MS - since);
        }
    }
    function clearTimers() {
        if (dimTimer) {
            clearTimeout(dimTimer);
            dimTimer = null;
        }
        if (offTimer) {
            clearTimeout(offTimer);
            offTimer = null;
        }
    }
    function startIdleTimers() {
        // Throttle re-arming: wake() calls this on every touch/pointer event,
        // including every touchmove of a fast drag — resetting the same
        // multi-second timer dozens of times a second changes nothing observable.
        // Skip re-arming if one is already ticking from within the last second;
        // it can fire up to ~1s earlier than a fresh dimMs would, imperceptible
        // at these timescales.
        if (dimTimer && performance.now() - lastTimerArmAt < 1000)
            return;
        lastTimerArmAt = performance.now();
        clearTimers();
        if (dimMs <= 0)
            return;
        dimTimer = setTimeout(() => {
            state = 'dim';
            // Dim via hardware LED only — content unchanged on screen.
            // backlight.dim() is a no-op (returns false) when activeBrightness is
            // already at or below the dim level, so the user's chosen level is respected.
            backlight.dim();
            offTimer = setTimeout(() => {
                state = 'off';
                backlight.off();
                display.render([{ cmd: 'clear', r: 0, g: 0, b: 0 }]);
                stopShiftTimer(); // no screen to protect — stop the sweep timer, not just its renders
            }, offMs);
        }, dimMs);
    }
    function wake() {
        if (suspended)
            return; // reconnecting input during sleep is not activity
        const wasInactive = state !== 'active';
        const wasOff = state === 'off';
        state = 'active';
        clearTimers();
        if (wasOff || wasInactive)
            backlight.on(adaptive, activeLevel);
        if (wasOff) {
            renderCurrent(true); // screen was cleared to black — force a repaint past the dedup cache
            startShiftTimer(); // idempotent — no-op if suspend() already restarted it via resume()
        }
        startIdleTimers();
    }
    function onLid(closed) {
        backlight.setLid(closed);
        if (closed) {
            // Lid closed — blank screen, keep idle timers running
            display.render([{ cmd: 'clear', r: 0, g: 0, b: 0 }]);
        }
        else {
            // Lid opened — treat as activity
            wake();
        }
    }
    backlight.on(adaptive, activeLevel);
    if (dimMs > 0)
        startIdleTimers();
    // ──────────────────────────────────────────────────────────────────────────
    container._onCommit = (needsLayout = true) => {
        if (!(0, layout_yoga_1.yogaReady)())
            return; // pre-engine commits are re-rendered once yoga loads
        (0, inherit_1.resolveInheritance)(container); // CSS-like font/color cascade before layout + draw
        const t0 = PROFILE ? performance.now() : 0;
        if (needsLayout || !layoutValid) {
            layoutRef.current = (0, layout_yoga_1.computeLayoutYoga)(container, container.width, container.height);
            layoutValid = true;
            if (PROFILE)
                prof.fullLayout++;
        }
        else if (PROFILE) {
            prof.skippedLayout++;
        }
        const t1 = PROFILE ? performance.now() : 0;
        const commands = (0, serialize_1.serializeScene)(container, layoutRef.current);
        if (PROFILE) {
            prof.commits++;
            prof.layoutMs += t1 - t0;
            prof.serMs += performance.now() - t1;
        }
        lastCmds = commands;
        renderCurrent(); // respects current dim/off state
    };
    (0, invalidate_1.setRepaint)((needsLayout = false) => container._onCommit?.(needsLayout));
    const root = reconciler_1.reconciler.createContainer(container, 0, null, false, null, 'react-drm', (err) => log.error('recoverable error:', err), null);
    let latestEl = element;
    function doUpdate(el) {
        latestEl = el;
        const wrapped = react_1.default.createElement(touch_registry_1.TouchRegistryContext.Provider, { value: registry }, react_1.default.createElement(display_context_1.DisplaySizeContext.Provider, { value: { width: display.width, height: display.height } }, react_1.default.createElement(display_context_1.NativeDrawContext.Provider, { value: nativeDraw }, react_1.default.createElement(layout_context_1.LayoutContext.Provider, { value: layoutRef }, el))));
        reconciler_1.reconciler.updateContainer(wrapped, root, null, null);
    }
    doUpdate(element);
    // yoga loads async (ESM/WASM); commits before then are skipped, so re-commit
    // the latest tree once the engine is up.
    if (!(0, layout_yoga_1.yogaReady)()) {
        (0, layout_yoga_1.loadYogaEngine)()
            .then(() => doUpdate(latestEl))
            .catch(err => log.error('layout engine failed to load:', err));
    }
    // The evdev watchers' worker fds die silently when the devices disappear
    // (e.g. the apple-bce bus teardown during suspend), so suspend()/resume()
    // stop and recreate them. A caller-supplied KeyboardReader is driven the same
    // way — suspend()/resume() release and re-open its fd so we never hold it
    // across the teardown — while its onKey listener persists throughout.
    let stopLid = watchLid(onLid);
    let stopPointer = dimMs > 0 ? watchPointer(wake) : () => { };
    let stopKeyboard = () => { };
    const ownKeyboardWatch = dimMs > 0 && !options.keyboardReader;
    if (ownKeyboardWatch) {
        stopKeyboard = watchKeyboard(wake);
    }
    else if (dimMs > 0 && options.keyboardReader) {
        // Reuse the caller's KeyboardReader — no second fd open.
        stopKeyboard = options.keyboardReader.onKey((_code, value) => {
            if (value === 1)
                wake(); // key-down = activity
        });
    }
    // Open the Touch Bar touchpad. Wrapped so suspend() can drop its fd and
    // resume() can re-open against the freshly re-enumerated node — otherwise the
    // held fd survives the apple-bce teardown, goes stale ("(deleted)") and leaks
    // one fd per suspend cycle while delivering no events.
    let stopTouch = () => { };
    let touchRetryTimer = null;
    function startTouch() {
        if (!touchEnabled)
            return;
        if (touchRetryTimer) {
            clearTimeout(touchRetryTimer);
            touchRetryTimer = null;
        }
        try {
            const touchDevice = new input_1.TouchReader({ width: display.width, height: display.height });
            touchDevice.startWithGestures({
                onTouchStart: (x, y) => { wake(); registry.touchStart(x, y); },
                onTouchMove: (x, y) => { registry.touchMove(x, y); },
                onTouchEnd: (x, y) => { registry.touchEnd(x, y); },
            });
            stopTouch = () => { touchDevice.stop(); stopTouch = () => { }; };
            log.info('touch device ready');
        }
        catch (e) {
            log.warn('no touch device:', e.message ?? e);
            if (!suspended) {
                touchRetryTimer = setTimeout(() => {
                    touchRetryTimer = null;
                    if (!suspended)
                        startTouch();
                }, INPUT_RETRY_MS);
            }
        }
    }
    startTouch();
    function suspend() {
        if (suspended)
            return;
        suspended = true;
        if (pendingFlush) {
            clearTimeout(pendingFlush);
            pendingFlush = null;
        }
        clearTimers();
        stopShiftTimer(); // no screen to protect — stop the sweep timer, not just its renders
        stopLid();
        stopPointer();
        stopTouch(); // drop the touch fd too — don't let it go stale across the teardown
        if (touchRetryTimer) {
            clearTimeout(touchRetryTimer);
            touchRetryTimer = null;
        } // cancel any in-flight touch retry
        if (ownKeyboardWatch)
            stopKeyboard();
        else
            options.keyboardReader?.suspend(); // release the caller's kbd fd too — don't hold it across teardown
        backlight.stop(); // cancel any in-flight resume settle loop
        backlight.off();
        display.close(); // device disappears during suspend — drop the fd cleanly
        log.info('suspended (display closed)');
    }
    function resume() {
        if (!suspended)
            return;
        display.reopen(); // throws if the card is not back yet — caller retries
        backlight.reopen(); // re-resolve sysfs paths after device re-enumeration
        suspended = false;
        state = 'active';
        startShiftTimer(); // idempotent — no-op if already running
        stopLid = watchLid(onLid);
        stopPointer = dimMs > 0 ? watchPointer(wake) : () => { };
        if (ownKeyboardWatch)
            stopKeyboard = watchKeyboard(wake);
        else
            options.keyboardReader?.resume(); // re-open the caller's kbd fd closed in suspend()
        startTouch(); // re-open the touch fd against the re-enumerated node
        backlight.onVerified(adaptive, activeLevel); // retry until the panel confirms — HID backlight re-binds late
        startIdleTimers();
        renderCurrent(true); // display was closed during suspend — force a repaint past the dedup cache
        log.info('resumed');
    }
    return {
        unmount: () => {
            (0, invalidate_1.setRepaint)(null);
            reconciler_1.reconciler.updateContainer(null, root, null, null);
            if (pendingFlush) {
                clearTimeout(pendingFlush);
                pendingFlush = null;
            }
            clearTimers();
            stopShiftTimer();
            stopLid();
            stopPointer();
            stopKeyboard();
            stopTouch();
            backlight.stop(); // cancel any in-flight resume settle loop
            if (touchRetryTimer) {
                clearTimeout(touchRetryTimer);
                touchRetryTimer = null;
            } // cancel any in-flight touch retry
        },
        update: doUpdate,
        hitTest: (x, y) => registry.hitTest(x, y),
        touchStart: (x, y) => { wake(); registry.touchStart(x, y); },
        touchMove: (x, y) => { wake(); registry.touchMove(x, y); },
        touchEnd: (x, y) => { wake(); registry.touchEnd(x, y); },
        wake,
        suspend,
        resume,
    };
}
