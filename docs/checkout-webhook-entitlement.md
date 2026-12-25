# Especificação Técnica: Checkout, Webhook Assinado/Idempotente e Liberação de Entitlement

> **Nota de Escopo (Futuro — V1/V2):** No **V0** (ver [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md)), o checkout é simplificado para uma **mensagem formatada enviada ao WhatsApp da Andreia (Mit)**, sem gateway automatizado nem webhooks. Esta especificação será ativada quando o projeto evoluir para checkout online automatizado (**V1 / V2**).

Este documento detalha ponta a ponta o fluxo financeiro e de liberação de acesso automatizado do **mittyfofuras** (V1/V2), complementando o [Modelo de Dados (DER)](./modelo-dados-der.md), os [Principais Fluxos](./fluxos-principais.md) e as ADRs [0001](./adr/0001-arquitetura-geral-do-projeto.md) e [0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md).

---

## 1. Objetivo e Invariantes de Segurança

Garantir que **nenhum cliente receba acesso sem pagamento confirmado**, **nenhum cliente pagante fique sem acesso por falha de rede ou duplicidade**, e que **estornos/chargebacks revoguem o acesso imediatamente**, operando de forma agnóstica ao gateway de pagamento (PSP).

### Invariantes obrigatórios (regras que nunca podem ser violadas)

1. **Preço e elegibilidade sempre resolvidos no servidor:** o Worker ignora qualquer preço enviado pelo frontend; sempre consulta `priceCents`, `active` e `deliveryAsset.r2Key` diretamente no **Sanity CMS**.
2. **Redirect nunca libera acesso:** a página de retorno (`success_url`) serve apenas para experiência do usuário (exibir confirmação / polling leve). A fonte de verdade da liberação é exclusivamente o **webhook assinado** (ou a rotina de reconciliação consultando a API do PSP).
3. **Verificação criptográfica sobre o `rawBody` + Double-Check na API do PSP:** a assinatura HMAC do webhook deve ser validada sobre os bytes exatos da requisição (`await request.text()`), usando **comparação em tempo constante** (*constant-time comparison*) e **janela anti-replay** (rejeitar timestamps mais antigos que 5 minutos quando o PSP fornecer timestamp). Para gateways sem assinatura HMAC do corpo (ex.: Asaas com token estático) — e como prática recomendada no Mercado Pago —, o Worker trata o webhook apenas como notificação e executa **obrigatoriamente** `fetchOrderStatus(providerOrderId)` na API oficial do PSP confirmando `status === "paid"` e `amount_cents` igual ao pedido no D1 antes de liberar o `entitlement`.
4. **Idempotência em duas camadas:**
   - **Camada de evento (`webhook_events.event_id` UNIQUE):** reenvios do mesmo evento pelo PSP retornam `200 OK` imediatamente sem reprocessar.
   - **Camada de negócio (`orders.provider_order_id` UNIQUE + `UNIQUE(order_id, sanity_product_id)` em `entitlements`):** mesmo se dois eventos distintos chegarem em paralelo, nunca duplica pedido nem licença.
5. **Atomicidade no Cloudflare D1 (`env.DB.batch([...])`):** a atualização `orders.status = 'paid'` e a inserção dos `entitlements` acontecem juntas de forma atômica, impedindo o estado quebrado *"pedido pago sem licença"*.
6. **Mint on-chain desacoplado (Fase 1):** se a emissão do ERC-1155 via QuickNode falhar ou atrasar, **não** bloqueia o download off-chain nem faz o webhook retornar `500` em loop; roda assincronamente (`ctx.waitUntil` / fila / retry).

---

## 2. Máquina de Estados (`orders` e `entitlements`)

### 2.1. Ciclo de Vida de `orders`

```mermaid
stateDiagram-v2
    [*] --> pending: POST /api/checkout
    pending --> paid: Webhook pagamento aprovado
    pending --> expired: Expiracao Pix / Sessao ou Cron
    pending --> canceled: Cancelamento antes do pagamento
    paid --> refunded: Webhook estorno total
    paid --> chargeback: Webhook disputa / chargeback
    expired --> paid: Pagamento tardio confirmado pelo PSP
```

#### Matriz de Transições de `orders`

| Estado Atual | Evento Recebido | Novo Estado | Ação no Sistema |
| --- | --- | --- | --- |
| `pending` | `payment.succeeded` | `paid` | Atualiza `paid_at`, cria `entitlements` (`active`) em batch atômico. |
| `pending` | `payment.expired` / `canceled` | `expired` / `canceled` | Encerra pedido; não cria `entitlement`. |
| `expired` | `payment.succeeded` (tardio) | `paid` | Exceção segura: se o PSP confirmou captura real, libera `entitlement` normalmente. |
| `paid` | `payment.succeeded` (duplicado) | `paid` | **No-op idempotente** (`200 OK`). |
| `paid` | `payment.expired` (fora de ordem) | `paid` | **Ignora** (nunca rebaixa pedido já pago) e retorna `200 OK`. |
| `paid` | `payment.refunded` | `refunded` | Atualiza `refunded_at`, revoga `entitlements` (`revoked_reason = 'refund'`), limpa KV. |
| `paid` | `payment.chargeback` | `chargeback` | Atualiza `refunded_at`, revoga `entitlements` (`revoked_reason = 'chargeback'`), limpa KV, preserva `download_logs`. |
| `refunded` / `chargeback` | Qualquer evento anterior | Mantém atual | **Ignora** (`200 OK`). |

### 2.2. Regras de `entitlements`
- Nasce sempre como `active` (`download_count = 0`, `max_downloads = 5`).
- Muda para `revoked` automaticamente em `refund` ou `chargeback` (ou manualmente em caso de `abuse`).
- **Reativação:** apenas manual via suporte (ex.: disputa ganha pelo lojista), registrando trilha de auditoria.

---

## 3. Contratos de API e Fluxo Detalhado

### 3.1. `POST /api/checkout` (Autenticado — Cookie JWT thirdweb)

**Request:**
```json
{
  "items": [{ "productSlug": "kit-pascoa-fofo" }],
  "idempotencyKey": "optional-client-uuid"
}
```

**Passo a passo no Cloudflare Worker:**
1. Valida o cookie JWT (`HttpOnly`) -> extrai `userId` e `walletAddress`. Sem sessão válida -> `401 Unauthorized`.
2. Consulta os produtos no **Sanity CMS** pelos `productSlug`:
   - Rejeita (`404` / `400`) se produto não existir, estiver `active = false` ou não tiver `deliveryAsset.r2Key` configurado.
3. **Prevenção de compra duplicada:** verifica no D1 se o `userId` já possui `entitlement` com `status = 'active'` para algum dos itens; se sim, retorna `409 Conflict` orientando ir para "Minha Biblioteca".
4. Calcula `amount_cents` exclusivamente com os preços do Sanity.
5. Persiste `orders` (`status = 'pending'`) + `order_items` no D1.
6. Chama o `PaymentProviderAdapter.createCheckoutSession(...)` enviando `metadata: { orderId, userId, walletAddress }`, `successUrl: "/pedido/<orderId>"` e `cancelUrl`.
7. Salva `provider_order_id` em `orders` e retorna `201 Created`:

```json
{
  "orderId": "ord_01J...",
  "checkoutUrl": "https://psp.example/checkout/...",
  "pixQrCode": "00020126...",
  "expiresAt": "2026-12-22T16:30:00Z"
}
```

---

### 3.2. `POST /api/webhooks/payment/:provider` (Público — Protegido por Assinatura)

**Pipeline em 6 passos:**
1. **Leitura bruta:** `const rawBody = await request.text()` (sem parsear JSON antes de validar assinatura).
2. **Validação criptográfica e anti-replay:** o adaptador do `:provider` valida o header de assinatura HMAC sobre `rawBody` com comparação em tempo constante e verifica a janela de timestamp (<= 5 min). Se falhar -> `401 Unauthorized`.
3. **Normalização + Double-Check ativo (quando aplicável):** converte o payload do PSP para um evento interno padrão (`NormalizedPaymentEvent`: `eventId`, `type`, `providerOrderId`, `orderId`, `amountCents`, `occurredAt`). Para PSPs sem HMAC forte (ex.: token estático) ou como reforço recomendado (ex.: Mercado Pago), consulta `fetchOrderStatus(providerOrderId)` na API oficial do PSP confirmando que `status` e `amount_cents` batem com o pedido no D1 antes de prosseguir.
4. **Deduplicação (`webhook_events`):** executa `INSERT OR IGNORE INTO webhook_events (...)`. Se `changes === 0` (evento já recebido/processado) -> retorna `200 OK` imediatamente.
5. **Transação atômica no D1 (`env.DB.batch`):**
   - Localiza o pedido por `provider_order_id` (ou `metadata.orderId`).
   - Verifica se a transição de estado é válida (seção 2.1).
   - Em `payment.succeeded`: atualiza `orders` para `paid` **e** executa `INSERT OR IGNORE INTO entitlements (...)` para cada item de `order_items`, além de marcar `webhook_events.status = 'processed'`.
   - Em `payment.refunded` / `chargeback`: atualiza `orders`, revoga `entitlements`, limpa chaves no KV e marca `webhook_events.status = 'processed'`.
6. **Pós-processamento assíncrono (`ctx.waitUntil`):** dispara mint ERC-1155 opcional (Fase 1) e e-mail de recibo (se houver), respondendo `200 OK` ao PSP em **menos de 2 segundos**.

#### Camadas de Autenticidade do Webhook (Defesa em Profundidade)

Para garantir que nenhum webhook venha de terceiros maliciosos, aplicam-se 4 camadas complementares:
1. **Assinatura HMAC-SHA256 sobre `rawBody`:** recalculada com `crypto.subtle` + comparação em tempo constante usando `WEBHOOK_SECRET` armazenado via `wrangler secret put`.
2. **Anti-Replay:** janela máxima de timestamp (<= 5 min) combinada com `webhook_events.event_id` UNIQUE.
3. **Double-Check ativo na API do PSP (*Zero Trust*):** obrigatório em gateways com token estático (ex.: Asaas) e recomendado no Mercado Pago — confirma `status === "paid"` e `amount_cents` diretamente na API oficial usando a `API_KEY` privada.
4. **Reforços na Borda (Cloudflare WAF):** HTTPS/TLS estrito, Rate Limiting em `/api/webhooks/*` e *allowlist* de IPs apenas quando o PSP publicar lista oficial fixa de IPs de saída.

#### Matriz de Códigos HTTP do Webhook

| Situação | HTTP | Comportamento do PSP |
| --- | --- | --- |
| Processado com sucesso | `200 OK` | Encerra entrega. |
| Evento duplicado (`event_id` já existe) | `200 OK` | Encerra entrega (idempotente). |
| Evento irrelevante ou transição obsoleta | `200 OK` | Encerra entrega sem retry desnecessário. |
| Assinatura inválida ou timestamp expirado | `401 Unauthorized` | Rejeita tentativa forjada/replay. |
| Payload malformado | `400 Bad Request` | Loga alerta para investigação. |
| Falha transitória de D1/infra | `500 Internal Server Error` | **Aciona retry automático com backoff do PSP.** |

---

### 3.3. `GET /api/orders/:orderId/status` (Autenticado — Somente Dono do Pedido)

Usado pela tela `/pedido/:orderId` logo após o cliente voltar do pagamento:
- Valida cookie JWT e confirma que `orders.user_id === session.userId` (caso contrário `404`).
- Retorna `{ orderId, status, entitlementsReady: boolean }`.
- O frontend faz polling leve (ex.: a cada 2 segundos por até 30 segundos). Assim que `status === 'paid'`, exibe o botão **"Acessar Minha Biblioteca"**.

---

## 4. Diagrama de Sequência Completo

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Storefront (/pedido/id)
    participant W as Worker API
    participant S as Sanity CMS
    participant D1 as Cloudflare D1
    participant PSP as Gateway (PSP)
    participant QN as QuickNode RPC (Fase 1)

    C->>App: Clica em Comprar
    App->>W: POST /api/checkout (cookie JWT + productSlug)
    W->>S: Busca preco oficial e r2Key
    W->>D1: Checa entitlement duplicado + cria order (pending) e order_items
    W->>PSP: Cria sessao de pagamento (metadata: orderId, userId)
    PSP-->>W: checkoutUrl / Pix QR Code
    W-->>App: 201 Created (orderId, checkoutUrl)

    C->>PSP: Realiza pagamento (Pix ou Cartao)

    par Retorno do cliente (UX)
        PSP-->>App: Redirect para /pedido/:orderId
        loop Polling leve (2s, max 30s)
            App->>W: GET /api/orders/:orderId/status
            W->>D1: Consulta status do pedido
            W-->>App: status = pending ou paid
        end
    and Confirmacao oficial (Webhook)
        PSP->>W: POST /api/webhooks/payment/:provider (rawBody + HMAC)
        W->>W: Valida assinatura HMAC + janela timestamp (5 min)
        W->>D1: INSERT OR IGNORE em webhook_events (event_id)
        alt Evento novo
            W->>D1: Batch atomico: orders = paid + INSERT OR IGNORE entitlements (active)
            W-->>PSP: 200 OK (< 2s)
            opt Mint On-Chain assincrono via ctx.waitUntil (Fase 1)
                W->>QN: Mint ERC-1155 (tokenId)
                QN-->>W: tx_hash
                W->>D1: Atualiza entitlements (token_id, tx_hash)
            end
        else Evento duplicado
            W-->>PSP: 200 OK (no-op idempotente)
        end
    end

    App-->>C: Exibe confirmacao e botao Ir para Minha Biblioteca
```

---

## 5. Extensão de Schema e Constraints no Cloudflare D1

Além das tabelas definidas no [Modelo de Dados (DER)](./modelo-dados-der.md), recomenda-se incluir a tabela `webhook_events` e a constraint composta em `entitlements` já na migração inicial do D1:

```sql
CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'received', -- received | processed | ignored | failed
  error_message TEXT,
  received_at TEXT NOT NULL,
  processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_provider_order
  ON webhook_events (provider, provider_order_id);

-- Garante idempotencia na camada de negocio (1 licenca por produto por pedido)
CREATE UNIQUE INDEX IF NOT EXISTS idx_entitlements_order_product
  ON entitlements (order_id, sanity_product_id);
```

---

## 6. Tratamento de Edge Cases e Reconciliação

| Cenário de Borda | Como o Sistema Reage |
| --- | --- |
| **Webhook chega antes do redirect do cliente** | O pedido já está `paid` quando `/pedido/:orderId` abre; o 1º polling já libera "Ir para Minha Biblioteca" instantaneamente. |
| **Webhook atrasa (ex.: Pix demora 15–40s)** | A tela mostra *"Pagamento em confirmação — assim que compensar, seu produto aparece em Minha Biblioteca"*; o webhook (ou a reconciliação) conclui em segundo plano. |
| **Webhook duplicado ou concorrente (mesmo ms)** | `UNIQUE(event_id)` em `webhook_events` + `UNIQUE(order_id, sanity_product_id)` em `entitlements` impedem qualquer duplicação. |
| **Eventos fora de ordem (`expired` após `paid`)** | A máquina de estados (seção 2.1) ignora transições regressivas e responde `200 OK`. |
| **Compra duplicada acidental** | `POST /api/checkout` verifica `entitlement` ativo prévio e retorna `409 Conflict` antes de cobrar. |
| **Falha ou lentidão no mint ERC-1155 (Fase 1)** | O download off-chain já está liberado no D1; o mint fica registrado para retentativa assíncrona sem impactar o cliente. |
| **Estorno parcial vs. total / Chargeback** | Em estorno total ou chargeback, revoga todos os `entitlements` do `order_id`; em estorno parcial (carrinho multi-item), revoga apenas os itens estornados. `download_logs` é sempre preservado. |

### Rotina de Reconciliação (Cloudflare Cron Trigger)
- Um Cron Trigger (ex.: a cada 15 minutos) busca no D1 pedidos com `status = 'pending'` criados há mais de 15–30 minutos.
- Consulta `PaymentProviderAdapter.fetchOrderStatus(providerOrderId)`:
  - Se o PSP confirmar `paid` (webhook perdido), executa o mesmo fluxo atômico de liberação.
  - Se o PSP confirmar `expired`/`canceled`, atualiza o pedido no D1.

---

## 7. Adaptador Agnóstico de Gateway (PSP)

Para evitar acoplamento com um único gateway, o Worker depende apenas de uma interface fina:

```ts
export interface PaymentProviderAdapter {
  readonly name: string;
  createCheckoutSession(input: CheckoutInput): Promise<CheckoutSession>;
  verifyWebhookSignature(rawBody: string, headers: Headers): Promise<boolean>;
  parseWebhookEvent(rawBody: string): NormalizedPaymentEvent;
  fetchOrderStatus(providerOrderId: string): Promise<NormalizedOrderStatus>;
}
```

### Nuances dos Principais Gateways (referência para escolha)

| Gateway | Pix | Cartão BRL | Assinatura de Webhook | Observação |
| --- | --- | --- | --- | --- |
| **Stripe** | Sim (via parceiros/conta BR) | Sim | Header `Stripe-Signature` (HMAC + timestamp) | Melhor DX e modelo de eventos; checar disponibilidade/taxas de Pix na conta BR. |
| **Mercado Pago** | Sim (nativo) | Sim | Header `x-signature` (HMAC + `ts`) | Muito popular no Brasil; exige validar `data.id` + consultar recurso na API para confirmar estado. |
| **Asaas** | Sim (nativo, taxa competitiva) | Sim | Token de autenticação no header | Excelente para Pix no Brasil; validar token secreto dedicado + IP/reconciliação. |
| **Pagar.me** | Sim (nativo) | Sim | Basic Auth / assinatura configurável | Boa estrutura para e-commerce BR e split/recorrência. |
| **thirdweb Pay** | Não (crypto / cartão global) | Parcial (USD) | Webhook / evento on-chain | Ideal se o foco for pagamento nativo em crypto/stablecoin. |

---

## 8. Checklist de Segurança e Testes Obrigatórios

Antes de liberar o checkout em produção, validar os seguintes testes automatizados:

- [ ] **Preço adulterado:** enviar valor diferente no payload de checkout e confirmar que o pedido usa exclusivamente o preço do Sanity.
- [ ] **Assinatura inválida:** enviar webhook com HMAC adulterado -> esperar `401` e zero alteração no D1.
- [ ] **Webhook forjado barrado pelo Double-Check:** simular notificação com `status = paid` ou `amount_cents` divergente enquanto a API do PSP retorna `pending` (ou valor diferente) -> confirmar que o `entitlement` **não** é criado.
- [ ] **Replay antigo:** enviar webhook com timestamp fora da janela (> 5 min) -> esperar `401`.
- [ ] **Idempotência de webhook:** enviar o mesmo `event_id` 3 vezes seguidas -> esperar `200 OK` nas 3 e exatamente **1** `entitlement` no D1.
- [ ] **Concorrência:** disparar 2 webhooks simultâneos para o mesmo `orderId` -> confirmar apenas 1 `entitlement`.
- [ ] **Evento fora de ordem:** enviar `expired` após `paid` -> confirmar que `orders.status` permanece `paid` e `entitlement` continua `active`.
- [ ] **Estorno imediato:** enviar webhook `refunded` após `paid` -> confirmar `entitlement.status = 'revoked'`, bloqueio `403` no download e preservação de `download_logs`.
