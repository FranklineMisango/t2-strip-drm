"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LayoutContext = void 0;
const react_1 = require("react");
const _G = global;
const _K = '__react_drm_LayoutContext__';
if (!_G[_K])
    _G[_K] = (0, react_1.createContext)({ current: new Map() });
// Provided by renderer.ts and updated after every commit (before layout effects run).
exports.LayoutContext = _G[_K];
