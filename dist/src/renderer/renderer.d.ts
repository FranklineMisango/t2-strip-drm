import React from 'react';
import { KeyboardReader } from '../native/keyboard';
import type { Display } from '../native/binding';
export interface RenderOptions {
    /**
     * Dim to half brightness after this many idle seconds (step 1).
     * 0 = screen-saver disabled (default).
     */
    dimSecs?: number;
    /**
     * Additional seconds after dim before the screen goes fully off (step 2).
     * Defaults to the same value as dimSecs.
     */
    offSecs?: number;
    /** @deprecated  Use dimSecs instead. */
    screenSaverSecs?: number;
    /**
     * Sweep the entire frame ±11 px horizontally (sinusoidal Y ±2 px) to spread
     * AMOLED pixel wear.  Value = seconds for one direction sweep (default: 300 s).
     * 0 = disabled.
     */
    pixelShiftSecs?: number;
    /**
     * If provided, the renderer subscribes to this KeyboardReader for idle
     * activity detection instead of opening the keyboard device a second time.
     */
    keyboardReader?: KeyboardReader;
    /**
     * Scale Touch Bar brightness to match the main display brightness.
     * Default: false.
     */
    adaptiveBrightness?: boolean;
    /**
     * Fixed brightness level when adaptiveBrightness is false.
     * Hardware supports exactly 3 levels: 0 (off), 1 (half), 2 (full).
     * Default: 2 (full brightness).
     */
    activeBrightness?: 0 | 1 | 2;
    /**
     * Max framebuffer flushes per second. Bursts (e.g. 60fps spring frames)
     * coalesce into a single trailing flush, keeping the appletbdrm USB
     * request/response handshake within its timeout window. Default: 30.
     */
    flushFps?: number;
    partialFlush?: boolean;
    /**
     * Open the native Touch Bar touchpad and wire its gestures into the touch
     * registry. Default: true. Set false when there's no real Touch Bar to read
     * from (e.g. the browser preview backend, which drives touch input over
     * its own WebSocket connection instead) — otherwise the renderer retries
     * the open forever on the INPUT_RETRY_MS cadence, logging a warning each time.
     */
    touchEnabled?: boolean;
}
export interface RenderResult {
    /** Unmount the React tree. */
    unmount: () => void;
    /**
     * Push a new React element into the existing renderer without reopening the
     * display.  Used by hot-reload to swap in updated components.
     */
    update: (element: React.ReactNode) => void;
    /**
     * Legacy one-shot tap hit-test (fires on touch-down).
     * Use touchStart / touchMove / touchEnd for swipe support.
     */
    hitTest: (x: number, y: number) => void;
    /** Call when a finger touches down. Fires tap handlers + starts swipe tracking. */
    touchStart: (x: number, y: number) => void;
    /** Call when the finger moves. */
    touchMove: (x: number, y: number) => void;
    /** Call when the finger lifts. Fires swipe handlers if gesture qualifies. */
    touchEnd: (x: number, y: number) => void;
    /**
     * Signal user activity — resets the idle timer and wakes the display if it
     * was dimmed or off.  Call this from keyboard / custom input handlers.
     */
    wake: () => void;
    /**
     * Quiesce before system sleep: stop rendering and idle watchers and close
     * the DRM fd (the device disappears during suspend anyway). The React tree
     * stays mounted; commits keep updating the scene off-screen.
     */
    suspend: () => void;
    /**
     * Undo suspend() after the device is back (attached + driver bound):
     * reopens the display, restarts the watchers and repaints the latest scene.
     */
    resume: () => void;
}
export declare function render(element: React.ReactNode, display: Display, options?: RenderOptions): RenderResult;
