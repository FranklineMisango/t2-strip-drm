declare const STATE_MAP: {
    readonly 1: "Charging";
    readonly 2: "Discharging";
    readonly 3: "Discharging";
    readonly 4: "Full";
    readonly 5: "Charging";
    readonly 6: "Discharging";
};
export type BatteryState = (typeof STATE_MAP)[keyof typeof STATE_MAP] | 'Unknown';
export interface BatteryInfo {
    pct: number;
    state: BatteryState;
}
export declare function batteryColor(bat: BatteryInfo): string;
/** Battery %/state via UPower DBus, or null if there's no battery (desktop machines). */
export declare function useBattery(): BatteryInfo | null;
export {};
