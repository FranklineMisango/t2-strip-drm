"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.launch = launch;
exports.launchApp = launchApp;
exports.focusOrLaunch = focusOrLaunch;
const child_process_1 = require("child_process");
const fs_1 = require("fs");
const path_1 = require("path");
const react_drm_1 = require("react-drm");
const log = (0, react_drm_1.createLogger)('dock');
/** Build the environment block needed for wmctrl/xdotool to reach the user's graphical session. */
function buildWmEnv() {
    const uid = typeof process.getuid === 'function' ? process.getuid() : 1000;
    const sudoUser = process.env.SUDO_USER;
    const sudoUid = process.env.SUDO_UID;
    const targetUid = sudoUid ?? uid;
    const runtimeDir = `/run/user/${targetUid}`;
    // Start with the current process env, then override with our known-good values
    // so D-Bus/X11/Wayland always point at the user's real graphical session.
    const env = {
        ...process.env,
        XDG_RUNTIME_DIR: runtimeDir,
        DISPLAY: process.env.DISPLAY ?? ':0',
        DBUS_SESSION_BUS_ADDRESS: `unix:path=${runtimeDir}/bus`,
    };
    const wayland = detectWayland(runtimeDir);
    if (wayland)
        env.WAYLAND_DISPLAY = wayland;
    else
        delete env.WAYLAND_DISPLAY;
    // X11 authority — try common locations.
    const xauth = (0, path_1.join)(runtimeDir, 'Xauthority');
    try {
        if ((0, fs_1.readdirSync)(runtimeDir).includes('Xauthority'))
            env.XAUTHORITY = xauth;
    }
    catch { }
    if (process.env.XAUTHORITY)
        env.XAUTHORITY = process.env.XAUTHORITY;
    return env;
}
/** Run wmctrl/xdotool as the real user when we're root (e.g. systemd service / sudo). */
function runAsTargetUser(cmd, env) {
    const sudoUser = process.env.SUDO_USER;
    const uid = typeof process.getuid === 'function' ? process.getuid() : 1000;
    if (uid === 0 && sudoUser) {
        const envArgs = Object.entries(env).map(([k, v]) => `${k}=${v}`);
        const result = (0, child_process_1.execFileSync)('runuser', ['-u', sudoUser, '--', 'env', ...envArgs, cmd[0], ...cmd.slice(1)], {
            stdio: ['ignore', 'pipe', 'pipe'],
            timeout: 5000,
            encoding: 'utf8',
        });
        return { status: 0, stdout: result };
    }
    const result = (0, child_process_1.execFileSync)(cmd[0], cmd.slice(1), {
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 5000,
        encoding: 'utf8',
        env,
    });
    return { status: 0, stdout: result };
}
/** GNOME Wayland: activate an existing window via the WindowMonitorPro extension's
 *  FocusWindow D-Bus method. Runs as the real user so it reaches the user's session bus. */
function focusViaWindowMonitorPro(wmClass) {
    const sudoUser = process.env.SUDO_USER;
    const uid = typeof process.getuid === 'function' ? process.getuid() : 1000;
    const isRoot = uid === 0 && !!sudoUser;
    try {
        const cmd = isRoot
            ? ['runuser', '-u', sudoUser, '--', 'gdbus', 'call', '--session',
                '--dest', 'org.gnome.Shell',
                '--object-path', '/org/gnome/Shell/Extensions/WindowMonitorPro',
                '--method', 'org.gnome.Shell.Extensions.WindowMonitorPro.FocusWindow', wmClass]
            : ['gdbus', 'call', '--session',
                '--dest', 'org.gnome.Shell',
                '--object-path', '/org/gnome/Shell/Extensions/WindowMonitorPro',
                '--method', 'org.gnome.Shell.Extensions.WindowMonitorPro.FocusWindow', wmClass];
        const stdout = (0, child_process_1.execFileSync)(cmd[0], cmd.slice(1), {
            stdio: ['ignore', 'pipe', 'pipe'],
            timeout: 5000,
            env: buildWmEnv(),
            encoding: 'utf8',
        });
        // gdbus returns "(true,)" on success, "(false,)" when no window matches.
        return stdout.trim() === '(true,)';
    }
    catch (e) {
        log.warn('WindowMonitorPro.FocusWindow failed for', wmClass, ':', e instanceof Error ? e.message : String(e));
        return false;
    }
}
const UID = typeof process.getuid === 'function' ? process.getuid() : 1000;
const RUNTIME_DIR = `/run/user/${UID}`;
/** Read a single line from the user's systemd environment file. */
function readSystemdEnv(key) {
    try {
        const env = (0, fs_1.readFileSync)((0, path_1.join)(RUNTIME_DIR, 'systemd', 'environment'), 'utf8');
        const line = env.split('\n').find(l => l.startsWith(`${key}=`));
        return line ? line.slice(key.length + 1) : null;
    }
    catch {
        return null;
    }
}
/**
 * Build the environment block needed to launch a GUI app inside the real
 * user's graphical session. The control center runs as a systemd user
 * service (or as root via sudo), so we must reconstruct D-Bus, X11/Wayland,
 * and XDG_RUNTIME_DIR so the app can reach the compositor.
 */
function buildGuiEnv() {
    const env = {
        XDG_RUNTIME_DIR: RUNTIME_DIR,
        DBUS_SESSION_BUS_ADDRESS: `unix:path=${RUNTIME_DIR}/bus`,
        DISPLAY: process.env.DISPLAY ?? ':0',
    };
    // Prefer the user's actual Wayland socket.
    const wayland = detectWayland(RUNTIME_DIR);
    if (wayland)
        env.WAYLAND_DISPLAY = wayland;
    else
        delete env.WAYLAND_DISPLAY;
    // Override from systemd user environment if available (more accurate).
    const systemdDisplay = readSystemdEnv('DISPLAY');
    if (systemdDisplay)
        env.DISPLAY = systemdDisplay;
    const systemdWayland = readSystemdEnv('WAYLAND_DISPLAY');
    if (systemdWayland)
        env.WAYLAND_DISPLAY = systemdWayland;
    const systemdXdg = readSystemdEnv('XDG_RUNTIME_DIR');
    if (systemdXdg)
        env.XDG_RUNTIME_DIR = systemdXdg;
    const systemdBus = readSystemdEnv('DBUS_SESSION_BUS_ADDRESS');
    if (systemdBus)
        env.DBUS_SESSION_BUS_ADDRESS = systemdBus;
    return env;
}
/**
 * Launch a desktop app from the Touch Bar process.
 *
 * The control center usually runs as root (react-drm.service / sudo), but GUI
 * apps must start inside the real user's graphical session. When SUDO_USER is
 * set we drop to that user with `runuser` and reconstruct the session env
 * (XDG_RUNTIME_DIR, the user D-Bus bus, and the Wayland/X display) so the app
 * can reach the compositor. Run directly otherwise.
 */
function launch(command, args = []) {
    log.info('launch called:', command, args);
    const uid = typeof process.getuid === 'function' ? process.getuid() : 1000;
    const sudoUser = process.env.SUDO_USER;
    const sudoUid = process.env.SUDO_UID;
    let child;
    if (uid === 0 && sudoUser && sudoUid) {
        const runtimeDir = `/run/user/${sudoUid}`;
        const env = [
            `XDG_RUNTIME_DIR=${runtimeDir}`,
            `DBUS_SESSION_BUS_ADDRESS=unix:path=${runtimeDir}/bus`,
            `DISPLAY=${process.env.DISPLAY ?? ':0'}`,
        ];
        const wayland = detectWayland(runtimeDir);
        if (wayland)
            env.push(`WAYLAND_DISPLAY=${wayland}`);
        child = (0, child_process_1.spawn)('runuser', ['-u', sudoUser, '--', 'env', ...env, command, ...args], { detached: true, stdio: 'ignore' });
    }
    else if (process.env.INVOCATION_ID) {
        // Inside the react-drm systemd user service, give the GUI app its own
        // transient scope and reconstruct the graphical session environment so it
        // can reach the compositor.
        const env = buildGuiEnv();
        const envArgs = [];
        for (const [k, v] of Object.entries(env)) {
            envArgs.push(`--setenv=${k}=${v}`);
        }
        child = (0, child_process_1.spawn)('systemd-run', ['--user', '--scope', '--quiet', ...envArgs, command, ...args], { detached: true, stdio: 'ignore' });
    }
    else {
        child = (0, child_process_1.spawn)(command, args, { detached: true, stdio: 'ignore' });
    }
    child.on('error', err => log.error('launch failed:', command, err.message));
    child.on('exit', (code, signal) => {
        if (code !== null && code !== 0) {
            log.warn(`launch exited ${code}:`, command);
        }
    });
    child.unref();
}
/** Same as {@link launch}, shaped for the dock's config-driven app entries. */
function launchApp(app) {
    launch(app.command, app.args ?? []);
}
/**
 * Focus an existing window matching `desktopId` / `wmClass` if one is running,
 * otherwise launch the app. On Wayland/GNOME tries WindowMonitorPro first, then
 * falls back to `wmctrl` / `xdotool` (X11/XWayland), and only launches a new
 * instance if no existing window was found. Returns true if an existing window
 * was focused.
 */
function focusOrLaunch(command, args, wmClass, desktopId) {
    const env = buildWmEnv();
    const base = command.split('/').pop()?.split(' ')[0];
    const gnomeCandidates = [];
    for (const c of [desktopId, wmClass, base]) {
        if (c && !gnomeCandidates.includes(c))
            gnomeCandidates.push(c);
    }
    const x11Candidates = [];
    for (const c of [wmClass, base]) {
        if (c && !x11Candidates.includes(c))
            x11Candidates.push(c);
    }
    log.info('focusOrLaunch candidates:', {
        command,
        gnomeCandidates,
        x11Candidates,
        wayland: env.WAYLAND_DISPLAY ?? null,
        display: env.DISPLAY,
    });
    const tryGnome = () => {
        for (const cand of gnomeCandidates) {
            try {
                if (focusViaWindowMonitorPro(cand)) {
                    log.info('focused via WindowMonitorPro.FocusWindow:', command, cand);
                    return true;
                }
            }
            catch (e) {
                log.debug('WindowMonitorPro focus failed for', cand, ':', e instanceof Error ? e.message : String(e));
            }
        }
        return false;
    };
    const tryX11 = () => {
        for (const cand of x11Candidates) {
            // Try wmctrl -a <class> — activates the first window whose class or title matches.
            try {
                runAsTargetUser(['wmctrl', '-a', cand], env);
                log.info('focused via wmctrl:', command, cand);
                return true;
            }
            catch (e) {
                log.debug('wmctrl failed for', cand, ':', e instanceof Error ? e.message : String(e));
            }
            // Try xdotool search --class <cand> windowactivate as a fallback.
            try {
                runAsTargetUser(['xdotool', 'search', '--class', cand, 'windowactivate'], env);
                log.info('focused via xdotool:', command, cand);
                return true;
            }
            catch (e) {
                log.debug('xdotool failed for', cand, ':', e instanceof Error ? e.message : String(e));
            }
        }
        return false;
    };
    if (env.WAYLAND_DISPLAY) {
        if (tryGnome())
            return true;
        if (tryX11())
            return true;
    }
    else {
        if (tryX11())
            return true;
        if (tryGnome())
            return true;
    }
    log.warn('no existing window found via WindowMonitorPro/wmctrl/xdotool, launching:', command);
    // No existing window to focus (or no tools available) — launch a new instance.
    launch(command, args);
    return false;
}
/** Find the user's Wayland socket name (e.g. `wayland-1`) under their runtime dir. */
function detectWayland(runtimeDir) {
    if (process.env.WAYLAND_DISPLAY)
        return process.env.WAYLAND_DISPLAY;
    try {
        return (0, fs_1.readdirSync)(runtimeDir).find(f => /^wayland-\d+$/.test(f)) ?? null;
    }
    catch {
        return null;
    }
}
