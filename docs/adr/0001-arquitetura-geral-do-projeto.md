# ADR-0001: Arquitetura Geral e Stack do Projeto

- **Status:** Proposta (Evolução Futura — V1 / V2)
- **Data:** 2026-12-22
- **Decisores:** Equipe `mittyfofuras`
- **Protótipo Visual (Google Stitch):** [Abrir protótipo do mittyfofuras](https://stitch.google.com/projects/17969473655375857095)
- **ADRs Relacionadas:**
  - [ADR-0003 — V0: Site Vitrine com Checkout via WhatsApp (Vigente no Presente)](./0003-v0-vitrine-e-checkout-via-whatsapp.md)
  - [ADR-0002 — Entrega, Controle de Download e Proteção contra Compartilhamento de Conteúdo Digital](./0002-entrega-e-controle-de-conteudo-digital.md)

> **Escopo Vigente:** Para o lançamento **V0**, vale a [ADR-0003](./0003-v0-vitrine-e-checkout-via-whatsapp.md) (site vitrine + Sanity com seed + checkout via mensagem formatada no WhatsApp da Andreia/Mit). Esta ADR registra a arquitetura alvo para evolução futura (**V1 / V2**).

---

## 1. Contexto e Drivers Arquiteturais

O **mittyfofuras** é um mini e-commerce voltado à venda de produtos digitais. A arquitetura precisa equilibrar cinco direcionadores principais:

1. **Baixo custo fixo operacional:** infraestrutura serverless/edge com cobrança proporcional ao uso e sem custos imprevisíveis de tráfego de saída (egress) ao entregar arquivos digitais.
2. **Onboarding sem fricção para público geral:** embora utilize identidade e recibos/licenças baseados em Web3 (`thirdweb` + `QuickNode`), o cliente final não deve precisar instalar extensões de carteira (como MetaMask) nem gerenciar *seed phrases*.
3. **Autonomia editorial:** cadastro de produtos, preços, banners, FAQ e páginas institucionais gerenciáveis via CMS headless (`Sanity`), com capacidade de subir novos ambientes do zero a partir de um **arquivo seed padrão** versionado no Git.
4. **Entrega segura de conteúdo digital:** controle rigoroso sobre quem baixa o quê, quantas vezes e com revogação imediata em caso de estorno (detalhado na [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md)).
5. **Automação de entrega (CI/CD):** validações automáticas em Pull Requests, previews efêmeros e deploys reprodutíveis via **GitHub Actions**.

---

## 2. Decisão Proposta

Adotar uma arquitetura **edge-first** centrada na plataforma **Cloudflare**, integrada a **Sanity CMS**, **thirdweb**, **QuickNode** e **GitHub Actions**.

### 2.1. Cloudflare: Workers + Static Assets vs. Pages

> **Nota técnica importante (atualização oficial da Cloudflare):** A Cloudflare consolidou o modelo de hospedagem web em **Cloudflare Workers com Static Assets** e recomenda que **todos os novos projetos** sejam iniciados diretamente em Workers. O **Cloudflare Pages** permanece suportado para projetos existentes, mas encontra-se em modo de manutenção, sem novos recursos.

Dentro do ecossistema Cloudflare, há duas opções viáveis:

1. **Opção Recomendada — Cloudflare Workers + Static Assets (unificado):**
   - Frontend (estático ou SSR) e rotas de API/Gatekeeper rodam no mesmo projeto Worker.
   - Acesso nativo e sem fricção a *bindings* de **R2**, **D1**, **KV**, **Durable Objects**, **Queues** e **Workflows**.
   - Mesmo perfil de custo e performance global para assets estáticos, com observabilidade e deploy unificados via `wrangler`.
2. **Opção Alternativa — Separação clássica (Cloudflare Pages + Cloudflare Workers):**
   - **Cloudflare Pages** servindo apenas o storefront (frontend).
   - **Cloudflare Worker** dedicado para a API e o Gatekeeper de downloads (ex.: `api.mittyfofuras...`), conectado via subdomínio ou *Service Bindings*.
   - Útil apenas se houver preferência explícita por ciclos de deploy totalmente independentes entre storefront e API.

#### Serviços complementares da Cloudflare necessários para o e-commerce

Para sustentar pedidos, cotas e entrega de arquivos sem servidores dedicados, a arquitetura utiliza os seguintes primitivos nativos da Cloudflare:

- **Cloudflare R2 (Object Storage privado):** armazena os arquivos digitais finais entregues aos clientes. É compatível com a API S3 e possui **taxa zero de egress**, eliminando custos de banda em downloads.
- **Cloudflare D1 (SQLite serverless na edge):** banco relacional privado para leads/pedidos (`orders`, `order_items`), licenças/direitos de acesso off-chain (`entitlements`), histórico/auditoria de downloads (`download_logs`) e registros de estorno/revogação.
- **Cloudflare KV:** cache de leitura rápida com TTL curto (ex.: 60–300 segundos) para resultados de consulta on-chain via QuickNode e rate limiting leve.
- **Cloudflare Durable Objects:** coordenação atômica por licença/download para controlar cotas e consumir tokens *single-use* sem contenção de escrita no D1 sob concorrência.

#### 2.1.1. Base Privada SQL: Onde Fica Hospedada e Como o Lead/Pedido é Cadastrado

**Onde a base privada SQL fica hospedada:**
- **Serviço escolhido:** **Cloudflare D1 (SQLite serverless gerenciado dentro da conta Cloudflare)**, sem exposição de porta pública na internet. O acesso acontece **exclusivamente via binding privado (`env.DB`)** pelos Cloudflare Workers (com isolamento por ambiente: SQLite local no `wrangler dev`, `mittyfofuras-db-staging` em staging e `mittyfofuras-db-prod` em produção, além de recuperação *point-in-time* via **D1 Time Travel**).
- **Alternativa avaliada:** **Neon Postgres** (região `aws-sa-east-1` — São Paulo, com RLS/RBAC). Optamos pelo **Cloudflare D1** por ser 100% nativo na mesma conta Cloudflare, eliminar gerenciamento de *connection pool* externo e custar **US\$ 0/mês** no tier gratuito (5 GB e 100 mil escritas/dia), mantendo um schema SQL padrão facilmente portável para Postgres se necessário no futuro.

**Como o Lead / Pedido é cadastrado na base privada SQL:**
1. **No V0 (Híbrido — Lead / Pedido via WhatsApp):**
   - O cliente monta o pedido na vitrine (1 produto ou carrinho local) e clica em **"Pedir pelo WhatsApp"**.
   - O navegador envia apenas `{ items: [{ productSlug, quantity }] }` para `POST /api/whatsapp-orders` no Cloudflare Worker.
   - O Worker consulta os preços oficiais e disponibilidade no **Sanity CMS** (ignorando qualquer preço enviado pelo frontend), gera um código curto único (`MIT-XXXX`), executa inserção atômica via `env.DB.batch([...])` gravando `orders` (`channel = 'whatsapp'`, `status = 'whatsapp_initiated'`, `amount_cents`, `whatsapp_url`) + `order_items` (com **snapshot imutável** de `sanity_product_id`, `product_slug`, `product_title_snapshot`, `unit_amount_cents` e `quantity`) na base privada D1.
   - O Worker retorna `{ orderCode, whatsappUrl }` já com `#MIT-XXXX` e o **link individual de cada produto** para abrir o WhatsApp da Andreia (Mit).
2. **Na V1 (Autenticado — Checkout Online):**
   - Após login `thirdweb` (SIWE -> cookie `HttpOnly` + upsert em `users`), `POST /api/checkout` grava `orders` (`status = 'pending'`) + `order_items` no D1 com preços oficiais do Sanity.
   - Quando o pagamento é aprovado, o webhook assinado do PSP promove o pedido para `paid` e cria `entitlements` atomicamente via `env.DB.batch([...])`.

**Regras de segurança e isolamento da base privada SQL:**
- O navegador **nunca** escreve nem lê diretamente no D1; todo acesso passa exclusivamente pelas rotas server-side do Worker.
- Preços são sempre resolvidos no servidor a partir do Sanity CMS.
- `order_items` congela um **snapshot imutável** — reajustes futuros de preço no Sanity não alteram leads/pedidos históricos.
- Dados pessoais (PII) e leads **nunca** são gravados no Sanity CMS (dataset público no plano Free).

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Vitrine (Cloudflare)
    participant API as Worker API
    participant S as Sanity CMS (Publico)
    participant D1 as Cloudflare D1 (Base Privada SQL)
    participant WA as WhatsApp (Andreia / Mit)

    C->>App: Clica em Pedir pelo WhatsApp
    App->>API: POST /api/whatsapp-orders (productSlug, quantity)
    API->>S: Consulta preco oficial e disponibilidade
    API->>D1: env.DB.batch: INSERT orders (MIT-XXXX, whatsapp_initiated) + order_items (snapshot)
    D1-->>API: Lead/Pedido gravado com sucesso
    API-->>App: 201 Created (orderCode + whatsappUrl com link de cada produto)
    App-->>WA: Abre wa.me com mensagem formatada e codigo #MIT-XXXX
```

---

### 2.2. Sanity CMS + Arquivo Seed Padrão

O **Sanity** é a fonte de verdade para todo o conteúdo editorial e comercial do site:

- **Escopo no Sanity:** configurações globais da loja (`siteSettings`), página inicial (`homePage`), categorias (`category`), catálogo de produtos (`product`), FAQ e páginas legais (`legalPage` — Política de Privacidade e Termos de Uso).
- **Regra de segurança obrigatória:** URLs do Sanity Asset CDN são **públicas e permanentes**. Portanto, o Sanity **NUNCA** deve armazenar o arquivo digital pago final. O documento `product` armazena apenas:
  - imagens de preview/miniaturas públicas (preferencialmente em baixa resolução ou com marca d'água de vitrine);
  - a referência lógica privada do ativo (`r2ObjectKey`, `driveFileId`, `assetVersion`, `sha256`, `fileSize`, `mimeType`) e o `tokenId` on-chain (quando aplicável).

#### Especificação do Arquivo Seed Padrão

Para garantir que qualquer ambiente (local, preview, staging ou produção inicial) possa ser inicializado de forma determinística e versionada:

- **Estrutura sugerida no repositório:**
  - `sanity/seed/seed.ndjson` (formato nativo para `sanity dataset import`) **ou** `sanity/seed/data.ts` + script idempotente `scripts/seed-sanity.ts` utilizando `client.createOrReplace(...)` com `_id` determinístico (ex.: `siteSettings`, `homePage`, `category-papelaria`, `product-kit-exemplo-01`).
  - A abordagem com `_id` determinístico + `createOrReplace` garante **idempotência**: rodar o seed novamente não duplica documentos.
- **Conteúdo mínimo do seed:**
  - `siteSettings`: nome da loja, logotipo placeholder, canais de contato, metadados de SEO padrão.
  - `homePage`: hero principal, seção de destaques, blocos de benefícios e FAQ inicial.
  - `category`: 2 a 3 categorias padrão.
  - `product`: 3 a 5 produtos digitais de exemplo com preço, descrição, previews placeholder, tipo de licença e referência mock de objeto R2.
  - `legalPage`: rascunhos estruturados de `/politica-de-privacidade` e `/termos-de-uso`.
- **Execução:** comando local `pnpm sanity:seed` e workflow manual (`workflow_dispatch`) no GitHub Actions para bootstrap controlado de ambientes.

---

### 2.3. thirdweb (Autenticação, Criação de Wallet e Entitlements)

O **thirdweb** abstrai a camada de identidade Web3 sem prejudicar a conversão de clientes comuns:

- **In-App Wallets (Embedded Wallets / Account Abstraction):** o cliente entra com e-mail, Google ou passkey; uma carteira é provisionada automaticamente em segundo plano.
- **thirdweb Auth (SIWE — EIP-4361):** após autenticar na wallet, o cliente assina um payload de login verificado pelo Cloudflare Worker, que emite um cookie de sessão JWT (`HttpOnly`, `Secure`, `SameSite=Lax`) vinculado ao `walletAddress`.
- **Recibo / Licença On-Chain (ERC-1155):** cada produto digital pode mapear para um `tokenId` em um contrato **ERC-1155**:
  - Se a regra de negócio for **impedir revenda ou transferência** da licença, recomenda-se contrato **Soulbound (não-transferível)**.
  - Se houver interesse futuro em mercado secundário/transferência de licença, utiliza-se ERC-1155 transferível (nesse caso, o Worker valida a posse atual na hora do download).

---

### 2.4. QuickNode (RPC Dedicado)

A **QuickNode** fornece o endpoint RPC dedicado usado pelo Cloudflare Worker para interagir com a blockchain alvo (ex.: Polygon ou Base):

- **Leitura confiável de posse:** o Worker consulta `balanceOf(walletAddress, tokenId)` via QuickNode RPC com baixa latência e sem sofrer *rate limits* de RPCs públicos.
- **Estratégia de cache:** resultados de leitura on-chain podem ser cacheados no **Cloudflare KV** por TTL curto (60–300s) para reduzir latência e consumo de créditos RPC, com invalidação imediata em eventos de compra ou estorno.
- **Evolução (indexação):** opcionalmente, **QuickNode Streams / Webhooks** podem notificar o Worker sobre eventos `TransferSingle` para manter a tabela `entitlements` no **D1** sincronizada em tempo real.

---

### 2.5. GitHub Actions (Pipeline CI/CD)

Os workflows propostos em `.github/workflows/`:

1. **`ci.yml` (em Pull Requests):** lint, typecheck, testes automatizados, validação dos schemas do Sanity e build dry-run.
2. **`preview.yml` (em Pull Requests):** deploy de versão preview na Cloudflare (`wrangler versions upload`) com URL temporária para validação.
3. **`deploy.yml` (em merge na `main`):** aplicação de migrações do D1 (`wrangler d1 migrations apply`), deploy do Worker + Static Assets (ou Pages + Worker) e deploy do Sanity Studio quando houver mudanças na pasta do CMS.
4. **`sanity-seed.yml` (`workflow_dispatch`):** execução manual e parametrizada por ambiente (`dev`/`staging`) do seed padrão do Sanity.
5. **`sync-drive-r2.yml` (`workflow_dispatch` / webhook):** sincronização controlada dos arquivos mestres do Google Drive para o bucket privado R2, gerando hash `SHA-256` e atualizando metadados (detalhado na [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md)).

---

## 3. Diagramas de Arquitetura

### 3.1. Visão Geral dos Componentes

```mermaid
flowchart TD
    U["Cliente (Browser / Mobile)"] --> CF["Cloudflare Workers + Static Assets (Storefront e API)"]

    subgraph Edge["Plataforma Cloudflare"]
        CF --> D1["Cloudflare D1 (Pedidos, Licencas, Logs)"]
        CF --> DO["Durable Objects (Cotas e Tokens Single-Use)"]
        CF --> KV["Cloudflare KV (Cache RPC e Rate Limit)"]
        CF --> R2["Cloudflare R2 (Bucket Privado de Produtos)"]
    end

    subgraph External["Servicos Integrados"]
        CF --> SANITY["Sanity CMS (Catalogo, Conteudo e Previews)"]
        U --> TW["thirdweb In-App Wallet e Auth (SIWE)"]
        CF --> TW
        CF --> QN["QuickNode RPC (Leitura ERC-1155)"]
        PSP["Gateway de Pagamento (A Definir)"] -->|Webhook| CF
    end

    subgraph Backoffice["Producao e CI/CD"]
        GD["Google Drive (Arquivos Originais)"] --> GHA["GitHub Actions (CI/CD, Seed e Sync)"]
        GHA --> R2
        GHA --> CF
        GHA --> SANITY
    end
```

### 3.2. Fluxo de Autenticação, Compra e Liberação de Acesso

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Storefront (Cloudflare)
    participant TW as thirdweb (Wallet / Auth)
    participant API as Worker API
    participant PSP as Pagamento (A Definir)
    participant D1 as Cloudflare D1
    participant QN as QuickNode RPC

    C->>App: Acessa loja e escolhe produto
    C->>TW: Login via E-mail / Google / Passkey
    TW-->>C: Provisiona In-App Wallet + Payload SIWE
    C->>API: Envia assinatura SIWE
    API->>TW: Valida assinatura
    API-->>C: Define cookie JWT HttpOnly (walletAddress)

    C->>API: Inicia checkout do produto
    API->>PSP: Cria sessao de pagamento
    C->>PSP: Conclui pagamento
    PSP->>API: Webhook de pagamento confirmado
    API->>D1: Registra pedido + entitlement ativo
    opt Licenca On-Chain (ERC-1155)
        API->>QN: Emite / confirma mint do tokenId para walletAddress
    end

    C->>App: Acessa Minha Biblioteca
    App->>API: Lista produtos comprados (cookie JWT)
    API->>D1: Consulta entitlements ativos (sem estorno)
    API-->>C: Exibe biblioteca pronta para download seguro
```

---

## 4. Consequências

### Positivas
- **Custo operacional mínimo na fase inicial:** tier gratuito e modelo *pay-as-you-go* da Cloudflare + zero egress no R2.
- **Baixa latência global:** storefront, validação de sessão e streaming de arquivos rodam na mesma rede edge.
- **Ambientes reprodutíveis:** seed idempotente no Sanity + CI/CD no GitHub Actions reduzem erro manual.
- **Separação clara de responsabilidades:** Sanity cuida do conteúdo público; R2 + Worker cuidam dos arquivos privados; thirdweb + QuickNode cuidam da identidade e prova de posse.

### Negativas e Trade-offs
- **Runtime restrito nos Workers:** Workers usam V8 Isolates (não Node.js completo) com limite padrão de 128 MB de memória por execução; bibliotecas pesadas de manipulação de arquivos precisam ser avaliadas com cuidado (ver [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md)).
- **Complexidade adicional da camada Web3:** manter sincronia entre estado off-chain (D1 — necessário para estornos e cotas) e on-chain (ERC-1155 via QuickNode) exige desenho cuidadoso para que um reembolso revogue o acesso mesmo que o token on-chain ainda exista.
- **Lacuna de pagamento em BRL:** `thirdweb` não substitui por si só um PSP brasileiro (Pix/Cartão com baixa taxa e conciliação local), exigindo integração de gateway.

---

## 5. Decisões em Aberto

Antes de iniciar a implementação do código, é necessário alinhar:

1. **Gateway de pagamento:** Pix/Cartão em BRL (ex.: Stripe, Mercado Pago, Asaas ou Pagar.me), pagamento crypto nativo (thirdweb Pay) ou modelo híbrido?
2. **Rede blockchain e modelo de licença:** qual L2 será usada (ex.: Polygon ou Base) e o ERC-1155 será *Soulbound* (intransferível) ou transferível?
3. **Framework de frontend:** preferência entre **Astro**, **Next.js (via OpenNext)**, **SvelteKit** ou **Vite + React** sobre Workers Static Assets?
4. **Modelo Cloudflare:** confirmar adoção de **Cloudflare Workers + Static Assets** (recomendado pela Cloudflare) ou manter separação explícita **Cloudflare Pages + Workers**.
