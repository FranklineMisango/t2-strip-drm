export interface KeyStateInjector {
    keyDown(code: number): void;
    keyUp(code: number): void;
}
export declare function createHeldKeyHandlers(injector: KeyStateInjector, keyCode: number): {
    onTouchStart: () => void;
    onTouchEnd: () => void;
    onTouchCancel: () => void;
};
