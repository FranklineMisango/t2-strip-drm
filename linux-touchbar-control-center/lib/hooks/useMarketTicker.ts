import { useEffect, useState } from 'react';
import WebSocket from 'ws';
import { AMBIENT_STRIP, type TickerItemConfig } from '@/lib/utils/configLoader';

export interface TickerQuote {
  label: string;
  symbol: string;
  tradingViewSymbol: string;
  kind: 'crypto' | 'stock';
  price: number | null;
  changePct: number | null;
  history: number[];
}

const STOCK_POLL_MS = 60_000;
const MAX_HISTORY = 16;

function pushHistory(prev: number[], val: number): number[] {
  if (!Number.isFinite(val)) return prev;
  const next = prev.length >= MAX_HISTORY ? [...prev.slice(1), val] : [...prev, val];
  return next;
}

async function fetchYahooQuote(symbol: string): Promise<{ price: number; changePct: number; history: number[] } | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=15m`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    const json = await res.json() as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number; previousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const r = json.chart?.result?.[0];
    const price = r?.meta?.regularMarketPrice;
    const prevClose = r?.meta?.chartPreviousClose ?? r?.meta?.previousClose;
    if (typeof price !== 'number') return null;
    const changePct = typeof prevClose === 'number' && prevClose > 0
      ? ((price - prevClose) / prevClose) * 100
      : 0;
    const closes = (r?.indicators?.quote?.[0]?.close ?? []).filter((v): v is number => typeof v === 'number');
    const history = closes.slice(-MAX_HISTORY);
    return { price, changePct, history: history.length >= 2 ? history : [prevClose ?? price, price] };
  } catch {
    return null;
  }
}

async function fetchFinnhubQuote(symbol: string, apiKey: string): Promise<{ price: number; changePct: number } | null> {
  try {
    const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const d = await res.json() as { c?: number; dp?: number };
    if (typeof d.c !== 'number' || d.c === 0) return null;
    return { price: d.c, changePct: typeof d.dp === 'number' ? d.dp : 0 };
  } catch {
    return null;
  }
}

function initialQuotes(items: TickerItemConfig[]): TickerQuote[] {
  return items.map(it => ({
    label: it.label,
    symbol: it.symbol,
    tradingViewSymbol: it.tradingViewSymbol,
    kind: it.kind,
    price: null,
    changePct: null,
    history: [],
  }));
}

/**
 * Streams live crypto quotes via Binance's free public WebSocket (no API key)
 * and polls US/global stocks via Finnhub (if configured) or Yahoo Finance.
 */
export function useMarketTicker(): TickerQuote[] {
  const items = AMBIENT_STRIP.tickers;
  const [quotes, setQuotes] = useState<TickerQuote[]>(() => initialQuotes(items));

  useEffect(() => {
    let alive = true;
    const cryptoItems = items.filter(i => i.kind === 'crypto');
    const stockItems = items.filter(i => i.kind === 'stock');

    // 1. Live Binance WebSocket for crypto (24h mini-ticker stream — price + 24h % change).
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let lastCryptoCommit = 0;
    const pendingCrypto = new Map<string, { price: number; changePct: number }>();

    const flushCrypto = () => {
      if (!alive || pendingCrypto.size === 0) return;
      const batch = new Map(pendingCrypto);
      pendingCrypto.clear();
      setQuotes(prev => prev.map(q => {
        const hit = batch.get(q.symbol.toLowerCase());
        if (!hit) return q;
        return {
          ...q,
          price: hit.price,
          changePct: hit.changePct,
          history: pushHistory(q.history, hit.price),
        };
      }));
    };

    const connectBinance = () => {
      if (!alive || cryptoItems.length === 0) return;
      const streams = cryptoItems.map(c => `${c.symbol.toLowerCase()}@ticker`).join('/');
      try {
        ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);
        ws.on('message', (raw: Buffer | string) => {
          try {
            const msg = JSON.parse(String(raw)) as {
              data?: { s?: string; c?: string; P?: string };
            };
            const sym = msg.data?.s?.toLowerCase();
            const price = msg.data?.c ? parseFloat(msg.data.c) : NaN;
            const pct = msg.data?.P ? parseFloat(msg.data.P) : NaN;
            if (!sym || !Number.isFinite(price)) return;
            pendingCrypto.set(sym, { price, changePct: Number.isFinite(pct) ? pct : 0 });
            const now = Date.now();
            // Throttle React commits to ~1/sec so the Touch Bar stays silky without churn.
            if (now - lastCryptoCommit >= 1000) {
              lastCryptoCommit = now;
              flushCrypto();
            }
          } catch { /* ignore malformed frame */ }
        });
        ws.on('close', () => {
          if (!alive) return;
          reconnectTimer = setTimeout(connectBinance, 10_000);
        });
        ws.on('error', () => {
          try { ws?.close(); } catch {}
        });
      } catch {
        reconnectTimer = setTimeout(connectBinance, 15_000);
      }
    };

    connectBinance();

    // 2. Stock polling (Finnhub if key provided, else Yahoo Finance).
    const pollStocks = async () => {
      if (!alive || stockItems.length === 0) return;
      const key = AMBIENT_STRIP.finnhubApiKey?.trim();
      const results = await Promise.all(
        stockItems.map(async s => {
          if (key) {
            const fh = await fetchFinnhubQuote(s.symbol, key);
            if (fh) return { symbol: s.symbol, ...fh, history: null as number[] | null };
          }
          const yh = await fetchYahooQuote(s.symbol);
          return yh ? { symbol: s.symbol, ...yh } : null;
        }),
      );
      if (!alive) return;
      const bySym = new Map(results.filter((r): r is NonNullable<typeof r> => r !== null).map(r => [r.symbol, r]));
      if (bySym.size === 0) return;
      setQuotes(prev => prev.map(q => {
        const hit = bySym.get(q.symbol);
        if (!hit) return q;
        return {
          ...q,
          price: hit.price,
          changePct: hit.changePct,
          history: hit.history ?? pushHistory(q.history, hit.price),
        };
      }));
    };

    void pollStocks();
    const stockTimer = setInterval(pollStocks, STOCK_POLL_MS);

    return () => {
      alive = false;
      clearInterval(stockTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try { ws?.close(); } catch {}
    };
  }, []);

  return quotes;
}
