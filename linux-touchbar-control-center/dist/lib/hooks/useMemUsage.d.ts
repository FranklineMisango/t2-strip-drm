export interface MemInfo {
    usedGiB: number;
    totalGiB: number;
    pct: number;
}
export declare function useMemUsage(): MemInfo;
