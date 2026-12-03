export declare const PW_ENV: NodeJS.ProcessEnv;
export declare function readVolume(): number;
export declare function getVolumeLastWriteAt(): number;
export declare function applyVolume(pct: number, done: () => void): void;
