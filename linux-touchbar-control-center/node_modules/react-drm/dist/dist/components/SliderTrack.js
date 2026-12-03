"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SliderTrack = SliderTrack;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const theme_1 = require("../lib/theme");
// Real macOS Touch Bar OSD slider: a thin line with a large gray knob that
// carries the icon and rides on top of it at all times — not a Control
// Center panel pill. Filled (left of knob) is a thicker bright line; empty
// (right of knob) is a thin translucent one.
const KNOB_D = 32;
const LINE_FILLED_H = 4;
const LINE_EMPTY_H = 2;
/** Fully-rounded (pill/circle) radius for a box of height `h`. */
const pillRadius = (h) => h / 2;
function SliderTrack({ fill, icon, width }) {
    // Rounded to whole pixels — the native renderer builds each rounded-rect
    // path from these coordinates directly, and fractional edges here can get
    // clipped by a hair on whichever side the fraction lands, depending on the
    // current fill value. Integer pixels keep every edge landing consistently.
    const knobX = Math.round(Math.max(0, Math.min(width - KNOB_D, fill * width - KNOB_D / 2)));
    const knobCenter = knobX + KNOB_D / 2;
    const filledW = Math.max(0, Math.min(width, knobCenter));
    const emptyX = Math.min(width, knobCenter);
    const emptyW = Math.max(0, width - emptyX);
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, height: KNOB_D } },
        filledW > 0 && (react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', left: 0, top: (KNOB_D - LINE_FILLED_H) / 2,
                width: filledW, height: LINE_FILLED_H, borderRadius: pillRadius(LINE_FILLED_H),
                backgroundColor: theme_1.SELECTED_THEME.primary,
            } })),
        emptyW > 0 && (react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', left: emptyX, top: (KNOB_D - LINE_EMPTY_H) / 2,
                width: emptyW, height: LINE_EMPTY_H, borderRadius: pillRadius(LINE_EMPTY_H),
                backgroundColor: theme_1.SELECTED_THEME.textDisabled,
            } })),
        react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', left: knobX, top: 0,
                width: KNOB_D, height: KNOB_D, borderRadius: pillRadius(KNOB_D),
                backgroundColor: theme_1.SELECTED_THEME.surfaceVariant,
                alignItems: 'center', justifyContent: 'center',
                // shadowColor: 'rgba(0,0,0,0.5)', shadowOffsetY: 1, shadowRadius: 4, shadowOpacity: 1,
            } }, icon)));
}
