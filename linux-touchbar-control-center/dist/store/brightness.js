"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.displayBrightnessAtom = void 0;
const jotai_1 = require("jotai");
const brightness_1 = require("../lib/services/brightness");
/**
 * Live display brightness (0–1), shared between the brightness slider layer
 * and the splitted layer's brightness button (long-press-and-drag reads/
 * writes this directly, without waiting for the slider to mount). Keyboard
 * backlight has no quick-access control yet, so it stays local to the layer.
 */
exports.displayBrightnessAtom = (0, jotai_1.atom)((0, brightness_1.readBrightness)(brightness_1.DISPLAY_DEVICE));
