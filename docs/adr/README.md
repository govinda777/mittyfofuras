# Registros de Decisões Arquiteturais (ADRs) — mittyfofuras

Este diretório documenta as decisões arquiteturais relevantes do projeto **mittyfofuras** (e-commerce de produtos digitais), seguindo a convenção **MADR** (*Markdown Architectural Decision Records*).

## Índice de ADRs

| ID | Título | Status | Horizonte | Data | Resumo |
| --- | --- | --- | --- | --- | --- |
| [ADR-0003](./0003-v0-vitrine-e-checkout-via-whatsapp.md) | V0 — Site Vitrine com Checkout via Mensagem Formatada no WhatsApp | **Aceita** | **Presente (V0)** | 2026-12-23 | Define o lançamento enxuto em **US\$ 0/mês**: vitrine na Cloudflare, Sanity CMS com seed padrão, carrinho simples no navegador, checkout via mensagem formatada no WhatsApp da Andreia (Mit) e entrega manual pelo Google Drive. |
| [ADR-0004](./0004-conformidade-consumerista-ux-juridico-e-reembolsos.md) | Conformidade Consumerista (CDC / Decreto 7.962/2013), UX Jurídico e Política de Reembolsos | Proposta | **V0 (Imediato) + V1 / V2** | 2026-12-27 | Define a arquitetura de conformidade legal e UX jurídico (identificação do MEI Mittyfofuras, rota `/politica-de-reembolso`, direito de arrependimento de 7 dias, garantia legal, SLA, estorno Pix/cartão, assinaturas e transparência de cota/watermarking). |
| [ADR-0001](./0001-arquitetura-geral-do-projeto.md) | Arquitetura Geral e Stack do Projeto | Proposta | Futuro (V1 / V2) | 2026-12-22 | Arquitetura automatizada edge-first na Cloudflare (Workers + Static Assets, R2, D1, KV, Durable Objects), Sanity CMS, thirdweb (Auth/In-App Wallets/ERC-1155), QuickNode RPC e GitHub Actions. |
| [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md) | Entrega, Controle de Download e Proteção contra Compartilhamento | Proposta | Futuro (V1 / V2) | 2026-12-22 | Analisa o modelo de ameaças na literatura, o papel do Google Drive como origem criativa sincronizada via `rclone` e 5 alternativas técnicas para entrega segura (R2 privado + Worker Gatekeeper -> Watermarking). |

## Ciclo de Vida dos Status

- **Aceita:** Decisão aprovada e vigente no projeto.
- **Proposta:** Em discussão ou planejada para evolução futura (V1 / V2); contém alternativas, trade-offs e pontos em aberto.
- **Substituída:** Decisão anterior substituída por uma nova ADR (mantida para histórico).
- **Depreciada:** Decisão que deixou de se aplicar ao contexto do projeto.
