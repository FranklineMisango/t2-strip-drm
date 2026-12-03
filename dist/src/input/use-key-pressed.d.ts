import type { KeyboardReader, KeyId } from '../native/keyboard';
/**
 * Returns true while the given key is held down.
 *
 * key — keycode number, numeric string, or name ('fn', 'ctrl', 'F1', …).
 * reader — optional explicit KeyboardReader; falls back to KeyboardContext.
 */
export declare function useKeyPressed(key: KeyId, reader?: KeyboardReader): boolean;
