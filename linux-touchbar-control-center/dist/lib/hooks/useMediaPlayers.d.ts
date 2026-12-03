export type PlayerStatus = 'Playing' | 'Paused' | 'Stopped';
export interface MediaPlayerState {
    title: string;
    artist: string;
    status: PlayerStatus;
    /** Album-art URL from MPRIS `mpris:artUrl` (http/https/file/data), or '' if none. */
    artUrl: string;
    /** Track length in microseconds (MPRIS `mpris:length`), 0 if unknown. */
    length: number;
    /** Last sampled playback position in microseconds (MPRIS `Position`). */
    position: number;
    /** Current track object path (MPRIS `mpris:trackid`), needed for SetPosition. */
    trackId: string;
}
export interface MediaPlayer {
    /** D-Bus service name, e.g. `org.mpris.MediaPlayer2.spotify`. */
    service: string;
    /** Human-readable source for the matched player service. */
    name: 'chrome' | 'firefox' | 'spotify';
    /** Current playback state. */
    state: MediaPlayerState;
    /** Toggle play/pause on this player. */
    playPause(): void;
    /** Skip to the next track. */
    next(): void;
    /** Go back to the previous track. */
    previous(): void;
    /** Seek to an absolute position in microseconds (MPRIS `SetPosition`). */
    seek(positionUs: number): void;
}
export interface UseMediaPlayersResult {
    /** True when at least one supported MPRIS player is present on the bus. */
    show: boolean;
    /** True when no supported MPRIS player is present (convenience alias). */
    hide: boolean;
    /** True until the first bus scan resolves — distinguishes "still discovering" from "no players". */
    loading: boolean;
    /** One entry per detected player, in detection order. */
    players: MediaPlayer[];
}
/**
 * Tracks supported MPRIS2 players, including Spotify, Firefox and
 * Chromium-based browsers.
 * Returns visibility flags and an array of control/status objects.
 */
export declare function useMediaPlayers(): UseMediaPlayersResult;
