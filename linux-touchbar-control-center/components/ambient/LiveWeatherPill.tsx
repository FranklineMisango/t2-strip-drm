import React, { useEffect, useState } from 'react';
import { Box, Text } from 'react-drm';
import { useWeather } from '@/lib/hooks/useWeather';
import { SELECTED_THEME } from '@/lib/theme';

type WeatherKind = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

function classifyCode(code: number): WeatherKind {
  if (code === 0) return 'clear';
  if (code <= 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

/**
 * Animated weather pill with live SVG weather motion (rotating sun rays,
 * falling rain streaks, drifting clouds, lightning flash, or drifting snow)
 * plus current temperature and rain probability.
 */
export function LiveWeatherPill() {
  const weather = useWeather();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    // Gentle low-rate animation (every 10s) so appletbdrm USB never stalls.
    const id = setInterval(() => setFrame(f => (f + 1) % 60), 10_000);
    return () => clearInterval(id);
  }, []);

  const kind = classifyCode(weather?.code ?? 1);
  const isDay = weather?.isDay ?? true;
  const angle = (frame * 6) % 360;
  const dropOffset = (frame * 2.5) % 10;
  const cloudShift = Math.sin((frame * Math.PI) / 30) * 2.5;
  const flash = kind === 'storm' && (frame % 25 === 0 || frame % 25 === 2);

  return (
    <Box style={{
      width: 78,
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 8,
      backgroundColor: SELECTED_THEME.surface,
      borderColor: SELECTED_THEME.border,
      borderWidth: 1,
      borderRadius: 12,
    }}>
      <svg width={30} height={30} viewBox="0 0 30 30">
        {kind === 'clear' && isDay && (
          <g>
            <g transform={`rotate(${angle} 15 15)`} stroke="#fbbf24" strokeWidth={2} strokeLinecap="round">
              <line x1={15} y1={2}  x2={15} y2={6} />
              <line x1={15} y1={24} x2={15} y2={28} />
              <line x1={2}  y1={15} x2={6}  y2={15} />
              <line x1={24} y1={15} x2={28} y2={15} />
              <line x1={5.8}  y1={5.8}  x2={8.6}  y2={8.6} />
              <line x1={21.4} y1={21.4} x2={24.2} y2={24.2} />
              <line x1={24.2} y1={5.8}  x2={21.4} y2={8.6} />
              <line x1={8.6}  y1={21.4} x2={5.8}  y2={24.2} />
            </g>
            <circle cx={15} cy={15} r={6} fill="#fde047" />
          </g>
        )}

        {kind === 'clear' && !isDay && (
          <g>
            <circle cx={15} cy={15} r={7.5} fill="#fde68a" />
            <circle cx={18.5} cy={13} r={6.5} fill={SELECTED_THEME.surface} />
            <circle cx={7} cy={8} r={1.2} fill="#e2e8f0" opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 6))} />
          </g>
        )}

        {(kind === 'cloudy' || kind === 'fog') && (
          <g transform={`translate(${cloudShift}, 0)`}>
            {isDay && <circle cx={10} cy={11} r={4.5} fill="#fbbf24" opacity={0.85} />}
            <ellipse cx={16} cy={18} rx={9} ry={4.5} fill="#94a3b8" />
            <circle cx={13} cy={15} r={4.5} fill="#cbd5e1" />
            <circle cx={19} cy={15.5} r={3.5} fill="#cbd5e1" />
            {kind === 'fog' && (
              <>
                <line x1={6} y1={24} x2={24} y2={24} stroke="#94a3b8" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
                <line x1={9} y1={27} x2={21} y2={27} stroke="#64748b" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
              </>
            )}
          </g>
        )}

        {(kind === 'rain' || kind === 'storm') && (
          <g>
            <g transform={`translate(${cloudShift * 0.5}, 0)`}>
              <ellipse cx={15} cy={13} rx={9} ry={4.2} fill="#64748b" />
              <circle cx={12} cy={10} r={4.5} fill="#94a3b8" />
              <circle cx={18} cy={10.5} r={3.6} fill="#94a3b8" />
            </g>
            {/* Animated rain streaks */}
            <line x1={10} y1={17 + (dropOffset % 8)} x2={8.5} y2={21 + (dropOffset % 8)} stroke="#38bdf8" strokeWidth={1.8} strokeLinecap="round" />
            <line x1={15} y1={17 + ((dropOffset + 3) % 8)} x2={13.5} y2={21 + ((dropOffset + 3) % 8)} stroke="#60a5fa" strokeWidth={1.8} strokeLinecap="round" />
            <line x1={20} y1={17 + ((dropOffset + 6) % 8)} x2={18.5} y2={21 + ((dropOffset + 6) % 8)} stroke="#38bdf8" strokeWidth={1.8} strokeLinecap="round" />
            {flash && (
              <path d="M16 14 L12.5 21 H16 L13.5 28 L20 19.5 H16.5 Z" fill="#fde047" />
            )}
          </g>
        )}

        {kind === 'snow' && (
          <g>
            <ellipse cx={15} cy={13} rx={9} ry={4.2} fill="#94a3b8" />
            <circle cx={12} cy={10} r={4.5} fill="#cbd5e1" />
            <circle cx={10 + Math.sin(frame / 4) * 1.5} cy={18 + (dropOffset % 9)} r={1.6} fill="#e0f2fe" />
            <circle cx={16 + Math.cos(frame / 4) * 1.5} cy={18 + ((dropOffset + 4) % 9)} r={1.6} fill="#ffffff" />
            <circle cx={21 + Math.sin(frame / 5) * 1.5} cy={18 + ((dropOffset + 7) % 9)} r={1.5} fill="#bae6fd" />
          </g>
        )}
      </svg>

      <Text style={{ color: SELECTED_THEME.textPrimary, fontSize: 16, fontWeight: '700' }}>
        {weather ? `${Math.round(weather.tempC)}°` : '--°'}
      </Text>
    </Box>
  );
}
