import React, { useEffect, useState } from 'react';
import { Box, Button, Text } from 'react-drm';
import { SELECTED_THEME } from '@/lib/theme';

type Phase = 'morning' | 'afternoon' | 'sunset' | 'night';
type Mood = 'auto' | 'focus' | 'chill' | 'energy';

const MOOD_ORDER: Mood[] = ['auto', 'focus', 'chill', 'energy'];
const MOOD_META: Record<Mood, { label: string; accent: string }> = {
  auto:   { label: '',       accent: SELECTED_THEME.primary },
  focus:  { label: 'FOCUS',  accent: '#38bdf8' },
  chill:  { label: 'CHILL',  accent: '#a78bfa' },
  energy: { label: 'ENERGY', accent: '#fb923c' },
};

function currentPhase(hour: number): Phase {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

const PHASE_LABEL: Record<Phase, string> = {
  morning:   'AM',
  afternoon: 'DAY',
  sunset:    'DUSK',
  night:     'NIGHT',
};

/**
 * Animated celestial mood pill: smoothly animates a rising morning sun,
 * drifting afternoon clouds, glowing sunset horizon, or twinkling night sky
 * with crescent moon. Tapping cycles a mood tag (Auto / Focus / Chill / Energy).
 */
export function MoodSky() {
  const [tick, setTick] = useState(0);
  const [moodIdx, setMoodIdx] = useState(0);

  useEffect(() => {
    // Update every 60s so time-of-day phase stays current without hammering appletbdrm USB flushes.
    const id = setInterval(() => setTick(t => (t + 1) % 360), 60_000);
    return () => clearInterval(id);
  }, []);

  const hour = new Date().getHours();
  const phase = currentPhase(hour);
  const mood = MOOD_ORDER[moodIdx];
  const moodInfo = MOOD_META[mood];

  // Smooth periodic motion values for celestial elements
  const wave = Math.sin((tick * Math.PI) / 30);
  const drift = ((tick * 0.7) % 36) - 10;
  const starA = 0.35 + 0.65 * Math.abs(Math.sin((tick * Math.PI) / 18));
  const starB = 0.35 + 0.65 * Math.abs(Math.cos((tick * Math.PI) / 22));
  const starC = 0.25 + 0.75 * Math.abs(Math.sin(((tick + 9) * Math.PI) / 15));

  const skyTop =
    phase === 'morning' ? '#1e293b'
    : phase === 'afternoon' ? '#0c4a6e'
    : phase === 'sunset' ? '#4c1d95'
    : '#050816';
  const skyBot =
    phase === 'morning' ? '#78350f'
    : phase === 'afternoon' ? '#0284c7'
    : phase === 'sunset' ? '#be185d'
    : '#0f172a';

  const borderAccent = mood === 'auto' ? SELECTED_THEME.border : moodInfo.accent;

  return (
    <Button
      width={62}
      height={48}
      color={SELECTED_THEME.surface}
      activeColor={SELECTED_THEME.surfaceVariant}
      borderColor={borderAccent}
      borderWidth={mood === 'auto' ? 1 : 1.5}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
      }}
      onClick={() => setMoodIdx(i => (i + 1) % MOOD_ORDER.length)}
    >
      <svg width={44} height={34} viewBox="0 0 44 34">
        <defs>
          <linearGradient id="moodSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={44} height={34} rx={8} fill="url(#moodSkyGrad)" />

        {phase === 'morning' && (
          <>
            <circle cx={22} cy={22 + wave * 2.5} r={8} fill="#fbbf24" opacity={0.3} />
            <circle cx={22} cy={22 + wave * 2.5} r={5.5} fill="#fde047" />
            <rect x={0} y={26} width={44} height={8} rx={2} fill="#0f172a" opacity={0.55} />
          </>
        )}

        {phase === 'afternoon' && (
          <>
            <circle cx={12} cy={11} r={5} fill="#fde047" />
            <g transform={`translate(${drift * 0.4}, 0)`}>
              <ellipse cx={26} cy={21} rx={9} ry={4.2} fill="#e0f2fe" opacity={0.9} />
              <circle cx={23} cy={18} r={4.5} fill="#f0f9ff" opacity={0.92} />
            </g>
          </>
        )}

        {phase === 'sunset' && (
          <>
            <circle cx={22} cy={20 - wave * 2} r={9.5} fill="#fb923c" opacity={0.32} />
            <circle cx={22} cy={20 - wave * 2} r={6} fill="#fb7185" />
            <rect x={0} y={24} width={44} height={10} rx={2} fill="#1e1b4b" opacity={0.75} />
            <line x1={12} y1={27} x2={32} y2={27} stroke="#fdba74" strokeWidth={1.2} opacity={0.6} />
          </>
        )}

        {phase === 'night' && (
          <>
            <circle cx={9}  cy={8}  r={1.1} fill="#e2e8f0" opacity={starA} />
            <circle cx={18} cy={12} r={0.9} fill="#bae6fd" opacity={starB} />
            <circle cx={35} cy={9}  r={1.2} fill="#fef08a" opacity={starC} />
            <circle cx={30} cy={24} r={0.9} fill="#cbd5e1" opacity={starA} />
            <circle cx={11} cy={23} r={0.8} fill="#e2e8f0" opacity={starB} />
            {/* Crescent moon */}
            <circle cx={24} cy={16 + wave * 1.2} r={6.5} fill="#fde68a" />
            <circle cx={27} cy={14.5 + wave * 1.2} r={5.6} fill={skyTop} />
          </>
        )}
      </svg>
    </Button>
  );
}
