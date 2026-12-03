"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LETTER_ACTIVE = exports.LETTER_SOFT = exports.LETTER_DIM = exports.ACCENT_NONE = exports.ACCENT_SOFT = exports.ACCENT = exports.STRIP_BORDER = exports.STRIP_BG = exports.PILL_RADIUS = exports.PILL_TEXT_DIM = exports.PILL_TEXT = exports.PILL_BORDER_PRESSED = exports.PILL_BORDER = exports.PILL_PRESSED = exports.PILL_BG = exports.FONT = void 0;
/**
 * Shared visual language for the Touch Bar launcher — translucent "glass"
 * surfaces, hairline borders, soft shadows, an accent for the live alphabet
 * cursor. Kept in one place so the pills, the A–Z strip and the filtered menu
 * stay visually coherent.
 */
const configLoader_1 = require("../../lib/utils/configLoader");
exports.FONT = configLoader_1.THEME.fontFamily;
// Pill / chip surfaces (app rows, close button, captions)
exports.PILL_BG = 'rgba(255, 255, 255, 0.055)';
exports.PILL_PRESSED = 'rgba(255, 255, 255, 0.11)';
exports.PILL_BORDER = 'rgba(255, 255, 255,0.4)';
exports.PILL_BORDER_PRESSED = 'rgba(255, 255, 255, 0.20)';
exports.PILL_TEXT = '#eceff4';
exports.PILL_TEXT_DIM = 'rgba(236, 239, 244, 0.55)';
exports.PILL_RADIUS = 10;
// Alphabet wave strip
exports.STRIP_BG = 'rgba(15, 19, 27, 0.82)';
exports.STRIP_BORDER = 'rgba(255, 255, 255, 0.08)';
exports.ACCENT = '#5b8def';
exports.ACCENT_SOFT = 'rgba(91, 141, 239, 0.26)';
exports.ACCENT_NONE = 'rgba(91, 141, 239, 0)';
exports.LETTER_DIM = '#5d6a80';
exports.LETTER_SOFT = '#8ea0b7';
exports.LETTER_ACTIVE = '#ffffff';
