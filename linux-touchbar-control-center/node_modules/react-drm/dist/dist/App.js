"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.App = App;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const RouteBranch_1 = require("./lib/routes/RouteBranch");
// Root of the app/ file-based route tree (react-drm's renderHot mounts this
// component directly — see index.tsx). app/layout.tsx owns everything that
// used to live here: boot sequence, SafeArea, the Esc-key inset.
//
// KeyboardContext is provided here, above everything, so any component can
// read it via useContext regardless of where in the tree it sits — notably
// app/layout.tsx's useLayerToggle calls, which listen for keys *before*
// they render the nested LayerHost that would otherwise be the nearest
// provider (context only flows to descendants, so a component can't read a
// provider it renders itself).
function App({ width, height, keyboard }) {
    return (react_1.default.createElement(react_drm_1.KeyboardContext.Provider, { value: keyboard },
        react_1.default.createElement(RouteBranch_1.RouteBranch, { segments: [], width: width, height: height })));
}
