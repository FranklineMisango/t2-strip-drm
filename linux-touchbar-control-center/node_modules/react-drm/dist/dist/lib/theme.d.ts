export interface ThemeColours {
    primary: string;
    primaryHover: string;
    secondary: string;
    background: string;
    surface: string;
    surfaceVariant: string;
    textPrimary: string;
    textSecondary: string;
    textDisabled: string;
    border: string;
    borderWidth: number;
    divider: string;
    success: string;
    warning: string;
    error: string;
    info: string;
    overlay: string;
    shadow: string;
}
/** The active colour palette, resolved from THEME.theme by name. */
export declare const SELECTED_THEME: ThemeColours;
/** Hex `#rrggbb` → `rgba(r, g, b, a)` for translucent fills from a theme slot. */
export declare function withAlpha(hex: string, a: number): string;
