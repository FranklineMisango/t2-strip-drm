"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrollOffsetContext = void 0;
const react_1 = require("react");
/** Cumulative horizontal scroll offset from all ancestor overflow:scroll containers.
 *  Button reads this to return scroll-adjusted hit-test bounds. */
const _G = global;
const _K = '__react_drm_ScrollOffsetContext__';
if (!_G[_K])
    _G[_K] = (0, react_1.createContext)(0);
exports.ScrollOffsetContext = _G[_K];
