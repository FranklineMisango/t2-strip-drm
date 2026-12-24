"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useWeather = useWeather;
const react_1 = require("react");
// Open-Meteo (api.open-meteo.com) — free, no API key. Location comes from a
// one-time IP geolocation lookup (ipwho.is, also free/no-key) rather than a
// config field: city-level accuracy is enough for a bar widget, and it means
// this widget works with zero setup instead of asking every user to go find
// their own coordinates. (ipapi.co was tried first but returns 403 from this
// network — no daily quota left on its free tier, or it blackholes datacenter
// IPs outright; ipwho.is has no such issue.)
const REFRESH_MS = 15 * 60 * 1000;
let locationPromise = null;
function resolveLocation() {
    if (!locationPromise) {
        // Un-cache on failure — otherwise a transient lookup failure (network
        // blip, rate limit) would wedge every future retry against the same
        // rejected promise for the rest of the process's life.
        locationPromise = fetch('https://ipwho.is/')
            .then(res => {
            if (!res.ok)
                throw new Error(`ipwho.is ${res.status}`);
            return res.json();
        })
            .then(data => {
            if (!data.success)
                throw new Error('ipwho.is lookup failed');
            return { latitude: data.latitude, longitude: data.longitude };
        })
            .catch(err => { locationPromise = null; throw err; });
    }
    return locationPromise;
}
async function fetchWeather() {
    const { latitude, longitude } = await resolveLocation();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&hourly=precipitation_probability&forecast_hours=2&temperature_unit=celsius`;
    const res = await fetch(url);
    if (!res.ok)
        throw new Error(`open-meteo ${res.status}`);
    const data = await res.json();
    const precip = data.hourly?.precipitation_probability?.[0];
    return {
        tempC: data.current.temperature_2m,
        code: data.current.weather_code,
        isDay: (data.current.is_day ?? 1) === 1,
        precipProb: typeof precip === 'number' ? precip : null,
    };
}
/** Returns the current weather, or null while loading / on failure. */
function useWeather() {
    const [weather, setWeather] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const tick = () => {
            fetchWeather()
                .then(w => { if (alive)
                setWeather(w); })
                .catch(() => { });
        };
        tick();
        const id = setInterval(tick, REFRESH_MS);
        return () => { alive = false; clearInterval(id); };
    }, []);
    return weather;
}
