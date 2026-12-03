/**
 * Pure alphabet-navigation logic for the Touch Bar launcher, kept separate
 * from the UI so it can be reasoned about and tested on its own.
 *
 * The Touch Bar is one long, short strip: A–Z is mapped linearly across the
 * launcher's usable width, and a finger position (in px) maps straight to a
 * letter. Nothing here knows about rendering.
 */
export declare const ALPHABET: string[];
/** Sentinel for app names that don't start with a letter (0–9, symbols…). */
export declare const NO_LETTER = -1;
/** Which alphabet index an app name starts with (-1 if it isn't a letter). */
export declare function letterForName(name: string): number;
/**
 * Letter under a finger at horizontal position `x` within a field `width`
 * wide. x is clamped to the field so the mapping stays stable when the finger
 * overshoots the edges. 0 → 'A', width-1 → 'Z'.
 */
export declare function letterIndexAt(x: number, width: number): number;
/** The letter glyph for an index ('' for an out-of-range index). */
export declare function letterOf(index: number): string;
