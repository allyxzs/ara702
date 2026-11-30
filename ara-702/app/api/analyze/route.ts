import { NextRequest, NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { chromium } from 'playwright';
import { buildAnalysis } from '@/lib/analysis';

export const runtime = 'nodejs';
export const maxDuration = 60;
const privateIp = (value: string) => {
  const ip = value.toLowerCase().split('%')[0];
  if (isIP(ip) === 4) {
    const [a,b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19));
  }
  return ip === '::1' || ip === '::' || ip.startsWith('fc') || ip.startsWith('fd') || /^fe[89ab]/.test(ip) || ip.startsWith('::ffff:127.') || ip.startsWith('::ffff:10.') || ip.startsWith('::ffff:192.168.');
};
const blockedHost = (host: string) => {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  return h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h === '::1' || h === '0.0.0.0' || h === '::' || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
};

export async function POST(req: NextRequest) {
  let browser;
  try {
    const body = await req.json();
    const raw = String(body.url || '').trim();
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['http:', 'https:'].includes(url.protocol) || blockedHost(url.hostname)) return NextResponse.json({ error: 'Informe uma URL pública válida (HTTP ou HTTPS).' }, { status: 400 });
    const initialAddresses = isIP(url.hostname) ? [url.hostname] : (await lookup(url.hostname, { all: true })).map(item => item.address);
    if (initialAddresses.some(privateIp)) return NextResponse.json({ error: 'Endereços locais ou privados não podem ser analisados.' }, { status: 400 });
    if (url.username || url.password) return NextResponse.json({ error: 'URLs com credenciais não são aceitas.' }, { status: 400 });
    const timeout = Math.min(Math.max(Number(process.env.ANALYSIS_TIMEOUT_MS || 30000), 10000), 45000);
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'] });
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    let cls = 0, lcp = 0;
    const safeHostCache = new Map<string, Promise<boolean>>();
    await page.route('**/*', async route => {
      const requestUrl = new URL(route.request().url());
      if (!['http:', 'https:'].includes(requestUrl.protocol)) return route.continue();
      if (blockedHost(requestUrl.hostname)) return route.abort('blockedbyclient');
      let safe = safeHostCache.get(requestUrl.hostname);
      if (!safe) {
        safe = (async () => { try { const addresses = isIP(requestUrl.hostname) ? [requestUrl.hostname] : (await lookup(requestUrl.hostname, { all: true })).map(item => item.address); return addresses.length > 0 && addresses.every(address => !privateIp(address)); } catch { return false; } })();
        safeHostCache.set(requestUrl.hostname, safe);
      }
      if (!(await safe)) return route.abort('blockedbyclient');
      return route.continue();
    });
    await page.addInitScript(() => {
      (window as any).__araMetrics = { cls: 0, lcp: 0 };
      try {
        new PerformanceObserver(list => { for (const entry of list.getEntries() as any) if (!entry.hadRecentInput) (window as any).__araMetrics.cls += entry.value; }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(list => { const entries = list.getEntries() as any[]; if (entries.length) (window as any).__araMetrics.lcp = entries[entries.length - 1].startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      } catch {}
    });
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForLoadState('networkidle', { timeout: Math.min(timeout, 6500) }).catch(() => {});
    await page.waitForTimeout(1800);
    const observed = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const byType = new Map<string,{ bytes:number; count:number }>();
      for (const entry of entries) {
        let type = 'Outros';
        if (/\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/i.test(entry.name)) type = 'Imagem';
        else if (/\.(woff2?|ttf|otf)(\?|$)/i.test(entry.name)) type = 'Fonte';
        else if (/\.css(\?|$)/i.test(entry.name)) type = 'CSS';
        else if (/\.m?js(\?|$)/i.test(entry.name)) type = 'JavaScript';
        const current = byType.get(type) || { bytes:0, count:0 };
        current.bytes += entry.transferSize || entry.encodedBodySize || 0; current.count++; byType.set(type,current);
      }
      return { ttfb: nav?.responseStart || 0, resources: Array.from(byType, ([type,value])=>({type,...value})), requests: entries.length, metrics: (window as any).__araMetrics };
    });
    cls = observed.metrics?.cls || 0; lcp = observed.metrics?.lcp || 0;
    const documentBytes = await page.evaluate(() => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.transferSize || 0);
    if (documentBytes) observed.resources.push({ type: 'Documento', bytes: documentBytes, count: 1 });
    const bytes = observed.resources.reduce((n,r)=>n+r.bytes,0);
    const screenshot = await page.screenshot({ type: 'jpeg', quality: 62, fullPage: false }).then(buf=>`data:image/jpeg;base64,${buf.toString('base64')}`).catch(()=>undefined);
    const result = buildAnalysis({ url: url.href, lcp, cls, ttfb: observed.ttfb, bytes, requests: observed.requests, resources: observed.resources, screenshot });
    return NextResponse.json({ ...result, statusCode: response?.status() || null });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Não foi possível analisar esta URL.';
    return NextResponse.json({ error: message.includes('Timeout') ? 'A página demorou demais para responder. Tente novamente.' : 'Não foi possível acessar a página. Confira a URL e tente novamente.' }, { status: 422 });
  } finally { await browser?.close().catch(()=>{}); }
}
