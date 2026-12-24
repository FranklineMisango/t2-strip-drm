import { useEffect, useState } from 'react';
import { AMBIENT_STRIP } from '@/lib/utils/configLoader';

export interface CalendarEvent {
  title: string;
  start: Date;
}

export interface CalendarState {
  now: Date;
  nextEvent: CalendarEvent | null;
}

const ICS_POLL_MS = 5 * 60_000;

/** Parse basic ICS DTSTART values (UTC `YYYYMMDDTHHMMSSZ` or local `YYYYMMDDTHHMMSS`). */
function parseIcsDate(raw: string): Date | null {
  const m = raw.trim().match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (z === 'Z') {
    return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  }
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

/** Minimal VEVENT extractor for Google / iCloud private .ics feeds. */
function parseNextEvent(ics: string, now: Date): CalendarEvent | null {
  // Unfold RFC 5545 continuation lines.
  const unfolded = ics.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  let best: CalendarEvent | null = null;
  const horizon = now.getTime() + 48 * 3600 * 1000;

  for (const block of blocks) {
    const endIdx = block.indexOf('END:VEVENT');
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const summaryMatch = body.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m);
    const startMatch = body.match(/^DTSTART(?:;[^:]*)?:(.*)$/m);
    if (!summaryMatch || !startMatch) continue;
    const start = parseIcsDate(startMatch[1]);
    if (!start) continue;
    const ts = start.getTime();
    if (ts < now.getTime() - 5 * 60_000 || ts > horizon) continue;
    if (!best || ts < best.start.getTime()) {
      best = {
        title: summaryMatch[1].trim().replace(/\\,/g, ',').replace(/\\n/g, ' '),
        start,
      };
    }
  }
  return best;
}

export function useCalendar(): CalendarState {
  const [now, setNow] = useState(() => new Date());
  const [nextEvent, setNextEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const url = AMBIENT_STRIP.calendarIcsUrl?.trim();
    if (!url) return;
    let alive = true;
    const poll = async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const text = await res.text();
        if (alive) setNextEvent(parseNextEvent(text, new Date()));
      } catch { /* keep last known event */ }
    };
    void poll();
    const id = setInterval(poll, ICS_POLL_MS);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return { now, nextEvent };
}
