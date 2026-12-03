"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Weather = Weather;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const wi_1 = require("react-icons/wi");
const useWeather_1 = require("../lib/hooks/useWeather");
// WMO weather codes (what Open-Meteo's `current.weather_code` returns),
// collapsed down to the handful of icons worth distinguishing on a bar this
// small — see https://open-meteo.com/en/docs for the full table. Each
// condition gets its own accent color so the icon reads at a glance instead
// of everything blending into one flat gray.
function conditionFor(code) {
    if (code === 0)
        return { Icon: wi_1.WiDaySunny, color: '#fbbf24' };
    if (code <= 3)
        return { Icon: wi_1.WiCloud, color: '#94a3b8' };
    if (code === 45 || code === 48)
        return { Icon: wi_1.WiFog, color: '#cbd5e1' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
        return { Icon: wi_1.WiRain, color: '#60a5fa' };
    if (code >= 71 && code <= 77)
        return { Icon: wi_1.WiSnow, color: '#e0f2fe' };
    if (code >= 95)
        return { Icon: wi_1.WiThunderstorm, color: '#a78bfa' };
    return { Icon: wi_1.WiNa, color: '#64748b' };
}
function Weather() {
    const weather = (0, useWeather_1.useWeather)();
    const { Icon, color } = conditionFor(weather?.code ?? -1);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(Icon, { style: { width: 22, height: 22 }, fill: color, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Text, { style: { color: '#f1f5f9', fontSize: 15, fontWeight: '600' } }, weather ? `${Math.round(weather.tempC)}°` : '--°')));
}
