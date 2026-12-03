"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSuspendHooks = registerSuspendHooks;
exports.attachTouchBar = attachTouchBar;
exports.ensureTouchBarAttached = ensureTouchBarAttached;
exports.watchSleep = watchSleep;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const dbus_next_1 = __importDefault(require("dbus-next"));
const react_drm_1 = require("react-drm");
const configLoader_1 = require("../../lib/utils/configLoader");
const log = (0, react_drm_1.createLogger)('suspend');
const TOUCHBAR_DRM_RE = new RegExp(`DRIVER=(${react_drm_1.TOUCHBAR_DRM_DRIVERS.join('|')})`, 'i');
const IS_T1 = react_drm_1.TOUCHBAR_USB_PRODUCT_ID.toLowerCase() === '8600';
const HOOKS_KEY = '__reactDrmSuspendHooks';
function hooks() {
    const g = globalThis;
    if (!g[HOOKS_KEY])
        g[HOOKS_KEY] = new Map();
    return g[HOOKS_KEY];
}
/**
 * Register hooks to run around system sleep. Keyed so a module re-evaluated
 * by hot-reload replaces its previous registration instead of stacking stale
 * closures. Returns an unregister function.
 */
function registerSuspendHooks(key, h) {
    hooks().set(key, h);
    return () => { if (hooks().get(key) === h)
        hooks().delete(key); };
}
// ── Touch Bar re-attach ───────────────────────────────────────────────────────
//
// Entirely in-process — no root helpers or extra systemd units needed for a
// manual run. Attaching = switching the 05ac:8302 device to config 2; the
// display interface that appears matches appletbdrm's modalias, so the kernel
// auto-loads and binds the driver. Two USB quirks handled here:
//  - after suspend the device re-enumerates from scratch (the t2 sleep hook
//    reloads apple_bce), so it may not exist yet when resume fires — wait;
//  - the T2 firmware puts the idle display interface to sleep, and EVERY
//    transfer to a sleeping device — including the SET_CONFIGURATION behind a
//    bConfigurationValue write — fails with ETIMEDOUT; a USBDEVFS_RESET wakes
//    it. But the reset is only safe on an UNCONFIGURED device: resetting a
//    configured one (config 1 = hid-appletb-kbd bound to the HID interface)
//    stalls the bce-vhci command queue — URB-cancel storm, keyboard/trackpad
//    on the same bus die, hard freeze (boot of 2026-06-12 20:03). So the
//    first attempt writes the config plainly; if that ETIMEDOUTs, the
//    kernel's recovery reset leaves the device unconfigured (drivers gone)
//    and the retry can reset-then-write safely.
// Write access to bConfigurationValue and the devnode comes from
// system/99-react-drm.rules (group video).
const USB_DEVICES = '/sys/bus/usb/devices';
function findTouchBarUsb() {
    try {
        for (const d of fs_1.default.readdirSync(USB_DEVICES)) {
            const dir = path_1.default.join(USB_DEVICES, d);
            try {
                if (fs_1.default.readFileSync(path_1.default.join(dir, 'idVendor'), 'utf8').trim() === react_drm_1.TOUCHBAR_USB_VENDOR_ID
                    && fs_1.default.readFileSync(path_1.default.join(dir, 'idProduct'), 'utf8').trim() === react_drm_1.TOUCHBAR_USB_PRODUCT_ID)
                    return dir;
            }
            catch { /* not a device dir */ }
        }
    }
    catch { /* no sysfs */ }
    return null;
}
function usbDevNode(sysDir) {
    const busnum = Number(fs_1.default.readFileSync(path_1.default.join(sysDir, 'busnum'), 'utf8'));
    const devnum = Number(fs_1.default.readFileSync(path_1.default.join(sysDir, 'devnum'), 'utf8'));
    return `/dev/bus/usb/${String(busnum).padStart(3, '0')}/${String(devnum).padStart(3, '0')}`;
}
function readConfigValue(sysDir) {
    try {
        return fs_1.default.readFileSync(path_1.default.join(sysDir, 'bConfigurationValue'), 'utf8').trim();
    }
    catch {
        return '';
    }
}
function appletbdrmCardNode() {
    try {
        const cards = fs_1.default.readdirSync('/sys/class/drm').filter(n => /^card\d+$/.test(n));
        for (const card of cards) {
            try {
                if (TOUCHBAR_DRM_RE.test(fs_1.default.readFileSync(`/sys/class/drm/${card}/device/uevent`, 'utf8')))
                    return `/dev/dri/${card}`;
            }
            catch { /* card with no uevent */ }
        }
    }
    catch { /* no sysfs */ }
    return null;
}
function appletbdrmCardPresent() {
    return appletbdrmCardNode() !== null;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
/**
 * Switch the Touch Bar to config 2 (appletbdrm auto-loads) and wait for the
 * DRM card to appear.
 */
async function attachTouchBar() {
    const deadline = Date.now() + configLoader_1.SLEEP.cardWaitSecs * 1000;
    // After resume, apple-bce is reloaded by the resume half of the t2 sleep
    // unit and the whole bce-vhci bus enumerates from scratch — the 8302 device
    // may take several seconds to appear.
    let dev = findTouchBarUsb();
    while (!dev) {
        if (Date.now() > deadline)
            throw new Error('Touch Bar USB device (05ac:8302) did not enumerate');
        await sleep(500);
        dev = findTouchBarUsb();
    }
    while (readConfigValue(dev) !== '2') {
        // The sysfs device appears the instant the kernel registers it, but udev
        // applies its permissions a beat later. T1 uses authorized because its
        // cfgsel driver must choose display mode during enumeration; a live
        // bConfigurationValue=2 switch is not reliable on that hardware.
        const node = usbDevNode(dev);
        const cfg = path_1.default.join(dev, IS_T1 ? 'authorized' : 'bConfigurationValue');
        try {
            if (!IS_T1)
                fs_1.default.accessSync(node, fs_1.default.constants.W_OK);
            fs_1.default.accessSync(cfg, fs_1.default.constants.W_OK);
        }
        catch {
            if (Date.now() > deadline)
                throw new Error(`no write access to ${cfg} — install system/99-react-drm.rules and re-trigger`);
            await sleep(250);
            continue;
        }
        try {
            if (IS_T1) {
                fs_1.default.writeFileSync(cfg, '0');
                await sleep(500);
                fs_1.default.writeFileSync(cfg, '1');
            }
            else {
                // Reset only when no config is active — never on a configured T2
                // device with bound drivers.
                if (readConfigValue(dev) === '')
                    (0, react_drm_1.usbReset)(node);
                fs_1.default.writeFileSync(cfg, '0');
                fs_1.default.writeFileSync(cfg, '2');
            }
        }
        catch (e) {
            log.warn('attach attempt failed, retrying:', e instanceof Error ? e.message : e);
        }
        if (readConfigValue(dev) === '2')
            break;
        if (Date.now() > deadline)
            throw new Error('could not switch Touch Bar to config 2');
        await sleep(5000);
        dev = findTouchBarUsb() ?? dev;
    }
    let card = appletbdrmCardNode();
    let nextReprobe = Date.now() + 2000;
    while (!card) {
        if (Date.now() > deadline)
            throw new Error('appletbdrm card did not appear');
        // The USB device can reach config 2 before the T2 suspend service has
        // finished restoring its modules. In that window appletbdrm may probe
        // once, fail with ETIMEDOUT, and never be probed again even though config
        // 2 remains active. Re-apply the configuration until a DRM card appears.
        if (Date.now() >= nextReprobe) {
            dev = findTouchBarUsb() ?? dev;
            const node = usbDevNode(dev);
            let cfg = path_1.default.join(dev, IS_T1 ? 'authorized' : 'bConfigurationValue');
            try {
                if (!IS_T1)
                    fs_1.default.accessSync(node, fs_1.default.constants.W_OK);
                fs_1.default.accessSync(cfg, fs_1.default.constants.W_OK);
                if (readConfigValue(dev) === '2')
                    log.warn('config 2 active but no DRM card — reprobe');
                if (IS_T1) {
                    fs_1.default.writeFileSync(cfg, '0');
                    await sleep(500);
                    fs_1.default.writeFileSync(cfg, '1');
                }
                else {
                    if (readConfigValue(dev) === '')
                        (0, react_drm_1.usbReset)(node);
                    fs_1.default.writeFileSync(cfg, '0');
                    await sleep(500);
                    dev = findTouchBarUsb() ?? dev;
                    cfg = path_1.default.join(dev, 'bConfigurationValue');
                    fs_1.default.writeFileSync(cfg, '2');
                }
            }
            catch (e) {
                log.warn('reprobe attempt failed, retrying:', e instanceof Error ? e.message : e);
            }
            nextReprobe = Date.now() + 2000;
        }
        await sleep(250);
        card = appletbdrmCardNode();
    }
    // The /dev/dri node shows up before udev finishes applying its permission
    // rules to it — opening in that window fails with EACCES. Wait until the
    // node is actually openable, not just present in sysfs.
    for (;;) {
        try {
            fs_1.default.accessSync(card, fs_1.default.constants.R_OK | fs_1.default.constants.W_OK);
            break;
        }
        catch {
            if (Date.now() > deadline)
                throw new Error(`${card} present but not accessible — udev rules applied?`);
            await sleep(250);
        }
    }
}
/**
 * Startup attach: nothing else switches the Touch Bar to config 2, and
 * DrmDisplay would fall back to the iGPU card. No-op when the appletbdrm
 * card is already there (e.g. a restart right after a previous run).
 */
async function ensureTouchBarAttached() {
    if (appletbdrmCardPresent())
        return;
    if (!findTouchBarUsb())
        return; // no Touch Bar hardware — nothing to attach
    log.info('no appletbdrm card — attaching Touch Bar');
    await attachTouchBar();
}
async function watchSleep(cb) {
    const bus = dbus_next_1.default.systemBus();
    const obj = await bus.getProxyObject('org.freedesktop.login1', '/org/freedesktop/login1');
    const manager = obj.getInterface('org.freedesktop.login1.Manager');
    // The delay lock is held by a systemd-inhibit child instead of a D-Bus
    // Inhibit() fd: dbus-next's unix-fd passing needs the abandoned usocket
    // native module (broken on current Node). The child blocks reading its
    // stdin pipe, so the lock is released when we close the pipe — or
    // automatically when this process dies, however it dies.
    let holder = null;
    function takeLock() {
        if (holder)
            return;
        holder = (0, child_process_1.spawn)('systemd-inhibit', [
            '--what=sleep', '--who=react-drm', '--mode=delay',
            '--why=Release Touch Bar DRM fd and audio before apple-bce teardown',
            '/bin/sh', '-c', 'read _ || true',
        ], { stdio: ['pipe', 'ignore', 'inherit'] });
        holder.on('error', e => log.warn('systemd-inhibit failed:', e.message));
        holder.on('exit', () => { holder = null; });
    }
    function releaseLock() {
        if (!holder)
            return;
        holder.stdin?.end(); // EOF unblocks the read — child exits, lock drops
        holder = null;
    }
    takeLock();
    manager.on('PrepareForSleep', (sleeping) => {
        void (async () => {
            if (sleeping) {
                log.info('system going to sleep — quiescing');
                for (const h of hooks().values()) {
                    try {
                        h.onSleep?.();
                    }
                    catch { /* hook error must not block sleep */ }
                }
                try {
                    await cb.onSleep();
                }
                catch (e) {
                    log.error('quiesce failed:', e instanceof Error ? e.message : e);
                }
                finally {
                    releaseLock(); // let the suspend proceed
                }
            }
            else {
                log.info('system resumed — re-attaching Touch Bar');
                takeLock();
                try {
                    await cb.onResume();
                    for (const h of hooks().values()) {
                        try {
                            h.onResume?.();
                        }
                        catch { /* keep going */ }
                    }
                    log.info('resume complete');
                }
                catch (e) {
                    log.error('resume failed:', e instanceof Error ? e.message : e);
                }
            }
        })();
    });
    log.info('logind sleep watcher active (delay inhibitor held)');
}
