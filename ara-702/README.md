<div align="center">
  <img src="public/logo.png" alt="ARA 702" width="420" />
  <h1>Web Performance Analyzer</h1>
  <p>Uma leitura clara da velocidade do seu site.<br/>Métricas reais, histórico por URL e próximos passos priorizados.</p>
  <img src="public/assets/scan-preview.gif" alt="Demonstração animada da análise de performance" width="740" />
  <br/><br/>
  <img src="public/assets/dashboard-preview.svg" alt="Prévia do painel ARA 702" width="900" />
  <br/><br/>
  <img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/Playwright-browser%20engine-2EAD33?style=flat-square&logo=playwright" alt="Playwright" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Interface-pt--BR-ff626a?style=flat-square" alt="Interface em português" />
</div>

## Um raio-x que aponta o próximo passo

O ARA 702 mede uma página em um Chromium real e transforma os dados em uma nota direta, uma leitura do peso por tipo de recurso e recomendações ordenadas por prioridade. O histórico fica salvo no próprio navegador, agrupado por domínio.

### O que você encontra

- **LCP e CLS observados** no navegador durante a navegação analisada.
- **TTFB** a partir da resposta inicial do documento.
- **Peso transferido e requisições** dos recursos de rede identificados.
- **Nota de 0 a 100** com faixas claras e uma tendência visual.
- **Recomendações priorizadas** com o sinal que levou a cada sugestão.
- **Histórico por domínio**, guardado localmente e sem conta.
- **Layout responsivo**, visualizações de arquivos mais pesados e captura da página analisada.

### Métricas com contexto

| Indicador | O que representa |
|:--|:--|
| **LCP** | Tempo até o maior conteúdo visível ser apresentado. |
| **CLS** | Deslocamentos inesperados do layout observados durante a carga. |
| **TTFB** | Tempo entre o início da navegação e o primeiro byte da resposta. |
| **Peso total** | Soma estimada dos bytes transferidos dos recursos observados. |
| **Requisições** | Recursos de rede registrados pelo navegador nessa navegação. |

> A nota do ARA 702 é uma referência própria, ponderada por LCP, CLS, TTFB e peso transferido. Não é uma pontuação do Lighthouse nem substitui uma auditoria em dispositivos e redes diferentes. Resultados variam conforme a página, localização, cache, rede e serviços de terceiros. Recursos com cache ou sem `Content-Length` podem ter o tamanho estimado pelo navegador.

## Feito para explorar e melhorar

A tela dá destaque à nota e ao progresso, mantendo os sinais que explicam o resultado logo abaixo. A primeira abertura mostra uma amostra identificada como dados ilustrativos; ela é substituída depois da primeira análise real. A análise mostra recomendações concretas, com prioridade e impacto, para que cada medição possa virar uma próxima ação.

## Tecnologias

- **Next.js 15** com App Router e TypeScript
- **Playwright + Chromium** para observar a página no navegador
- **CSS responsivo**, gráficos em SVG e histórico local com `localStorage`

## Estrutura

```text
app/
  api/analyze/route.ts   endpoint da análise headless
  globals.css            interface e layout responsivo
  layout.tsx             metadados e documento pt-BR
components/
  dashboard.tsx          painel, formulário, gráficos e histórico
lib/
  analysis.ts            nota, métricas e recomendações
  types.ts               tipos da análise
public/
  assets/                prévias do produto
  logo.png               logo fornecida para o projeto
```

## Privacidade e limites

O histórico permanece no armazenamento local do navegador. O endpoint bloqueia esquemas que não sejam HTTP(S), hosts locais conhecidos e redes privadas detectadas na validação; ainda assim, mantenha o serviço de análise em um ambiente controlado antes de expô-lo publicamente. Uma análise pode falhar em sites que exigem autenticação, bloqueiam automação, dependem de interações ou demoram para responder. O CLS é medido durante a carga inicial, sem simular rolagem ou interação.

---

<div align="center">
  <sub>ARA 702 · Performance clara. Próximos passos concretos.</sub>
</div>
