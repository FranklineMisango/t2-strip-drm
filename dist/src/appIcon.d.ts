/**
 * Force icon lookups to prefer this theme instead of auto-detecting from
 * kdeglobals/GTK settings — e.g. wire an app-level config's `theme` field
 * through here at startup. Pass null to go back to auto-detection. Clears
 * the resolution cache, so it takes effect immediately even if some icons
 * were already looked up under the previous theme.
 */
export declare function setIconTheme(theme: string | null): void;
/**
 * Resolve an icon name or absolute .desktop Icon= path to an <Svg>-renderable
 * file path, or null if not found. Results are memoised, so call freely.
 */
export declare function appIconSource(icon: string): string | null;
