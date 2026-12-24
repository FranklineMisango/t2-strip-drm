import React from 'react';
import { Box, Text } from 'react-drm';
import { useCalendar } from '@/lib/hooks/useCalendar';
import { SELECTED_THEME } from '@/lib/theme';

function fmtCountdown(target: Date, now: Date): string {
  const mins = Math.round((target.getTime() - now.getTime()) / 60_000);
  if (mins <= 0) return 'now';
  if (mins < 60) return `in ${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `in ${h}h${m}m` : `in ${h}h`;
}

/**
 * Modern macOS-style date badge + live clock / next calendar event pill.
 */
export function CalendarPill() {
  const { now, nextEvent } = useCalendar();
  const month = now.toLocaleDateString([], { month: 'short' }).toUpperCase();
  const day = String(now.getDate());
  const weekday = now.toLocaleDateString([], { weekday: 'short' });
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const eventLabel = nextEvent
    ? (nextEvent.title.length > 16 ? `${nextEvent.title.slice(0, 15)}…` : nextEvent.title)
    : null;

  return (
    <Box style={{
      width: nextEvent ? 148 : 108,
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 9,
      backgroundColor: SELECTED_THEME.surface,
      borderColor: SELECTED_THEME.border,
      borderWidth: 1,
      borderRadius: 12,
      overflow: 'hidden',
    }}>
      {/* Mini macOS-style calendar icon */}
      <Box style={{
        width: 30,
        height: 32,
        borderRadius: 7,
        overflow: 'hidden',
        backgroundColor: '#1e293b',
        borderColor: '#334155',
        borderWidth: 1,
        flexDirection: 'column',
        alignItems: 'center',
      }}>
        <Box style={{
          width: 30,
          height: 11,
          backgroundColor: '#f43f5e',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Text style={{ color: '#ffffff', fontSize: 8, fontWeight: '800' }}>{month}</Text>
        </Box>
        <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#f8fafc', fontSize: 13, fontWeight: '800' }}>{day}</Text>
        </Box>
      </Box>

      {/* Compact clock or upcoming event */}
      {nextEvent ? (
        <Box style={{ flexDirection: 'column', justifyContent: 'center', gap: 1 }}>
          <Text style={{ color: SELECTED_THEME.textPrimary, fontSize: 13, fontWeight: '700' }}>
            {eventLabel!}
          </Text>
          <Text style={{ color: SELECTED_THEME.primary, fontSize: 10.5, fontWeight: '700' }}>
            {fmtCountdown(nextEvent.start, now)}
          </Text>
        </Box>
      ) : (
        <Text style={{ color: SELECTED_THEME.textPrimary, fontSize: 15, fontWeight: '700' }}>
          {time}
        </Text>
      )}
    </Box>
  );
}
