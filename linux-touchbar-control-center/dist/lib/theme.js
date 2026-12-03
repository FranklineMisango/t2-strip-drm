"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SELECTED_THEME = void 0;
exports.withAlpha = withAlpha;
/**
 * Theme-driven colours (generic semantic slots).
 *
 * The theme is an independent source of truth: it exposes reusable, semantic
 * colour slots (primary / onPrimary, surface / surfaceVariant, backgrounds,
 * text tiers, status colors, borders, effects). Layers map their own UI onto
 * these slots, so the theme never depends on any specific layer.
 *
 * Reads THEME.colours from the user's config (see config.blueprint.ts).
 */
const configLoader_1 = require("./utils/configLoader");
const themes_1 = require("./themes");
const DEFAULT_THEME = 'dracula';
function resolve() {
    return themes_1.THEMES[configLoader_1.THEME.theme] ?? themes_1.THEMES[DEFAULT_THEME];
}
/** The active colour palette, resolved from THEME.theme by name. */
exports.SELECTED_THEME = resolve();
/** Hex `#rrggbb` → `rgba(r, g, b, a)` for translucent fills from a theme slot. */
function withAlpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
