export type CustomWidgetType = 'cpu' | 'battery' | 'media' | 'volume' | 'clock' | 'weather' | 'capslock' | 'mic' | 'ram' | 'cava' | 'activewindow' | 'separator' | 'clipboard';
export interface CustomWidget {
    id: string;
    type: CustomWidgetType;
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface CustomLayerConfig {
    widgets: CustomWidget[];
}
export declare const CUSTOM_LAYER_DEFAULT_WIDTH = 120;
export declare const CUSTOM_LAYER_DEFAULT_HEIGHT = 50;
export declare const CUSTOM_WIDGET_MIN_WIDTH = 30;
export declare const CUSTOM_WIDGET_MAX_WIDTH = 500;
export declare const CUSTOM_WIDGET_RESIZE_STEP = 10;
export declare const CUSTOM_WIDGET_LABELS: Record<CustomWidgetType, string>;
export declare const CUSTOM_WIDGET_WIDTHS: Record<CustomWidgetType, number>;
export type CustomLayerClientMessage = {
    type: 'requestState';
} | {
    type: 'dragStart';
    widgetType: CustomWidgetType;
} | {
    type: 'dragMove';
    x: number;
    y: number;
} | {
    type: 'dragEnd';
    commit: boolean;
} | {
    type: 'remove';
    id: string;
} | {
    type: 'resize';
    id: string;
    width: number;
} | {
    type: 'save';
} | {
    type: 'reset';
};
export interface CustomLayerDragGhost {
    widgetType: CustomWidgetType;
    x: number;
    y: number;
}
export type CustomLayerServerMessage = {
    type: 'state';
    widgets: CustomWidget[];
    dirty: boolean;
    ghost: CustomLayerDragGhost | null;
    /** The real Touch Bar's own logical pixel size — config-gui has no
     *  on-screen bar of its own, so it needs this to map its window-
     *  relative pointer position into bar-space before sending dragMove. */
    barWidth: number;
    barHeight: number;
} | {
    type: 'error';
    message: string;
};
