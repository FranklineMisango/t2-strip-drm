import React, { memo, useEffect, useState } from 'react';
import { Box, Button, Text } from 'react-drm';
import { useMarketTicker, type TickerQuote } from '@/lib/hooks/useMarketTicker';
import { launch } from '@/lib/services/launch';
import { SELECTED_THEME } from '@/lib/theme';

const ITEM_W = 148;
const ITEM_GAP = 8;
const ROTATE_MS = 3500;

function fmtPrice(price: number | null): string {
  if (price === null) return '---';
  if (price >= 10000) return price.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (price >= 100) return price.toFixed(1);
  return price.toFixed(2);
}

function fmtPct(pct: number | null): string {
  if (pct === null) return '--%';
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

/** Crisp branded SVG logos for each company / crypto (fast at 3.5s rotate cadence). */
const TickerLogo = memo(function TickerLogo({ label }: { label: string }) {
  const sym = label.toUpperCase();

  if (sym === 'BTC') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#f7931a" />
        <path d="M11 6.5v13M14 6.5v13M9.5 8.5h5.2a2.2 2.2 0 0 1 0 4.4H9.5m0 0h5.8a2.3 2.3 0 0 1 0 4.6H9.5" fill="none" stroke="#ffffff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (sym === 'ETH') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#627eea" />
        <polygon points="13,4.5 18.5,13.2 13,16.4 7.5,13.2" fill="#ffffff" opacity={0.95} />
        <polygon points="13,17.6 18.5,14.4 13,21.5 7.5,14.4" fill="#c7d2fe" />
      </svg>
    );
  }
  if (sym === 'SOL') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <defs>
          <linearGradient id="solBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9945ff" />
            <stop offset="100%" stopColor="#14f195" />
          </linearGradient>
        </defs>
        <circle cx={13} cy={13} r={12.5} fill="#111827" stroke="url(#solBg)" strokeWidth={1.6} />
        <polygon points="7.5,9.5 17,9.5 18.8,7.5 9.3,7.5" fill="url(#solBg)" />
        <polygon points="9.3,14 18.8,14 17,12 7.5,12" fill="url(#solBg)" />
        <polygon points="7.5,18.5 17,18.5 18.8,16.5 9.3,16.5" fill="url(#solBg)" />
      </svg>
    );
  }
  if (sym === 'NVDA') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#76b900" />
        <path d="M5.5,13 C8.5,8.5 17.5,8.5 20.5,13 C17.5,17.5 8.5,17.5 5.5,13 Z" fill="none" stroke="#ffffff" strokeWidth={2} />
        <circle cx={13} cy={13} r={2.8} fill="#ffffff" />
      </svg>
    );
  }
  if (sym === 'AAPL') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#27272a" stroke="#52525b" strokeWidth={1} />
        <path d="M15.8,7.2 C15.2,7.9 14.2,8.4 13.3,8.3 C13.2,7.3 13.7,6.3 14.3,5.7 C14.9,5 15.9,4.6 16.7,4.5 C16.8,5.5 16.4,6.5 15.8,7.2 Z" fill="#f8fafc" />
        <path d="M17.9,14.2 C17.9,12.5 19.3,11.6 19.4,11.5 C18.6,10.3 17.3,10.1 16.8,10.1 C15.7,10 14.6,10.8 14,10.8 C13.4,10.8 12.5,10.1 11.5,10.1 C10.2,10.1 9,10.9 8.3,12.1 C6.9,14.5 7.9,18.1 9.3,20 C10,21 10.8,22 11.8,21.9 C12.8,21.9 13.2,21.3 14.4,21.3 C15.6,21.3 15.9,21.9 17,21.9 C18.1,21.9 18.8,20.9 19.4,20 C20.2,18.9 20.5,17.8 20.5,17.7 C20.5,17.7 17.9,16.7 17.9,14.2 Z" fill="#f8fafc" />
      </svg>
    );
  }
  if (sym === 'TSLA') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#e31937" />
        <path d="M6.5,9.2 C9.5,8 16.5,8 19.5,9.2 L18.7,10.7 C16.3,9.9 14.8,9.9 14.2,10.4 L13,20.5 L11.8,10.4 C11.2,9.9 9.7,9.9 7.3,10.7 Z" fill="#ffffff" />
      </svg>
    );
  }
  if (sym === 'SPY' || sym === 'QQQ') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#0ea5e9" />
        <polyline points="6,17 10.5,12.5 14,15 20,8.5" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="16.5,8.5 20,8.5 20,12" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (sym === 'MSFT') {
    return (
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={12.5} fill="#18181b" stroke="#3f3f46" strokeWidth={1} />
        <rect x={7}    y={7}    width={5.4} height={5.4} fill="#f25022" />
        <rect x={13.6} y={7}    width={5.4} height={5.4} fill="#7fba00" />
        <rect x={7}    y={13.6} width={5.4} height={5.4} fill="#00a4ef" />
        <rect x={13.6} y={13.6} width={5.4} height={5.4} fill="#ffb900" />
      </svg>
    );
  }

  return (
    <Box style={{
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: '#334155',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <Text style={{ color: '#f8fafc', fontSize: 11, fontWeight: '800' }}>{sym.slice(0, 2)}</Text>
    </Box>
  );
});

/** Icon-first minimalist stock pill: [Logo] + Price + % badge (no redundant name text). */
const TickerPill = memo(function TickerPill({ q }: { q: TickerQuote }) {
  const up = (q.changePct ?? 0) >= 0;
  const accent = q.changePct === null
    ? SELECTED_THEME.textSecondary
    : up ? SELECTED_THEME.success : SELECTED_THEME.error;

  return (
    <Button
      width={ITEM_W}
      height={46}
      color={SELECTED_THEME.surface}
      activeColor={SELECTED_THEME.surfaceVariant}
      borderColor={SELECTED_THEME.border}
      borderWidth={1}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 9,
        borderRadius: 12,
        gap: 6,
      }}
      onClick={() => {
        const url = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(q.tradingViewSymbol)}`;
        launch('xdg-open', [url]);
      }}
    >
      <TickerLogo label={q.label} />

      <Box style={{ flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center', gap: 1 }}>
        <Text style={{ color: SELECTED_THEME.textPrimary, fontSize: 13, fontWeight: '800' }}>
          {fmtPrice(q.price)}
        </Text>
        <Text style={{ color: accent, fontSize: 10.5, fontWeight: '700' }}>
          {fmtPct(q.changePct)}
        </Text>
      </Box>
    </Button>
  );
});

export function StockMarquee({ width }: { width: number }) {
  const quotes = useMarketTicker();
  const [startIdx, setStartIdx] = useState(0);

  const count = Math.max(1, Math.floor((width + ITEM_GAP) / (ITEM_W + ITEM_GAP)));

  useEffect(() => {
    if (quotes.length <= count) return;
    const id = setInterval(() => {
      setStartIdx(i => (i + 1) % quotes.length);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [quotes.length, count]);

  if (quotes.length === 0 || width < ITEM_W) return null;

  const shown: TickerQuote[] = [];
  const n = Math.min(count, quotes.length);
  for (let i = 0; i < n; i++) {
    shown.push(quotes[(startIdx + i) % quotes.length]);
  }

  return (
    <Box style={{
      width,
      height: 48,
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      gap: ITEM_GAP,
    }}>
      {shown.map(q => (
        <TickerPill key={q.label} q={q} />
      ))}
    </Box>
  );
}
