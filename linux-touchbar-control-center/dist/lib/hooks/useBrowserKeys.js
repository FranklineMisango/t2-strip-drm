"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useBrowserKeys = useBrowserKeys;
const keyInjector_1 = require("../../lib/services/keyInjector");
const child_process_1 = require("child_process");
const configLoader_1 = require("../../lib/utils/configLoader");
function focusWindow(windowClass) {
    if (process.env.WAYLAND_DISPLAY) {
        (0, child_process_1.execFile)('hyprctl', ['dispatch', 'focuswindow', `class:${windowClass}`], () => { });
    }
    else {
        (0, child_process_1.execFile)('xdotool', ['search', '--class', windowClass, 'windowfocus'], () => { });
    }
}
function combo(windowClass, keycodes) {
    return () => {
        focusWindow(windowClass);
        setTimeout(() => keyInjector_1.keys.pressCombo(keycodes), 80);
    };
}
function useBrowserKeys(windowClass) {
    const km = (0, configLoader_1.browserKeysFor)(windowClass);
    return {
        back: combo(windowClass, km.back),
        forward: combo(windowClass, km.forward),
        reload: combo(windowClass, km.reload),
        home: combo(windowClass, km.home),
        newTab: combo(windowClass, km.newTab),
        closeTab: combo(windowClass, km.closeTab),
        nextTab: combo(windowClass, km.nextTab),
        prevTab: combo(windowClass, km.prevTab),
    };
}
