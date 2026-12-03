"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useKonsole = useKonsole;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const react_1 = require("react");
const keyInjector_1 = require("../../lib/services/keyInjector");
const react_drm_1 = require("react-drm");
const dbus_next_1 = __importDefault(require("dbus-next"));
const fzf_1 = require("fzf");
const useActiveWindow_1 = require("./useActiveWindow");
const configLoader_1 = require("../../lib/utils/configLoader");
const react_drm_2 = require("react-drm");
const log = (0, react_drm_2.createLogger)('konsole');
// ── History ──────────────────────────────────────────────────────────────────
function readProcEnv(pid) {
    try {
        return Object.fromEntries(fs_1.default.readFileSync(`/proc/${pid}/environ`, 'utf8')
            .split('\0').filter(Boolean)
            .map(e => { const i = e.indexOf('='); return [e.slice(0, i), e.slice(i + 1)]; }));
    }
    catch {
        return {};
    }
}
function defaultHistFile(shell, home) {
    switch (shell) {
        case 'fish': return `${home}/.local/share/fish/fish_history`;
        case 'zsh': return `${home}/.zsh_history`;
        default: return `${home}/.bash_history`;
    }
}
/** History in file order (oldest → newest) — order is needed for next-command prediction. */
function parseHistory(shell, content) {
    if (shell === 'fish') {
        const entries = [];
        for (const line of content.split('\n')) {
            const c = line.match(/^- cmd: (.+)$/);
            if (c) {
                entries.push({ cmd: c[1].trim(), paths: [] });
                continue;
            }
            const p = line.match(/^\s+- (.+)$/); // items under "  paths:"
            if (p && entries.length)
                entries[entries.length - 1].paths.push(p[1].trim());
        }
        return entries;
    }
    if (shell === 'zsh') {
        return content.split('\n')
            .map(l => l.replace(/^: \d+:\d+;/, '').trim())
            .filter(l => l && !l.startsWith('#'))
            .map(cmd => ({ cmd, paths: [] }));
    }
    return content.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
        .map(cmd => ({ cmd, paths: [] }));
}
/** Newest-first, duplicates removed — the candidate list for fuzzy matching. */
function dedupeNewestFirst(ordered) {
    const seen = new Set();
    const result = [];
    for (let i = ordered.length - 1; i >= 0; i--) {
        if (!seen.has(ordered[i])) {
            seen.add(ordered[i]);
            result.push(ordered[i]);
        }
    }
    return result;
}
function loadHistory(shell, pid) {
    const env = readProcEnv(pid);
    const home = env.HOME ?? process.env.HOME ?? '';
    const file = env.HISTFILE || defaultHistFile(shell, home);
    try {
        const entries = parseHistory(shell, fs_1.default.readFileSync(file, 'utf8'));
        const ordered = entries.map(e => e.cmd);
        const meta = new Map();
        entries.forEach((e, i) => {
            const m = meta.get(e.cmd) ?? { count: 0, lastIdx: 0, paths: new Set() };
            m.count += 1;
            m.lastIdx = i;
            e.paths.forEach(p => m.paths.add(p));
            meta.set(e.cmd, m);
        });
        return { file, cmds: dedupeNewestFirst(ordered), ordered, meta };
    }
    catch {
        return { file, cmds: [], ordered: [], meta: new Map() };
    }
}
// ── Context-aware ranking ─────────────────────────────────────────────────────
// fzf's text score is the base (~16–24 per matched char); context boosts are sized
// to tip ties and near-ties, not to override a clearly better text match.
const RANK = { cwdPath: 20, tool: 10, recencyMax: 12, freqMax: 10 };
const PROJECT_TOOLS = [
    ['package.json', ['npm', 'npx', 'node', 'pnpm', 'yarn', 'bun', 'tsx']],
    ['Cargo.toml', ['cargo']],
    ['go.mod', ['go']],
    ['Makefile', ['make']],
    ['.git', ['git', 'gh']],
    ['docker-compose.yml', ['docker']],
    ['compose.yaml', ['docker']],
];
function projectTools(cwd) {
    const tools = new Set();
    for (const [marker, t] of PROJECT_TOOLS) {
        try {
            if (fs_1.default.existsSync(path_1.default.join(cwd, marker)))
                t.forEach(x => tools.add(x));
        }
        catch { }
    }
    return tools;
}
/** Did this command touch anything in/under the current directory? */
function pathsRelevant(paths, cwd, home) {
    for (const p of paths) {
        if (p.startsWith('/') || p.startsWith('~')) {
            const abs = p.startsWith('~') ? home + p.slice(1) : p;
            if (abs.startsWith(cwd))
                return true;
        }
        else {
            try {
                if (fs_1.default.existsSync(path_1.default.join(cwd, p)))
                    return true;
            }
            catch { }
        }
    }
    return false;
}
/** Fish paints its gray inline autosuggestion into the terminal text, so the screen
 *  shows the FULL suggested command even when only a few chars were typed. If the
 *  extracted line equals a history entry, recover the shortest prefix whose most
 *  recent history match is that entry — that's (approximately) what was typed. */
function autosuggestPrefix(ordered, full) {
    for (let len = 2; len < full.length; len++) {
        const p = full.slice(0, len);
        for (let i = ordered.length - 1; i >= 0; i--) {
            if (ordered[i].startsWith(p)) {
                if (ordered[i] === full)
                    return p;
                break; // a more recent entry matches this prefix — fish would suggest that one
            }
        }
    }
    return full;
}
/** Commands that historically followed `lastCmd`, ranked by frequency (recent runs win ties). */
function predictNext(ordered, lastCmd, limit) {
    const counts = new Map();
    for (let i = 0; i < ordered.length - 1; i++) {
        if (ordered[i] === lastCmd) {
            const follower = ordered[i + 1];
            // Later occurrences add slightly more, so recent habits outrank old ones on ties.
            counts.set(follower, (counts.get(follower) ?? 0) + 1 + i / ordered.length);
        }
    }
    return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([cmd]) => cmd);
}
// ── Screen input extraction ───────────────────────────────────────────────────
function cleanLine(l) {
    return l
        .replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
        .replace(/\p{Co}/gu, '')
        .replace(/\r/g, '');
}
/** Collapse trailing whitespace to a single space (kept so "git checkout " completes the NEXT token). */
function normalizeInput(s) {
    const t = s.trimStart();
    return /\s$/.test(t) ? t.trimEnd() + ' ' : t;
}
function extractCurrentInput(screen) {
    const lines = screen.split('\n').map(cleanLine);
    // Two-line fish prompts: the last line containing '→' is the prompt/info line
    // (path, git status etc. may follow the arrow); everything BELOW it is the input
    // being typed, wrapped lines included. After a command runs a fresh prompt line
    // is printed with nothing below it, so this correctly yields ''.
    for (let i = lines.length - 1; i >= 0; i--) {
        if (lines[i].includes('→')) {
            return normalizeInput(lines.slice(i + 1).join(''));
        }
    }
    // Single-line prompts (bash, zsh): input follows the prompt char on the LAST line
    // only — scanning higher lines would pick up previously executed commands.
    const m = (lines[lines.length - 1] ?? '').match(/(?:❯|➡|\$|%|#|>)\s+(.+)$/);
    return m ? normalizeInput(m[1]) : '';
}
// ── Fish completion engine ────────────────────────────────────────────────────
// `complete -C` runs fish's full completion machinery non-interactively:
// subcommands, flags (with descriptions), file paths, git branches, etc.
// cwd must be the konsole shell's cwd so file completions resolve correctly.
function fishComplete(input, cwd) {
    return new Promise(resolve => {
        (0, child_process_1.execFile)('fish', ['-c', 'complete -C $argv[1]', input], { timeout: 2000, ...(cwd ? { cwd } : {}) }, (err, stdout) => {
            if (err)
                return resolve([]);
            resolve(stdout.split('\n').filter(Boolean).map(l => l.split('\t')[0]));
        });
    });
}
/** "git ch" → ["git ", "ch"]; "git checkout " → ["git checkout ", ""] */
function splitLastToken(input) {
    const lastTok = input.match(/(\S*)$/)[1];
    return [input.slice(0, input.length - lastTok.length), lastTok];
}
/** Trailing pad after a fill-in completion so the next poll completes the NEXT token. */
function tokenPad(cmd) {
    return cmd.endsWith('/') || cmd.endsWith('=') ? '' : ' ';
}
// ── D-Bus helpers ─────────────────────────────────────────────────────────────
// Konsole may run single-process (all windows under one service, often the
// plain 'org.kde.konsole' name) or one process per window ('org.kde.konsole-
// <pid>'). Every service is tracked; the focused window's process is found by
// matching the compositor's active-window pid, and the focused GUI window via
// the QWidget isActiveWindow property on /konsole/MainWindow_<n>.
//
// The catch: session control lives on /Windows/<m>, whose numbering is
// UNRELATED to MainWindow_<n> (MainWindow numbers are reused after closes,
// Windows ids only grow — MainWindow_3 ↔ /Windows/8 was observed), and
// konsole offers no D-Bus bridge between the two trees. The pairing is
// learned instead (see resolveTarget) and tab actions go through the focused
// MainWindow's action collection, which needs no pairing at all.
const isKonsoleService = (n) => n.startsWith('org.kde.konsole');
async function servicePid(bus, svc) {
    const reply = await bus.call(new dbus_next_1.default.Message({
        destination: 'org.freedesktop.DBus', path: '/org/freedesktop/DBus',
        interface: 'org.freedesktop.DBus', member: 'GetConnectionUnixProcessID',
        signature: 's', body: [svc],
    }));
    return Number(reply?.body[0] ?? 0);
}
async function widgetProp(bus, svc, n, prop) {
    const reply = await bus.call(new dbus_next_1.default.Message({
        destination: svc, path: `/konsole/MainWindow_${n}`,
        interface: 'org.freedesktop.DBus.Properties', member: 'Get',
        signature: 'ss', body: ['org.qtproject.Qt.QWidget', prop],
    }));
    return reply?.body[0]?.value;
}
async function windowInfo(bus, svc, winPath) {
    const win = (await bus.getProxyObject(svc, winPath)).getInterface('org.kde.konsole.Window');
    const id = Number(await win.currentSession());
    const list = (await win.sessionList()).map(Number).join(',');
    const sess = (await bus.getProxyObject(svc, `/Sessions/${id}`)).getInterface('org.kde.konsole.Session');
    const title = String(await sess.title(1));
    return { cur: id, list, title };
}
function parseTabViews(hierarchy) {
    return hierarchy.map(entry => {
        const body = entry.replace(/^\(\d+\)/, '').replace(/\(\d+\)\{/g, '{');
        return (body.match(/\d+/g) ?? []).map(Number);
    });
}
function shortenPath(p) {
    const parts = p.replace(/^~\//, '').split('/').filter(Boolean);
    const prefix = p.startsWith('~') ? '~/' : '/';
    if (parts.length <= 2)
        return p;
    return prefix + parts.slice(-2).join('/');
}
// ── Hook ──────────────────────────────────────────────────────────────────────
function useKonsole() {
    const [connected, setConnected] = (0, react_1.useState)(false);
    const [sessions, setSessions] = (0, react_1.useState)([]);
    const [activeId, setActiveId] = (0, react_1.useState)(null);
    const [status, setStatus] = (0, react_1.useState)({ cwd: '', isRunning: false, foregroundCmd: '' });
    const [suggestions, setSuggestions] = (0, react_1.useState)([]);
    const [tabCount, setTabCount] = (0, react_1.useState)(0);
    const [activeTabIdx, setActiveTabIdx] = (0, react_1.useState)(0);
    const { pid: activePid } = (0, useActiveWindow_1.useActiveWindow)();
    const busRef = (0, react_1.useRef)(null);
    const svcsRef = (0, react_1.useRef)(new Map()); // service name → unix pid
    const winPathRef = (0, react_1.useRef)(null);
    const activePidRef = (0, react_1.useRef)(0);
    const pairsRef = (0, react_1.useRef)(new Map()); // `${svc}|${mwNum}` → /Windows/<m>
    const prevScanRef = (0, react_1.useRef)(new Map());
    const prevInfoRef = (0, react_1.useRef)(new Map()); // `${svc}${win}` → last tab state
    const focusedMwRef = (0, react_1.useRef)(null);
    const serviceRef = (0, react_1.useRef)(null);
    const windowRef = (0, react_1.useRef)(null);
    const activeIdRef = (0, react_1.useRef)(null);
    const activeSessRef = (0, react_1.useRef)(null);
    const shellPidRef = (0, react_1.useRef)(null);
    const sessCache = (0, react_1.useRef)(new Map());
    const titleMap = (0, react_1.useRef)(new Map());
    const viewSessRef = (0, react_1.useRef)(new Map()); // view id → session id (learned)
    const activeTabRef = (0, react_1.useRef)(0);
    const fzfRef = (0, react_1.useRef)(null);
    const histSetRef = (0, react_1.useRef)(new Set());
    const orderedRef = (0, react_1.useRef)([]);
    const metaRef = (0, react_1.useRef)(new Map());
    const toolsCacheRef = (0, react_1.useRef)(null);
    const histWatcherRef = (0, react_1.useRef)(null);
    const lastInputRef = (0, react_1.useRef)('');
    const predKeyRef = (0, react_1.useRef)(null);
    activeIdRef.current = activeId;
    activePidRef.current = activePid;
    const flushSessions = (0, react_1.useCallback)(() => {
        setSessions(Array.from(titleMap.current.entries()).map(([id, title]) => ({ id, title })));
    }, []);
    const getSessionIface = (0, react_1.useCallback)(async (svc, id) => {
        const cached = sessCache.current.get(id);
        if (cached)
            return cached;
        const obj = await busRef.current.getProxyObject(svc, `/Sessions/${id}`);
        const iface = obj.getInterface('org.kde.konsole.Session');
        sessCache.current.set(id, iface);
        return iface;
    }, []);
    // Cap the candidate set so fzf scoring stays cheap on the 300ms poll tick.
    // limit 50 = ranking pool; context scoring reorders it before slicing to 15.
    const buildMatcher = (0, react_1.useCallback)((cmds) => {
        fzfRef.current = new fzf_1.Fzf(cmds.slice(0, 5000), {
            casing: 'smart-case',
            limit: 50,
            tiebreakers: [fzf_1.byLengthAsc],
        });
        histSetRef.current = new Set(cmds);
    }, []);
    // fzf text score + context: ran in/on this directory, fits the project's tooling,
    // recent, frequent. Pool of 50 fzf matches re-ranked, best 15 kept.
    const rankHistory = (0, react_1.useCallback)((input, cwd) => {
        const results = fzfRef.current?.find(input) ?? [];
        const meta = metaRef.current;
        const total = orderedRef.current.length || 1;
        const home = process.env.HOME ?? '';
        if (cwd && toolsCacheRef.current?.cwd !== cwd) {
            toolsCacheRef.current = { cwd, tools: projectTools(cwd) };
        }
        const tools = toolsCacheRef.current?.tools ?? new Set();
        return results
            .map(r => {
            let score = r.score;
            const m = meta.get(r.item);
            if (m) {
                score += Math.min(RANK.freqMax, Math.log2(m.count + 1) * 3);
                score += (m.lastIdx / total) * RANK.recencyMax;
                if (cwd && m.paths.size && pathsRelevant(m.paths, cwd, home))
                    score += RANK.cwdPath;
            }
            if (tools.has(r.item.split(' ', 1)[0]))
                score += RANK.tool;
            return { cmd: r.item, score };
        })
            .sort((a, b) => b.score - a.score)
            .slice(0, 15)
            .map(s => s.cmd);
    }, []);
    const reloadHistory = (0, react_1.useCallback)((shell, shellPid) => {
        histWatcherRef.current?.close();
        const { file, cmds, ordered, meta } = loadHistory(shell, shellPid);
        buildMatcher(cmds);
        orderedRef.current = ordered;
        metaRef.current = meta;
        predKeyRef.current = null; // newest history entry changed — recompute predictions
        try {
            histWatcherRef.current = fs_1.default.watch(file, () => {
                const fresh = loadHistory(shell, shellPid);
                buildMatcher(fresh.cmds);
                orderedRef.current = fresh.ordered;
                metaRef.current = fresh.meta;
                predKeyRef.current = null;
            });
        }
        catch { }
    }, [buildMatcher]);
    const switchActiveSess = (0, react_1.useCallback)(async (svc, id) => {
        try {
            const sess = await getSessionIface(svc, id);
            activeSessRef.current = sess;
            const shellPid = await sess.processId();
            shellPidRef.current = shellPid;
            const shell = fs_1.default.readFileSync(`/proc/${shellPid}/comm`, 'utf8').trim();
            reloadHistory(shell, shellPid);
        }
        catch { }
    }, [getSessionIface, reloadHistory]);
    /**
     * Find the focused konsole window across all services. The MainWindow↔
     * Windows pairing cannot be queried, so it is learned and cached from:
     * single-window processes (trivial), a MainWindow and a Windows object
     * appearing in the same scan (window created while we watch), the focused
     * window's tab changing (only the focused window switches tabs), and a
     * title that matches exactly one window. Fallback: current attachment.
     */
    const resolveTarget = (0, react_1.useCallback)(async () => {
        const bus = busRef.current;
        const svcs = svcsRef.current;
        if (svcs.size === 0)
            return null;
        const keys = [...svcs.keys()];
        const byPid = keys.find(s => svcs.get(s) === activePidRef.current);
        const first = byPid ?? (serviceRef.current && svcs.has(serviceRef.current) ? serviceRef.current : keys[0]);
        const ordered = [first, ...keys.filter(s => s !== first)];
        for (const svc of ordered) {
            try {
                const wins = (await bus.getProxyObject(svc, '/Windows')).nodes
                    .filter(n => /\/Windows\/\d+$/.test(n));
                const mws = (await bus.getProxyObject(svc, '/konsole')).nodes
                    .map(n => n.match(/\/MainWindow_(\d+)$/)?.[1])
                    .filter((x) => x !== undefined);
                // Drop pairs whose window vanished; learn from creation diffs.
                for (const [k, w] of pairsRef.current) {
                    if (!k.startsWith(`${svc}|`))
                        continue;
                    if (!mws.includes(k.slice(svc.length + 1)) || !wins.includes(w))
                        pairsRef.current.delete(k);
                }
                const prev = prevScanRef.current.get(svc);
                if (prev) {
                    const newMws = mws.filter(n => !prev.mws.includes(n));
                    const newWins = wins.filter(w => !prev.wins.includes(w));
                    if (newMws.length === 1 && newWins.length === 1)
                        pairsRef.current.set(`${svc}|${newMws[0]}`, newWins[0]);
                }
                prevScanRef.current.set(svc, { mws, wins });
                if (wins.length === 1 && mws.length === 1)
                    pairsRef.current.set(`${svc}|${mws[0]}`, wins[0]);
                if (wins.length === 0)
                    continue;
                let focused = null;
                for (const n of mws) {
                    if (await widgetProp(bus, svc, n, 'isActiveWindow').catch(() => false)) {
                        focused = n;
                        break;
                    }
                }
                if (focused)
                    focusedMwRef.current = { svc, num: focused };
                else if (focusedMwRef.current && (focusedMwRef.current.svc !== svc || !mws.includes(focusedMwRef.current.num))) {
                    focusedMwRef.current = null;
                }
                if (wins.length === 1)
                    return { svc, win: wins[0] };
                if (focused) {
                    const cached = pairsRef.current.get(`${svc}|${focused}`);
                    if (cached)
                        return { svc, win: cached };
                    // Pairing unknown — gather per-window tab state to infer it.
                    const infos = new Map();
                    for (const w of wins) {
                        const info = await windowInfo(bus, svc, w).catch(() => null);
                        if (info)
                            infos.set(w, info);
                    }
                    // A tab switch (current changed, tab set unchanged) can only come
                    // from the focused window.
                    let switched = null;
                    let ambiguous = false;
                    for (const [w, info] of infos) {
                        const old = prevInfoRef.current.get(`${svc}${w}`);
                        prevInfoRef.current.set(`${svc}${w}`, info);
                        if (old && old.cur !== info.cur && old.list === info.list) {
                            if (switched)
                                ambiguous = true;
                            switched = w;
                        }
                    }
                    if (switched && !ambiguous) {
                        pairsRef.current.set(`${svc}|${focused}`, switched);
                        return { svc, win: switched };
                    }
                    // Title match — trust it only when it is unique among windows.
                    const ft = String(await widgetProp(bus, svc, focused, 'windowTitle').catch(() => '') ?? '');
                    const matches = [...infos.entries()].filter(([, i]) => i.title === ft).map(([w]) => w);
                    if (ft && matches.length === 1) {
                        pairsRef.current.set(`${svc}|${focused}`, matches[0]);
                        return { svc, win: matches[0] };
                    }
                }
                // Unknown or unfocused — stick with the attached window if it still
                // exists so the panel doesn't churn, else take the first.
                const cur = winPathRef.current;
                return { svc, win: svc === serviceRef.current && cur && wins.includes(cur) ? cur : wins[0] };
            }
            catch {
                continue;
            } // service died mid-scan
        }
        return null;
    }, []);
    const attachService = (0, react_1.useCallback)(async (svc, winPath, bus) => {
        try {
            const obj = await bus.getProxyObject(svc, winPath);
            const win = obj.getInterface('org.kde.konsole.Window');
            windowRef.current = win;
            serviceRef.current = svc;
            winPathRef.current = winPath;
            sessCache.current.clear();
            titleMap.current.clear();
            viewSessRef.current.clear();
            activeTabRef.current = 0;
            setActiveTabIdx(0);
            // No live setup beyond this: konsole's Window/Session D-Bus interfaces expose
            // no signals (sessionAdded/currentSessionChanged/titleChanged don't exist),
            // so the 300ms poll below keeps sessions, titles, and the active tab in sync.
            const curId = Number(await win.currentSession());
            setActiveId(curId);
            activeIdRef.current = curId;
            setConnected(true);
            await switchActiveSess(svc, curId);
        }
        catch {
            // A failed attach (e.g. racing konsole's startup) must not leave the
            // refs looking attached, or the poll would never retry this target.
            windowRef.current = null;
            serviceRef.current = null;
            winPathRef.current = null;
        }
    }, [flushSessions, getSessionIface, switchActiveSess]);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const bus = dbus_next_1.default.sessionBus();
        busRef.current = bus;
        async function init() {
            const dbusObj = await bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus');
            const dbusIface = dbusObj.getInterface('org.freedesktop.DBus');
            dbusIface.on('NameOwnerChanged', async (name, _old, newOwner) => {
                if (!alive || !isKonsoleService(name))
                    return;
                if (newOwner) {
                    svcsRef.current.set(name, await servicePid(bus, name).catch(() => 0));
                }
                else {
                    svcsRef.current.delete(name);
                    prevScanRef.current.delete(name);
                    for (const k of [...pairsRef.current.keys()])
                        if (k.startsWith(`${name}|`))
                            pairsRef.current.delete(k);
                    for (const k of [...prevInfoRef.current.keys()])
                        if (k.startsWith(name))
                            prevInfoRef.current.delete(k);
                    if (focusedMwRef.current?.svc === name)
                        focusedMwRef.current = null;
                    if (serviceRef.current === name) {
                        windowRef.current = null;
                        serviceRef.current = null;
                        winPathRef.current = null;
                        activeSessRef.current = null;
                        shellPidRef.current = null;
                        sessCache.current.clear();
                        titleMap.current.clear();
                        viewSessRef.current.clear();
                        activeTabRef.current = 0;
                        histWatcherRef.current?.close();
                        setSessions([]);
                        setActiveId(null);
                        setConnected(false);
                        setSuggestions([]);
                        setTabCount(0);
                        setActiveTabIdx(0);
                        setStatus({ cwd: '', isRunning: false, foregroundCmd: '' });
                    }
                }
            });
            const names = await dbusIface.ListNames();
            for (const n of names.filter(isKonsoleService)) {
                svcsRef.current.set(n, await servicePid(bus, n).catch(() => 0));
            }
            const target = await resolveTarget();
            if (alive && target)
                await attachService(target.svc, target.win, bus);
        }
        init().catch(() => { });
        const timer = setInterval(async () => {
            if (!alive)
                return;
            try {
                // ── Retarget to the focused window — services and windows come and go ──
                const target = await resolveTarget();
                if (!alive)
                    return;
                if (target && (target.svc !== serviceRef.current || target.win !== winPathRef.current)) {
                    await attachService(target.svc, target.win, busRef.current);
                }
                // ── Tab/session sync — konsole exposes no D-Bus signals, so poll ──
                const win = windowRef.current;
                const svc = serviceRef.current;
                if (!win || !svc)
                    return;
                const [rawIds, curRaw, rawHier] = await Promise.all([
                    win.sessionList(), win.currentSession(), win.viewHierarchy(),
                ]);
                if (!alive)
                    return;
                const ids = rawIds.map(Number);
                const curId = Number(curRaw);
                // ── Tab/split accounting ──────────────────────────────────────────────
                // A konsole tab can hold several split views, each its own session, so
                // sessionList() over-counts tabs. viewHierarchy() lists one entry per
                // tab; its length is the real tab count. To know which tab is active we
                // need the current session's view, but the hierarchy exposes only view
                // ids while currentSession() is a session id — and konsole offers no
                // bridge. The mapping is learned by diff (like resolveTarget's pairing):
                // view ids are monotonic and unique, so a newly appeared view pairs with
                // a newly appeared session. Session ids ARE reused, so stale pairs are
                // pruned when their session leaves the list or their view disappears.
                const tabs = parseTabViews(rawHier ?? []);
                const flatViews = tabs.flat();
                const vs = viewSessRef.current;
                for (const v of [...vs.keys()])
                    if (!flatViews.includes(v))
                        vs.delete(v);
                for (const [v, s] of [...vs])
                    if (!ids.includes(s))
                        vs.delete(v);
                const newViews = flatViews.filter(v => !vs.has(v)).sort((a, b) => a - b);
                const mapped = new Set(vs.values());
                const newSess = ids.filter(s => !mapped.has(s)).sort((a, b) => a - b);
                // Pair in creation order: both view ids (monotonic) and the freshly
                // created sessions sort ascending into the order they were opened.
                newViews.forEach((v, i) => { if (i < newSess.length)
                    vs.set(v, newSess[i]); });
                if (tabs.length !== tabCount)
                    setTabCount(tabs.length);
                const at = tabs.findIndex(views => views.some(v => vs.get(v) === curId));
                if (at !== -1 && at !== activeTabRef.current) {
                    activeTabRef.current = at;
                    setActiveTabIdx(at);
                }
                let changed = false;
                for (const id of ids) {
                    const s = await getSessionIface(svc, id);
                    const title = (await s.title(1).catch(() => '')) || `Session ${id}`;
                    if (titleMap.current.get(id) !== title) {
                        titleMap.current.set(id, title);
                        changed = true;
                    }
                }
                for (const id of [...titleMap.current.keys()]) {
                    if (!ids.includes(id)) {
                        titleMap.current.delete(id);
                        sessCache.current.delete(id);
                        changed = true;
                    }
                }
                if (changed)
                    flushSessions();
                if (curId !== activeIdRef.current) {
                    activeIdRef.current = curId;
                    setActiveId(curId);
                    lastInputRef.current = '';
                    predKeyRef.current = null;
                    setSuggestions([]);
                    await switchActiveSess(svc, curId);
                }
                const sess = activeSessRef.current;
                const shellPid = shellPidRef.current;
                if (!sess || shellPid === null)
                    return;
                const [fgPid, screen] = await Promise.all([
                    sess.foregroundProcessId(),
                    sess.getAllDisplayedText(),
                ]);
                let cwd = '';
                let rawCwd = '';
                try {
                    rawCwd = fs_1.default.readlinkSync(`/proc/${shellPid}/cwd`);
                    const home = process.env.HOME ?? '';
                    cwd = shortenPath(home && rawCwd.startsWith(home) ? '~' + rawCwd.slice(home.length) : rawCwd);
                }
                catch { }
                const isRunning = fgPid > 0 && fgPid !== shellPid;
                let foregroundCmd = '';
                if (isRunning) {
                    try {
                        foregroundCmd = fs_1.default.readFileSync(`/proc/${fgPid}/comm`, 'utf8').trim();
                    }
                    catch { }
                }
                setStatus({ cwd, isRunning, foregroundCmd });
                if (!isRunning) {
                    const input = extractCurrentInput(screen);
                    if (input.length >= 2) {
                        // Recompute only when the typed input changed — fishComplete costs ~400ms.
                        if (input !== lastInputRef.current) {
                            lastInputRef.current = input;
                            predKeyRef.current = null; // leaving prediction mode — re-render on return to empty
                            // Screen text includes fish's gray inline autosuggestion; match
                            // against what was likely typed, not the auto-completed full line.
                            const effInput = histSetRef.current.has(input)
                                ? autosuggestPrefix(orderedRef.current, input)
                                : input;
                            const [prefix] = splitLastToken(effInput);
                            const hist = rankHistory(effInput, rawCwd);
                            const buildList = (comps) => {
                                const seen = new Set([input]);
                                const merged = [];
                                const push = (s) => {
                                    if (!seen.has(s.cmd)) {
                                        seen.add(s.cmd);
                                        merged.push(s);
                                    }
                                };
                                // History first (full commands), but leave room for completions; backfill after.
                                hist.slice(0, 7).forEach(cmd => push({ cmd, execute: true }));
                                comps.forEach(c => push({ cmd: prefix + c, execute: false }));
                                hist.slice(7).forEach(cmd => push({ cmd, execute: true }));
                                return merged.slice(0, 15);
                            };
                            // Paint history matches immediately; append fish completions when ready.
                            setSuggestions(buildList([]));
                            const comps = await fishComplete(effInput, rawCwd || undefined);
                            if (lastInputRef.current !== input)
                                return; // input moved on — drop stale results
                            setSuggestions(buildList(comps));
                        }
                    }
                    else if (input === '') {
                        // Empty prompt — predict the next command from what historically
                        // followed the one that just ran (context from execution order).
                        lastInputRef.current = '';
                        const ordered = orderedRef.current;
                        const lastCmd = ordered[ordered.length - 1];
                        if (lastCmd && predKeyRef.current !== lastCmd) {
                            predKeyRef.current = lastCmd;
                            const preds = predictNext(ordered, lastCmd, 8);
                            setSuggestions(preds.map(cmd => ({ cmd, execute: true })));
                        }
                        else if (!lastCmd) {
                            setSuggestions([]);
                        }
                    }
                    else {
                        // 1 char typed — too short to match, drop any prediction chips
                        lastInputRef.current = '';
                        predKeyRef.current = null;
                        setSuggestions([]);
                    }
                }
                else {
                    lastInputRef.current = '';
                    predKeyRef.current = null;
                    setSuggestions([]);
                }
            }
            catch { }
        }, configLoader_1.KONSOLE.pollMs);
        return () => {
            alive = false;
            clearInterval(timer);
            histWatcherRef.current?.close();
            bus.disconnect();
        };
    }, [attachService, resolveTarget]);
    // ── Actions ──────────────────────────────────────────────────────────────────
    // Tab actions go through the focused MainWindow's action collection —
    // correct regardless of the MainWindow↔Windows pairing. Falls back to the
    // attached control object when no konsole window has focus.
    const activateWindowAction = (0, react_1.useCallback)(async (name) => {
        const f = focusedMwRef.current;
        const bus = busRef.current;
        if (!f || !bus)
            return false;
        try {
            await bus.call(new dbus_next_1.default.Message({
                destination: f.svc, path: `/konsole/MainWindow_${f.num}`,
                interface: 'org.kde.KMainWindow', member: 'activateAction',
                signature: 's', body: [name],
            }));
            return true;
        }
        catch {
            return false;
        }
    }, []);
    const newTab = (0, react_1.useCallback)(async () => {
        if (!(await activateWindowAction('new-tab')))
            await windowRef.current?.newSession('', '');
    }, [activateWindowAction]);
    const nextTab = (0, react_1.useCallback)(async () => {
        if (!(await activateWindowAction('next-tab')))
            await windowRef.current?.nextSession();
    }, [activateWindowAction]);
    const prevTab = (0, react_1.useCallback)(async () => {
        if (!(await activateWindowAction('previous-tab')))
            await windowRef.current?.prevSession();
    }, [activateWindowAction]);
    const closeTab = (0, react_1.useCallback)(() => {
        keyInjector_1.keys.pressCombo([react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.KEY_W]);
    }, []);
    // Ctrl+U clears the current line in bash, zsh, and fish before injecting the suggestion.
    // History suggestions run immediately; completion suggestions only fill the line
    // (padded so the next poll offers completions for the following token).
    const sendSuggestion = (0, react_1.useCallback)(async (s) => {
        const svc = serviceRef.current;
        const id = activeIdRef.current;
        if (!svc || id === null)
            return;
        try {
            const sess = await getSessionIface(svc, id);
            await sess.sendText('\x15' + s.cmd + (s.execute ? '\r' : tokenPad(s.cmd)));
            lastInputRef.current = '';
            setSuggestions([]);
        }
        catch (e) {
            // Konsole ≥22.04 gates sendText behind KonsoleWindow/EnableSecuritySensitiveDBusAPI in konsolerc
            log.error('sendText failed:', e instanceof Error ? e.message : e);
        }
    }, [getSessionIface]);
    return {
        connected,
        sessions,
        activeId,
        tabCount,
        activeTabIdx,
        status,
        suggestions,
        newTab,
        closeTab,
        nextTab,
        prevTab,
        sendSuggestion,
    };
}
