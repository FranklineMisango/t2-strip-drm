/** Per-command aggregate used for context-aware ranking. */
export interface CmdMeta {
    count: number;
    lastIdx: number;
    paths: Set<string>;
}
export interface KonsoleSession {
    id: number;
    title: string;
}
export interface SessionStatus {
    cwd: string;
    isRunning: boolean;
    foregroundCmd: string;
}
export interface Suggestion {
    cmd: string;
    /** true = full command from history (tap runs it); false = fish completion (tap fills the line). */
    execute: boolean;
}
export declare function useKonsole(): {
    connected: boolean;
    sessions: KonsoleSession[];
    activeId: number | null;
    tabCount: number;
    activeTabIdx: number;
    status: SessionStatus;
    suggestions: Suggestion[];
    newTab: () => Promise<void>;
    closeTab: () => void;
    nextTab: () => Promise<void>;
    prevTab: () => Promise<void>;
    sendSuggestion: (s: Suggestion) => Promise<void>;
};
