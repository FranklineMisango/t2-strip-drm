export interface Session {
    type: 'wayland' | 'xorg' | 'unknown';
    /** Compositor (Wayland) or desktop (Xorg) when we can tell. */
    desktop: 'hyprland' | 'niri' | 'gnome' | 'plasma' | 'unknown';
}
export declare function detectSession(): Promise<Session>;
