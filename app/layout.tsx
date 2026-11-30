import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'ARA 702 — Web Performance Analyzer', description: 'Entenda a performance do seu site com métricas reais, histórico e recomendações priorizadas.', icons: { icon: '/favicon.svg' } };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="pt-BR"><body>{children}</body></html>; }
