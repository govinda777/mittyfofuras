# Histórias de Usuário e Backlog — mittyfofuras

Este documento separa claramente o **backlog prioritário do V0 (foco atual)** ([ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md)) do **backlog de evolução futura (V1 / V2)** ([ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) e [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md)).

---

## 1. Personas

- **P1 — Cliente Final (Comprador):** público geral (majoritariamente mobile) que quer ver os produtos com clareza, tirar dúvidas e fechar o pedido rapidamente no WhatsApp sem cadastro complexo.
- **P2 — Andreia / Mit (Criadora e Administradora):** gerencia catálogo, preços e número de WhatsApp no Sanity, recebe os pedidos formatados no WhatsApp, confirma pagamentos e envia os links do Google Drive manualmente.
- **P3 — Desenvolvedor / Operação:** mantém a vitrine na Cloudflare, seed idempotente do Sanity e pipelines no GitHub Actions.

---

## 2. Backlog Prioritário — V0 (Site Vitrine + Checkout via WhatsApp)

#### `US-V0-01` — Explorar vitrine, categorias e detalhes do produto
- **Fluxo:** Fluxo V0.1 | **Dados:** `homePage`, `category`, `product` (Sanity)
- **História:** Como **Cliente Final (P1)**, quero navegar pelas categorias e abrir páginas de produto com fotos de preview, descrição, formatos inclusos e preço, para escolher o que comprar com confiança.
- **Critérios de Aceite:**
  - **Dado** que existem produtos ativos no Sanity, **quando** acesso a Home ou uma categoria, **então** vejo título, imagem de preview e preço formatado em `R$`.
  - **Dado** que abro `/produto/:slug`, **quando** a página carrega, **então** vejo descrição completa, galeria de previews, formatos inclusos e botão **"Pedir pelo WhatsApp"**.

#### `US-V0-02` — Montar pedido com 1 ou mais produtos (carrinho simples no navegador)
- **Fluxo:** Fluxo V0.2 | **Dados:** `localStorage` do navegador
- **História:** Como **Cliente Final (P1)**, quero poder adicionar mais de um produto antes de enviar meu pedido, ajustar quantidades ou remover itens, para comprar tudo em uma única mensagem.
- **Critérios de Aceite:**
  - **Dado** que adiciono dois produtos ao carrinho, **quando** recarrego a página, **então** os itens e o total continuam salvos no navegador.
  - **Dado** que altero a quantidade ou removo um item, **quando** o carrinho atualiza, **então** o subtotal e o total recalculam imediatamente.

#### `US-V0-03` — Finalizar pedido com mensagem formatada no WhatsApp da Andreia (Mit)
- **Fluxo:** Fluxo V0.2 | **Dados:** `siteSettings.whatsappNumber` (Sanity) + itens do pedido
- **História:** Como **Cliente Final (P1)**, quero clicar em **"Pedir pelo WhatsApp"** e já abrir a conversa com o resumo completo do meu pedido pronto para enviar, para pagar e receber o link sem precisar digitar tudo.
- **Critérios de Aceite:**
  - **Dado** que estou na página de um produto (ou no carrinho), **quando** clico em **"Pedir pelo WhatsApp"**, **então** o link aponta para `https://wa.me/<numero_configurado>?text=<mensagem_codificada>`.
  - **Dado** que decodifico o parâmetro `text`, **quando** leio a mensagem, **então** ela contém saudação, nome/slug/quantidade/valor e **link individual de cada produto**, além do total em `R$`, com acentos preservados em UTF-8.

#### `US-V0-04` — Tirar dúvidas rápidas pelo WhatsApp
- **Fluxo:** Fluxo V0.1 / V0.2 | **Dados:** `siteSettings.whatsappNumber` (Sanity)
- **História:** Como **Cliente Final (P1)**, quero clicar em um botão de WhatsApp para tirar dúvidas sobre um produto antes de comprar, para me sentir segura na compra.
- **Critérios de Aceite:**
  - **Dado** que estou na página do produto ou no botão flutuante da loja, **quando** clico em **"Tirar dúvida no WhatsApp"**, **então** abre a conversa com mensagem curta citando o produto atual (quando aplicável).

#### `US-V0-05` — Consultar FAQ, Termos de Uso e Política de Privacidade
- **Fluxo:** Fluxo V0.1 | **Dados:** `homePage.faq`, `legalPage` (Sanity)
- **História:** Como **Cliente Final (P1)**, quero ler perguntas frequentes, Termos de Uso e Política de Privacidade, para entender como funciona o envio do arquivo digital e o atendimento.
- **Critérios de Aceite:**
  - **Dado** que acesso `/termos-de-uso` ou `/politica-de-privacidade`, **quando** a página carrega, **então** o texto publicado no Sanity é exibido corretamente.

#### `US-V0-06` — Gerenciar catálogo, banners e número do WhatsApp no Sanity Studio
- **Fluxo:** Fluxo V0.3 | **Dados:** Sanity CMS
- **História:** Como **Andreia / Mit (P2)**, quero cadastrar produtos, alterar preços, trocar fotos de preview e atualizar o número do WhatsApp direto no Sanity Studio, para manter a loja atualizada sem depender de código.
- **Critérios de Aceite:**
  - **Dado** que altero o preço ou ativo/desativo um produto no Sanity Studio e publico, **quando** o site atualiza, **então** a vitrine reflete a mudança e a mensagem do WhatsApp já sai com o novo valor.

#### `US-V0-07` — Inicializar conteúdo padrão via seed e publicar via GitHub Actions
- **Fluxo:** Fluxo V0.3 | **Dados:** `sanity/seed/` + `.github/workflows/`
- **História:** Como **Desenvolvedor (P3)**, quero popular o Sanity com um seed idempotente e automatizar build/testes/deploy no GitHub Actions, para subir e atualizar ambientes sem erro manual.
- **Critérios de Aceite:**
  - **Dado** um dataset vazio do Sanity, **quando** executo `pnpm sanity:seed` duas vezes seguidas, **então** os documentos padrão são criados na primeira vez e **não** duplicam na segunda.
  - **Dado** um Pull Request ou push na `main`, **quando** o workflow roda, **então** lint, typecheck, testes BDD do V0 e deploy executam automaticamente.

---

## 3. Backlog de Evolução Futura — V1 / V2 (Referência)

> Estas histórias serão priorizadas apenas quando os gatilhos de evolução da [ADR-0003](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md) forem atingidos.

| ID | Fase Futura | Resumo | Referência |
| --- | --- | --- | --- |
| `US-04` / `US-05` | V1 | Login sem fricção com thirdweb In-App Wallet (e-mail/Google/passkey), SIWE e cookie `HttpOnly`. | [ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) |
| `US-06` / `US-07` | V1 | Checkout automatizado, webhook assinado/idempotente (HMAC + Double-Check) e liberação atômica de `entitlement`. | [checkout-webhook-entitlement.md](./checkout-webhook-entitlement.md) |
| `US-09` / `US-10` / `US-11` | V1 | Minha Biblioteca e download autenticado via Worker + Cloudflare R2 privado, bloqueando link compartilhado (`401`/`403`) e cota (`429`). | [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md) |
| `US-14` / `US-15` | V1 | Revogação automática em estorno/chargeback preservando `download_logs` e ajuste manual de cota pelo suporte. | [checkout-webhook-entitlement.md](./checkout-webhook-entitlement.md) |
| `US-17` / `US-18` | V1 | Convenção de pastas no Google Drive por `slug` + pipeline automatizada `Drive -> GitHub Actions (rclone) -> R2 -> Sanity`. | [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md) |
| `US-08` / `US-12` / `US-16` | V1/V2 | Recibo on-chain ERC-1155 via QuickNode, janela `HTTP Range` no KV (mobile) e alertas de anomalia. | [ADR-0001](./adr/0001-arquitetura-geral-do-projeto.md) |
| `US-13` | V2 | *Social + Forensic Watermarking* em PDFs e ZIPs para rastreabilidade pós-download. | [ADR-0002](./adr/0002-entrega-e-controle-de-conteudo-digital.md) |
