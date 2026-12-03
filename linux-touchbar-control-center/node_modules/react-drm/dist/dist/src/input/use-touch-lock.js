"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useTouchLock = useTouchLock;
const react_1 = require("react");
const touch_registry_1 = require("./touch-registry");
function useTouchLock() {
    const registry = (0, react_1.useContext)(touch_registry_1.TouchRegistryContext);
    return {
        lock: () => registry?.setLocked(true),
        unlock: () => registry?.setLocked(false),
    };
}
