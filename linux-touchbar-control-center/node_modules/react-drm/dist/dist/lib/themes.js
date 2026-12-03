"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.THEMES = exports.ubuntu = exports.dracula = exports.nord = exports.light = exports.darkhighcontrast = exports.adwaitadark = exports.macos = void 0;
/** The default dark palette (matches the app's original built-in colors). */
exports.macos = {
    primary: '#5b8def',
    primaryHover: '#4a74d6',
    secondary: '#373737',
    background: '#000000',
    surface: '#373737',
    surfaceVariant: '#474747',
    textPrimary: '#cccccc',
    textSecondary: '#94a3b8',
    textDisabled: '#64748b',
    border: '#171717',
    borderWidth: 2,
    divider: '#1e293b',
    success: '#4ade80',
    warning: '#fde047',
    error: '#f87171',
    info: '#38bdf8',
    overlay: '#272727',
    shadow: '#000000',
};
/** A dark GNOME "Adwaita"-style palette. */
exports.adwaitadark = {
    primary: '#3584e4',
    primaryHover: '#5090ea',
    secondary: '#3d3846',
    background: '#1f1d26',
    surface: '#3d3846',
    surfaceVariant: '#4b4658',
    textPrimary: '#ffffff',
    textSecondary: '#c0bfbc',
    textDisabled: '#9a9996',
    border: '#4b4658',
    borderWidth: 2,
    divider: '#3d3846',
    success: '#2ec27e',
    warning: '#f5c211',
    error: '#e01b24',
    info: '#3584e4',
    overlay: '#101014',
    shadow: '#000000',
};
/** A dark, high-contrast palette. */
exports.darkhighcontrast = {
    primary: '#4fc3f7',
    primaryHover: '#81d4fa',
    secondary: '#b0bec5',
    background: '#000000',
    surface: '#000000',
    surfaceVariant: '#1a1a1a',
    textPrimary: '#ffffff',
    textSecondary: '#d0d0d0',
    textDisabled: '#9a9a9a',
    border: '#373737',
    borderWidth: 2,
    divider: '#373737',
    success: '#66ff99',
    warning: '#ffd740',
    error: '#ff5252',
    info: '#40c4ff',
    overlay: '#000000',
    shadow: '#000000',
};
/** A light mode palette. */
exports.light = {
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    secondary: '#e5e7eb',
    background: '#ffffff',
    surface: '#f3f4f6',
    surfaceVariant: '#e5e7eb',
    textPrimary: '#111827',
    textSecondary: '#4b5563',
    textDisabled: '#9ca3af',
    border: '#d1d5db',
    borderWidth: 2,
    divider: '#e5e7eb',
    success: '#15803d',
    warning: '#b45309',
    error: '#dc2626',
    info: '#0284c7',
    overlay: '#f9fafb',
    shadow: '#000000',
};
/** The popular Nord dark palette. */
exports.nord = {
    primary: '#88c0d0',
    primaryHover: '#81a1c1',
    secondary: '#4c566a',
    background: '#2e3440',
    surface: '#3b4252',
    surfaceVariant: '#434c5e',
    textPrimary: '#eceff4',
    textSecondary: '#d8dee9',
    textDisabled: '#4c566a',
    border: '#4c566a',
    borderWidth: 2,
    divider: '#3b4252',
    success: '#a3be8c',
    warning: '#ebcb8b',
    error: '#bf616a',
    info: '#88c0d0',
    overlay: '#2e3440',
    shadow: '#000000',
};
/** The Dracula dark palette. */
exports.dracula = {
    primary: '#bd93f9',
    primaryHover: '#ff79c6',
    secondary: '#44475a',
    background: '#282a36',
    surface: '#44475a',
    surfaceVariant: '#6272a4',
    textPrimary: '#f8f8f2',
    textSecondary: '#6272a4',
    textDisabled: '#44475a',
    border: '#6272a4',
    borderWidth: 2,
    divider: '#44475a',
    success: '#50fa7b',
    warning: '#f1fa8c',
    error: '#ff5555',
    info: '#8be9fd',
    overlay: '#282a36',
    shadow: '#000000',
};
/** Ubuntu theme — magenta/purple primary with orange accents, matching Yaru/Ubuntu branding. */
exports.ubuntu = {
    primary: '#77216f', // Ubuntu purple/magenta
    primaryHover: '#9d4edd', // lighter magenta on hover
    secondary: '#e95420', // Ubuntu orange
    background: '#1a1a1a', // near-black
    surface: '#2d2d2d', // dark gray surface
    surfaceVariant: '#3a3a3a', // slightly lighter
    textPrimary: '#ffffff',
    textSecondary: '#b0b0b0',
    textDisabled: '#666666',
    border: '#77216f',
    borderWidth: 2,
    divider: '#3a3a3a',
    success: '#00c853', // green
    warning: '#ffab00', // amber
    error: '#ff1744', // red
    info: '#2979ff', // blue
    overlay: '#1a1a1a',
    shadow: '#000000',
};
/** All named palettes, keyed by theme name. */
exports.THEMES = {
    macos: exports.macos,
    adwaitadark: exports.adwaitadark,
    darkhighcontrast: exports.darkhighcontrast,
    light: exports.light,
    nord: exports.nord,
    dracula: exports.dracula,
    ubuntu: exports.ubuntu,
};
