import React from 'react';
import { Box } from 'react-drm';
import type { LayerConfig } from '@/lib/routes/loadRoutes';
import { AMBIENT_STRIP } from '@/lib/utils/configLoader';
import { MoodSky } from '@/components/ambient/MoodSky';
import { LiveWeatherPill } from '@/components/ambient/LiveWeatherPill';
import { CalendarPill } from '@/components/ambient/CalendarPill';
import { StockMarquee } from '@/components/ambient/StockMarquee';
import { AlexaButton } from '@/components/ambient/AlexaButton';

export const layerConfig: LayerConfig = { animation: 'fade' };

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
export default function ActiveWindowPanel({ width, height }: { width: number; height: number }) {
  const showAlexa = AMBIENT_STRIP.alexa.enabled;
  const fixedW = MOOD_W + WEATHER_W + CALENDAR_W + (showAlexa ? ALEXA_W : 0) + GAP * (showAlexa ? 5 : 4);
  const marqueeW = Math.max(0, width - fixedW);

  return (
    <Box style={{
      width,
      height,
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      gap: GAP,
      paddingLeft: 4,
      paddingRight: 4,
    }}>
      <MoodSky />
      <LiveWeatherPill />
      <CalendarPill />
      <StockMarquee width={marqueeW} />
      {showAlexa && <AlexaButton />}
    </Box>
  );
}
