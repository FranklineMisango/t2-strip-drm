"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Loader = Loader;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const useAnimate_1 = require("../lib/hooks/useAnimate");
const fs_1 = require("fs");
const DURATION = 2000;
const FROM = 685;
const TO = -685;
function Loader({ width = 120, height = 60 }) {
    const [offset, setOffset] = (0, react_1.useState)(FROM);
    const opacity = (0, useAnimate_1.useAnimate)(1, 400, useAnimate_1.ease.out); // fade in on mount
    (0, react_1.useEffect)(() => {
        const start = Date.now();
        const id = setInterval(() => {
            const t = ((Date.now() - start) % DURATION) / DURATION;
            setOffset(FROM + t * (TO - FROM));
        }, 33);
        return () => clearInterval(id);
    }, []);
    const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><path fill="none" stroke="#cccccc" stroke-width="6" stroke-linecap="round" stroke-dasharray="300 385" stroke-dashoffset="${offset}" d="M275 75c0 31-27 50-50 50-58 0-92-100-150-100-28 0-50 22-50 50s23 50 50 50c58 0 92-100 150-100 24 0 50 19 50 50Z"/></svg>`;
    function loadLogo() {
        const file = 'public/logo.png';
        const data = (0, fs_1.readFileSync)(file).toString('base64');
        return '<svg xmlns="http://www.w3.org/2000/svg" ' +
            `viewBox="0 0 ${300} ${40}">` +
            `<image width="${300}" height="${40}" ` +
            `href="data:image/png;base64,${data}"/></svg>`;
    }
    const LOGO = loadLogo();
    return (react_1.default.createElement(react_drm_1.Box, { width: 300, height: 40, style: {
        // backgroundColor:"red"
        } },
        react_1.default.createElement(react_drm_1.Svg, { src: LOGO ?? '', width: 300, height: 40 })));
}
