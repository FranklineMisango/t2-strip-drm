"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mediaMprisListPinnedAtom = void 0;
const jotai_1 = require("jotai");
/**
 * True when the left-side `mediaMprisList` layer is manually "pinned" / locked.
 * When true, the split layer will not auto-switch the left panel based on the
 * active window.
 */
exports.mediaMprisListPinnedAtom = (0, jotai_1.atom)(false);
