export interface DisplaySize {
    width: number;
    height: number;
}
export declare const DisplaySizeContext: import("react").Context<DisplaySize>;
export interface NativeDraw {
    drawBars: (opts: import('../native/binding').BarsOpts) => void;
}
export declare const NativeDrawContext: import("react").Context<NativeDraw | null>;
