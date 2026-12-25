# Modelo de Dados e Entidade-Relacionamento (DER) — mittyfofuras

Este documento apresenta primeiro o **Modelo de Dados e DER do V0 (foco atual — sem banco SQL)** conforme a [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md), e na segunda parte preserva o **DER relacional de evolução futura (V1 / V2)** com Cloudflare D1, R2, KV e Web3 ([ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) e [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).

---

# 1. Modelo de Dados e DER do V0 (Foco Atual — Sem Banco SQL)

No **V0**, o projeto **não utiliza banco de dados SQL (Cloudflare D1)**, nem R2, KV ou tabelas de pedidos/usuários. Os dados vivem em apenas **3 camadas simples**:

## 1.1. Mapa de Residência de Dados do V0

| Camada / Local | Persistência | Dados Armazenados | Visibilidade / Segurança |
| --- | --- | --- | --- |
| **Sanity CMS** | Persistente (CMS Headless) | `siteSettings`, `homePage`, `category`, `product`, `legalPage` e imagens de preview (`sanityImageAsset`). | **Público (CDN / API GROQ no plano Free).** **Nunca** armazenar link do Google Drive nem dados pessoais (PII) aqui. |
| **Navegador do Cliente (`localStorage`)** | Efêmero (local por dispositivo) | `mittyfofuras_cart_v0` (itens adicionados ao carrinho e quantidades). | **Privado ao navegador do visitante** (sem envio a backend próprio). |
| **Google Drive da Andreia (Mit)** | Persistente (Backoffice manual) | Pastas `mittyfofuras-produtos/<slug>/` com os arquivos digitais entregáveis e `_rascunhos/` isolados. | **Privado** (compartilhado manualmente pela Andreia após pagamento no WhatsApp). |

> **Regra crítica de segurança no V0 (Sanity Free):** no plano gratuito do Sanity, o dataset é **público**. Portanto, a entidade `PRODUCT` **nunca** deve ter um campo com o link compartilhável do Google Drive. A ligação entre o produto na vitrine e o arquivo no Drive é **lógica pelo `slug`** (ex.: produto `kit-pascoa-fofo` <-> pasta `mittyfofuras-produtos/kit-pascoa-fofo/`).

---

## 1.2. Diagrama Entidade-Relacionamento do V0 (DER)

No diagrama abaixo:
- `SITE_SETTINGS`, `HOME_PAGE`, `CATEGORY`, `PRODUCT`, `SANITY_IMAGE_ASSET` e `LEGAL_PAGE` são documentos/assets no **Sanity CMS**.
- `CART_ITEM` é um registro efêmero no **`localStorage`** do navegador.
- `GDRIVE_PRODUCT_FOLDER` é uma referência lógica externa no **Google Drive** vinculada pelo `slug`.

```mermaid
erDiagram
    SITE_SETTINGS {
        text id PK
        text store_name
        text whatsapp_number
        text whatsapp_default_message
        text logo_asset_id FK
        text instagram_url
        text support_email
        text seo_title
        text seo_description
    }

    HOME_PAGE {
        text id PK
        text hero_title
        text hero_subtitle
        text hero_cta_label
        text hero_image_asset_id FK
        text how_it_works_json
        text faq_items_json
    }

    CATEGORY {
        text id PK
        text title
        text slug UK
        text description
        integer sort_order
        boolean active
    }

    PRODUCT {
        text id PK
        text category_id FK
        text title
        text slug UK
        text short_description
        text description
        integer price_cents
        text formats_json
        boolean featured
        boolean active
        text updated_at
    }

    SANITY_IMAGE_ASSET {
        text id PK
        text url
        text mime_type
        integer width
        integer height
        text alt_text
    }

    LEGAL_PAGE {
        text id PK
        text slug UK
        text title
        text body
        text updated_at
    }

    CART_ITEM {
        text product_id
        text product_slug
        text title_snapshot
        integer price_cents_snapshot
        integer quantity
        text preview_url
    }

    GDRIVE_PRODUCT_FOLDER {
        text folder_name UK
        text deliverable_files
        text drafts_folder
    }

    CATEGORY ||--o{ PRODUCT : "agrupa"
    PRODUCT ||--|{ SANITY_IMAGE_ASSET : "exibe previews"
    SITE_SETTINGS }o--o| SANITY_IMAGE_ASSET : "usa logo"
    HOME_PAGE }o--o| SANITY_IMAGE_ASSET : "usa imagem hero"
    PRODUCT ||--o| GDRIVE_PRODUCT_FOLDER : "vinculo logico por slug"
    PRODUCT ||--o{ CART_ITEM : "referenciado no navegador"
```

---

## 1.3. Dicionário de Dados do V0 e Mapeamento do Arquivo Seed

### Entidades no Sanity CMS (com `_id` determinísticos no seed `pnpm sanity:seed`)

| Entidade | `_id` no Seed | Campos Obrigatórios e Regras de Validação |
| --- | --- | --- |
| **`siteSettings`** (singleton) | `siteSettings` | `store_name`, `whatsapp_number` (somente dígitos com DDI+DDD, ex.: `5511999999999`), `seo_title`, `seo_description`. |
| **`homePage`** (singleton) | `homePage` | `hero_title`, `hero_subtitle`, `hero_cta_label`, `how_it_works_steps[]`, `faq_items[]` (`question`, `answer`). |
| **`category`** | `category-<slug>` | `title`, `slug` (único, kebab-case), `sort_order` (inteiro), `active` (booleano). |
| **`product`** | `product-<slug>` | `title`, `slug` (único, kebab-case — **mesmo nome da pasta no Google Drive**), `category` (referência), `price_cents` (inteiro > 0, evita erro de ponto flutuante), `description`, `formats[]` (ex.: `["PDF", "PNG"]`), `preview_images[]` (mínimo 1 preview público), `featured`, `active`. **Proibido armazenar URL do Google Drive.** |
| **`legalPage`** | `legal-termos-de-uso`, `legal-politica-de-privacidade` | `slug` (`termos-de-uso` ou `politica-de-privacidade`), `title`, `body` (Portable Text), `updated_at`. |

### Estado Efêmero no Navegador (`localStorage["mittyfofuras_cart_v0"]`)

```json
{
  "updatedAt": "2026-12-23T16:50:00Z",
  "items": [
    {
      "productId": "product-kit-pascoa-fofo",
      "productSlug": "kit-pascoa-fofo",
      "titleSnapshot": "Kit Páscoa Fofo",
      "priceCentsSnapshot": 2990,
      "quantity": 1,
      "previewUrl": "https://cdn.sanity.io/images/..."
    }
  ]
}
```

- **Revalidação de preço e disponibilidade:** ao abrir o carrinho ou clicar em **"Finalizar pedido pelo WhatsApp"**, o frontend cruza os `productSlug` do `localStorage` com o catálogo atual do Sanity para garantir que o valor enviado na mensagem `wa.me` reflita o preço vigente e remova itens desativados (`active = false`).

---

## 1.4. O que NÃO Existe no V0 e LGPD no V0

- **Sem banco SQL, sem contas e sem histórico no site:** no V0 não existem tabelas `users`, `orders`, `entitlements`, `download_logs` nem `webhook_events`. O controle operacional de pedidos ocorre diretamente no **WhatsApp Business** da Andreia (Mit).
- **LGPD simplificada no V0:** o site **não coleta nem armazena dados pessoais (PII)** em servidor próprio (não há cadastro, login ou cookies de rastreamento obrigatórios; o carrinho fica apenas no `localStorage` do próprio dispositivo do cliente). Os dados trocados no atendimento (nome, Pix, e-mail para envio no Drive) tramitam diretamente no WhatsApp da Andreia, conforme transparência descrita em `/politica-de-privacidade`.

---

# 2. Evolução do Modelo de Dados (Futuro — V1 / V2 com Cloudflare D1, R2 e KV)

> **Nota:** Esta seção entra em vigor apenas quando os gatilhos de evolução da [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md) forem atingidos (checkout automatizado, entrega via Cloudflare R2 privado e Web3).

## 2.1. Mapa de Residência de Dados (V1 / V2)

| Camada / Serviço | Papel | Dados Armazenados | Visibilidade / Segurança |
| --- | --- | --- | --- |
| **Sanity CMS** | Conteúdo editorial e catálogo público | `siteSettings`, `homePage`, `category`, `product` (+ `deliveryAsset` somente-leitura), `legalPage`. | **Público** (leitura via CDN). Nunca guarda arquivos pagos nem PII. |
| **Cloudflare D1 (SQLite)** | Banco relacional transacional e auditoria | `users`, `orders`, `order_items`, `entitlements`, `download_logs`, `webhook_events`, `sync_runs`. | **Privado** (binding exclusivo do Worker). |
| **Cloudflare R2** | Object Storage de binários entregáveis | `produtos/<slug>/<arquivo>` e, na V2, `watermarked/<order_id>/<arquivo>` (lifecycle 24h). | **100% Privado** (leitura exclusiva via Worker Gatekeeper). |
| **Cloudflare KV** | Cache efêmero e janelas temporárias (TTL) | `dl_window:*`, `rpc_balance:*`, `rate_limit:*`. | **Privado** (efêmero). |
| **Google Drive** | Backoffice / Origem criativa | `mittyfofuras-produtos/<slug>/` + `_rascunhos/` (ignorados). | **Privado** (pipeline acessa com Service Account *read-only*). |
| **thirdweb + Blockchain (QuickNode RPC)** | Identidade, Wallet e prova on-chain | In-App Wallets / SIWE + contrato **ERC-1155** (`(walletAddress, tokenId) -> balance`). | Wallet do cliente; saldo ERC-1155 público on-chain (sem PII). |

### Fronteiras de Dados (V1 / V2)

```mermaid
flowchart TD
    subgraph Publico["Dados Publicos (Editorial e Vitrine)"]
        SANITY["Sanity CMS (Catalogo, Previews, Paginas Legais)"]
    end

    subgraph Transacional["Dados Transacionais (Cloudflare D1)"]
        D1["D1 SQLite (users, orders, order_items, entitlements, download_logs, webhook_events, sync_runs)"]
    end

    subgraph Efemero["Dados Efemeros (Cloudflare KV)"]
        KV["KV (dl_window TTL 10m, rpc_balance TTL 5m, rate_limit TTL 1m)"]
    end

    subgraph Binarios["Binarios Privados (Cloudflare R2)"]
        R2["R2 Privado (produtos/slug/arquivo e watermarked/order_id/)"]
    end

    subgraph Origem["Origem Criativa (Backoffice)"]
        GD["Google Drive (mittyfofuras-produtos/slug/)"]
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

## 2.2. Diagrama Entidade-Relacionamento Completo (V1 / V2 — Cloudflare D1)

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

    WEBHOOK_EVENTS {
        text id PK
        text provider
        text event_id UK
        text event_type
        text provider_order_id
        text status
        text error_message
        text received_at
        text processed_at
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
    ORDERS ||--o{ WEBHOOK_EVENTS : "audita por provider_order_id"
    SANITY_PRODUCT ||--o{ ORDER_ITEMS : "referencia logica"
    SANITY_PRODUCT ||--o{ ENTITLEMENTS : "referencia logica"
    SANITY_PRODUCT ||--o| R2_OBJECT : "aponta para"
```

---

## 2.3. Resumo das Tabelas D1, Chaves KV e Caminhos R2 (V1 / V2)

- **Tabelas D1:**
  - `users`: espelho da identidade thirdweb (`wallet_address UNIQUE`, `email`, `name`).
  - `orders`: registro financeiro e idempotência por `provider_order_id UNIQUE` (`status`: `pending`, `paid`, `expired`, `canceled`, `refunded`, `chargeback`).
  - `order_items`: snapshot de título e preço pago no momento da compra.
  - `entitlements`: licença de download (`UNIQUE(order_id, sanity_product_id)`, `status`: `active` | `revoked`, `download_count`, `max_downloads = 5`, `token_id`, `tx_hash`).
  - `download_logs`: auditoria de entregas e tentativas negadas (preservada para defesa de chargeback; anonimização de IP após 180 dias).
  - `webhook_events`: deduplicação de eventos do PSP (`event_id UNIQUE`, detalhes em [checkout-webhook-entitlement.md](./checkout-webhook-entitlement.md)).
  - `sync_runs`: histórico da pipeline `Google Drive -> R2 -> Sanity`.
- **Chaves KV:** `dl_window:<entitlement_id>:<ip_hash>` (TTL 600s), `rpc_balance:<wallet>:<token_id>` (TTL 60–300s), `rate_limit:<ip_hash>:<route>` (TTL 60s).
- **Caminhos R2:** `produtos/<slug>/<arquivo>` (V1), `produtos/<slug>/<hash-curto>/<arquivo>` (versionado) e `watermarked/<order_id>/<arquivo>` (V2, lifecycle 24h).
