import type { Analysis, Finding, Metric, ResourceWeight } from './types';

const formatBytes = (n: number) => n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(0)} KB`;
const rating = (value: number, good: number, poor: number): Metric['rating'] => value <= good ? 'good' : value <= poor ? 'needs-improvement' : 'poor';
const metric = (label: string, value: number, display: string, state: Metric['rating'], detail: string): Metric => ({ label, value, display, rating: state, detail });

export function buildAnalysis(input: {
  url: string; lcp: number; cls: number; ttfb: number; bytes: number; requests: number;
  resources: Array<{ type: string; bytes: number; count: number }>; screenshot?: string;
}): Analysis {
  const { url, lcp, cls, ttfb, bytes, requests } = input;
  const lcpRating = rating(lcp, 2500, 4000), clsRating = rating(cls, 0.1, 0.25), ttfbRating = rating(ttfb, 800, 1800), sizeRating = rating(bytes, 1_500_000, 3_000_000);
  const lcpScore = lcpRating === 'good' ? 100 : lcpRating === 'needs-improvement' ? 55 : 20;
  const clsScore = clsRating === 'good' ? 100 : clsRating === 'needs-improvement' ? 55 : 20;
  const ttfbScore = ttfbRating === 'good' ? 100 : ttfbRating === 'needs-improvement' ? 55 : 20;
  const sizeScore = sizeRating === 'good' ? 100 : sizeRating === 'needs-improvement' ? 55 : 20;
  const score = Math.round(lcpScore * .4 + clsScore * .2 + ttfbScore * .2 + sizeScore * .2);
  const findings: Finding[] = [];
  if (lcpRating !== 'good') findings.push({ priority: lcpRating === 'poor' ? 'alta' : 'média', title: 'Acelere o conteúdo principal', description: 'O maior elemento visível demorou para aparecer. Comprima a imagem principal, priorize seu carregamento e reduza recursos que bloqueiam a renderização.', impact: `LCP atual: ${(lcp / 1000).toFixed(2)} s` });
  if (clsRating !== 'good') findings.push({ priority: clsRating === 'poor' ? 'alta' : 'média', title: 'Evite mudanças inesperadas de layout', description: 'Reserve espaço para imagens, anúncios e embeds. Prefira animações por transform e opacity para evitar deslocamentos.', impact: `CLS atual: ${cls.toFixed(3)}` });
  if (ttfbRating !== 'good') findings.push({ priority: ttfbRating === 'poor' ? 'alta' : 'média', title: 'Reduza o tempo de resposta do servidor', description: 'Revise cache, consultas e processamento no servidor. Uma CDN pode aproximar o primeiro byte da pessoa visitante.', impact: `TTFB atual: ${(ttfb / 1000).toFixed(2)} s` });
  if (sizeRating !== 'good') findings.push({ priority: sizeRating === 'poor' ? 'alta' : 'média', title: 'Diminua o peso transferido', description: 'Converta imagens para AVIF ou WebP, use lazy loading fora da primeira tela e remova fontes, scripts e estilos não utilizados.', impact: `${formatBytes(bytes)} transferidos` });
  const heavy = [...input.resources].sort((a,b)=>b.bytes-a.bytes).slice(0,2);
  for (const r of heavy) if (r.bytes > 400_000) findings.push({ priority: r.type === 'Imagem' ? 'média' : 'baixa', title: `Revise os arquivos de ${r.type.toLowerCase()}`, description: `Este tipo representa ${formatBytes(r.bytes)} do total. Avalie compressão, carregamento sob demanda e remoção de arquivos redundantes.`, impact: `${Math.round(r.bytes / Math.max(bytes,1) * 100)}% do peso` });
  if (!findings.length) findings.push({ priority: 'baixa', title: 'Boa base de performance', description: 'Os principais indicadores estão dentro das metas usadas nesta análise. Continue monitorando em diferentes páginas e dispositivos.', impact: 'Nenhum gargalo crítico detectado' });
  const resources: ResourceWeight[] = input.resources.map(r => ({ ...r, percent: Math.round(r.bytes / Math.max(bytes,1) * 100) })).sort((a,b)=>b.bytes-a.bytes);
  return {
    id: crypto.randomUUID(), url, analyzedAt: new Date().toISOString(), score,
    grade: score >= 90 ? 'Excelente' : score >= 70 ? 'Boa' : score >= 50 ? 'Atenção' : 'Crítica',
    metrics: {
      lcp: metric('LCP', lcp, lcp < 1000 ? `${Math.round(lcp)} ms` : `${(lcp/1000).toFixed(2)} s`, lcpRating, 'Tempo até o maior conteúdo visível'),
      cls: metric('CLS', cls, cls.toFixed(3), clsRating, 'Estabilidade visual durante o carregamento'),
      ttfb: metric('TTFB', ttfb, ttfb < 1000 ? `${Math.round(ttfb)} ms` : `${(ttfb/1000).toFixed(2)} s`, ttfbRating, 'Tempo até o primeiro byte da resposta'),
      pageSize: metric('Peso total', bytes, formatBytes(bytes), sizeRating, 'Bytes transferidos pelos recursos observados'),
      requests: metric('Requisições', requests, String(requests), requests <= 50 ? 'good' : requests <= 100 ? 'needs-improvement' : 'poor', 'Recursos de rede carregados na página')
    }, resources, findings, screenshot: input.screenshot,
    summary: `${findings.filter(f=>f.priority==='alta').length ? 'Há oportunidades importantes de melhoria.' : 'A página está em uma faixa saudável nos indicadores principais.'} Nota calculada com LCP, CLS, TTFB e peso transferido; não substitui uma auditoria completa do Lighthouse.`
  };
}
