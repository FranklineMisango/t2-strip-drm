"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BACK_BUTTON_WIDTH = exports.getCustomLayerStore = void 0;
exports.startCustomLayer = startCustomLayer;
const store_1 = require("./store");
const bridge_1 = require("./bridge");
var store_2 = require("./store");
Object.defineProperty(exports, "getCustomLayerStore", { enumerable: true, get: function () { return store_2.getCustomLayerStore; } });
/** Width reserved for the BackButton at the left edge of the custom-layer page. */
exports.BACK_BUTTON_WIDTH = 60;
/**
 * Single entry point for the whole Custom Layer prototype's runtime side —
 * everything it needs (the in-memory store + its Unix-socket bridge to
 * config-gui) is owned and started from here, so index.tsx only has to make
 * one call rather than reaching into this module's internals itself.
 */
function startCustomLayer(barWidth, barHeight) {
    (0, store_1.initCustomLayerStore)(barWidth, barHeight, exports.BACK_BUTTON_WIDTH);
    const bridge = (0, bridge_1.startCustomLayerBridge)();
    return { stop: () => bridge.stop() };
}
