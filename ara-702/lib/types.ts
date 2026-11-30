export type Metric = { value: number; display: string; rating: 'good' | 'needs-improvement' | 'poor'; label: string; detail: string };
export type ResourceWeight = { type: string; count: number; bytes: number; percent: number };
export type Finding = { priority: 'alta' | 'média' | 'baixa'; title: string; description: string; impact: string };
export type Analysis = {
  id: string; url: string; analyzedAt: string; score: number; grade: string;
  metrics: { lcp: Metric; cls: Metric; ttfb: Metric; pageSize: Metric; requests: Metric };
  resources: ResourceWeight[]; findings: Finding[]; screenshot?: string; summary: string;
};
