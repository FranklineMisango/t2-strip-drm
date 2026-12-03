/**
 * Mic mute state plus a toggle — polls so it stays in sync with mute changes
 * from elsewhere (a keyboard shortcut, another app), same idea as volume's
 * syncVolume. The toggle updates local state optimistically so the tap feels
 * immediate rather than waiting on the next poll.
 */
export declare function useMicMute(): {
    muted: boolean;
    toggle: () => void;
};
