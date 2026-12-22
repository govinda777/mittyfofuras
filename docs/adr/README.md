# Registros de Decisões Arquiteturais (ADRs) — mitfofuras

Este diretório documenta as decisões arquiteturais relevantes do projeto **mitfofuras** (mini e-commerce de produtos digitais), seguindo a convenção **MADR** (*Markdown Architectural Decision Records*).

## Índice de ADRs

| ID | Título | Status | Data | Resumo |
| --- | --- | --- | --- | --- |
| [ADR-0001](./0001-arquitetura-geral-do-projeto.md) | Arquitetura Geral e Stack do Projeto | Proposta | 2026-12-22 | Define a arquitetura edge-first na Cloudflare (Workers + Static Assets, R2, D1, KV, Durable Objects), Sanity CMS com seed determinístico, thirdweb (Auth/In-App Wallets/ERC-1155), QuickNode RPC e pipelines no GitHub Actions. |
| [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md) | Entrega, Controle de Download e Proteção contra Compartilhamento de Conteúdo Digital | Proposta | 2026-12-22 | Analisa o modelo de ameaças na literatura, o papel do Google Drive como origem criativa e 5 alternativas técnicas para entrega segura, propondo adoção faseada (R2 privado + Worker Gatekeeper -> Watermarking Social/Forense). |

## Ciclo de Vida dos Status

- **Proposta:** Em discussão; contém alternativas, trade-offs e pontos em aberto para alinhamento antes da implementação.
- **Aceita:** Decisão aprovada e vigente no projeto.
- **Substituída:** Decisão anterior que foi substituída por uma nova ADR (mantida para histórico).
- **Depreciada:** Decisão que deixou de se aplicar ao contexto do projeto.
