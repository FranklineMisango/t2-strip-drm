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
exports.BackgroundServices = BackgroundServices;
const react_1 = __importStar(require("react"));
const child_process_1 = require("child_process");
const react_drm_1 = require("react-drm");
const BackButton_1 = require("../components/BackButton");
function parseServices(out) {
    return out
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean)
        .slice(0, 16)
        .map(line => {
        const p = line.split(/\s+/);
        const name = (p[0] ?? '').replace(/\.service$/, '');
        const sub = p[3] ?? '';
        const state = sub === 'running' ? 'active' :
            sub === 'failed' ? 'failed' :
                sub === 'dead' ? 'inactive' : 'unknown';
        return { name, state };
    });
}
function fetchServices(cb) {
    (0, child_process_1.execFile)('systemctl', ['list-units', '--type=service', '--no-pager', '--no-legend', '--plain', '--all'], (e, o) => { if (!e)
        cb(parseServices(o)); });
}
const DOT_COLOR = { active: '#22c55e', inactive: '#334155', failed: '#ef4444', unknown: '#334155' };
const TEXT_COLOR = { active: '#64748b', inactive: '#334155', failed: '#fca5a5', unknown: '#334155' };
const BG_COLOR = { active: '#0b1120', inactive: '#0b1120', failed: '#1a0a0a', unknown: '#0b1120' };
const BD_COLOR = { active: '#1e293b', inactive: '#1a2233', failed: '#5c1010', unknown: '#1a2233' };
function BackgroundServices({ width, height }) {
    const [services, setServices] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => {
        fetchServices(setServices);
        const id = setInterval(() => fetchServices(setServices), 5000);
        return () => clearInterval(id);
    }, []);
    const active = services.filter(s => s.state === 'active').length;
    const failed = services.filter(s => s.state === 'failed').length;
    const inactive = services.filter(s => s.state === 'inactive').length;
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 } },
        react_1.default.createElement(BackButton_1.BackButton, null),
        react_1.default.createElement(react_drm_1.Text, { color: "#334155", fontSize: 10, fontFamily: "monospace", style: { fontWeight: '700' } }, "SVCS"),
        react_1.default.createElement(react_drm_1.Box, { style: {
                flexDirection: 'row', alignItems: 'center', gap: 8,
                backgroundColor: '#0b1120', borderColor: '#1e293b', borderWidth: 1, borderRadius: 6,
                paddingHorizontal: 10, paddingVertical: 3,
            } },
            react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 4 } },
                react_1.default.createElement(react_drm_1.Box, { style: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22c55e',
                        shadowColor: '#22c55e', shadowRadius: 3, shadowOpacity: 0.6 } }),
                react_1.default.createElement(react_drm_1.Text, { color: "#22c55e", fontSize: 12, fontFamily: "monospace", style: { fontWeight: '600' } }, active)),
            react_1.default.createElement(react_drm_1.Box, { style: { width: 1, backgroundColor: '#1e293b', alignSelf: 'stretch' } }),
            react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 4 } },
                react_1.default.createElement(react_drm_1.Box, { style: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ef4444',
                        shadowColor: '#ef4444', shadowRadius: failed > 0 ? 4 : 0, shadowOpacity: failed > 0 ? 0.8 : 0 } }),
                react_1.default.createElement(react_drm_1.Text, { color: failed > 0 ? '#ef4444' : '#334155', fontSize: 12, fontFamily: "monospace", style: { fontWeight: '600' } }, failed)),
            react_1.default.createElement(react_drm_1.Box, { style: { width: 1, backgroundColor: '#1e293b', alignSelf: 'stretch' } }),
            react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 4 } },
                react_1.default.createElement(react_drm_1.Box, { style: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#334155' } }),
                react_1.default.createElement(react_drm_1.Text, { color: "#334155", fontSize: 12, fontFamily: "monospace" }, inactive))),
        react_1.default.createElement(react_drm_1.Box, { style: { width: 1, backgroundColor: '#1e293b', alignSelf: 'stretch', marginVertical: 6 } }),
        react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', gap: 5, overflow: 'hidden' } }, services.map(svc => (react_1.default.createElement(react_drm_1.Box, { key: svc.name, style: {
                flexDirection: 'row', alignItems: 'center', gap: 5,
                backgroundColor: BG_COLOR[svc.state],
                borderColor: BD_COLOR[svc.state], borderWidth: 1, borderRadius: 5,
                paddingHorizontal: 7, paddingVertical: 2,
                shadowColor: svc.state === 'failed' ? '#ef4444' : 'transparent',
                shadowRadius: svc.state === 'failed' ? 4 : 0,
                shadowOpacity: svc.state === 'failed' ? 0.4 : 0,
            } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: 5, height: 5, borderRadius: 3, backgroundColor: DOT_COLOR[svc.state] } }),
            react_1.default.createElement(react_drm_1.Text, { color: TEXT_COLOR[svc.state], fontSize: 11, fontFamily: "monospace" }, svc.name)))))));
}
