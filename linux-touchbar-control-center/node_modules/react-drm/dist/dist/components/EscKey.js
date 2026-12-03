"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EscKey = EscKey;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const keyInjector_1 = require("../lib/services/keyInjector");
/**
 * On-screen Esc key for wide Touch Bars that have no physical Esc.
 * Injects KEY.ESC through the shared KeyInjector, like the Fn-key row.
 */
function EscKey({ width, height }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, backgroundColor: '#000' } },
        react_1.default.createElement(react_drm_1.Button, { color: "#373737", activeColor: "#474747", style: {
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderTopLeftRadius: 10,
                borderBottomLeftRadius: 10,
                borderTopRightRadius: 10,
                borderBottomRightRadius: 10,
            }, onClick: () => keyInjector_1.keys.pressKey(react_drm_1.KEY.ESC) },
            react_1.default.createElement(react_drm_1.Text, { fontSize: 22, style: { fontWeight: '700' } }, "esc"))));
}
