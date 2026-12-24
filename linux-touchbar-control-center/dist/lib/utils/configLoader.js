"use strict";
/**
 * Resolves the active config: the user's editable `config.ts` (gitignored,
 * not tracked — survives `git pull`) if present, else the tracked
 * `config.blueprint.ts` defaults. `install.sh` seeds `config.ts` from the
 * blueprint on first install; this fallback covers running without having
 * installed yet (e.g. `npm run dev` on a fresh clone).
 *
 * A real error in the user's `config.ts` (syntax error, bad import, etc.)
 * is rethrown rather than silently falling back, so broken edits fail loudly.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AMBIENT_STRIP = exports.THEME = exports.CUSTOM_LAYER = exports.FN_KEYS = exports.FN_LAYER = exports.DOCK = exports.vscodeKeysFor = exports.VSCODE_KEY_OVERRIDES = exports.DEFAULT_VSCODE_KEYS = exports.browserKeysFor = exports.BROWSER_KEY_OVERRIDES = exports.DEFAULT_BROWSER_KEYS = exports.CAVA = exports.SYSTEMBAR = exports.KONSOLE = exports.DOLPHIN = exports.SCREENSHOT = exports.ACTIVE_WINDOW = exports.LAYER_TRANSITION = exports.SLEEP = exports.ESC_KEY = exports.DISPLAY = void 0;
const react_drm_1 = require("react-drm");
// require() is `any`; typing it as the blueprint module keeps `keyof typeof
// blueprint` (used by cfg below) resolved to real config keys instead of the
// catch-all `string | number | symbol` — otherwise every cfg() call would
// silently type its section as `any`.
const blueprint = require('../../config.blueprint');
const log = (0, react_drm_1.createLogger)('config');
let mod;
try {
    mod = require('../../config');
    log.info('loaded user config.ts; using user overrides instead of defaults from config.blueprint.ts');
}
catch (err) {
    if (err?.code !== 'MODULE_NOT_FOUND')
        throw err;
    mod = blueprint;
    log.info('no user config.ts found; using defaults from config.blueprint.ts');
}
/** Use a section from the user's config.ts, falling back to config.blueprint.ts if missing. */
function cfg(key) {
    return mod[key] !== undefined ? mod[key] : blueprint[key];
}
exports.DISPLAY = cfg('DISPLAY');
exports.ESC_KEY = cfg('ESC_KEY');
exports.SLEEP = cfg('SLEEP');
exports.LAYER_TRANSITION = cfg('LAYER_TRANSITION');
exports.ACTIVE_WINDOW = cfg('ACTIVE_WINDOW');
exports.SCREENSHOT = cfg('SCREENSHOT');
exports.DOLPHIN = cfg('DOLPHIN');
exports.KONSOLE = cfg('KONSOLE');
exports.SYSTEMBAR = cfg('SYSTEMBAR');
exports.CAVA = cfg('CAVA');
exports.DEFAULT_BROWSER_KEYS = cfg('DEFAULT_BROWSER_KEYS');
exports.BROWSER_KEY_OVERRIDES = cfg('BROWSER_KEY_OVERRIDES');
exports.browserKeysFor = cfg('browserKeysFor');
exports.DEFAULT_VSCODE_KEYS = cfg('DEFAULT_VSCODE_KEYS');
exports.VSCODE_KEY_OVERRIDES = cfg('VSCODE_KEY_OVERRIDES');
exports.vscodeKeysFor = cfg('vscodeKeysFor');
exports.DOCK = cfg('DOCK');
exports.FN_LAYER = cfg('FN_LAYER');
exports.FN_KEYS = cfg('FN_KEYS');
exports.CUSTOM_LAYER = cfg('CUSTOM_LAYER');
exports.THEME = cfg('THEME');
exports.AMBIENT_STRIP = cfg('AMBIENT_STRIP');
// Must run before any appIconSource() call anywhere in the app (dock.tsx's
// module-level ICON_SRC included) — setIconTheme() also clears the lookup
// cache, so even a call this early is safe regardless of what else has
// already imported this module.
(0, react_drm_1.setIconTheme)(exports.DOCK.icons.theme);
