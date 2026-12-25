# Roteiro de Implementação, Testes Manuais e BDD — mittyfofuras (V0)

Este roteiro foca **100% no V0 (lançamento rápido e simples)** definido na [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md): **site vitrine na Cloudflare + Sanity CMS com arquivo seed padrão + checkout via mensagem formatada no WhatsApp da Andreia (Mit)**, seguindo o [Protótipo Visual no Google Stitch](https://stitch.google.com/projects/17969473655375857095).

São **4 marcos incrementais**. Cada marco inclui:
1. Entregáveis técnicos objetivos;
2. **Teste manual passo a passo**;
3. **Cenários BDD em Gherkin (`# language: pt`)**.

---

## 1. Estratégia de Testes BDD do V0 e DoD

- **BDD Unitário / Domínio (`@unit`):** `vitest` + `vitest-cucumber` testando formatação da mensagem do WhatsApp (`wa.me`), encoding UTF-8, cálculos do carrinho e idempotência do seed do Sanity.
- **BDD E2E no Navegador (`@e2e`):** `Playwright` + `playwright-bdd` validando navegação, páginas legais, adição/remoção no carrinho e geração real do link do WhatsApp no browser.

```text
tests/bdd/features/
  ├── 01-fundacao-ci.feature
  ├── 02-sanity-seed-conteudo.feature
  ├── 03-vitrine-catalogo-v0.feature
  └── 04-checkout-whatsapp-v0.feature
```

### Definition of Done (DoD) de Cada Marco
- [ ] Entregáveis implementados e versionados.
- [ ] Teste manual executado e validado.
- [ ] Cenários BDD passando localmente (`pnpm test:bdd`) e no GitHub Actions (`ci.yml`).

---

## 2. Marcos de Implementação do V0

---

### Marco V0.1 — Fundação do Repositório, Cloudflare Workers Static Assets e CI

- **Entregáveis:**
  - Scaffold do frontend (ex.: Astro ou Vite/React) configurado para **Cloudflare Workers + Static Assets** (`wrangler.toml`).
  - Harness de testes BDD (`vitest` / `Playwright`) rodando com `pnpm test:bdd`.
  - Workflows `.github/workflows/ci.yml` (lint, typecheck, BDD, build) e `.github/workflows/preview.yml` (preview URL em PR).

#### Teste Manual (Marco V0.1)
1. Rodar `pnpm install && pnpm dev` e abrir a aplicação no navegador (desktop e viewport mobile 390px).
2. Confirmar que `pnpm test:bdd` roda e passa.
3. Abrir um PR de teste e confirmar que o `ci.yml` fica verde.

#### BDD — `tests/bdd/features/01-fundacao-ci.feature`

```gherkin
# language: pt
@v0 @e2e
Funcionalidade: Fundação do site vitrine mittyfofuras na Cloudflare

  Cenário: Carregar a página inicial com layout responsivo e metadados básicos
    Quando o visitante acessa "/"
    Então o status HTTP deve ser 200
    E o título da página contém "mittyfofuras"
    E não há erro de console ou rolagem horizontal em viewport mobile
```

---

### Marco V0.2 — Sanity CMS, Número do WhatsApp e Arquivo Seed Padrão

- **Histórias:** `US-V0-06`, `US-V0-07` | **Fluxo:** Fluxo V0.3
- **Entregáveis:**
  - Schemas do Sanity: `siteSettings` (inclui `whatsappNumber`, nome da loja, logo, SEO), `homePage` (hero, destaques, FAQ), `category`, `product` (`title`, `slug`, `priceCents`, `description`, `formats`, `previewImages[]`, `active`) e `legalPage`.
  - Arquivo/script de seed idempotente (`sanity/seed/` + `pnpm sanity:seed` com `_id` determinístico + `createOrReplace`).
  - Workflow manual `.github/workflows/sanity-seed.yml` (`workflow_dispatch`).

#### Teste Manual (Marco V0.2)
1. Executar `pnpm sanity:seed` em um dataset `development` vazio.
2. Conferir no Sanity Studio que `siteSettings` (com WhatsApp de exemplo), `homePage`, categorias, produtos de exemplo e páginas legais existem.
3. Executar `pnpm sanity:seed` uma segunda vez e confirmar que **nenhum documento foi duplicado**.
4. Alterar o preço de um produto e o número do WhatsApp no Sanity Studio e publicar.

#### BDD — `tests/bdd/features/02-sanity-seed-conteudo.feature`

```gherkin
# language: pt
@v0 @unit
Funcionalidade: Seed padrão idempotente e schema do Sanity CMS

  Cenário: Executar o seed duas vezes sem duplicar documentos
    Dado que o dataset do Sanity está vazio
    Quando executo "pnpm sanity:seed" pela primeira vez
    E executo "pnpm sanity:seed" pela segunda vez
    Então existem exatamente 1 "siteSettings", 1 "homePage", 2 "legalPage" e os produtos padrão sem duplicidade

  Cenário: Validar que siteSettings possui número de WhatsApp apenas com dígitos
    Dado que os dados do seed foram carregados
    Quando valido o campo "whatsappNumber" de "siteSettings"
    Então o valor contém apenas dígitos com DDI e DDD
```

---

### Marco V0.3 — Vitrine Pública, Página de Produto, FAQ e Páginas Legais

- **Histórias:** `US-V0-01`, `US-V0-04`, `US-V0-05` | **Fluxo:** Fluxo V0.1
- **Entregáveis:**
  - Home (hero, destaques, categorias, seção "como funciona pelo WhatsApp", FAQ).
  - Listagem por categoria e página `/produto/:slug` (galeria de previews, descrição, formatos, preço em `R$`, botão **"Tirar dúvida no WhatsApp"**).
  - Páginas `/termos-de-uso` e `/politica-de-privacidade` consumindo `legalPage` do Sanity.
  - Botão flutuante discreto de WhatsApp (usando `siteSettings.whatsappNumber`).

#### Teste Manual (Marco V0.3)
1. Navegar da Home até uma categoria e abrir `/produto/kit-pascoa-fofo`.
2. Conferir imagens de preview, preço formatado (`R$ 29,90`), descrição e seção de FAQ.
3. Clicar em **"Tirar dúvida no WhatsApp"** e confirmar que o link abre `https://wa.me/...` citando o nome do produto.
4. Abrir `/termos-de-uso` e `/politica-de-privacidade` pelo rodapé e validar o conteúdo vindo do Sanity.
5. Desativar (`active = false`) um produto no Sanity e confirmar que ele some da vitrine.

#### BDD — `tests/bdd/features/03-vitrine-catalogo-v0.feature`

```gherkin
# language: pt
@v0 @e2e
Funcionalidade: Vitrine pública, detalhes de produto e páginas legais

  Contexto:
    Dado que o Sanity possui o produto ativo "kit-pascoa-fofo" com preço 2990 centavos
    E existe um produto inativo "produto-oculto"

  Cenário: Exibir apenas produtos ativos na vitrine e detalhes completos no produto
    Quando o visitante acessa "/"
    Então visualiza "Kit Páscoa Fofo" com preço "R$ 29,90"
    E não visualiza "produto-oculto"
    Quando acessa "/produto/kit-pascoa-fofo"
    Então vê a galeria de previews, descrição e o botão "Tirar dúvida no WhatsApp"

  Cenário: Acessar Termos de Uso e Política de Privacidade
    Quando o visitante acessa "/termos-de-uso" e "/politica-de-privacidade"
    Então ambas as páginas retornam status 200 com o texto publicado no Sanity
```

---

### Marco V0.4 — Carrinho Simples, Checkout via WhatsApp da Andreia (Mit) e Deploy

- **Histórias:** `US-V0-02`, `US-V0-03` | **Fluxo:** Fluxo V0.2
- **Entregáveis:**
  - Módulo puro `formatWhatsAppOrderMessage(...)` e `buildWhatsAppUrl(...)` (com `encodeURIComponent`, saudação, lista de itens com slug, quantidade, preço e **link individual de cada produto**, além do total).
  - Carrinho simples no navegador (`localStorage`) com drawer/página para alterar quantidade ou remover itens.
  - Botão direto **"Pedir pelo WhatsApp"** na página do produto (fluxo 1-clique) e botão **"Finalizar pedido pelo WhatsApp"** no carrinho.
  - Workflow `.github/workflows/deploy.yml` publicando em produção na Cloudflare.

#### Teste Manual (Marco V0.4)
1. **Compra direta (1 produto):** abrir `/produto/kit-pascoa-fofo`, clicar em **"Pedir pelo WhatsApp"** e inspecionar a URL `https://wa.me/...` (no desktop ou celular) — confirmar acentos corretos, título, slug, preço `R$ 29,90` e link do produto.
2. **Compra com carrinho (múltiplos itens):** adicionar `Kit Páscoa Fofo` (qtd 1) e `Planner 2026` (qtd 2), recarregar a página e confirmar que o carrinho persistiu.
3. Remover/ajustar quantidade no carrinho e confirmar recálculo imediato do total.
4. Clicar em **"Finalizar pedido pelo WhatsApp"** e verificar se a mensagem contém todos os itens, o link `/produto/<slug>` de cada um e o total exato.
5. Fazer merge na `main`, aguardar `deploy.yml` e repetir o teste no celular real enviando uma mensagem de teste para a Andreia (Mit).

#### BDD — `tests/bdd/features/04-checkout-whatsapp-v0.feature`

```gherkin
# language: pt
@v0 @unit @e2e
Funcionalidade: Carrinho simples e checkout via mensagem formatada no WhatsApp

  Contexto:
    Dado que o WhatsApp configurado em siteSettings é "5511999999999"
    E o catálogo possui "kit-pascoa-fofo" (R$ 29,90) e "planner-2026" (R$ 19,90)

  Cenário: Pedido direto de 1 produto gera link wa.me formatado corretamente
    Quando o cliente clica em "Pedir pelo WhatsApp" na página "/produto/kit-pascoa-fofo"
    Então o link gerado inicia com "https://wa.me/5511999999999?text="
    E a mensagem decodificada contém "1x Kit Páscoa Fofo (kit-pascoa-fofo) — R$ 29,90"
    E contém "Total: R$ 29,90"
    E contém o link "/produto/kit-pascoa-fofo"

  Cenário: Carrinho persiste após recarregar e consolida múltiplos itens no WhatsApp
    Dado que o cliente adiciona "kit-pascoa-fofo" e "planner-2026" ao carrinho
    Quando recarrega a página e altera a quantidade de "planner-2026" para 2
    E clica em "Finalizar pedido pelo WhatsApp"
    Então a mensagem decodificada lista "1x Kit Páscoa Fofo" e "2x Planner 2026"
    E contém os links "/produto/kit-pascoa-fofo" e "/produto/planner-2026"
    E exibe "Total: R$ 69,70"

  Cenário: Remover item atualiza total e impede finalizar com carrinho vazio
    Dado que o cliente possui 1 item no carrinho
    Quando remove esse item
    Então o carrinho exibe estado vazio e o botão "Finalizar pedido pelo WhatsApp" fica desabilitado
```

---

## 3. Matriz de Rastreabilidade do V0

| Marco | Histórias | Fluxos | Arquivo `.feature` | Critério de Saída |
| --- | --- | --- | --- | --- |
| **V0.1** | — | — | `01-fundacao-ci.feature` | Cloudflare Workers Static Assets + CI + BDD funcionando. |
| **V0.2** | `US-V0-06`, `US-V0-07` | Fluxo V0.3 | `02-sanity-seed-conteudo.feature` | Schemas Sanity + `whatsappNumber` + seed idempotente. |
| **V0.3** | `US-V0-01`, `US-V0-04`, `US-V0-05` | Fluxo V0.1 | `03-vitrine-catalogo-v0.feature` | Vitrine, produto, FAQ, páginas legais e botão de dúvida no WhatsApp. |
| **V0.4** | `US-V0-02`, `US-V0-03` | Fluxo V0.2 | `04-checkout-whatsapp-v0.feature` | Carrinho local + mensagem formatada `wa.me` + deploy em produção. |

---

## 4. Evolução Futura (V1 / V2)

Quando o atendimento manual ou o compartilhamento de links do Google Drive justificarem automação (gatilhos em [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md)), o roteiro seguirá as especificações já documentadas:
1. Banco **Cloudflare D1** + bucket privado **Cloudflare R2** ([modelo-dados-der.md](./modelo-dados-der.md) e [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).
2. Autenticação **thirdweb + SIWE** e licença opcional **ERC-1155** via **QuickNode** ([ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md)).
3. Checkout automatizado + webhook HMAC/Double-Check/idempotente ([checkout-webhook-entitlement.md](./checkout-webhook-entitlement.md)).
4. Pipeline `Google Drive -> GitHub Actions (rclone) -> R2 -> Sanity`, `HTTP Range` (KV) e *Social/Forensic Watermarking* ([ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).
