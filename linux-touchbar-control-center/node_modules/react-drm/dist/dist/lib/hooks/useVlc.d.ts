export type VlcStatus = 'Playing' | 'Paused' | 'Stopped';
export interface VlcState {
    title: string;
    artist: string;
    status: VlcStatus;
    positionUs: number;
    lengthUs: number;
}
export declare function useVlc(): {
    playPause: () => void;
    seek: (positionUs: number) => void;
    title: string;
    artist: string;
    status: VlcStatus;
    positionUs: number;
    lengthUs: number;
    connected: boolean;
};
