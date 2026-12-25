# Visão Geral de Infraestrutura — mittyfofuras

Este documento apresenta primeiro a **infraestrutura enxuta do V0 (foco atual — US\$ 0/mês)** ([ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md)) e, na sequência, a **evolução planejada para V1 / V2** ([ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) e [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).

---

# 1. Infraestrutura do V0 (Foco Atual — US\$ 0/mês)

## 1.1. Topologia do V0

Apenas **3 serviços de infra** sustentam todo o V0 (zero banco de dados SQL, zero bucket R2, zero webhooks e zero Web3 neste primeiro momento):

```mermaid
flowchart TD
    USER["Cliente (Mobile / Desktop)"] --> WAF["Cloudflare DNS + TLS 1.3"]
    WAF --> SITE["Cloudflare Workers + Static Assets (Vitrine mittyfofuras)"]
    SITE -->|"Leitura publica GROQ"| SANITY["Sanity CMS (Catalogo, WhatsApp, FAQ, Termos)"]
    USER -->|"Checkout: mensagem formatada (wa.me)"| WA["WhatsApp da Andreia (Mit)"]
    WA -.->|"Envio manual apos confirmacao"| GD["Google Drive (Arquivos Originais)"]

    subgraph CI["Automacao (GitHub Actions)"]
        GHA["ci.yml / preview.yml / deploy.yml / sanity-seed.yml"]
    end

    GHA --> SITE
    GHA --> SANITY
```

## 1.2. Ambientes do V0

| Recurso | Local | Preview (PRs) | Produção (`main`) |
| --- | --- | --- | --- |
| **Vitrine** | Dev server local | `wrangler versions upload` | Cloudflare Workers + Static Assets (`mittyfofuras.com.br`) |
| **Sanity CMS** | Dataset `development` (via seed) | Dataset `staging` (via seed) | Dataset `production` |
| **Checkout** | WhatsApp de teste (env var) | WhatsApp de teste (env var) | WhatsApp oficial da Andreia (Mit) |
| **Entrega de arquivos** | — | — | Google Drive (envio manual pela Andreia) |

## 1.3. Variáveis e Segredos do V0

**Públicas (build / storefront):**
- `PUBLIC_APP_URL` — URL canônica (ex.: `https://mittyfofuras.com.br`).
- `PUBLIC_SANITY_PROJECT_ID` e `PUBLIC_SANITY_DATASET` — projeto e dataset do Sanity.
- `PUBLIC_WHATSAPP_NUMBER` — fallback caso o número não esteja preenchido em `siteSettings.whatsappNumber` no Sanity (formato DDI+DDD+número, apenas dígitos).

**Segredos no GitHub Actions:**
- `CLOUDFLARE_API_TOKEN` (escopo mínimo: Workers) e `CLOUDFLARE_ACCOUNT_ID`.
- `SANITY_WRITE_TOKEN` (usado apenas no workflow manual `sanity-seed.yml`).

## 1.4. Workflows GitHub Actions do V0

| Workflow | Gatilho | Etapas |
| --- | --- | --- |
| `ci.yml` | Pull Request / Push | Lint, typecheck, testes BDD do V0 e build dry-run. |
| `preview.yml` | Pull Request | Deploy de preview na Cloudflare + URL no PR. |
| `deploy.yml` | Merge na `main` | Build + `wrangler deploy` na Cloudflare. |
| `sanity-seed.yml` | Manual (`workflow_dispatch`) | Executa `pnpm sanity:seed` de forma idempotente no dataset escolhido. |

## 1.5. Custo Fixo do V0

| Serviço | Custo Mensal (V0) | Limites Gratuitos |
| --- | --- | --- |
| **Cloudflare Workers + Static Assets** | **US\$ 0** | 100k req/dia, assets estáticos ilimitados, TLS/DNS grátis. |
| **Sanity CMS** | **US\$ 0** | 10k documentos, 1M reqs CDN/mês, 100 GB banda/storage. |
| **GitHub Actions** | **US\$ 0** | 2.000 min/mês grátis em repo privado (ilimitado em público). |
| **Google Drive** | **US\$ 0** | Já existente na operação atual. |
| **Total Fixo V0** | **US\$ 0/mês** | Exclui apenas domínio (~R\$ 40/ano `.com.br` ou ~US\$ 10/ano `.com`). |

---

# 2. Evolução de Infraestrutura (V1 / V2 — Futuro)

> **Nota:** Ativar gradualmente quando os gatilhos de evolução da [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md) forem atingidos.

## 2.1. Topologia Alvo (V1 / V2)

```mermaid
flowchart TD
    USER["Cliente / Browser / Mobile"] --> WAF["Cloudflare DNS + TLS 1.3 + WAF / Rate Limit"]

    subgraph CF["Plataforma Cloudflare (Edge)"]
        WAF --> APP["Cloudflare Workers + Static Assets (Storefront, API, Gatekeeper, Cron)"]
        APP --> D1["Cloudflare D1 (SQLite Transacional e Auditoria)"]
        APP --> R2["Cloudflare R2 (Bucket Privado - Zero Egress)"]
        APP --> KV["Cloudflare KV (Janela Range, Cache RPC, Rate Limit)"]
        APP -.->|"V2 (Opcional)"| EV["Durable Objects e Queues (Watermarking / Cotas)"]
    end

    subgraph EXT["Servicos Externos Gerenciados"]
        APP --> SANITY["Sanity CMS (Catalogo, Conteudo e Previews Publicos)"]
        USER --> TW["thirdweb (In-App Wallets e SIWE)"]
        APP --> TW
        APP -->|"V1/V2"| QN["QuickNode RPC (Contrato ERC-1155)"]
        APP --> PSP["Gateway de Pagamento (Pix / Cartao)"]
        PSP -->|"Webhook Assinado"| WAF
    end

    subgraph OPS["Backoffice e Automacao"]
        GD["Google Drive (Origem Criativa - Somente Leitura)"] --> GHA["GitHub Actions (CI, Preview, Deploy, Seed, Sync)"]
        GHA --> R2
        GHA --> APP
        GHA --> D1
        GHA --> SANITY
    end
```

## 2.2. Bindings Cloudflare Futuros (`wrangler.toml`)

| Binding / Recurso | Tipo Cloudflare | Horizonte | Finalidade |
| --- | --- | --- | --- |
| `DB` | Cloudflare D1 | V1 | Tabelas `users`, `orders`, `order_items`, `entitlements`, `download_logs`, `webhook_events`, `sync_runs`. |
| `BUCKET` | Cloudflare R2 | V1 | Armazenamento privado dos produtos digitais (`produtos/<slug>/<arquivo>`). |
| `KV` | Workers KV | V1 | Janela `dl_window` (10 min para `HTTP Range`), cache curto `rpc_balance` e `rate_limit`. |
| `Cron Trigger` | `*/15 * * * *` | V1 | Reconciliação periódica de pedidos `pending` consultando o PSP. |
| `WATERMARK_QUEUE` | Cloudflare Queues | V2 | Watermarking assíncrono para PDFs/ZIPs pesados. |
| `QUOTA_DO` | Durable Objects | V2 | Contador atômico sob alta concorrência. |

## 2.3. Segredos Adicionais na Evolução (V1 / V2)

- **Cloudflare Worker (`wrangler secret put`):** `THIRDWEB_SECRET_KEY`, `AUTH_JWT_SECRET`, `PSP_API_KEY`, `PSP_WEBHOOK_SECRET`, `ADMIN_API_TOKEN`, `QUICKNODE_RPC_URL` (V1/V2), `WATERMARK_HMAC_SECRET` (V2).
- **GitHub Actions (`sync-drive-to-r2.yml`):** `GDRIVE_SA_JSON` (Service Account *read-only* na pasta `mittyfofuras-produtos/`), `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`.

## 2.4. Estimativa de Custos por Estágio

| Serviço | V0 — Presente | V1 — Tração (~1k–2k MAUs) | V2 — Escala (~5k+ MAUs) | Notas |
| --- | --- | --- | --- | --- |
| **Cloudflare (Workers + R2 + D1 + KV)** | **US\$ 0** | **US\$ 5/mês** | **US\$ 5–15/mês** | R2 tem 10 GB grátis + zero taxa de egress. |
| **Sanity CMS** | **US\$ 0** | **US\$ 0** | **US\$ 0–30/mês** | Growth (US\$ 15/seat) só se precisar de dataset privado/seats extras. |
| **thirdweb (In-App Wallets + Auth)** | — | **US\$ 0–15/mês** | **US\$ 60–99+/mês** | Até 1.000 MAUs/mês grátis. |
| **QuickNode (RPC)** | — | **US\$ 0–49/mês** | **US\$ 49/mês** | Maior custo fixo; adiar enquanto não houver tráfego on-chain relevante. |
| **GitHub Actions** | **US\$ 0** | **US\$ 0** | **US\$ 0** | 2.000 min/mês grátis em repo privado. |
| **Total Fixo Estimado** | **US\$ 0/mês** | **US\$ 5 – US\$ 69/mês** | **US\$ 115 – US\$ 195/mês** | Sem impostos/IOF; exclui domínio e taxas variáveis do PSP. |
