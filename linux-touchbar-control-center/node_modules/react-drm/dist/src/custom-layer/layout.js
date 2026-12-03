"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOM_LAYER_GRID_SIZE = void 0;
exports.snapToGrid = snapToGrid;
exports.CUSTOM_LAYER_GRID_SIZE = 10;
function snapToGrid(value, gridSize = exports.CUSTOM_LAYER_GRID_SIZE) {
    return Math.round(value / gridSize) * gridSize;
}
