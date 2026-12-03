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
exports.layerConfig = void 0;
exports.default = MediaMprisList;
const react_1 = __importStar(require("react"));
exports.layerConfig = { animation: 'fade' };
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useMediaPlayers_1 = require("../../../lib/hooks/useMediaPlayers");
const useAlbumArt_1 = require("../../../lib/hooks/useAlbumArt");
const react_drm_2 = require("react-drm");
const theme_1 = require("../../../components/launcher/theme");
const theme_2 = require("../../../lib/theme");
const ACCENT = {
    firefox: '#f9731666',
    spotify: '#1db95466',
    chrome: '#4285f466',
};
// Non-brand fallback accent for unknown players.
const GENERIC_ACCENT = theme_2.SELECTED_THEME.border;
// Build the vinyl record as one cached SVG: black disc, a few groove rings, the
// album art clipped to a circle (when present), a colored center label and the
// spindle hole. Rendered once per track; the spinning is done by rotating the
// wrapping Box, so this markup stays constant (and cached) frame to frame.
function buildVinylSvg(size, accent, artUri) {
    const c = size / 2;
    const rOuter = size / 2;
    const rArt = size * 0.42;
    const rLabel = size * 0.17;
    const rHole = Math.max(1.5, size * 0.035);
    const groove = Math.max(1, size * 0.012);
    const grooves = [0.92, 0.80, 0.68, 0.56].map(f => `<circle cx="${c}" cy="${c}" r="${(rOuter * f).toFixed(2)}" fill="none" stroke="#000" stroke-opacity="0.5" stroke-width="${groove.toFixed(2)}"/>`).join('');
    const art = artUri
        ? `<clipPath id="art"><circle cx="${c}" cy="${c}" r="${rArt.toFixed(2)}"/></clipPath>` +
            `<image href="${artUri}" x="${(c - rArt).toFixed(2)}" y="${(c - rArt).toFixed(2)}" ` +
            `width="${(rArt * 2).toFixed(2)}" height="${(rArt * 2).toFixed(2)}" ` +
            `preserveAspectRatio="xMidYMid slice" clip-path="url(#art)"/>`
        : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
        `<circle cx="${c}" cy="${c}" r="${rOuter.toFixed(2)}" fill="#0a0a0a"/>` +
        grooves +
        art +
        `<circle cx="${c}" cy="${c}" r="${rLabel.toFixed(2)}" fill="${accent}"/>` +
        `<circle cx="${c}" cy="${c}" r="${rHole.toFixed(2)}" fill="#0a0a0a"/>` +
        `</svg>`;
}
// Spinning vinyl. The disc is a static cached SVG; the rotation is a real Box
// transform (style.rotate, degrees) driven by a looping spring — only while the
// track is playing. Paused → the spring stops and the angle holds.
function Vinyl({ size, accent, artUrl, spinning }) {
    const artUri = (0, useAlbumArt_1.useAlbumArt)(artUrl || undefined);
    const spin = (0, react_drm_1.useSpringValue)(0);
    (0, react_1.useEffect)(() => {
        if (spinning) {
            const from = spin.get();
            // +360 per loop → seamless wrap (0° ≡ 360°); linear easing for constant speed.
            spin.start({ from, to: from + 360, loop: true, config: { duration: 4000, easing: (t) => t } });
        }
        else {
            spin.stop();
        }
        return () => { spin.stop(); };
    }, [spinning, spin]);
    const markup = (0, react_1.useMemo)(() => buildVinylSvg(size, accent, artUri), [size, accent, artUri]);
    return (react_1.default.createElement(react_drm_1.animated.Box, { style: { width: size, height: size, rotate: spin } },
        react_1.default.createElement(react_drm_1.Svg, { src: markup, width: size, height: size })));
}
const BG_CARD = theme_2.SELECTED_THEME.surface; // each accordion item sits on this card background
const SEP = theme_2.SELECTED_THEME.border; // divider between control buttons
// Freedesktop icon name per player, resolved to a renderable <Svg> path once
// (appIconSource memoises). Falls back to the album-art vinyl when not found.
const APP_ICON = {
    firefox: 'firefox',
    spotify: 'spotify',
    chrome: 'google-chrome',
};
function iconSrcFor(name) {
    return (0, react_drm_2.appIconSource)(APP_ICON[name] ?? name);
}
// One accordion item on a card background. Its width is a spring: it slides to
// `expandedW` when selected and back to `collapsedW` otherwise. Selected = full
// transport + vinyl + title/artist; collapsed = a square app-icon tile (tap to
// expand). overflow:hidden so the wider content clips smoothly while it grows.
function AccordionItem({ player, isSel, expandedW, collapsedW, height, onSelect }) {
    const w = (0, react_drm_1.useSpringValue)(isSel ? expandedW : collapsedW, { config: { tension: 280, friction: 30 } });
    (0, react_1.useEffect)(() => { w.start(isSel ? expandedW : collapsedW); }, [isSel, expandedW, collapsedW, w]);
    const color = ACCENT[player.name] ?? GENERIC_ACCENT;
    const iconSz = 38;
    const vinylSz = Math.round(height * 0.9);
    const iconBox = Math.round(height * 0.8); // collapsed tile app icon
    const appIconSz = Math.round(height * 0.8); // app icon shown in expanded row
    const playing = player.state.status === 'Playing';
    const PlayIcon = playing ? md_1.MdPause : md_1.MdPlayArrow;
    const icon = iconSrcFor(player.name);
    const sepH = Math.round(height);
    // Tap / drag anywhere on the bar to seek. Touch x is absolute, so map it
    // through the bar node's live layout box (same as Button hit-testing).
    const [dragUs, setDragUs] = (0, react_1.useState)(null);
    const layoutCtx = (0, react_1.useContext)(react_drm_1.LayoutContext);
    const barRef = (0, react_1.useRef)(null);
    const len = player.state.length;
    const shownPos = dragUs ?? player.state.position; // show the drag preview while scrubbing
    const frac = len > 0 ? Math.max(0, Math.min(1, shownPos / len)) : 0;
    const barH = height; // progress bar spans the full item height
    // Bar fills the row remainder: total minus the fixed siblings + their gaps (8).
    // Separators: icon|prev (only with an icon), prev|play, play|next.
    const sepN = icon ? 3 : 2;
    const fixedW = (icon ? appIconSz : 0) + 120 + 120 + 120 + vinylSz + sepN;
    const childN = (icon ? 1 : 0) + 3 /*controls*/ + sepN + 2 /*vinyl + bar*/;
    const barW = Math.max(60, Math.round(expandedW - fixedW - (childN - 1) * 8));
    const fillW = Math.round(barW * frac);
    const seekFrom = (tx, commit) => {
        const lb = barRef.current ? layoutCtx.current.get(barRef.current) : undefined;
        if (!lb || lb.w <= 0 || len <= 0) {
            if (commit)
                setDragUs(null);
            return;
        }
        const f = Math.max(0, Math.min(1, (tx - lb.x) / lb.w));
        if (commit) {
            player.seek(f * len);
            setDragUs(null);
        }
        else
            setDragUs(Math.round(f * len));
    };
    return (react_1.default.createElement(react_drm_1.animated.Box, { style: { borderWidth: theme_2.SELECTED_THEME.borderWidth, borderColor: GENERIC_ACCENT, width: w, height, overflow: 'hidden', borderRadius: 10, backgroundColor: (playing && !isSel) ? color : BG_CARD, flexDirection: 'row', alignItems: 'center', justifyContent: isSel ? 'flex-start' : 'center', gap: 8, paddingLeft: 6, paddingRight: 6 } }, isSel ? (react_1.default.createElement(react_1.default.Fragment, null,
        icon && react_1.default.createElement(react_drm_1.Svg, { src: icon, width: appIconSz, height: appIconSz, style: { width: appIconSz, height: appIconSz } }),
        icon && react_1.default.createElement(react_drm_1.Box, { style: { width: 2, height: sepH * 2, backgroundColor: (0, theme_2.withAlpha)(SEP, 0.6) } }),
        react_1.default.createElement(react_drm_1.Button, { width: 120, height: 48, color: "transparent", activeColor: theme_2.SELECTED_THEME.surfaceVariant, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 6 }, onClick: player.previous },
            react_1.default.createElement(md_1.MdSkipPrevious, { style: { width: iconSz, height: iconSz }, fill: theme_2.SELECTED_THEME.textPrimary })),
        react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: sepH, backgroundColor: SEP } }),
        react_1.default.createElement(react_drm_1.Button, { width: 120, height: 48, color: "transparent", activeColor: theme_2.SELECTED_THEME.surfaceVariant, onClick: player.playPause, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 6 } },
            react_1.default.createElement(PlayIcon, { style: { width: iconSz, height: iconSz }, fill: theme_2.SELECTED_THEME.textPrimary })),
        react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: sepH, backgroundColor: SEP } }),
        react_1.default.createElement(react_drm_1.Button, { width: 120, height: 48, color: "transparent", activeColor: theme_2.SELECTED_THEME.surfaceVariant, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 6 }, onClick: player.next },
            react_1.default.createElement(md_1.MdSkipNext, { style: { width: iconSz, height: iconSz }, fill: theme_2.SELECTED_THEME.textPrimary })),
        react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: sepH, backgroundColor: SEP } }),
        react_1.default.createElement(react_drm_1.Button, { width: barW, height: barH, color: "transparent", activeColor: "transparent", onTouchStart: (tx) => seekFrom(tx, false), onTouchMove: (tx) => seekFrom(tx, false), onTouchEnd: (tx) => seekFrom(tx, true), onTouchCancel: () => setDragUs(null), style: { borderRadius: 0 } },
            react_1.default.createElement(react_drm_1.Box, { ref: barRef, style: { width: barW, height: barH, position: 'relative', borderRadius: 0, overflow: 'hidden' } },
                react_1.default.createElement(react_drm_1.Box, { style: { height, width: vinylSz, position: "absolute", zIndex: 2, alignItems: "center" } },
                    react_1.default.createElement(Vinyl, { size: height - 2, accent: color, artUrl: player.state.artUrl, spinning: playing })),
                fillW > 0 && react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: vinylSz / 2, top: 0, width: fillW - (vinylSz / 2), height: barH, backgroundColor: color } }),
                react_1.default.createElement(react_drm_1.Box, { style: { marginLeft: vinylSz, position: 'absolute', left: 0, top: 0, width: barW - (vinylSz), height: barH, flexDirection: 'column', justifyContent: 'center', paddingLeft: 10, paddingRight: 10, zIndex: -1 } },
                    react_1.default.createElement(react_drm_1.Text, { style: { color: theme_2.SELECTED_THEME.textPrimary, fontSize: 15 }, fontFamily: theme_1.FONT }, player.state.title || 'Unknown'),
                    react_1.default.createElement(react_drm_1.Text, { style: { color: theme_2.SELECTED_THEME.textSecondary, fontSize: 12 }, fontFamily: theme_1.FONT }, player.state.artist)))))) : (
    // collapsed: a square app-icon tile; tap to expand. Falls back to the
    // album-art vinyl when the app icon can't be resolved. When playing, the
    // wrapper above is accent-tinted (full-bleed) so this tile stands out;
    // the button itself stays transparent so that fill shows through.
    react_1.default.createElement(react_drm_1.Button, { width: collapsedW - 12, height: height, color: "transparent", activeColor: theme_2.SELECTED_THEME.divider, onClick: onSelect, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 6 } }, icon
        ? react_1.default.createElement(react_drm_1.Svg, { src: icon, width: iconBox, height: iconBox, style: { width: iconBox, height: iconBox } })
        : react_1.default.createElement(Vinyl, { size: vinylSz, accent: color, artUrl: player.state.artUrl, spinning: playing })))));
}
function MediaMprisList({ width, height }) {
    const { players } = (0, useMediaPlayers_1.useMediaPlayers)();
    // Track the selected player by its service id (stable across list changes).
    // If the selected player disappears we fall back to the first one — no stale
    // index can push anything off-screen.
    const [selectedService, setSelectedService] = (0, react_1.useState)(null);
    if (players.length === 0) {
        return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 8 } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_2.SELECTED_THEME.textSecondary, fontSize: 14 }, fontFamily: theme_1.FONT }, "No media players")));
    }
    const selected = players.find(p => p.service === selectedService) ?? players[0];
    const collapsedW = height; // square tile per collapsed player
    // The selected item takes whatever width the collapsed tiles leave behind.
    const gaps = Math.max(0, players.length - 1) * 6;
    const expandedW = Math.max(160, width - (players.length - 1) * collapsedW - gaps);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, backgroundColor: "#000" } }, players.map((player) => (react_1.default.createElement(AccordionItem, { key: player.service, player: player, isSel: player.service === selected.service, expandedW: expandedW, collapsedW: collapsedW, height: height, onSelect: () => setSelectedService(player.service) })))));
}
