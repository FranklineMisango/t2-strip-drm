"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHeldKeyHandlers = createHeldKeyHandlers;
function createHeldKeyHandlers(injector, keyCode) {
    let held = false;
    const release = () => {
        if (!held)
            return;
        held = false;
        injector.keyUp(keyCode);
    };
    return {
        onTouchStart: () => {
            if (held)
                return;
            held = true;
            injector.keyDown(keyCode);
        },
        onTouchEnd: release,
        onTouchCancel: release,
    };
}
