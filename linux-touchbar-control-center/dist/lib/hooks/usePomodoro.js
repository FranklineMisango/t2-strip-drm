"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usePomodoroEngine = usePomodoroEngine;
const react_1 = require("react");
const jotai_1 = require("jotai");
const pomodoro_1 = require("../../store/pomodoro");
function usePomodoroEngine() {
    const [running] = (0, jotai_1.useAtom)(pomodoro_1.pomoRunningAtom);
    const [elapsed, setElapsed] = (0, jotai_1.useAtom)(pomodoro_1.pomoElapsedAtom);
    const [, setSessions] = (0, jotai_1.useAtom)(pomodoro_1.pomoSessionsAtom);
    const [, setFlash] = (0, jotai_1.useAtom)(pomodoro_1.pomoFlashAtom);
    (0, react_1.useEffect)(() => {
        if (!running)
            return;
        const id = setInterval(() => setElapsed(e => e + 1), 1000);
        return () => clearInterval(id);
    }, [running]);
    // Auto-mark a session at every 25-min boundary
    (0, react_1.useEffect)(() => {
        if (elapsed === 0 || elapsed % pomodoro_1.POMO_SESSION !== 0)
            return;
        setSessions(s => s + 1);
        setFlash(true);
        const t = setTimeout(() => setFlash(false), 2500);
        return () => clearTimeout(t);
    }, [elapsed]);
}
