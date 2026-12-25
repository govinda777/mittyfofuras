# Principais Fluxos do Sistema — mittyfofuras

Este documento prioriza os **fluxos vigentes do V0** ([ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md)) e preserva, na segunda parte, os fluxos planejados para evolução futura (**V1 / V2**, [ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) e [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).

---

# 1. Fluxos do V0 (Foco Atual — Site Vitrine + WhatsApp)

## Fluxo V0.1 — Descoberta e Navegação na Vitrine (Sanity -> Cloudflare)

- **Objetivo:** exibir categorias, produtos, imagens de preview, FAQ e páginas legais com máxima velocidade na edge e custo zero.
- **Componentes:** Cloudflare Workers + Static Assets, Sanity CMS.

```mermaid
flowchart TD
    V["Cliente (Mobile / Desktop)"] --> CF["Cloudflare Workers + Static Assets"]
    CF -->|"Leitura GROQ (CDN Sanity)"| S["Sanity CMS (Catalogo, WhatsApp, Paginas Legais)"]
    S -->|"Produtos, Precos, Previews Publicos"| CF
    CF -->|"Renderiza Home / Categoria / Produto / FAQ"| V
    V -->|"Clica em Comprar ou Adicionar ao Carrinho"| F2["Segue para Fluxo V0.2 (Checkout via WhatsApp)"]
    V -->|"Clica em Tirar Duvida"| WA["Abre WhatsApp da Andreia (Mit) com mensagem contextual"]
```

---

## Fluxo V0.2 — Jornada de Checkout via Mensagem Formatada no WhatsApp (Andreia / Mit)

- **Objetivo:** fechar o pedido sem fricção técnica, enviando uma mensagem já pronta e estruturada para o WhatsApp da **Andreia (Mit)**, que tira dúvidas, confirma o pagamento e envia manualmente o link do Google Drive.
- **Sem gateway, sem login obrigatório, sem banco SQL no V0.**

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Vitrine mittyfofuras (Cloudflare)
    participant Cart as Carrinho Local (Browser)
    participant WA as WhatsApp (Andreia / Mit)
    participant GD as Google Drive (Manual)

    C->>App: Visualiza produto(s) e escolhe quantidade
    App->>Cart: Atualiza itens no navegador (opcional para 1 item)
    C->>App: Clica em Pedir pelo WhatsApp
    App->>App: Formata mensagem (itens, slugs, qtd, valor, link de cada produto, total)
    App-->>WA: Abre https://wa.me/NUMERO?text=MENSAGEM_CODIFICADA
    C->>WA: Envia mensagem pronta para a Andreia (Mit)
    WA-->>C: Tira duvidas e envia chave Pix / combinacao de pagamento
    C->>WA: Envia comprovante de pagamento
    WA->>GD: Copia link do arquivo correspondente ao produto
    WA-->>C: Compartilha o link de download manualmente
```

### Modelo da Mensagem Formatada (enviada pelo site)

```text
Olá, Mit! Gostaria de fazer um pedido pelo site mittyfofuras:

• 1x Kit Páscoa Fofo (kit-pascoa-fofo) — R$ 29,90
  https://mittyfofuras.com.br/produto/kit-pascoa-fofo
• 1x Planner 2026 (planner-2026) — R$ 19,90
  https://mittyfofuras.com.br/produto/planner-2026

Total: R$ 49,80

Pode me confirmar os dados para pagamento?
```

### Tratamento de Casos Simples do V0
- **1 único produto:** o botão **"Pedir pelo WhatsApp"** na própria página do produto já abre a conversa preenchida sem obrigar a passar pelo carrinho.
- **Múltiplos produtos:** o carrinho salvo no navegador (`localStorage`) soma os itens e gera uma única mensagem consolidada.
- **Apenas dúvida:** botão secundário **"Tirar dúvida no WhatsApp"** envia mensagem curta com o nome e link do produto.
- **Caracteres especiais e acentos:** texto sempre codificado via `encodeURIComponent(...)` para funcionar tanto no WhatsApp Web quanto no Android/iOS.

---

## Fluxo V0.3 — Gestão no Sanity, Seed Padrão e Deploy (GitHub Actions)

- **Objetivo:** manter catálogo e número de WhatsApp atualizados pela Andreia/equipe no Sanity Studio, com ambientes reprodutíveis via seed padrão (`pnpm sanity:seed`) e deploy automático na Cloudflare.

```mermaid
flowchart TD
    ADM["Equipe / Andreia (Mit)"] --> SAN["Sanity Studio (Produtos, Precos, Banners, Numero WhatsApp)"]
    DEV["Dev / GitHub Actions"] --> SEED["Seed idempotente (pnpm sanity:seed)"]
    SEED --> SAN
    DEV --> CI["ci.yml (Lint, Typecheck, Testes BDD V0)"]
    CI --> DEP["deploy.yml (Cloudflare Workers + Static Assets)"]
    DEP --> LIVE["Loja mittyfofuras atualizada no ar"]
```

---

# 2. Fluxos de Evolução Futura (V1 / V2 — Referência)

> **Nota:** Os fluxos abaixo ficam preservados para quando os gatilhos de evolução da [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md) forem atingidos (automação de pagamento, entrega via Cloudflare R2 privado e Web3).

## Fluxo Futuro 1 — Autenticação e Criação Automática de Wallet (thirdweb + SIWE)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Storefront (Cloudflare)
    participant TW as thirdweb (In-App Wallet / Auth)
    participant W as Worker API
    participant D1 as Cloudflare D1 (users)

    C->>App: Clica em Entrar (E-mail / Google / Passkey)
    App->>TW: Inicia autenticacao In-App Wallet
    TW-->>App: Cria ou recupera walletAddress do cliente
    App->>W: GET /api/auth/payload (walletAddress)
    W-->>App: Retorna payload SIWE (nonce + expiracao)
    App->>TW: Assina payload SIWE automaticamente
    TW-->>App: Assinatura criptografica
    App->>W: POST /api/auth/login (payload + assinatura)
    W->>TW: Verifica assinatura SIWE
    W->>D1: Upsert em users (wallet_address, email, name)
    W-->>C: Define cookie JWT HttpOnly (sessao ativa)
```

---

## Fluxo Futuro 2 — Checkout Automatizado, Webhook e Liberação de Entitlement

Detalhamento completo em [checkout-webhook-entitlement.md](./checkout-webhook-entitlement.md).

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Storefront
    participant W as Worker API
    participant S as Sanity CMS
    participant D1 as Cloudflare D1
    participant PSP as Gateway de Pagamento
    participant QN as QuickNode RPC (Fase 1)

    C->>App: Clica em Comprar produto
    App->>W: POST /api/checkout (cookie JWT + productSlug)
    W->>S: Consulta preco oficial e r2Key atual do produto
    W->>D1: Cria order (status = pending) + order_items
    W->>PSP: Cria sessao de pagamento (amount_cents, orderId)
    PSP-->>W: Checkout URL / Pix QR Code
    W-->>C: Redireciona para pagamento

    C->>PSP: Conclui pagamento
    PSP->>W: POST /api/webhooks/payment (assinado)
    W->>W: Valida assinatura criptografica + Double-Check na API do PSP
    W->>D1: Verifica idempotencia (webhook_events / provider_order_id)
    W->>D1: Atualiza order (paid) + cria entitlement (active) em batch atomico
    opt Licenca On-Chain (ERC-1155)
        W->>QN: Dispara mint ERC-1155 (tokenId) e salva tx_hash
    end
    W-->>PSP: 200 OK
    C->>App: Acessa Minha Biblioteca e ve produto liberado
```

---

## Fluxo Futuro 3 — Minha Biblioteca e Download Seguro (`GET /api/download/:slug`)

```mermaid
flowchart TD
    REQ["Requisicao GET /api/download/slug"] --> JWT{"Cookie JWT thirdweb valido?"}
    JWT -->|"Nao (ex.: link compartilhado)"| E401["401 Unauthorized + log denied"]
    JWT -->|"Sim"| ENT{"Existe entitlement ativo no D1 para wallet + slug?"}
    ENT -->|"Nao ou status = revoked"| E403["403 Forbidden + log denied"]
    ENT -->|"Sim"| QUOTA{"download_count < max_downloads?"}
    QUOTA -->|"Nao"| E429["429 Cota excedida + log denied"]
    QUOTA -->|"Sim"| RANGE{"Ja existe dl_window no KV para este download?"}
    RANGE -->|"Sim (retomada Range)"| STREAM["Busca objeto no Cloudflare R2 privado"]
    RANGE -->|"Nao (novo download)"| INC["Incrementa download_count no D1 + cria dl_window no KV (TTL 10m)"]
    INC --> STREAM
    STREAM --> WM["V2 (opcional): aplica Social e Forensic Watermark"]
    WM --> LOG["Registra download_logs no D1 (via ctx.waitUntil)"]
    LOG --> RES["200 / 206 Stream (Content-Disposition: attachment, Cache-Control: private, no-store)"]
```

---

## Fluxo Futuro 4 — Estorno / Chargeback e Revogação de Acesso

```mermaid
flowchart TD
    WH["Webhook do Gateway (refund / chargeback)"] --> SIG{"Assinatura do webhook valida?"}
    SIG -->|"Nao"| R400["400 / 401 Rejeita requisicao"]
    SIG -->|"Sim"| ORD["Atualiza orders (status = refunded ou chargeback, refunded_at)"]
    ORD --> REV["Atualiza entitlements (status = revoked, revoked_reason)"]
    REV --> KV["Invalida caches no KV (dl_window / rpc_balance)"]
    KV --> KEEP["Preserva download_logs (evidencia tecnica para disputa)"]
    KEEP --> DONE["Proximo download do cliente retorna 403 Forbidden"]
```

---

## Fluxo Futuro 5 — Backoffice Criativo e Pipeline `Google Drive -> R2 -> Sanity`

```mermaid
flowchart LR
    C["Criador salva arquivo final em Drive: mittyfofuras-produtos/slug/"] --> T["Dispara workflow_dispatch no GitHub Actions (slug opcional)"]
    T --> SA["Autentica Google Service Account (Somente Leitura)"]
    SA --> RC["rclone sincroniza incrementalmente para R2 Privado (ignora _*/**)"]
    RC --> R2["Cloudflare R2 (produtos/slug/arquivo)"]
    R2 --> SC["Script Node/TS calcula metadados e busca produto pelo slug no Sanity"]
    SC --> SAN["Atualiza r2Key, fileSizeBytes, checksumSha256 e syncedAt no Sanity"]
    SAN --> SUM["Publica Job Summary no GitHub Actions (sincronizados, pastas orfas, pendencias)"]
```
