import React, { useState } from 'react';
import { Button } from 'react-drm';
import { triggerAlexa, type AlexaTriggerResult } from '@/lib/services/alexa';
import { AMBIENT_STRIP } from '@/lib/utils/configLoader';
import { SELECTED_THEME } from '@/lib/theme';

/**
 * Sleek glowing cyan Alexa ring button. 1-tap triggers the configured
 * Voice Monkey or Home Assistant webhook with a brief ring feedback pulse.
 */
export function AlexaButton() {
  const [status, setStatus] = useState<'idle' | 'sending' | AlexaTriggerResult>('idle');

  if (!AMBIENT_STRIP.alexa.enabled) return null;

  const ringColor =
    status === 'ok' ? SELECTED_THEME.success
    : status === 'error' ? SELECTED_THEME.error
    : status === 'unconfigured' ? SELECTED_THEME.warning
    : '#22d3ee';

  const onTap = () => {
    setStatus('sending');
    void triggerAlexa().then(res => {
      setStatus(res);
      setTimeout(() => setStatus('idle'), 1600);
    });
  };

  return (
    <Button
      width={48}
      height={48}
      color={SELECTED_THEME.surface}
      activeColor={SELECTED_THEME.surfaceVariant}
      borderColor={status === 'idle' ? SELECTED_THEME.border : ringColor}
      borderWidth={1}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
      }}
      onClick={onTap}
    >
      <svg width={28} height={28} viewBox="0 0 28 28">
        <defs>
          <linearGradient id="alexaRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle cx={14} cy={14} r={11} fill="none" stroke={status === 'idle' ? 'url(#alexaRing)' : ringColor} strokeWidth={2.6} opacity={status === 'sending' ? 0.5 : 0.95} />
        <circle cx={14} cy={14} r={6} fill={ringColor} opacity={status === 'sending' ? 0.45 : 0.18} />
        <circle cx={14} cy={14} r={2.4} fill={ringColor} />
      </svg>
    </Button>
  );
}
