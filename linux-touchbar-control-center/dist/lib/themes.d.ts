/**
 * Named colour palettes.
 *
 * Each palette matches the generic semantic THEME.colours schema (see
 * config.blueprint.ts) — the theme is an independent palette, and layers map
 * their UI onto its generic slots. The active palette is selected by name via
 * `THEME.theme` in the user's config.
 */
import type { ThemeColours } from './theme';
/** The default dark palette (matches the app's original built-in colors). */
export declare const macos: ThemeColours;
/** A dark GNOME "Adwaita"-style palette. */
export declare const adwaitadark: ThemeColours;
/** A dark, high-contrast palette. */
export declare const darkhighcontrast: ThemeColours;
/** A light mode palette. */
export declare const light: ThemeColours;
/** The popular Nord dark palette. */
export declare const nord: ThemeColours;
/** The Dracula dark palette. */
export declare const dracula: ThemeColours;
/** Ubuntu theme — magenta/purple primary with orange accents, matching Yaru/Ubuntu branding. */
export declare const ubuntu: ThemeColours;
/** Ultra-modern OLED Obsidian palette — true-black canvas with floating dark-glass pills. */
export declare const obsidian: ThemeColours;
/** Deep cosmic Midnight OLED palette — indigo-tinted glass with cyan & violet accents. */
export declare const midnight: ThemeColours;
/** Aurora OLED palette — sleek slate glass with emerald & teal highlights. */
export declare const aurora: ThemeColours;
/** Warm Sunset OLED palette — deep plum-obsidian with amber & coral highlights. */
export declare const sunset: ThemeColours;
/** All named palettes, keyed by theme name. */
export declare const THEMES: Record<string, ThemeColours>;
