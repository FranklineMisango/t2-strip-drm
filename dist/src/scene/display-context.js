"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeDrawContext = exports.DisplaySizeContext = void 0;
const react_1 = require("react");
// Logical display size (post-rotation) of the DRM display the renderer opened.
// Defaults to the T2 Touch Bar's 2008×60 so hooks used outside a renderer still
// get a sane scale. The singleton survives hot-reload's require-cache clearing.
const _G = global;
const _K = '__react_drm_DisplaySizeContext__';
if (!_G[_K])
    _G[_K] = (0, react_1.createContext)({ width: 2008, height: 60 });
// Provided by renderer.ts from the live DrmDisplay dimensions.
exports.DisplaySizeContext = _G[_K];
const _K2 = '__react_drm_NativeDrawContext__';
if (!_G[_K2])
    _G[_K2] = (0, react_1.createContext)(null);
exports.NativeDrawContext = _G[_K2];
