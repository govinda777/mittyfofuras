# Modelo de Dados e Entidade-Relacionamento (DER) — mitfofuras

Este documento define **quais dados existem no projeto**, **como se relacionam** e **exatamente onde cada dado fica hospedado**, garantindo alinhamento com a [ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) e a [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md).

---

## 1. Mapa de Residência de Dados (Onde Cada Dado Fica Hospedado)

| Camada / Serviço | Papel | Dados Armazenados | Visibilidade / Segurança |
| --- | --- | --- | --- |
| **Sanity CMS** | Conteúdo editorial e catálogo público | `siteSettings`, `homePage`, `category`, `product`, `legalPage` + imagens de preview no Sanity CDN. | **Público** (leitura via CDN). **Nunca** guarda arquivos pagos nem dados pessoais de clientes. |
| **Cloudflare D1 (SQLite)** | Banco relacional transacional e auditoria | `users`, `orders`, `order_items`, `entitlements`, `download_logs`, `sync_runs`. | **Privado** (acessível apenas pelos Cloudflare Workers via binding). |
| **Cloudflare R2** | Object Storage de binários entregáveis | Arquivos finais (`produtos/<slug>/<arquivo>`) e, na Fase 2, cópias temporárias com marca d'água (`watermarked/<order_id>/<arquivo>`, lifecycle 24h). | **100% Privado** (sem acesso público; leitura exclusiva via Worker Gatekeeper). |
| **Cloudflare KV** | Cache efêmero e janelas temporárias (TTL) | Janela de `HTTP Range` (`dl_window:*`), cache curto de leitura RPC (`rpc_balance:*`), rate limiting (`rate_limit:*`). | **Privado** (efêmero, com expiração automática). |
| **Google Drive** | Backoffice / Origem criativa | Pasta raiz `mitfofuras-produtos/<slug>/` com arquivos mestres e `_rascunhos/` (ignorados). | **Privado** (pipeline acessa via Google Service Account com permissão **somente leitura**). |
| **thirdweb + Blockchain (QuickNode RPC)** | Identidade, Wallet e prova on-chain | thirdweb gerencia In-App Wallets e autenticação SIWE; contrato **ERC-1155** (lido via QuickNode RPC) registra `(walletAddress, tokenId) -> balance`. | Wallet vinculada ao cliente; saldo ERC-1155 é público on-chain (sem PII). |

### Fronteiras de Dados

```mermaid
flowchart TD
    subgraph Publico["Dados Publicos (Editorial e Vitrine)"]
        SANITY["Sanity CMS (Catalogo, Previews, Paginas Legais)"]
    end

    subgraph Transacional["Dados Transacionais (Cloudflare D1)"]
        D1["D1 SQLite (users, orders, order_items, entitlements, download_logs, sync_runs)"]
    end

    subgraph Efemero["Dados Efemeros (Cloudflare KV)"]
        KV["KV (dl_window TTL 10m, rpc_balance TTL 5m, rate_limit TTL 1m)"]
    end

    subgraph Binarios["Binarios Privados (Cloudflare R2)"]
        R2["R2 Privado (produtos/slug/arquivo e watermarked/order_id/)"]
    end

    subgraph Origem["Origem Criativa (Backoffice)"]
        GD["Google Drive (mitfofuras-produtos/slug/)"]
    end

    subgraph Web3["Identidade e On-Chain"]
        TW["thirdweb (In-App Wallets e SIWE)"]
        BC["Blockchain ERC-1155 (via QuickNode RPC)"]
    end

    GD -->|"GitHub Actions (rclone, somente leitura)"| R2
    GD -->|"Metadados tecnicos (r2Key, hash, tamanho)"| SANITY
    TW -->|"wallet_address autenticado"| D1
    D1 -->|"Referencia logica (sanity_product_id / slug)"| SANITY
    D1 -->|"Referencia logica (r2_key_snapshot)"| R2
    D1 -->|"Opcional: token_id / tx_hash"| BC
    D1 --- KV
```

---

## 2. Diagrama Entidade-Relacionamento (DER)

As entidades `USERS`, `ORDERS`, `ORDER_ITEMS`, `ENTITLEMENTS`, `DOWNLOAD_LOGS` e `SYNC_RUNS` vivem fisicamente no **Cloudflare D1 (SQLite)**. As entidades `SANITY_PRODUCT` e `R2_OBJECT` representam **referências lógicas externas** (sem chave estrangeira física de SQL, vinculadas por `sanity_product_id`, `product_slug` e `r2_key`).

```mermaid
erDiagram
    USERS {
        text id PK
        text wallet_address UK
        text email
        text name
        text created_at
        text updated_at
    }

    ORDERS {
        text id PK
        text user_id FK
        text provider
        text provider_order_id UK
        text status
        integer amount_cents
        text currency
        text paid_at
        text refunded_at
        text created_at
        text updated_at
    }

    ORDER_ITEMS {
        text id PK
        text order_id FK
        text sanity_product_id
        text product_slug
        text product_title_snapshot
        integer unit_amount_cents
        text created_at
    }

    ENTITLEMENTS {
        text id PK
        text user_id FK
        text order_id FK
        text sanity_product_id
        text product_slug
        text r2_key_snapshot
        text status
        integer download_count
        integer max_downloads
        text token_id
        text tx_hash
        text revoked_reason
        text created_at
        text updated_at
    }

    DOWNLOAD_LOGS {
        text id PK
        text entitlement_id FK
        text user_id FK
        text ip_address
        text country
        text user_agent
        text r2_key
        integer bytes_sent
        text status
        text deny_reason
        text created_at
    }

    SYNC_RUNS {
        text id PK
        text trigger_type
        text target_slug
        text status
        integer files_synced
        text summary_json
        text started_at
        text finished_at
    }

    SANITY_PRODUCT {
        text id PK
        text slug UK
        text title
        integer price_cents
        text r2_key
        integer file_size_bytes
        text checksum_sha256
        text token_id
        text synced_at
    }

    R2_OBJECT {
        text key PK
        integer size_bytes
        text etag
        text content_type
    }

    USERS ||--o{ ORDERS : "realiza"
    ORDERS ||--|{ ORDER_ITEMS : "contem"
    ORDERS ||--o{ ENTITLEMENTS : "gera"
    USERS ||--o{ ENTITLEMENTS : "possui"
    ENTITLEMENTS ||--o{ DOWNLOAD_LOGS : "registra"
    USERS ||--o{ DOWNLOAD_LOGS : "executa"
    SANITY_PRODUCT ||--o{ ORDER_ITEMS : "referencia logica"
    SANITY_PRODUCT ||--o{ ENTITLEMENTS : "referencia logica"
    SANITY_PRODUCT ||--o| R2_OBJECT : "aponta para"
```

---

## 3. Dicionário de Dados e Evolução por Fase

### 3.1. Recorte por Fase no Cloudflare D1

- **Fase 0 (MVP Enxuto):** `users`, `orders`, `entitlements` (evolução direta da tabela `purchases` citada na ADR-0002) e `download_logs`. Recomenda-se criar `order_items` já na Fase 0 (ou na entrada de carrinho multi-item) para evitar migração estrutural depois.
- **Fase 1 (Operação):** adiciona `sync_runs` (opcional para histórico de execuções da pipeline) e passa a popular `token_id` / `tx_hash` em `entitlements` se o mint ERC-1155 for habilitado.
- **Fase 2 (Anti-Vazamento / Escala):** mantém o mesmo schema D1; apenas o Worker/Queue passa a gerar cópias personalizadas no R2 usando `order_id` + `user_id`.

### 3.2. Tabelas do Cloudflare D1

#### `users` (Fase 0 — MVP)
Espelho mínimo da identidade criada via thirdweb In-App Wallet.

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK (UUID/ULID) | Identificador interno do usuário. |
| `wallet_address` | `TEXT` | `UNIQUE NOT NULL` | Endereço EVM em lowercase vinculado à sessão SIWE. |
| `email` | `TEXT` | `NULL` | E-mail do comprador (usado para recibo e suporte). |
| `name` | `TEXT` | `NULL` | Nome exibido na biblioteca/licença. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |

- **Índices:** `idx_users_wallet_address` (único), `idx_users_email`.

#### `orders` (Fase 0 — MVP)
Registro financeiro do pedido e controle de idempotência de webhooks.

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK | Identificador do pedido. |
| `user_id` | `TEXT` | FK -> `users.id` | Comprador. |
| `provider` | `TEXT` | `NOT NULL` | Gateway (`stripe`, `mercadopago`, `asaas`, `thirdweb`, etc.). |
| `provider_order_id` | `TEXT` | `UNIQUE NOT NULL` | ID externo no gateway (garante idempotência do webhook). |
| `status` | `TEXT` | `NOT NULL` | `pending`, `paid`, `refunded`, `chargeback`, `canceled`. |
| `amount_cents` | `INTEGER` | `NOT NULL` | Valor total em centavos. |
| `currency` | `TEXT` | `NOT NULL` | Moeda (`BRL`, `USD`, etc.). |
| `paid_at` | `TEXT` | `NULL` | Timestamp da confirmação do pagamento. |
| `refunded_at` | `TEXT` | `NULL` | Timestamp do estorno/chargeback. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |

- **Índices:** `idx_orders_user_id`, `idx_orders_provider_order_id` (único), `idx_orders_status`.

#### `order_items` (Fase 0 — MVP)
Snapshot dos produtos comprados no pedido (preserva histórico mesmo se título ou preço mudar no Sanity).

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK | Identificador do item. |
| `order_id` | `TEXT` | FK -> `orders.id` | Pedido pai. |
| `sanity_product_id` | `TEXT` | `NOT NULL` | `_id` do documento `product` no Sanity. |
| `product_slug` | `TEXT` | `NOT NULL` | Slug do produto no momento da compra. |
| `product_title_snapshot` | `TEXT` | `NOT NULL` | Título congelado no momento da compra. |
| `unit_amount_cents` | `INTEGER` | `NOT NULL` | Preço unitário pago em centavos. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |

- **Índices:** `idx_order_items_order_id`.

#### `entitlements` (Fase 0 — MVP)
Direito efetivo de acesso/download do cliente a um produto digital.

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK | Identificador da licença. |
| `user_id` | `TEXT` | FK -> `users.id` | Dono da licença. |
| `order_id` | `TEXT` | FK -> `orders.id` | Pedido que originou a licença. |
| `sanity_product_id` | `TEXT` | `NOT NULL` | Referência lógica ao produto no Sanity. |
| `product_slug` | `TEXT` | `NOT NULL` | Slug usado na rota `/api/download/:slug`. |
| `r2_key_snapshot` | `TEXT` | `NULL` | Chave R2 no momento da compra (fallback caso o produto seja arquivado). |
| `status` | `TEXT` | `NOT NULL` | `active` ou `revoked`. |
| `download_count` | `INTEGER` | `NOT NULL DEFAULT 0` | Quantidade de downloads contabilizados. |
| `max_downloads` | `INTEGER` | `NOT NULL DEFAULT 5` | Cota máxima permitida (ajustável pelo suporte). |
| `token_id` | `TEXT` | `NULL` | ID do token ERC-1155 (Fase 1, quando habilitado). |
| `tx_hash` | `TEXT` | `NULL` | Hash da transação de mint on-chain (Fase 1). |
| `revoked_reason` | `TEXT` | `NULL` | `refund`, `chargeback`, `abuse`, `manual`. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |

- **Índices:** `idx_entitlements_user_product` (`user_id`, `product_slug`), `idx_entitlements_order_id`, `idx_entitlements_status`.

#### `download_logs` (Fase 0 — MVP)
Auditoria de tentativas de download (autorizadas e negadas) para suporte, detecção de abuso e defesa de chargeback.

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK | Identificador do evento. |
| `entitlement_id` | `TEXT` | FK -> `entitlements.id` (`NULL` se negado sem licença) | Licença avaliada. |
| `user_id` | `TEXT` | FK -> `users.id` (`NULL` se não autenticado) | Usuário da sessão. |
| `ip_address` | `TEXT` | `NOT NULL` | IP da requisição (`CF-Connecting-IP`). |
| `country` | `TEXT` | `NULL` | País derivado do header Cloudflare (`CF-IPCountry`). |
| `user_agent` | `TEXT` | `NULL` | Navegador/dispositivo. |
| `r2_key` | `TEXT` | `NULL` | Objeto efetivamente entregue. |
| `bytes_sent` | `INTEGER` | `NULL` | Tamanho entregue em bytes. |
| `status` | `TEXT` | `NOT NULL` | `started`, `completed`, `denied`. |
| `deny_reason` | `TEXT` | `NULL` | `unauthenticated`, `no_entitlement`, `revoked`, `quota_exceeded`. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |

- **Índices:** `idx_download_logs_entitlement_id`, `idx_download_logs_created_at`.

#### `sync_runs` (Fase 1 — Operação)
Histórico opcional das execuções da pipeline `Google Drive -> R2 -> Sanity`.

| Coluna | Tipo | Restrição | Descrição |
| --- | --- | --- | --- |
| `id` | `TEXT` | PK | Identificador da execução. |
| `trigger_type` | `TEXT` | `NOT NULL` | `workflow_dispatch`, `cron`, `sanity_button`. |
| `target_slug` | `TEXT` | `NULL` | Slug específico sincronizado (ou `NULL` para sync completo). |
| `status` | `TEXT` | `NOT NULL` | `running`, `success`, `partial`, `failed`. |
| `files_synced` | `INTEGER` | `NOT NULL DEFAULT 0` | Total de arquivos transferidos/atualizados. |
| `summary_json` | `TEXT` | `NULL` | JSON com avisos (pastas órfãs, produtos sem arquivo). |
| `started_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC. |
| `finished_at` | `TEXT` | `NULL` | ISO-8601 UTC. |

---

### 3.3. Documentos no Sanity CMS (e Vínculo com o Arquivo Seed)

Todos os documentos abaixo possuem versão inicial no **arquivo seed padrão** (`sanity/seed/seed.ndjson` ou `scripts/seed-sanity.ts` com `_id` determinístico):

- **`siteSettings` (singleton):** nome da loja, logo, cores/identidade, redes sociais, e-mail de suporte e SEO padrão.
- **`homePage` (singleton):** hero, vitrine de destaques, seção "como funciona" e FAQ inicial.
- **`category`:** `title`, `slug`, `description`, `order`.
- **`product`:** `title`, `slug` (chave de ligação com a pasta no Google Drive), `category` (referência), `description`, `priceCents`, `previewImages[]` (públicas no Sanity CDN), `formats[]`, `active`, e grupo somente-leitura `deliveryAsset` (`r2Key`, `fileSizeBytes`, `checksumSha256`, `syncedAt`, `tokenId`).
- **`legalPage`:** `slug` (`politica-de-privacidade`, `termos-de-uso`), `title`, `body`, `updatedAt`.

---

## 4. Chaves do Cloudflare KV, Caminhos do R2 e LGPD

### Padrão de Chaves no Cloudflare KV (Fase 1)
- `dl_window:<entitlement_id>:<ip_hash>` — TTL `600s` (10 min): agrupa requisições `HTTP Range` de um mesmo download para não descontar a cota várias vezes.
- `rpc_balance:<wallet_address>:<token_id>` — TTL `60s` a `300s`: cache curto de leitura on-chain via QuickNode.
- `rate_limit:<ip_hash>:<route>` — TTL `60s`: proteção básica contra rajadas.

### Convenção de Caminhos no Cloudflare R2 (Privado)
- **Fase 0 / Fase 1:** `produtos/<slug>/<arquivo>`
- **Evolução versionada:** `produtos/<slug>/<hash-curto>/<arquivo>`
- **Fase 2 (Watermarking assíncrono):** `watermarked/<order_id>/<arquivo>` (com *R2 Lifecycle Rule* de exclusão automática em 24h).

### Conformidade com a LGPD
- **Minimização de dados:** o D1 guarda apenas o mínimo necessário para entregar o produto, prestar suporte e comprovar entrega (`wallet_address`, `email`, `name`, `ip_address`).
- **Isolamento de PII:** dados pessoais **nunca** vão para o Sanity CMS, para URLs de download nem para a blockchain.
- **Finalidade e retenção:** `download_logs` (incluindo `ip_address`) serve à prevenção a fraude, controle de cota e defesa de chargeback; recomenda-se política de anonimização/expurgo de IPs após o prazo legal/operacional (ex.: 180 dias) documentada em `/politica-de-privacidade`.
