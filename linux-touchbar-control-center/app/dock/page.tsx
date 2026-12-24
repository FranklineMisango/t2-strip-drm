import React, { useEffect, useState } from 'react';
import { Box, Svg, motion, Text } from 'react-drm';
import { BackButton } from '@/components/BackButton';
import { useActiveWindow } from '@/lib/hooks/useActiveWindow';
import { focusOrLaunch } from '@/lib/services/launch';
import {
  getDockApps,
  getRunningApps,
  onRunningAppsChanged,
  type AppInfo,
  type RunningApp,
  watchFavoriteApps,
} from '@/lib/services/apps';
import { DOCK } from '@/lib/utils/configLoader';
import type { LayerConfig } from '@/lib/routes/loadRoutes';

/**
 * Dock slot entry built from the live Ubuntu Dock favorites.
 * Mirrors the fields DockIcon needs from a DockApp.
 */
interface DockEntry {
  id: string;          // desktop-file id (stable React key)
  name: string;        // display name
  iconSrc: string | null; // resolved icon path (from appIconSource)
  command: string;     // executable to launch on tap
  args: string[];      // launch arguments
  matchClass: string;  // WM class used to focus an existing window
}

/** Map an AppInfo (from getDockApps/getInstalledApps) into a DockEntry. */
function toDockEntry(app: AppInfo): DockEntry {
  return {
    id: app.id,
    name: app.name,
    iconSrc: app.iconSrc,
    command: app.command,
    args: app.args,
    // Derive WM class from the desktop id (e.g. `firefox.desktop` → `firefox`).
    matchClass: app.id.replace(/\.desktop$/, ''),
  };
}

/** Does the focused window class belong to this dock app? Drives the dot. */
function isEntryRunning(entry: DockEntry, runningIds: string[], activeClass: string): boolean {
  if (runningIds.includes(entry.id)) return true;
  // Fallback: match the desktop id (stripped of .desktop) against the WM class
  const base = entry.id.replace(/\.desktop$/, '').toLowerCase();
  const cls = activeClass.toLowerCase();
  if (base && cls.includes(base)) return true;
  return false;
}

// Low friction → the value overshoots and rings, so the icon bounces up and
// down a couple of times (macOS/Plank launch bounce) instead of a flat lift.
const BOUNCE = { tension: 600, friction: 8 };
// Continuous breathing pulse for running/focused apps — bounces between
// `initial` and `animate` forever via repeat/repeatType, all icons using the
// same duration so they breathe in sync (matches the previous shared-value
// version's look without sharing a value).
const PULSE: import('react-drm').MotionTransition = { duration: 1100, repeat: Infinity, repeatType: 'reverse' };

interface DockIconProps {
  entry: DockEntry;
  running: boolean;
  slot: number; iconSize: number; lift: number; indicator: typeof DOCK.indicator;
  /** Distance from the button's own bottom edge to the panel's padded content
   *  edge — see indicatorBottom in DockLayer for the derivation. */
  indicatorBottom: number;
}

/** One dock slot. Every effect here is its own motion.Box `animate` target
 *  keyed off `pressed`/`running` — no shared spring, no .to() derivation. */
function DockIcon({ entry, running, slot, iconSize, lift, indicator, indicatorBottom }: DockIconProps) {
  const [pressed, setPressed] = useState(false);

  const glowSize = pressed ? slot : Math.round(0.55 * slot);
  const pillW = pressed ? indicator.size + 12 : indicator.size;
  const pillColor = pressed ? 'rgba(125, 211, 252, 0.9)' : 'rgba(125, 211, 252, 0)';

  return (
    <Box style={{width: slot, alignItems: 'center', justifyContent: 'center' }}>
      <motion.Button
        width={slot} height={slot}
        style={{ flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 14, overflow: 'hidden' }}
        onActiveChange={setPressed}
        onClick={() => focusOrLaunch(entry.command, entry.args, entry.matchClass, entry.id)}
      >
        {/* Running app: soft halo that breathes behind the icon */}
        {running && (
          <motion.Box
            style={{ position: 'absolute' }}
            initial={{ height: Math.round(0.7 * slot), top: Math.round((slot - 0.7 * slot) / 2), borderRadius: Math.round(0.7 * slot / 2) }}
            animate={{ height: Math.round(0.95 * slot), top: Math.round((slot - 0.95 * slot) / 2), borderRadius: Math.round(0.95 * slot / 2) }}
            transition={PULSE}
          />
        )}

        {/* Glow that springs open behind the icon on press — capped to the slot */}
        <motion.Box
          style={{ position: 'absolute' }}
          animate={{ height: glowSize, top: Math.round((slot - glowSize) / 2), borderRadius: Math.round(glowSize / 2) }}
          transition={BOUNCE}
        />

        {/* Icon bounces: the ringing spring carries it above/below rest on press */}
        <motion.Box
          style={{ position: 'relative', width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }}
          animate={{ top: pressed ? -lift : 0 }}
          transition={BOUNCE}
        >
          {entry.iconSrc
            ? <Svg src={entry.iconSrc} width={iconSize} height={iconSize} style={{ width: iconSize, height: iconSize }} />
            : (
              <Box style={{
                width: iconSize,
                height: iconSize,
                borderRadius: Math.round(iconSize / 2),
                backgroundColor: '#334155',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Text style={{ color: '#e2e8f0', fontSize: Math.round(iconSize * 0.5), fontFamily: 'IosevkaTerm Nerd Font' }}>
                  {(entry.name || entry.id).trim().charAt(0).toUpperCase()}
                </Text>
              </Box>
            )}
        </motion.Box>

        {/* Focused-app dot; widens into a bright pill while pressed. */}
        {running ? (
          <motion.Box
            style={{ position: 'absolute', bottom: indicatorBottom, borderRadius: indicator.size / 2 }}
            initial={{ width: pillW, height: indicator.size, left: Math.round((slot - pillW) / 2), color: 'rgba(125, 211, 252, 0.55)' }}
            animate={{ width: pillW, height: indicator.size, left: Math.round((slot - pillW) / 2), color: 'rgba(125, 211, 252, 1)' }}
            transition={PULSE}
          />
        ) : (
          <motion.Box
            style={{ position: 'absolute', bottom: indicatorBottom, height: indicator.size, borderRadius: indicator.size / 2 }}
            animate={{ width: pillW, left: Math.round((slot - pillW) / 2), color: pillColor }}
            transition={BOUNCE}
          />
        )}
      </motion.Button>
    </Box>
  );
}

export const layerConfig: LayerConfig = {
  leaving:  { outAnim: 'slide-down' },
  entering: { inAnim:  'slide-up' },
};

/**
 * Plank-style app dock: a translucent rounded panel of icons centered on the
 * bar. The app list is sourced live from your Ubuntu Dock favorites
 * (gsettings org.gnome.shell favorite-apps) via getDockApps(), plus any
 * currently-running unpinned apps. Tapping launches the app; the pressed icon
 * lifts with a spring and a dot marks the app matching the focused window.
 * Reordering your Ubuntu Dock is reflected immediately via gsettings monitor.
 */
export default function DockLayer({ width, height }: { width: number; height: number }) {
  const { class: activeClass } = useActiveWindow();
  const { gap, panel, indicator, iconSize, lift, slot } = DOCK;

  // --- Dock apps (live from Ubuntu Dock favorites) ------------------------
  const [entries, setEntries] = useState<DockEntry[]>([]);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const apps = await getDockApps();
        if (alive) setEntries(apps.map(toDockEntry));
      } catch { /* keep current state */ }
    };

    void load();

    // Poll fallback (30s) in case gsettings monitor is unavailable.
    const timer = setInterval(load, 30000);

    // Event-driven: re-render immediately when the Ubuntu Dock changes.
    let unsub: (() => void) | null = null;
    try { unsub = watchFavoriteApps(() => { if (alive) void load(); }); } catch {}

    return () => { alive = false; clearInterval(timer); unsub?.(); };
  }, []);

  // Track running apps via GNOME Shell's WindowMonitorPro for the dot indicator
  const [runningApps, setRunningApps] = useState<RunningApp[]>([]);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const next = await getRunningApps();
        if (alive) setRunningApps(next);
      } catch { /* keep current state */ }
    };
    void refresh();
    const timer = setInterval(refresh, 30000);
    let unsub: (() => void) | null = null;
    void onRunningAppsChanged(() => { if (alive) void refresh(); })
      .then(fn => { if (alive) unsub = fn; else fn(); });
    return () => { alive = false; clearInterval(timer); unsub?.(); };
  }, []);

  const runningIds = runningApps.map(r => r.id);

  const isAppRunning = (entry: DockEntry): boolean =>
    isEntryRunning(entry, runningIds, activeClass);

  // The button's own box is `slot` tall (bigger than `height` on purpose —
  // a roomier touch target than the physical display), floating centered
  // over the display and so overhanging both edges by (slot-height)/2. The
  // panel's clip band sits `padY` in from the display's true edges. To keep
  // the indicator's distance from the button's bottom edge landing exactly
  // `padY` above the *panel's* visible bottom edge (not the button's own,
  // which is off past the display), that overhang has to be added back in.
  const indicatorBottom = (slot - height) / 2 + panel.padY;

  return (
    <Box style={{ width, height, justifyContent: 'center', alignItems: 'center' }}>
      {/* Back to the main split layer — kept off-center so the dock stays centered. */}
      <Box style={{ position: 'absolute', left: 6, top: 0 , height, alignItems: 'center' }}>
        <BackButton to="splitted" animation="slide-down" size={iconSize} />
      </Box>

      {/* Translucent panel: locked to the full display height so it never
          overflows regardless of icon size. overflow:hidden clips to the
          padding-inset content box, so paddingVertical/padX are real clip
          boundaries — an oversized icon is cut at the padded edge, not the
          panel's own outer edge. */}
      <Box style={{
        height,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
        paddingHorizontal: panel.padX,
        paddingVertical: panel.padY,
        backgroundColor: panel.color,
        borderRadius: panel.radius,
        overflow: 'hidden',
      }}>
        {entries.length === 0 ? (
          <Box style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#888', fontFamily: 'IosevkaTerm Nerd Font' }}>
              No dock apps found. Open your Ubuntu Dock and add some favorites.
            </Text>
          </Box>
        ) : (
          entries.map((entry, i) => (
            <DockIcon
              key={entry.id}
              entry={entry}
              running={isAppRunning(entry)}
              slot={slot} iconSize={iconSize} lift={lift} indicator={indicator}
              indicatorBottom={indicatorBottom}
            />
          ))
        )}
      </Box>
    </Box>
  );
}
