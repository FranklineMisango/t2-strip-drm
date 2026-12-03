"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useVsCodeKeys = useVsCodeKeys;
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
function useVsCodeKeys(windowClass) {
    const km = (0, configLoader_1.vscodeKeysFor)(windowClass);
    return {
        back: combo(windowClass, km.back),
        forward: combo(windowClass, km.forward),
        prevEditor: combo(windowClass, km.prevEditor),
        nextEditor: combo(windowClass, km.nextEditor),
        toggleSidebar: combo(windowClass, km.toggleSidebar),
        toggleTerminal: combo(windowClass, km.toggleTerminal),
        run: combo(windowClass, km.run),
        stop: combo(windowClass, km.stop),
        stepOver: combo(windowClass, km.stepOver),
        stepInto: combo(windowClass, km.stepInto),
        stepOut: combo(windowClass, km.stepOut),
        undo: combo(windowClass, km.undo),
        redo: combo(windowClass, km.redo),
        find: combo(windowClass, km.find),
        replace: combo(windowClass, km.replace),
        commandPalette: combo(windowClass, km.commandPalette),
        settings: combo(windowClass, km.settings),
    };
}
