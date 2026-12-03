"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pomoFlashAtom = exports.pomoSessionsAtom = exports.pomoRunningAtom = exports.pomoElapsedAtom = exports.POMO_SESSION = void 0;
const jotai_1 = require("jotai");
exports.POMO_SESSION = 25 * 60; // seconds in one pomodoro
exports.pomoElapsedAtom = (0, jotai_1.atom)(0);
exports.pomoRunningAtom = (0, jotai_1.atom)(false);
exports.pomoSessionsAtom = (0, jotai_1.atom)(0);
exports.pomoFlashAtom = (0, jotai_1.atom)(false);
