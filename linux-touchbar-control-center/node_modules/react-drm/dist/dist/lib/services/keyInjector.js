"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keys = void 0;
const react_drm_1 = require("react-drm");
let keys;
try {
    exports.keys = keys = new react_drm_1.KeyInjector();
}
catch {
    // /dev/uinput requires root or the 'uinput' group. In preview mode (or
    // without hardware) key injection isn't available — provide a no-op so
    // importing this module never crashes the app.
    exports.keys = keys = { injectKey: () => { } };
}
