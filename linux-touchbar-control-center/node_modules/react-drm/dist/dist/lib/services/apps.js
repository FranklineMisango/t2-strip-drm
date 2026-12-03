"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseExec = parseExec;
exports.getInstalledApps = getInstalledApps;
exports.parseFavoriteApps = parseFavoriteApps;
exports.getLauncherApps = getLauncherApps;
exports.getRunningApps = getRunningApps;
exports.onRunningAppsChanged = onRunningAppsChanged;
exports.watchFavoriteApps = watchFavoriteApps;
exports.getDockApps = getDockApps;
const node_fs_1 = require("node:fs");
const node_child_process_1 = require("node:child_process");
const dbus_next_1 = __importDefault(require("dbus-next"));
const node_path_1 = __importDefault(require("node:path"));
const react_drm_1 = require("react-drm");
// ─── Exec parsing ────────────────────────────────────────────────────────────
/**
 * Clean an Exec= line from a .desktop file into a command + argv.
 * Drops the .desktop field codes (%f %F %u …) and decodes %% → %, tokenizes
 * respecting quotes. Returns { command: null } when nothing executable is left.
 */
function parseExec(exec) {
    const cleaned = exec.replace(/%[fFuUdDnNickvm]/g, '').replace(/%%/g, '%').trim();
    if (!cleaned)
        return { command: null, args: [] };
    const tokens = [];
    let cur = '';
    let quote = null;
    for (const ch of cleaned) {
        if (quote) {
            if (ch === quote)
                quote = null;
            else
                cur += ch;
        }
        else if (ch === '"' || ch === "'") {
            quote = ch;
        }
        else if (ch === ' ' || ch === '\t') {
            if (cur) {
                tokens.push(cur);
                cur = '';
            }
        }
        else {
            cur += ch;
        }
    }
    if (cur)
        tokens.push(cur);
    return { command: tokens[0] ?? null, args: tokens.slice(1) };
}
/** Minimal [Desktop Entry] reading — key=value lines, no localization (Name only). */
function readDesktop(data) {
    const desc = {};
    let inEntry = false;
    for (const rawLine of data.split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#'))
            continue;
        if (line.startsWith('[')) {
            inEntry = line === '[Desktop Entry]';
            continue;
        }
        if (!inEntry)
            continue;
        const eq = line.indexOf('=');
        if (eq < 1)
            continue;
        desc[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
    }
    if (desc.Type && desc.Type !== 'Application')
        return null;
    const name = desc.Name?.trim();
    const exec = desc.Exec?.trim();
    if (!name || !exec)
        return null;
    return {
        name,
        exec,
        icon: desc.Icon?.trim(),
        type: desc.Type,
        noDisplay: desc.NoDisplay === 'true',
        hidden: desc.Hidden === 'true',
    };
}
/** Icon= may be a freedesktop name or an absolute SVG/PNG/JPEG/WEBP path. */
function resolveIcon(icon) {
    return icon ? (0, react_drm_1.appIconSource)(icon) : null;
}
// ─── Directories ─────────────────────────────────────────────────────────────
function appDirs() {
    const home = process.env.HOME ?? '';
    return [
        `${home}/.local/share/applications`,
        `${home}/.local/share/flatpak/exports/share/applications`,
        '/var/lib/flatpak/exports/share/applications',
        '/var/lib/snapd/desktop/applications',
        '/usr/local/share/applications',
        '/usr/share/applications',
    ];
}
// ─── Scan ────────────────────────────────────────────────────────────────────
/**
 * All installed apps, alphabetical, deduped by desktop-file id (a user-local
 * file overrides the identically-named system one). Cached after the first call.
 * Returns [] when the system has no Application .desktop entries.
 */
function getInstalledApps() {
    if (installed)
        return installed;
    installed = scanApps();
    return installed;
}
let installed = null;
function scanApps() {
    const byId = new Map();
    for (const dir of appDirs()) {
        let files;
        try {
            files = (0, node_fs_1.readdirSync)(dir);
        }
        catch {
            continue;
        }
        for (const file of files) {
            if (!file.endsWith('.desktop'))
                continue;
            if (byId.has(file))
                continue; // higher-priority dir already won this id
            let entry;
            try {
                entry = readDesktop((0, node_fs_1.readFileSync)(node_path_1.default.join(dir, file), 'utf8'));
            }
            catch {
                continue;
            }
            if (!entry || entry.noDisplay || entry.hidden)
                continue;
            const { command, args } = parseExec(entry.exec);
            if (!command)
                continue;
            byId.set(file, { id: file, name: entry.name, iconSrc: resolveIcon(entry.icon), command, args });
        }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}
function parseFavoriteApps(output) {
    return Array.from(output.matchAll(/'([^']+\.desktop)'/g), match => match[1]);
}
/** Ubuntu Dock/GNOME Dash favorites in their visible order, with the complete
 * installed-app list as fallback on other desktops. */
function getLauncherApps() {
    const all = getInstalledApps();
    try {
        const output = (0, node_child_process_1.execFileSync)('gsettings', ['get', 'org.gnome.shell', 'favorite-apps'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        const favorites = favoriteApps(output, all);
        if (favorites.length > 0)
            return favorites;
    }
    catch { /* gsettings/GNOME is optional */ }
    return all;
}
function favoriteApps(output, all) {
    const byId = new Map(all.map(app => [app.id, app]));
    const favorites = parseFavoriteApps(output)
        .map(id => byId.get(id))
        .filter((app) => app !== undefined);
    return Array.from(new Map(favorites.map(app => [app.id, app])).values());
}
/** Applications Shell.AppSystem considers running, including unpinned apps.
 * Provided by window-monitor-pro because GNOME blocks Shell.Introspection for
 * ordinary processes.
 *
 * ONE persistent bus connection, shared by the poll and the signal
 * subscription — creating a fresh sessionBus per call (the old shape) churns
 * sockets/reconnect machinery every 5 s while the dock is open. */
let sharedBus = null;
let sharedIface = null;
async function runningAppsIface() {
    if (sharedIface)
        return sharedIface;
    const bus = dbus_next_1.default.sessionBus();
    const obj = await bus.getProxyObject('org.gnome.Shell', '/org/gnome/Shell/Extensions/WindowMonitorPro');
    sharedBus = bus;
    sharedIface = obj.getInterface('org.gnome.Shell.Extensions.WindowMonitorPro');
    bus.on('error', () => {
        sharedIface = null;
        try {
            sharedBus?.disconnect();
        }
        catch { /* already down */ }
        sharedBus = null;
    });
    return sharedIface;
}
async function getRunningApps() {
    try {
        const iface = await runningAppsIface();
        const apps = await iface.RunningApps();
        const parsed = JSON.parse(apps);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
/** Subscribe to the extension's RunningAppsChanged signal (fired by Shell's
 * app-state-changed). Returns an unsubscribe function; a no-op when GNOME is
 * unavailable (the caller then keeps its safety poll). */
async function onRunningAppsChanged(callback) {
    try {
        const iface = await runningAppsIface();
        iface.on('RunningAppsChanged', callback);
        return () => { try {
            iface.removeListener('RunningAppsChanged', callback);
        }
        catch { /* bus already down */ } };
    }
    catch {
        return () => { };
    }
}
/** Event-driven favorites watching: `gsettings monitor` emits a line on every
 * change of favorite-apps. One long-lived process while the dock is open — a
 * dock reorder in GNOME lands on the bar immediately instead of at the next
 * favorites poll tick. Returns a stop function; no-op without gsettings. */
function watchFavoriteApps(onChange) {
    try {
        const proc = (0, node_child_process_1.spawn)('gsettings', ['monitor', 'org.gnome.shell', 'favorite-apps'], {
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        proc.stdout?.on('data', onChange);
        proc.on('error', () => { }); // gsettings unavailable — caller keeps the poll
        return () => { proc.kill(); };
    }
    catch {
        return () => { };
    }
}
/** Ubuntu Dock semantics: pinned favorites in visible order, followed by
 * running unpinned apps in GNOME Shell's running-app order. */
async function getDockApps() {
    const all = getInstalledApps();
    let apps = getLauncherApps();
    const running = await getRunningApps();
    if (running.length > 0) {
        const byId = new Map(all.map(app => [app.id, app]));
        const present = new Set(apps.map(app => app.id));
        for (const app of running) {
            if (present.has(app.id))
                continue;
            const known = byId.get(app.id);
            const command = known?.command ?? `gtk-launch ${app.id.replace(/\.desktop$/, '')}`;
            const item = {
                id: app.id,
                name: known?.name ?? app.name,
                iconSrc: known?.iconSrc ?? (0, react_drm_1.appIconSource)(app.icon),
                command,
                args: known?.args ?? [],
            };
            apps = [...apps, item];
            present.add(app.id);
        }
    }
    return apps;
}
