"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setIconTheme = setIconTheme;
exports.appIconSource = appIconSource;
const crypto_1 = require("crypto");
const fs_1 = require("fs");
const child_process_1 = require("child_process");
const path_1 = require("path");
/**
 * Resolve a freedesktop icon name (e.g. `org.kde.dolphin`, `firefox`) to a file
 * the librsvg-backed <Svg> can draw. SVG icons are returned directly; PNG icons
 * are wrapped once into a tiny inline-SVG <image> (librsvg renders embedded
 * raster) written to /tmp, so the whole dock stays on the crisp draw_svg path
 * without adding a PNG decoder. Returns null when nothing matches → the caller
 * falls back to a react-icons glyph.
 */
// Under sudo the app runs as root; resolve the *real* user's home for themes.
const HOME = process.env.SUDO_USER ? `/home/${process.env.SUDO_USER}` : (process.env.HOME ?? '/root');
const ICON_BASES = [
    (0, path_1.join)(HOME, '.local/share/icons'),
    (0, path_1.join)(HOME, '.icons'),
    (0, path_1.join)(HOME, '.local/share/flatpak/exports/share/icons'),
    '/var/lib/flatpak/exports/share/icons',
    '/usr/share/icons',
    '/usr/local/share/icons',
];
const PIXMAPS = '/usr/share/pixmaps';
const TMP_DIR = '/tmp/.react-drm-icons';
/** Read `Theme=` from a named section of a simple INI file. */
function iniValue(file, section, key) {
    try {
        const txt = (0, fs_1.readFileSync)(file, 'utf8');
        const lines = txt.split('\n');
        let inSection = false;
        for (const raw of lines) {
            const line = raw.trim();
            if (line.startsWith('[')) {
                inSection = line.toLowerCase() === `[${section.toLowerCase()}]`;
                continue;
            }
            if (inSection) {
                const m = line.match(new RegExp(`^${key}\\s*=\\s*(.+)$`));
                if (m)
                    return m[1].trim();
            }
        }
    }
    catch { /* missing file */ }
    return null;
}
let themeOverride = null;
/**
 * Force icon lookups to prefer this theme instead of auto-detecting from
 * kdeglobals/GTK settings — e.g. wire an app-level config's `theme` field
 * through here at startup. Pass null to go back to auto-detection. Clears
 * the resolution cache, so it takes effect immediately even if some icons
 * were already looked up under the previous theme.
 */
function setIconTheme(theme) {
    themeOverride = theme;
    cache.clear();
}
let gnomeThemeCached;
function gnomeIconTheme() {
    if (gnomeThemeCached !== undefined)
        return gnomeThemeCached;
    try {
        const out = (0, child_process_1.execFileSync)('gsettings', ['get', 'org.gnome.desktop.interface', 'icon-theme'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            timeout: 1500,
        }).trim().replace(/^'|'$/g, '');
        gnomeThemeCached = out || null;
    }
    catch {
        gnomeThemeCached = null;
    }
    return gnomeThemeCached;
}
/** The forced theme if set, else the user's configured one (KDE, GTK, GNOME), else hicolor. */
function currentTheme() {
    return themeOverride ?? (iniValue((0, path_1.join)(HOME, '.config/kdeglobals'), 'Icons', 'Theme') ??
        iniValue((0, path_1.join)(HOME, '.config/gtk-4.0/settings.ini'), 'Settings', 'gtk-icon-theme-name') ??
        iniValue((0, path_1.join)(HOME, '.config/gtk-3.0/settings.ini'), 'Settings', 'gtk-icon-theme-name') ??
        gnomeIconTheme() ??
        'hicolor');
}
// A function, not a frozen constant — so a setIconTheme() call after module
// load (unavoidable: it depends on app config, which loads after this
// library) is picked up by the next lookup regardless of import order.
function themeChain() {
    return Array.from(new Set([currentTheme(), 'Yaru', 'breeze', 'Papirus', 'Adwaita', 'hicolor']));
}
// Common raster sizes, in preference order (closest-to-TARGET-ish first).
const SIZES = [64, 48, 96, 128, 32, 256, 512, 24, 22, 16];
/**
 * Candidate file paths for one (base, theme, name), ordered best-first. This
 * probes the handful of standard freedesktop layouts with existsSync instead of
 * crawling the whole theme tree — a few dozen cheap stat()s vs. reading every
 * file in Papirus/hicolor (which was blocking the first dock switch).
 */
function candidates(base, theme, name) {
    const dir = (0, path_1.join)(base, theme);
    const out = [];
    out.push((0, path_1.join)(dir, 'scalable/apps', `${name}.svg`)); // most themes (Adwaita, Papirus, hicolor)
    out.push((0, path_1.join)(dir, 'apps/scalable', `${name}.svg`)); // WhiteSur and other GNOME-family themes: apps/scalable/
    for (const s of SIZES)
        out.push((0, path_1.join)(dir, 'apps', String(s), `${name}.svg`)); // Breeze: apps/<size>/
    for (const s of SIZES)
        out.push((0, path_1.join)(dir, `${s}x${s}`, 'apps', `${name}.svg`)); // sized svg
    for (const s of SIZES)
        out.push((0, path_1.join)(dir, `${s}x${s}`, 'apps', `${name}.png`)); // sized raster
    out.push((0, path_1.join)(dir, 'scalable/apps', `${name}-symbolic.svg`));
    out.push((0, path_1.join)(dir, 'apps/scalable', `${name}-symbolic.svg`));
    out.push((0, path_1.join)(dir, 'symbolic/apps', `${name}-symbolic.svg`));
    // Sized symbolic — some themes (Breeze, WhiteSur) only ship a symbolic
    // variant at small sizes, no plain non-symbolic file at any size.
    for (const s of SIZES)
        out.push((0, path_1.join)(dir, 'apps', String(s), `${name}-symbolic.svg`));
    return out;
}
const cache = new Map();
/** Find the best icon file for a name across the theme chain + pixmaps. */
function findIcon(name) {
    if (cache.has(name))
        return cache.get(name);
    const resolve = () => {
        // Already a usable path?
        if (((0, path_1.isAbsolute)(name) || name.includes('/')) && (0, fs_1.existsSync)(name))
            return name;
        // Probe standard layouts: preferred theme first, then fallbacks.
        for (const theme of themeChain()) {
            for (const base of ICON_BASES) {
                for (const p of candidates(base, theme, name)) {
                    if ((0, fs_1.existsSync)(p))
                        return p;
                }
            }
        }
        // Loose files in pixmaps.
        for (const ext of ['svg', 'png']) {
            const p = (0, path_1.join)(PIXMAPS, `${name}.${ext}`);
            if ((0, fs_1.existsSync)(p))
                return p;
        }
        return null;
    };
    const best = resolve();
    cache.set(name, best);
    return best;
}
/** Wrap a raster icon (PNG/JPEG/WEBP) into an inline-SVG <image> file librsvg can render. */
function wrapRaster(file) {
    if (!(0, fs_1.existsSync)(file))
        return null;
    try {
        const mime = /\.jpe?g$/i.test(file) ? 'image/jpeg'
            : /\.webp$/i.test(file) ? 'image/webp' : 'image/png';
        (0, fs_1.mkdirSync)(TMP_DIR, { recursive: true });
        // Include a short hash of the full path so distinct apps that share a
        // generic filename (e.g. Snap apps' .../meta/gui/icon.png) don't collide.
        const hash = (0, crypto_1.createHash)('sha1').update(file).digest('hex').slice(0, 10);
        const stem = (0, path_1.basename)(file).replace(/\.(png|jpe?g|webp)$/i, '');
        const out = (0, path_1.join)(TMP_DIR, `${stem}-${hash}.svg`);
        if (!(0, fs_1.existsSync)(out)) {
            const b64 = (0, fs_1.readFileSync)(file).toString('base64');
            const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
                'viewBox="0 0 1 1"><image width="1" height="1" preserveAspectRatio="xMidYMid meet" ' +
                `xlink:href="data:${mime};base64,${b64}"/></svg>`;
            (0, fs_1.writeFileSync)(out, svg);
        }
        return out;
    }
    catch {
        return null;
    }
}
/** Resolve an absolute .desktop Icon= file into an <Svg>-renderable path. */
function resolveAbsoluteIcon(file) {
    if (!(0, fs_1.existsSync)(file))
        return null;
    if (/\.svg$/i.test(file))
        return file;
    return /\.(png|jpe?g|webp)$/i.test(file) ? wrapRaster(file) : null;
}
/**
 * Resolve an icon name or absolute .desktop Icon= path to an <Svg>-renderable
 * file path, or null if not found. Results are memoised, so call freely.
 */
function appIconSource(icon) {
    if (!icon)
        return null;
    if (icon.startsWith('/'))
        return resolveAbsoluteIcon(icon);
    const file = findIcon(icon);
    if (!file)
        return null;
    return /\.(png|jpe?g|webp)$/i.test(file) ? wrapRaster(file) : file;
}
