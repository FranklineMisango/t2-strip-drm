export interface WeatherState {
    tempC: number;
    code: number;
    isDay: boolean;
    precipProb: number | null;
}
/** Returns the current weather, or null while loading / on failure. */
export declare function useWeather(): WeatherState | null;
