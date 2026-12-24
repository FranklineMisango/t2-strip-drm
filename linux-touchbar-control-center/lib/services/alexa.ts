import { AMBIENT_STRIP } from '@/lib/utils/configLoader';
import { createLogger } from 'react-drm';

const log = createLogger('alexa');

export type AlexaTriggerResult = 'ok' | 'unconfigured' | 'error';

/**
 * Trigger an Alexa routine via Voice Monkey API v3 or a custom webhook
 * (e.g. Home Assistant). Configured in `config.ts` → `AMBIENT_STRIP.alexa`.
 */
export async function triggerAlexa(): Promise<AlexaTriggerResult> {
  const cfg = AMBIENT_STRIP.alexa;
  const webhook = cfg.webhookUrl?.trim();
  const token = cfg.voiceMonkeyToken?.trim();
  const device = cfg.voiceMonkeyDevice?.trim();

  try {
    if (webhook) {
      const res = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'touchbar', action: 'alexa' }),
      });
      if (!res.ok) throw new Error(`webhook HTTP ${res.status}`);
      log.info('triggered Alexa webhook');
      return 'ok';
    }

    if (token && device) {
      const res = await fetch('https://api-v3.voicemonkey.io/trigger', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ device }),
      });
      if (!res.ok) throw new Error(`Voice Monkey HTTP ${res.status}`);
      log.info('triggered Voice Monkey routine:', device);
      return 'ok';
    }

    log.warn('Alexa trigger tapped, but neither webhookUrl nor voiceMonkeyToken/Device is set in config.ts');
    return 'unconfigured';
  } catch (e) {
    log.error('Alexa trigger failed:', e instanceof Error ? e.message : String(e));
    return 'error';
  }
}
