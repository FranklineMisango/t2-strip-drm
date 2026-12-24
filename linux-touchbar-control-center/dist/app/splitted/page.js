"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = ActiveWindowPanel;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const configLoader_1 = require("../../lib/utils/configLoader");
const MoodSky_1 = require("../../components/ambient/MoodSky");
const LiveWeatherPill_1 = require("../../components/ambient/LiveWeatherPill");
const CalendarPill_1 = require("../../components/ambient/CalendarPill");
const StockMarquee_1 = require("../../components/ambient/StockMarquee");
const AlexaButton_1 = require("../../components/ambient/AlexaButton");
exports.layerConfig = { animation: 'fade' };
// Approximate fixed widths for the static ambient pills so the scrolling
// market marquee fills whatever horizontal space remains cleanly.
const MOOD_W = 62;
const WEATHER_W = 78;
const CALENDAR_W = 108;
const ALEXA_W = 48;
const GAP = 8;
/**
 * Default left-hand home strip: animated Morning/Afternoon/Sunset/Night mood
 * pill, live animated weather, macOS-style date/calendar badge, seamless
 * right-to-left stock/crypto marquee, and optional 1-tap Alexa button.
 */
function ActiveWindowPanel({ width, height }) {
    const showAlexa = configLoader_1.AMBIENT_STRIP.alexa.enabled;
    const fixedW = MOOD_W + WEATHER_W + CALENDAR_W + (showAlexa ? ALEXA_W : 0) + GAP * (showAlexa ? 5 : 4);
    const marqueeW = Math.max(0, width - fixedW);
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            width,
            height,
            overflow: 'hidden',
            flexDirection: 'row',
            alignItems: 'center',
            gap: GAP,
            paddingLeft: 4,
            paddingRight: 4,
        } },
        react_1.default.createElement(MoodSky_1.MoodSky, null),
        react_1.default.createElement(LiveWeatherPill_1.LiveWeatherPill, null),
        react_1.default.createElement(CalendarPill_1.CalendarPill, null),
        react_1.default.createElement(StockMarquee_1.StockMarquee, { width: marqueeW }),
        showAlexa && react_1.default.createElement(AlexaButton_1.AlexaButton, null)));
}
