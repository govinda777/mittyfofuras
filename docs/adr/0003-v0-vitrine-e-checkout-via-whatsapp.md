# ADR-0003: V0 — Site Vitrine com Checkout via Mensagem Formatada no WhatsApp

- **Status:** Aceita (V0 — Presente)
- **Data:** 2026-12-23
- **Decisores:** Equipe `mittyfofuras`
- **Protótipo Visual (Google Stitch):** [Abrir protótipo do mittyfofuras](https://stitch.google.com/projects/17969473655375857095)
- **ADRs Relacionadas:**
  - [ADR-0001 — Arquitetura Geral e Stack do Projeto (Futuro — V1/V2)](./0001-arquitetura-geral-do-projeto.md)
  - [ADR-0002 — Entrega, Controle de Download e Proteção contra Compartilhamento (Futuro — V1/V2)](./0002-entrega-e-controle-de-conteudo-digital.md)

---

## 1. Contexto

O **mittyfofuras** precisa colocar sua loja no ar de forma rápida, simples e com custo fixo mínimo, validando o catálogo e a jornada de compra antes de investir em automação pesada.

Hoje, a operação comercial já funciona de forma direta e humanizada:
- Os arquivos originais ficam organizados no **Google Drive**.
- A **Andreia (Mit)** atende os clientes pelo **WhatsApp**, tira dúvidas, confirma o pagamento (ex.: Pix) e compartilha manualmente o link do produto.

Construir logo no V0 um gateway de pagamento com webhooks, banco SQL (D1), armazenamento privado (R2), autenticação Web3 (thirdweb + QuickNode), pipeline `Drive -> R2` e watermarking adicionaria semanas de desenvolvimento e pontos de falha desnecessários para o momento atual.

---

## 2. Decisão (Escopo do V0)

Para o **V0 (presente)**, adotamos uma arquitetura **mínima e focada em conversão**:

1. **Hospedagem e Vitrine:** **Cloudflare Workers + Static Assets** servindo o site vitrine (rápido, global e gratuito no tier inicial).
2. **CMS e Seed Padrão:** **Sanity CMS** gerenciando catálogo de produtos, categorias, banners, FAQ, páginas legais (`/termos-de-uso`, `/politica-de-privacidade`) e **configuração do número de WhatsApp da loja**, com **arquivo seed padrão idempotente** (`pnpm sanity:seed`) versionado no Git.
3. **Jornada de Checkout via WhatsApp (com registro híbrido de lead/pedido no D1):**
   - O cliente navega pelo site, escolhe um produto (ou adiciona mais de um item em um carrinho simples salvo no navegador).
   - Ao clicar em **"Pedir pelo WhatsApp"**, o frontend chama `POST /api/whatsapp-orders` no Worker, que valida os preços oficiais no Sanity, grava o lead/pedido (`orders` + `order_items` com snapshot) na base privada **Cloudflare D1** (US\$ 0/mês), gera um código curto (`#MIT-XXXX`) e devolve a URL `https://wa.me/<numero>?text=<mensagem-codificada>` com saudação, código do pedido, lista de itens com **link individual de cada produto** e o total.
   - A **Andreia (Mit)** recebe o pedido já estruturado e numerado no WhatsApp, tira dúvidas, combina/confirma o pagamento e **envia manualmente o link do arquivo no Google Drive**.
4. **Automação de Deploy (CI/CD):** **GitHub Actions** apenas para `ci.yml`, `preview.yml`, `deploy.yml` e `sanity-seed.yml`.

### Exemplo da Mensagem Formatada (WhatsApp)

```text
Olá, Mit! Gostaria de fazer um pedido pelo site mittyfofuras:

• 1x Kit Páscoa Fofo (kit-pascoa-fofo) — R$ 29,90
  https://mittyfofuras.com.br/produto/kit-pascoa-fofo
• 1x Planner 2026 (planner-2026) — R$ 19,90
  https://mittyfofuras.com.br/produto/planner-2026

Total: R$ 49,80

Pode me confirmar os dados para pagamento?
```

### O que fica explicitamente ADIADO para V1 / V2

- Gateway de pagamento automatizado e webhooks assinados (`checkout-webhook-entitlement.md`).
- Tabelas avançadas de entrega/auditoria (`entitlements`, `download_logs`, `webhook_events`) no D1 (`modelo-dados-der.md`).
- Bucket privado **Cloudflare R2**, Worker Gatekeeper (`/api/download/:slug`) e controle automático de cota.
- Autenticação **thirdweb In-App Wallet / SIWE**, contrato **ERC-1155** e **QuickNode RPC**.
- Pipeline automatizada `Google Drive -> GitHub Actions (rclone) -> R2 -> Sanity`.
- *Social/Forensic Watermarking* e *HTTP Range* no KV.

---

## 3. Consequências

### Positivas
- **Time-to-market mínimo:** lançamento rápido focado em vitrine atraente, SEO e conversão.
- **Custo fixo zero (US\$ 0/mês):** usa apenas os planos gratuitos da Cloudflare, Sanity e GitHub Actions (exceto domínio anual).
- **Zero fricção para o cliente:** atendimento humano direto no WhatsApp, ideal para público geral que gosta de tirar dúvidas antes de pagar.
- **Base preparada para evoluir:** o mesmo storefront na Cloudflare e o mesmo schema de produtos no Sanity (`slug`, `priceCents`, `active`, `previewImages`) serão reaproveitados diretamente na V1.

### Negativas / Limitações Aceitas no V0
- **Atendimento e envio manuais:** cada venda depende da resposta da Andreia (Mit) no WhatsApp.
- **Sem bloqueio técnico de link do Google Drive:** o controle contra compartilhamento indevido fica limitado ao processo manual atual até a entrada da V1.
- **Sem histórico estruturado de pedidos no site:** pedidos ficam registrados na conversa do WhatsApp até a ativação do D1.

---

## 4. Gatilhos para Evoluir para V1 / V2

Ativar gradualmente as ADRs de evolução ([ADR-0001](./0001-arquitetura-geral-do-projeto.md) e [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md)) quando **um ou mais** sinais abaixo ocorrerem:
1. O volume de mensagens manuais no WhatsApp (confirmar Pix + enviar link) virar gargalo operacional para a Andreia.
2. Perda mensurável de vendas por demora no atendimento fora do horário comercial.
3. Compartilhamento não autorizado ou bloqueio de quota de download em links do Google Drive.
