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
export const macos: ThemeColours = {
  primary:        '#5b8def',
  primaryHover:   '#4a74d6',
  secondary:      '#373737',

  background:     '#000000',
  surface:        '#373737',
  surfaceVariant: '#474747',

  textPrimary:    '#cccccc',
  textSecondary:  '#94a3b8',
  textDisabled:   '#64748b',

  border:         '#171717',
  borderWidth:     2         ,

  divider:        '#1e293b',

  success:        '#4ade80',
  warning:        '#fde047',
  error:          '#f87171',
  info:           '#38bdf8',

  overlay:        '#272727',
  shadow:         '#000000',
};

/** A dark GNOME "Adwaita"-style palette. */
export const adwaitadark: ThemeColours = {
  primary:        '#3584e4',
  primaryHover:   '#5090ea',
  secondary:      '#3d3846',

  background:     '#1f1d26',
  surface:        '#3d3846',
  surfaceVariant: '#4b4658',

  textPrimary:    '#ffffff',
  textSecondary:  '#c0bfbc',
  textDisabled:   '#9a9996',

  border:         '#4b4658',
  borderWidth:     2         ,

  divider:        '#3d3846',

  success:        '#2ec27e',
  warning:        '#f5c211',
  error:          '#e01b24',
  info:           '#3584e4',

  overlay:        '#101014',
  shadow:         '#000000',
};

/** A dark, high-contrast palette. */
export const darkhighcontrast: ThemeColours = {
  primary:        '#4fc3f7',
  primaryHover:   '#81d4fa',
  secondary:      '#b0bec5',

  background:     '#000000',
  surface:        '#000000',
  surfaceVariant: '#1a1a1a',

  textPrimary:    '#ffffff',
  textSecondary:  '#d0d0d0',
  textDisabled:   '#9a9a9a',

  border:         '#373737',
  borderWidth:     2         ,
  divider:        '#373737',

  success:        '#66ff99',
  warning:        '#ffd740',
  error:          '#ff5252',
  info:           '#40c4ff',

  overlay:        '#000000',
  shadow:         '#000000',
};

/** A light mode palette. */
export const light: ThemeColours = {
  primary:        '#2563eb',
  primaryHover:   '#1d4ed8',
  secondary:      '#e5e7eb',

  background:     '#ffffff',
  surface:        '#f3f4f6',
  surfaceVariant: '#e5e7eb',

  textPrimary:    '#111827',
  textSecondary:  '#4b5563',
  textDisabled:   '#9ca3af',

  border:         '#d1d5db',
  borderWidth:     2         ,

  divider:        '#e5e7eb',

  success:        '#15803d',
  warning:        '#b45309',
  error:          '#dc2626',
  info:           '#0284c7',

  overlay:        '#f9fafb',
  shadow:         '#000000',
};

/** The popular Nord dark palette. */
export const nord: ThemeColours = {
  primary:        '#88c0d0',
  primaryHover:   '#81a1c1',
  secondary:      '#4c566a',

  background:     '#2e3440',
  surface:        '#3b4252',
  surfaceVariant: '#434c5e',

  textPrimary:    '#eceff4',
  textSecondary:  '#d8dee9',
  textDisabled:   '#4c566a',

  border:         '#4c566a',
  borderWidth:     2         ,

  divider:        '#3b4252',

  success:        '#a3be8c',
  warning:        '#ebcb8b',
  error:          '#bf616a',
  info:           '#88c0d0',

  overlay:        '#2e3440',
  shadow:         '#000000',
};

/** The Dracula dark palette. */
export const dracula: ThemeColours = {
  primary:        '#bd93f9',
  primaryHover:   '#ff79c6',
  secondary:      '#44475a',

  background:     '#282a36',
  surface:        '#44475a',
  surfaceVariant: '#6272a4',

  textPrimary:    '#f8f8f2',
  textSecondary:  '#6272a4',
  textDisabled:   '#44475a',

  border:         '#6272a4',
  borderWidth:     2         ,

  divider:        '#44475a',

  success:        '#50fa7b',
  warning:        '#f1fa8c',
  error:          '#ff5555',
  info:           '#8be9fd',

  overlay:        '#282a36',
  shadow:         '#000000',
};

/** Ubuntu theme — magenta/purple primary with orange accents, matching Yaru/Ubuntu branding. */
export const ubuntu: ThemeColours = {
  primary:        '#77216f',   // Ubuntu purple/magenta
  primaryHover:   '#9d4edd',   // lighter magenta on hover
  secondary:      '#e95420',   // Ubuntu orange

  background:     '#1a1a1a',   // near-black
  surface:        '#2d2d2d',   // dark gray surface
  surfaceVariant: '#3a3a3a',   // slightly lighter

  textPrimary:    '#ffffff',
  textSecondary:  '#b0b0b0',
  textDisabled:   '#666666',

  border:         '#77216f',
  borderWidth:     2         ,

  divider:        '#3a3a3a',

  success:        '#00c853',   // green
  warning:        '#ffab00',   // amber
  error:          '#ff1744',   // red
  info:           '#2979ff',   // blue

  overlay:        '#1a1a1a',
  shadow:         '#000000',
};

/** Ultra-modern OLED Obsidian palette — true-black canvas with floating dark-glass pills. */
export const obsidian: ThemeColours = {
  primary:        '#38bdf8',   // crisp sky cyan
  primaryHover:   '#7dd3fc',
  secondary:      '#818cf8',   // soft indigo

  background:     '#000000',   // pure OLED black
  surface:        '#11141c',   // deep floating pill surface
  surfaceVariant: '#1b2230',   // active / pressed pill

  textPrimary:    '#f1f5f9',
  textSecondary:  '#94a3b8',
  textDisabled:   '#475569',

  border:         '#1f2937',   // subtle 1px hairline
  borderWidth:    1,

  divider:        '#1e293b',

  success:        '#10b981',   // vivid emerald (market up / healthy)
  warning:        '#f59e0b',   // warm amber
  error:          '#f43f5e',   // crisp rose (market down / alert)
  info:           '#38bdf8',   // electric sky

  overlay:        '#161b26',
  shadow:         '#000000',
};

/** Deep cosmic Midnight OLED palette — indigo-tinted glass with cyan & violet accents. */
export const midnight: ThemeColours = {
  primary:        '#22d3ee',
  primaryHover:   '#67e8f9',
  secondary:      '#a78bfa',

  background:     '#000000',
  surface:        '#0f1526',
  surfaceVariant: '#1a2340',

  textPrimary:    '#f8fafc',
  textSecondary:  '#94a3b8',
  textDisabled:   '#475569',

  border:         '#233054',
  borderWidth:    1,

  divider:        '#1e293b',

  success:        '#34d399',
  warning:        '#fbbf24',
  error:          '#fb7185',
  info:           '#22d3ee',

  overlay:        '#131b33',
  shadow:         '#000000',
};

/** Aurora OLED palette — sleek slate glass with emerald & teal highlights. */
export const aurora: ThemeColours = {
  primary:        '#34d399',
  primaryHover:   '#6ee7b7',
  secondary:      '#2dd4bf',

  background:     '#000000',
  surface:        '#0d1717',
  surfaceVariant: '#162828',

  textPrimary:    '#ecfdf5',
  textSecondary:  '#94a3b8',
  textDisabled:   '#475569',

  border:         '#1b3333',
  borderWidth:    1,

  divider:        '#162a2a',

  success:        '#34d399',
  warning:        '#fbbf24',
  error:          '#f87171',
  info:           '#2dd4bf',

  overlay:        '#102020',
  shadow:         '#000000',
};

/** Warm Sunset OLED palette — deep plum-obsidian with amber & coral highlights. */
export const sunset: ThemeColours = {
  primary:        '#fb923c',
  primaryHover:   '#fdba74',
  secondary:      '#fb7185',

  background:     '#000000',
  surface:        '#181119',
  surfaceVariant: '#271b29',

  textPrimary:    '#fff7ed',
  textSecondary:  '#a8a29e',
  textDisabled:   '#57534e',

  border:         '#312233',
  borderWidth:    1,

  divider:        '#291c2b',

  success:        '#4ade80',
  warning:        '#fbbf24',
  error:          '#fb7185',
  info:           '#fb923c',

  overlay:        '#1f1521',
  shadow:         '#000000',
};

/** All named palettes, keyed by theme name. */
export const THEMES: Record<string, ThemeColours> = {
  obsidian,
  midnight,
  aurora,
  sunset,
  macos,
  adwaitadark,
  darkhighcontrast,
  light,
  nord,
  dracula,
  ubuntu,
};
