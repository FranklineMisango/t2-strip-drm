"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOM_WIDGET_WIDTHS = exports.CUSTOM_WIDGET_LABELS = exports.CUSTOM_WIDGET_RESIZE_STEP = exports.CUSTOM_WIDGET_MAX_WIDTH = exports.CUSTOM_WIDGET_MIN_WIDTH = exports.CUSTOM_LAYER_DEFAULT_HEIGHT = exports.CUSTOM_LAYER_DEFAULT_WIDTH = void 0;
exports.CUSTOM_LAYER_DEFAULT_WIDTH = 120;
exports.CUSTOM_LAYER_DEFAULT_HEIGHT = 50;
// Resize bounds — min keeps a widget from shrinking past its own icon, max
// is a generous cap well short of anything close to the bar's own width.
exports.CUSTOM_WIDGET_MIN_WIDTH = 30;
exports.CUSTOM_WIDGET_MAX_WIDTH = 500;
exports.CUSTOM_WIDGET_RESIZE_STEP = 10;
exports.CUSTOM_WIDGET_LABELS = {
    cpu: 'CPU',
    battery: 'Battery',
    media: 'Media',
    volume: 'Volume',
    clock: 'Clock',
    weather: 'Weather',
    capslock: 'Caps Lock',
    mic: 'Mic Mute',
    ram: 'RAM',
    cava: 'Visualizer',
    activewindow: 'Active Window',
    separator: 'Separator',
    clipboard: 'Clipboard',
};
// A single uniform width forced every widget into the same box regardless of
// content — fine for a plain label, wasteful for an icon-only widget (Mic
// Mute) and potentially tight for a longer one (Clock). Sized per type
// instead, roughly matching each widget's actual rendered content.
exports.CUSTOM_WIDGET_WIDTHS = {
    cpu: 60,
    battery: 64,
    media: 100,
    volume: 70,
    clock: 72,
    weather: 64,
    capslock: 60,
    mic: 40,
    ram: 60,
    cava: 46,
    // Window titles run long — start wide; the on-device resize handle and
    // config-gui's +/- buttons take it from there.
    activewindow: 170,
    // A hairline divider.
    separator: 10,
    // Clipboard — wide enough for a short preview.
    clipboard: 100,
};
