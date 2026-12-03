"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useFirefoxRDP = useFirefoxRDP;
// @ts-ignore — foxdriver has no type declarations
const foxdriver_1 = __importDefault(require("@benmalka/foxdriver"));
const react_1 = require("react");
// Firefox must be started with:
//   firefox -start-debugger-server 6000
// and about:config prefs:
//   devtools.chrome.enabled          = true
//   devtools.debugger.remote-enabled = true
//   devtools.debugger.prompt-connection = false
const RDP_PORT = 9222;
function safeEval(tab, expr) {
    tab?.console?.evaluateJS(expr).catch(() => { });
}
function useFirefoxRDP() {
    const [tabs, setTabs] = (0, react_1.useState)([]);
    const [activeId, setActiveId] = (0, react_1.useState)(null);
    const [connected, setConnected] = (0, react_1.useState)(false);
    const browserRef = (0, react_1.useRef)(null);
    const activeIdRef = (0, react_1.useRef)(null);
    const tabsRef = (0, react_1.useRef)([]);
    activeIdRef.current = activeId;
    tabsRef.current = tabs;
    function activeTab() {
        return tabsRef.current.find(t => t.id === activeIdRef.current)?._raw ?? null;
    }
    const refreshTabs = (0, react_1.useCallback)(async (browser) => {
        try {
            const raw = await browser.listTabs();
            const fxTabs = raw.map(t => ({
                id: t.name,
                title: t.data?.title || t.data?.url || 'New Tab',
                url: t.data?.url || '',
                _raw: t,
            }));
            setTabs(fxTabs);
            tabsRef.current = fxTabs;
            if (!activeIdRef.current && fxTabs.length > 0) {
                setActiveId(fxTabs[0].id);
            }
        }
        catch { /* browser may have closed */ }
    }, []);
    (0, react_1.useEffect)(() => {
        let alive = true;
        let pollTimer = null;
        async function connect() {
            try {
                const { browser } = await foxdriver_1.default.attach('localhost', RDP_PORT);
                if (!alive) {
                    browser.disconnect();
                    return;
                }
                browserRef.current = browser;
                setConnected(true);
                await refreshTabs(browser);
                // Real-time tab list updates
                browser.client.on('message', (msg) => {
                    if (msg.type === 'tabListChanged')
                        refreshTabs(browser);
                });
                pollTimer = setInterval(() => { if (alive)
                    refreshTabs(browser); }, 3000);
                browser.on('end', () => { if (alive)
                    reconnect(); });
                browser.on('error', () => { if (alive)
                    reconnect(); });
            }
            catch {
                if (alive)
                    setTimeout(connect, 3000);
            }
        }
        function reconnect() {
            setConnected(false);
            browserRef.current = null;
            if (pollTimer) {
                clearInterval(pollTimer);
                pollTimer = null;
            }
            setTimeout(connect, 3000);
        }
        connect();
        return () => {
            alive = false;
            if (pollTimer)
                clearInterval(pollTimer);
            browserRef.current?.disconnect();
        };
    }, [refreshTabs]);
    // ── Actions ──────────────────────────────────────────────────────────────────
    const back = (0, react_1.useCallback)(() => safeEval(activeTab(), 'history.back()'), []);
    const forward = (0, react_1.useCallback)(() => safeEval(activeTab(), 'history.forward()'), []);
    const reload = (0, react_1.useCallback)(() => activeTab()?.reload().catch(() => { }), []);
    const newTab = (0, react_1.useCallback)(() => {
        // Use root actor newTab request; fallback to window.open in active tab
        const browser = browserRef.current;
        if (browser) {
            browser.request('newTab').catch(() => safeEval(activeTab(), "window.open('about:blank','_blank')"));
        }
    }, []);
    const closeTab = (0, react_1.useCallback)((id) => {
        const tid = id ?? activeIdRef.current;
        const tab = tabsRef.current.find(t => t.id === tid);
        if (!tab)
            return;
        safeEval(tab._raw, 'window.close()');
        const rest = tabsRef.current.filter(t => t.id !== tid);
        setActiveId(rest[0]?.id ?? null);
    }, []);
    const switchTab = (0, react_1.useCallback)((id) => {
        setActiveId(id);
        activeIdRef.current = id;
    }, []);
    const prevTab = (0, react_1.useCallback)(() => {
        const ts = tabsRef.current;
        if (ts.length < 2)
            return;
        const i = ts.findIndex(t => t.id === activeIdRef.current);
        switchTab(ts[(i - 1 + ts.length) % ts.length].id);
    }, [switchTab]);
    const nextTab = (0, react_1.useCallback)(() => {
        const ts = tabsRef.current;
        if (ts.length < 2)
            return;
        const i = ts.findIndex(t => t.id === activeIdRef.current);
        switchTab(ts[(i + 1) % ts.length].id);
    }, [switchTab]);
    return { connected, tabs, activeId, back, forward, reload, newTab, closeTab, prevTab, nextTab, switchTab };
}
