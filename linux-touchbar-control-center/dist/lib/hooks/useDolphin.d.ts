declare const WATCHED: {
    readonly canBack: {
        readonly action: "go_back";
        readonly prop: "enabled";
    };
    readonly canForward: {
        readonly action: "go_forward";
        readonly prop: "enabled";
    };
    readonly hidden: {
        readonly action: "show_hidden_files";
        readonly prop: "checked";
    };
    readonly split: {
        readonly action: "split_view";
        readonly prop: "checked";
    };
    readonly preview: {
        readonly action: "show_preview";
        readonly prop: "checked";
    };
};
export type DolphinState = {
    [K in keyof typeof WATCHED]: boolean;
};
export interface Place {
    title: string;
    path: string;
}
export declare function useDolphin(): {
    connected: boolean;
    state: DolphinState;
    places: Place[];
    trigger: (action: string) => void;
    openDir: (path: string) => void;
};
export {};
