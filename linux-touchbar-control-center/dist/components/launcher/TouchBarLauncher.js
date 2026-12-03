"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TouchBarLauncher = TouchBarLauncher;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const apps_1 = require("../../lib/services/apps");
const launch_1 = require("../../lib/services/launch");
const alphabet_1 = require("../../lib/launcher/alphabet");
const AppItem_1 = require("../../components/launcher/AppItem");
const AlphabetNavigator_1 = require("../../components/launcher/AlphabetNavigator");
const theme_1 = require("../../components/launcher/theme");
// ─── Metrics (computed once; apps don't change during a run) ─────────────────
const APPS = (0, apps_1.getLauncherApps)();
const NAMES = APPS.map(a => a.name);
// Spacing — the bar is ~2000px wide, so rows get real breathing room.
const PAD = 16; // px — gutter on each side of a scrolled row
const ICON_SM = 26; // px — app icon glyph
const CHAR_W = 5.9; // px — estimated per-character width @ 12.5px Iosevka
const ITEM_PADX = 16; // px — pill inner horizontal padding
const ITEM_GAP = 10; // px — pill icon↔label gap
const ITEM_H_INSET = 6; // px — pill is bar-height minus this
const ROW_GAP = 22; // px — physical spacing between touch targets
// Filtered-menu chrome (fixed, doesn't scroll with the apps)
const CLOSE_SZ = 30; // px — circular ✕ chip
const CAPTION_W = 58; // px — letter · count chip
const HEADER_GAP = 10; // px — spacing around the header chips
const CONTENT_X = PAD + CLOSE_SZ + HEADER_GAP + CAPTION_W + HEADER_GAP;
const TAP_MAX_PX = 10; // px — max total travel to still count as a tap
const LONG_PRESS_MS = 300; // ms — hold before a swipe engages the alphabet wave
const SLOP_PX = 8; // px — move beyond this before the hold cancels
const ALPHA_PX = 70; // px — a flick from the filtered menu must reach this far
const ALPHA_MS = 240; // px — …this fast to re-enter the alphabet wave
const AXIS_PX = 12; // px — travel past which we commit to an axis
const MOM_MIN = 0.5; // px/frame — release velocity to start momentum
const MOM_FRICTION = 0.92;
const MOM_STOP = 0.18;
const JUMP_PAD = 18; // px — reveal the section this far from the left edge
const BUFFER_PX = 180; // px — virtualization overscan each side
const ALPHA_DIM = 0.18; // opacity of the app row while the wave is up
const CLOSE = -2; // hit-test result: the ✕ chip
const itemWidth = (name) => 2 * ITEM_PADX + ICON_SM + ITEM_GAP + Math.max(3, Math.round(name.length * CHAR_W));
const WIDTHS = NAMES.map(itemWidth);
const PREFIX = [0];
for (let i = 0; i < WIDTHS.length; i++)
    PREFIX.push(PREFIX[PREFIX.length - 1] + WIDTHS[i] + ROW_GAP);
const TOTAL = PREFIX[PREFIX.length - 1];
// First sorted item index per starting letter (used by the alphabet jump).
const FIRST_BY_LETTER = new Map();
for (let i = 0; i < APPS.length; i++) {
    const l = (0, alphabet_1.letterForName)(NAMES[i]);
    if (l !== -1 && !FIRST_BY_LETTER.has(l))
        FIRST_BY_LETTER.set(l, i);
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Largest index whose left edge is ≤ `world` in a widths prefix array. */
function indexAt(prefix, world) {
    let lo = 0, hi = prefix.length - 1;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (prefix[mid] <= world)
            lo = mid;
        else
            hi = mid - 1;
    }
    return lo;
}
/** Prefix array for the filtered menu's apps (scroll region only). */
const filterPrefix = (filtered) => {
    const p = [0];
    for (const a of filtered)
        p.push(p[p.length - 1] + itemWidth(a.name) + ROW_GAP);
    return p;
};
/**
 * The launcher layer: GNOME/Dash favorites (with all installed apps as
 * fallback) in a horizontal, virtualized row of glass chips, with a
 * Niagara-style "wave alphabet" on top.
 *
 *  · tap                    → launch the app under your finger.
 *  · hold + swipe           → wave-alphabet mode: the row dims out in place,
 *    an A–Z strip slides up, the letter under your finger swells (the wave)
 *    and the section is previewed behind it. Releasing opens a **filtered
 *    menu** with just that letter's apps.
 *  · plain horizontal drag  → scrolls the app row (with fling momentum).
 *  · filtered menu          → fixed ✕ + "letter · count" header, the section's
 *    apps scroll beside it; tap to launch, ✕ to return, or flick to re-enter
 *    the alphabet and pick again.
 *  · vertical-dominant drags are ignored outright (the bar mustn't scroll
 *    vertically) — see the `axis` commit logic.
 */
function TouchBarLauncher({ width, height, offsetX }) {
    const [mode, setMode] = (0, react_1.useState)('apps');
    const [scrollX, setScrollX] = (0, react_1.useState)(0);
    const [filterScrollX, setFilterScrollX] = (0, react_1.useState)(0);
    const [activeLetter, setActiveLetter] = (0, react_1.useState)((0, alphabet_1.letterIndexAt)(width / 2, width));
    const [filterLetter, setFilterLetter] = (0, react_1.useState)(0);
    const [pressed, setPressed] = (0, react_1.useState)(-1); // index in the *current* row, -1 none
    const scrollRef = (0, react_1.useRef)(0);
    const fScrollRef = (0, react_1.useRef)(0);
    const modeRef = (0, react_1.useRef)(mode);
    const letterRef = (0, react_1.useRef)(activeLetter);
    const touch = (0, react_1.useRef)({ sx: 0, sy: 0, startOff: 0, startT: 0, axis: null, longPress: false, lastX: 0, lastT: 0, prevX: 0, prevT: 0 });
    const momTimer = (0, react_1.useRef)(null);
    const lpTimer = (0, react_1.useRef)(null);
    const maxScroll = Math.max(0, TOTAL + PAD + PAD - width);
    // The filtered menu for the current letter (recomputed only on letter change).
    const filtered = (0, react_1.useMemo)(() => APPS.filter(a => (0, alphabet_1.letterForName)(a.name) === filterLetter), [filterLetter]);
    const fPrefix = (0, react_1.useMemo)(() => filterPrefix(filtered), [filtered]);
    const fTotal = fPrefix[fPrefix.length - 1];
    const fViewW = Math.max(0, width - CONTENT_X - PAD);
    const maxFScroll = Math.max(0, fTotal - fViewW);
    // Keep refs in sync for the raw touch handlers (they must not close over state).
    (0, react_1.useEffect)(() => { modeRef.current = mode; }, [mode]);
    (0, react_1.useEffect)(() => { letterRef.current = activeLetter; }, [activeLetter]);
    const stopTimers = () => {
        if (momTimer.current) {
            clearInterval(momTimer.current);
            momTimer.current = null;
        }
        if (lpTimer.current) {
            clearTimeout(lpTimer.current);
            lpTimer.current = null;
        }
    };
    (0, react_1.useEffect)(() => stopTimers, []);
    const scrollNow = (v, isFiltered) => {
        const ref = isFiltered ? fScrollRef : scrollRef;
        const set = isFiltered ? setFilterScrollX : setScrollX;
        const hi = isFiltered ? maxFScroll : maxScroll;
        const next = clamp(v, 0, hi);
        ref.current = next;
        set(next);
    };
    /** First index of `letter`, falling forward to the next populated letter. */
    const firstAppForLetter = (letter) => {
        for (let l = letter; l < alphabet_1.ALPHABET.length; l++) {
            const first = FIRST_BY_LETTER.get(l);
            if (first !== undefined)
                return first;
        }
        return undefined;
    };
    /** Scroll the full list straight to the first app of `letter`'s section. */
    const scrollAppsToLetter = (letter) => {
        const first = firstAppForLetter(letter);
        if (first === undefined)
            return; // nothing from here on → keep position
        scrollNow(PREFIX[first] - JUMP_PAD, false);
    };
    const enterAlphaAt = (localX) => {
        const letter = (0, alphabet_1.letterIndexAt)(localX, width);
        letterRef.current = letter;
        setActiveLetter(letter);
        setMode('alpha');
        setPressed(-1);
        scrollAppsToLetter(letter);
    };
    const releaseMomentum = (isFiltered) => {
        const t = touch.current;
        const now = Date.now();
        const dt = t.lastT - t.prevT;
        if (dt <= 0 || now - t.lastT > 40)
            return;
        let vel = ((t.lastX - t.prevX) / dt) * 16;
        if (Math.abs(vel) < MOM_MIN)
            return;
        const ref = isFiltered ? fScrollRef : scrollRef;
        const set = isFiltered ? setFilterScrollX : setScrollX;
        const hi = isFiltered ? maxFScroll : maxScroll;
        if ((vel < 0 && ref.current <= 0) || (vel > 0 && ref.current >= hi))
            return;
        momTimer.current = setInterval(() => {
            vel *= MOM_FRICTION;
            const cur = ref.current;
            const next = clamp(cur + vel, 0, hi);
            if (Math.abs(vel) < MOM_STOP || next === cur) {
                clearInterval(momTimer.current);
                momTimer.current = null;
                return;
            }
            ref.current = next;
            set(next);
        }, 16);
    };
    // ── Hit testing ─────────────────────────────────────────────────────────────
    const appsHitAt = (localX) => {
        const world = PAD + localX + scrollRef.current;
        if (world < PAD || world > PAD + TOTAL)
            return -1;
        const i = indexAt(PREFIX, world);
        return i >= APPS.length ? -1 : i;
    };
    /** CLOSE for the ✕ chip, a filtered index ≥ 0 for an app, -1 for empty space. */
    const filterHitAt = (localX) => {
        if (localX < PAD)
            return -1;
        if (localX < PAD + CLOSE_SZ)
            return CLOSE;
        if (localX < CONTENT_X)
            return -1; // caption zone
        const world = localX - CONTENT_X + fScrollRef.current;
        if (world < 0 || world > fTotal)
            return -1;
        return indexAt(fPrefix, world);
    };
    // ── Raw touch input (react-drm delivers layout coords) ─────────────────────
    const onTouchStart = (x, y) => {
        stopTimers();
        const t = touch.current;
        t.sx = x;
        t.sy = y;
        t.startOff = modeRef.current === 'filtered' ? fScrollRef.current : scrollRef.current;
        t.startT = Date.now();
        t.axis = null;
        t.longPress = false;
        t.lastX = x;
        t.lastT = t.startT;
        t.prevX = x;
        t.prevT = t.startT;
        const localX = x - offsetX;
        if (modeRef.current === 'apps')
            setPressed(appsHitAt(localX));
        else if (modeRef.current === 'filtered')
            setPressed(filterHitAt(localX));
        // Arm the alphabet wave only from a still hold — a plain drag just scrolls.
        if (modeRef.current === 'apps') {
            lpTimer.current = setTimeout(() => {
                t.longPress = true;
                lpTimer.current = null;
            }, LONG_PRESS_MS);
        }
    };
    const onTouchMove = (x, y) => {
        const t = touch.current;
        const now = Date.now();
        if (now - t.lastT > 5) {
            t.prevX = t.lastX;
            t.prevT = t.lastT;
        }
        t.lastX = x;
        t.lastT = now;
        const dx = x - t.sx;
        const dy = y - t.sy;
        // Commit an axis once real movement happens; vertical wins → ignore
        // everything (prevents accidental vertical "scroll" or launches).
        if (!t.axis && Math.max(Math.abs(dx), Math.abs(dy)) > AXIS_PX) {
            t.axis = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
        }
        if (t.axis === 'v') {
            // Vertical intent cancels a pending hold (no wave, no scroll).
            if (lpTimer.current) {
                clearTimeout(lpTimer.current);
                lpTimer.current = null;
            }
            t.longPress = false;
            return;
        }
        const localX = x - offsetX;
        const m = modeRef.current;
        if (m === 'alpha') {
            const letter = (0, alphabet_1.letterIndexAt)(localX, width);
            if (letter !== letterRef.current) {
                letterRef.current = letter;
                setActiveLetter(letter);
                scrollAppsToLetter(letter);
            }
            return;
        }
        if (m === 'apps') {
            // Row scrolls on a plain horizontal drag; the alphabet wave is gated
            // behind a long-press + swipe.
            if (t.axis === 'h') {
                // Moving before the hold matured → this is a scroll, cancel the hold.
                if (lpTimer.current) {
                    clearTimeout(lpTimer.current);
                    lpTimer.current = null;
                }
                if (t.longPress) {
                    enterAlphaAt(localX);
                }
                else {
                    scrollNow(t.startOff - dx, false);
                }
            }
            return;
        }
        // Filtered menu: drag to scroll within the section…
        if (!t.axis || dx < 0) {
            setPressed(-1);
            scrollNow(t.startOff - dx, true);
        }
        // …and a quick flick returns to the alphabet to pick another letter.
        if (t.axis === 'h' && dx >= ALPHA_PX && now - t.startT < ALPHA_MS) {
            letterRef.current = filterLetter;
            setActiveLetter(filterLetter);
            setMode('alpha');
            setPressed(-1);
            scrollAppsToLetter(filterLetter);
        }
    };
    const onTouchEnd = (x, y) => {
        const t = touch.current;
        if (lpTimer.current) {
            clearTimeout(lpTimer.current);
            lpTimer.current = null;
        }
        const now = Date.now();
        const dx = x - t.sx;
        const dy = y - t.sy;
        const moved = Math.hypot(dx, dy);
        if (modeRef.current === 'alpha') {
            // Releasing on a letter opens that letter's filtered menu.
            setFilterLetter(letterRef.current);
            setFilterScrollX(0);
            fScrollRef.current = 0;
            setMode('filtered');
            setPressed(-1);
            t.axis = null;
            t.longPress = false;
            return;
        }
        const filtered_ = modeRef.current === 'filtered';
        if (t.axis !== 'v' && moved <= TAP_MAX_PX) {
            const idx = filtered_
                ? filterHitAt(x - offsetX)
                : appsHitAt(x - offsetX);
            if (idx === CLOSE) {
                setMode('apps');
            }
            else if (idx >= 0 && filtered_) {
                (0, launch_1.launch)(filtered[idx].command, filtered[idx].args);
            }
            else if (idx >= 0) {
                (0, launch_1.launch)(APPS[idx].command, APPS[idx].args);
            }
        }
        else if (t.axis === 'h' && !filtered_) {
            // Scroll of the main apps row → release with fling momentum.
            releaseMomentum(false);
        }
        else if (t.axis === 'h' && filtered_) {
            releaseMomentum(true);
        }
        setPressed(-1);
        t.axis = null;
        t.longPress = false;
    };
    // ── Virtualized rows ────────────────────────────────────────────────────────
    const itemH = Math.max(30, height - ITEM_H_INSET);
    const top = Math.max(0, (height - itemH) / 2);
    const chipH = Math.min(CLOSE_SZ, itemH);
    const appsEmpty = APPS.length === 0;
    const aStart = Math.max(0, indexAt(PREFIX, scrollX - PAD - BUFFER_PX) - 1);
    const aEnd = Math.min(APPS.length - 1, indexAt(PREFIX, scrollX - PAD + width + BUFFER_PX) + 1);
    // The app the alphabet cursor is aimed at (first of `letter`'s section,
    // falling forward to the next populated letter when it's empty).
    const activeIdx = mode === 'alpha' ? (firstAppForLetter(activeLetter) ?? -1) : -1;
    const fStart = Math.max(0, indexAt(fPrefix, filterScrollX - BUFFER_PX) - 1);
    const fEnd = Math.min(filtered.length - 1, indexAt(fPrefix, filterScrollX + fViewW + BUFFER_PX) + 1);
    const appsRow = (react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' } }, aStart <= aEnd && APPS.slice(aStart, aEnd + 1).map((app, k) => {
        const i = aStart + k;
        return (react_1.default.createElement(AppItem_1.AppItem, { key: app.id, name: app.name, iconSrc: app.iconSrc, left: PAD + PREFIX[i] - scrollX, top: top, width: WIDTHS[i], height: itemH, pressed: mode === 'apps' && i === pressed, active: i === activeIdx, iconSize: ICON_SM, font: theme_1.FONT }));
    })));
    const filteredRow = (react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' } },
        react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute',
                left: PAD, top: (height - chipH) / 2, width: chipH, height: chipH,
                alignItems: 'center', justifyContent: 'center',
                borderRadius: chipH / 2,
                backgroundColor: pressed === CLOSE ? theme_1.PILL_PRESSED : theme_1.PILL_BG,
                borderColor: pressed === CLOSE ? theme_1.PILL_BORDER_PRESSED : theme_1.PILL_BORDER,
                borderWidth: 1,
                shadowColor: '#000000', shadowOffsetY: 1, shadowOpacity: 0.28, shadowRadius: 3,
            } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.PILL_TEXT, fontSize: 12, fontFamily: theme_1.FONT, fontWeight: '600' } }, "\u2715")),
        react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute',
                left: PAD + chipH + HEADER_GAP, top, width: CAPTION_W, height: itemH,
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
                borderRadius: theme_1.PILL_RADIUS,
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                borderColor: theme_1.PILL_BORDER, borderWidth: 1,
            } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.ACCENT, fontSize: 13, fontFamily: theme_1.FONT, fontWeight: '700' } }, (0, alphabet_1.letterOf)(filterLetter)),
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.LETTER_SOFT, fontSize: 10.5, fontFamily: theme_1.FONT } }, `· ${filtered.length}`)),
        fStart <= fEnd && (react_1.default.createElement(react_drm_1.motion.Box, { key: filterLetter, style: { position: 'absolute', left: CONTENT_X, top: 0, width: fViewW, height, overflow: 'hidden' }, initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 140 } }, filtered.slice(fStart, fEnd + 1).map((app, k) => {
            const i = fStart + k;
            return (react_1.default.createElement(AppItem_1.AppItem, { key: app.id, name: app.name, iconSrc: app.iconSrc, left: fPrefix[i] - filterScrollX, top: top, width: itemWidth(app.name), height: itemH, pressed: i === pressed, iconSize: ICON_SM, font: theme_1.FONT }));
        })))));
    if (appsEmpty) {
        return (react_1.default.createElement(react_drm_1.Button, { width: width, height: height, color: "transparent", activeColor: "transparent", onTouchStart: onTouchStart, onTouchMove: onTouchMove, onTouchEnd: onTouchEnd, style: { position: 'relative', alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.PILL_TEXT_DIM, fontSize: 12, fontFamily: theme_1.FONT } }, "No applications found")));
    }
    return (react_1.default.createElement(react_drm_1.Button, { width: width, height: height, color: "transparent", activeColor: "transparent", onTouchStart: onTouchStart, onTouchMove: onTouchMove, onTouchEnd: onTouchEnd, style: { position: 'relative', overflow: 'hidden', backgroundColor: 'transparent' } },
        mode === 'filtered'
            ? filteredRow
            : (
            // α-mode: apps stay visible but dimmed out beneath the alphabet wave.
            react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 0, top: 0, width, height, opacity: mode === 'alpha' ? ALPHA_DIM : 1 } }, appsRow)),
        react_1.default.createElement(AlphabetNavigator_1.AlphabetNavigator, { width: width, height: height, active: activeLetter, visible: mode === 'alpha' }),
        react_1.default.createElement(react_drm_1.motion.Box, { style: {
                position: 'absolute', left: 0, top: 0, width, height,
                alignItems: 'center', justifyContent: 'center',
            }, animate: { opacity: mode === 'alpha' ? 1 : 0 }, transition: { duration: 120 } },
            react_1.default.createElement(react_drm_1.Text, { style: {
                    fontSize: 88, fontWeight: '800', fontFamily: theme_1.FONT,
                    color: 'rgba(255, 255, 255, 0.10)', lineHeight: 1,
                } }, (0, alphabet_1.letterOf)(activeLetter))),
        ((mode === 'apps' && scrollX < maxScroll) || (mode === 'filtered' && filterScrollX < maxFScroll)) && (react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', right: 3, top: (height - 26) / 2, width: 4, height: 26,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderRadius: 2,
            } }))));
}
