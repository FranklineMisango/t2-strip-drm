export interface FxTab {
    id: string;
    title: string;
    url: string;
    _raw: any;
}
export interface FirefoxRDP {
    connected: boolean;
    tabs: FxTab[];
    activeId: string | null;
    back(): void;
    forward(): void;
    reload(): void;
    newTab(): void;
    closeTab(id?: string): void;
    prevTab(): void;
    nextTab(): void;
    switchTab(id: string): void;
}
export declare function useFirefoxRDP(): FirefoxRDP;
