# Principais Fluxos do Sistema — mitfofuras

Este documento descreve os **7 fluxos críticos** do `mitfofuras`, conectando os componentes definidos na [ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md), as regras de entrega segura da [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md) e as entidades do [Modelo de Dados (DER)](./modelo-dados-der.md).

---

## Fluxo 1 — Descoberta e Navegação na Loja (Catálogo Sanity)

- **Objetivo:** permitir que visitantes naveguem pela vitrine, consultem detalhes, vejam previews seguros e leiam páginas legais com alta performance na edge.
- **Regra crítica:** apenas imagens de preview (baixa resolução / marca d'água de vitrine) são servidas pelo Sanity CDN; `r2Key` e metadados privados nunca são expostos ao navegador.

```mermaid
flowchart TD
    V["Visitante (Browser / Mobile)"] --> CF["Cloudflare Workers + Static Assets"]
    CF -->|"Consulta GROQ (com cache)"| S["Sanity CMS"]
    S -->|"Categorias, Produtos, Previews Publicos, Paginas Legais"| CF
    CF -->|"Renderiza Home / Produto / Termos e Privacidade"| V
    V -->|"Clica em Comprar ou Minha Biblioteca"| AUTH{"Usuario autenticado?"}
    AUTH -->|"Nao"| F2["Segue para Fluxo 2 (Autenticacao thirdweb)"]
    AUTH -->|"Sim"| F3["Segue para Fluxo 3 (Checkout) ou Fluxo 4 (Biblioteca)"]
```

---

## Fluxo 2 — Autenticação e Criação Automática de Wallet (thirdweb + SIWE)

- **Objetivo:** autenticar o cliente com experiência Web2 (e-mail, Google ou passkey), provisionando automaticamente uma In-App Wallet sem exigir MetaMask nem *seed phrase*.
- **Regra crítica:** a sessão do backend é mantida por cookie JWT `HttpOnly`, `Secure`, `SameSite=Lax`, nunca em `localStorage`.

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

## Fluxo 3 — Checkout, Webhook de Pagamento e Liberação do Produto

- **Objetivo:** processar a compra e liberar o acesso ao produto digital de forma confiável e idempotente.
- **Regras críticas:**
  - O acesso **nunca** é liberado pelo retorno do navegador (redirect), e sim exclusivamente pelo **webhook assinado** do gateway de pagamento.
  - O webhook é **idempotente** via `orders.provider_order_id` (UNIQUE): reenvios do gateway não duplicam `entitlements`.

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
    W->>W: Valida assinatura criptografica do webhook
    W->>D1: Verifica se provider_order_id ja foi processado (idempotencia)
    W->>D1: Atualiza order (status = paid, paid_at)
    W->>D1: Cria entitlement (status = active, max_downloads = 5)
    opt Licenca On-Chain (Fase 1)
        W->>QN: Dispara mint ERC-1155 (tokenId) e salva tx_hash
    end
    W-->>PSP: 200 OK
    C->>App: Acessa Minha Biblioteca e ve produto liberado
```

---

## Fluxo 4 — Minha Biblioteca e Download Seguro (`GET /api/download/:slug`)

- **Objetivo:** entregar o arquivo privado do R2 apenas para o comprador autenticado, bloqueando links compartilhados e controlando cota de downloads.
- **Regras críticas:**
  - Link compartilhado no WhatsApp/Telegram falha imediatamente (`401` sem cookie da wallet compradora ou `403` se outra conta estiver logada).
  - Resposta sempre inclui `Content-Disposition: attachment` e `Cache-Control: private, no-store`.
  - Na Fase 1, `HTTP Range` (`206 Partial Content`) em celulares usa chave temporária no KV (TTL 10 min) para contabilizar 1 único download por sessão.

```mermaid
flowchart TD
    REQ["Requisicao GET /api/download/slug"] --> JWT{"Cookie JWT thirdweb valido?"}
    JWT -->|"Nao (ex.: link compartilhado)"| E401["401 Unauthorized + log denied"]
    JWT -->|"Sim"| ENT{"Existe entitlement ativo no D1 para wallet + slug?"}
    ENT -->|"Nao ou status = revoked"| E403["403 Forbidden + log denied"]
    ENT -->|"Sim"| QUOTA{"download_count < max_downloads?"}
    QUOTA -->|"Nao"| E429["429 Cota excedida (orientar contato suporte) + log denied"]
    QUOTA -->|"Sim"| RANGE{"Fase 1: ja existe dl_window no KV para este download?"}
    RANGE -->|"Sim (retomada Range)"| STREAM["Busca objeto no Cloudflare R2 privado"]
    RANGE -->|"Nao (novo download)"| INC["Incrementa download_count no D1 + cria dl_window no KV (TTL 10m)"]
    INC --> STREAM
    STREAM --> WM["Fase 2 (opcional): aplica Social e Forensic Watermark"]
    WM --> LOG["Registra download_logs no D1 (via ctx.waitUntil)"]
    LOG --> RES["200 / 206 Stream (Content-Disposition: attachment, Cache-Control: private, no-store)"]
```

---

## Fluxo 5 — Estorno / Chargeback e Revogação de Acesso

- **Objetivo:** bloquear imediatamente futuros downloads quando um pedido é estornado ou contestado, preservando evidências técnicas de entrega.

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

## Fluxo 6 — Backoffice Criativo e Pipeline `Google Drive -> R2 -> Sanity`

- **Objetivo:** permitir que a equipe continue criando e organizando arquivos no Google Drive, sincronizando de forma segura e determinística para o R2 privado e atualizando o Sanity.
- **Regras críticas:**
  - Nome da pasta no Drive = `slug` do produto no Sanity.
  - Pastas/arquivos com prefixo `_` (`_rascunhos`, `_arquivo-morto`) são ignorados.
  - Service Account do Google tem permissão exclusivamente **Leitor (`Viewer`)** na pasta raiz `mitfofuras-produtos/`.

```mermaid
flowchart LR
    C["Criador salva arquivo final em Drive: mitfofuras-produtos/slug/"] --> T["Dispara workflow_dispatch no GitHub Actions (slug opcional)"]
    T --> SA["Autentica Google Service Account (Somente Leitura)"]
    SA --> RC["rclone sincroniza incrementalmente para R2 Privado (ignora _*/**)"]
    RC --> R2["Cloudflare R2 (produtos/slug/arquivo)"]
    R2 --> SC["Script Node/TS calcula metadados e busca produto pelo slug no Sanity"]
    SC --> SAN["Atualiza r2Key, fileSizeBytes, checksumSha256 e syncedAt no Sanity"]
    SAN --> SUM["Publica Job Summary no GitHub Actions (sincronizados, pastas orfas, pendencias)"]
```

---

## Fluxo 7 — Bootstrap de Ambiente (Seed do Sanity + Migrações D1)

- **Objetivo:** subir qualquer ambiente (local, preview, staging ou produção inicial) do zero de forma reprodutível.

```mermaid
flowchart TD
    DEV["Engenheiro ou GitHub Actions (workflow_dispatch / deploy)"] --> D1M["1. Aplica migracoes SQL no Cloudflare D1 (wrangler d1 migrations apply)"]
    D1M --> SEED["2. Executa seed idempotente no Sanity (pnpm sanity:seed)"]
    SEED --> CHK["Usa _id deterministico + createOrReplace (sem duplicar documentos)"]
    CHK --> DATA["Popula siteSettings, homePage, categorias, produtos exemplo e paginas legais"]
    DATA --> DEP["3. Deploy Cloudflare Workers + Static Assets (wrangler deploy)"]
    DEP --> READY["Ambiente pronto para uso e testes"]
```
