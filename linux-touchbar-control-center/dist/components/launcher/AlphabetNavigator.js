"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlphabetNavigator = AlphabetNavigator;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const alphabet_1 = require("../../lib/launcher/alphabet");
const theme_1 = require("./theme");
const STRIP_H = 24;
const CELL_GUT = 3; // pill inset from each cell edge
const PILL_ON = 20; // active pill height (grows from center)
const PILL_NB = 15; // neighbor pill height (wave tail)
const PILL_OFF = 11; // resting pill height (transparent, keeps geometry)
const TICK_W = 12; // accent underline under the active letter
const TICK_H = 2.5;
const GLYPH = { 0: 15, N: 12.5, FAR: 11 };
/**
 * The A–Z strip that slides up while the user is swiping. Pure presentation,
 * input lives in TouchBarLauncher. The letters "wave": a translucent accent
 * pill rides the finger (growing from vertical center so the wave never
 * jumps), the glyph under it is the biggest and brightest and gets an accent
 * tick underneath, neighbors taper off in size and color. react-drm can't
 * tween font size, so the glyph falloff is a static 3-step around the active
 * letter — indistinguishable from a true tween at this scale.
 */
function AlphabetNavigator({ width, height, active, visible }) {
    const cell = width / alphabet_1.ALPHABET.length;
    const pillW = cell - CELL_GUT * 2;
    return (react_1.default.createElement(react_drm_1.motion.Box, { style: {
            position: 'absolute', left: 0, width, height: STRIP_H,
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: theme_1.STRIP_BG,
            borderColor: theme_1.STRIP_BORDER,
            borderWidth: 1,
            borderTopLeftRadius: 12, borderTopRightRadius: 12,
            overflow: 'hidden',
        }, 
        // Slide up from below the bar's bottom edge; fade with it.
        animate: { top: visible ? height - STRIP_H : height, opacity: visible ? 1 : 0 }, transition: { duration: 160 } }, alphabet_1.ALPHABET.map((letter, i) => {
        const d = Math.min(Math.abs(i - active), alphabet_1.ALPHABET.length - Math.abs(i - active));
        const on = d === 0;
        const nb = d === 1;
        const pillH = on ? PILL_ON : nb ? PILL_NB : PILL_OFF;
        return (react_1.default.createElement(react_drm_1.Box, { key: letter, style: { width: cell, height: STRIP_H, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.motion.Box, { animate: {
                    width: pillW, height: pillH,
                    left: CELL_GUT, top: (STRIP_H - pillH) / 2,
                    borderRadius: pillH / 2,
                    color: on ? theme_1.ACCENT : nb ? theme_1.ACCENT_SOFT : theme_1.ACCENT_NONE,
                }, transition: { tension: 420, friction: 26 } }),
            react_1.default.createElement(react_drm_1.Text, { style: {
                    color: on ? theme_1.LETTER_ACTIVE : nb ? theme_1.LETTER_SOFT : theme_1.LETTER_DIM,
                    fontSize: on ? GLYPH[0] : nb ? GLYPH.N : GLYPH.FAR,
                    fontWeight: on ? '600' : '500',
                    fontFamily: theme_1.FONT,
                    textAlign: 'center',
                    lineHeight: STRIP_H,
                } }, letter),
            on && (react_1.default.createElement(react_drm_1.Box, { style: {
                    position: 'absolute', bottom: 1, width: TICK_W, height: TICK_H,
                    borderRadius: TICK_H / 2, backgroundColor: theme_1.ACCENT,
                } }))));
    })));
}
