# Histórias de Usuário e Backlog — mitfofuras

Este documento organiza as necessidades do projeto **mitfofuras** em **personas**, **épicos** e **histórias de usuário** com critérios de aceite testáveis, vinculadas ao [Modelo de Dados (DER)](./modelo-dados-der.md) e aos [Principais Fluxos](./fluxos-principais.md).

---

## 1. Personas

- **P1 — Cliente Final (Comprador):** público geral que compra produtos digitais (majoritariamente pelo celular), sem familiaridade com carteiras Web3, que espera compra rápida e download sem fricção.
- **P2 — Criador / Administrador da Loja:** produz e organiza os arquivos finais no Google Drive, cadastra produtos/preços no Sanity e atende chamados de suporte (estornos e cota de download).
- **P3 — Desenvolvedor / Operação:** mantém a infraestrutura Cloudflare, pipelines no GitHub Actions, seed do Sanity, segurança e auditoria.

---

## 2. Épicos e Histórias de Usuário

### Épico 1 — Vitrine, Catálogo e Conteúdo Padrão (Sanity CMS)

#### `US-01` — Explorar catálogo e detalhes do produto com previews seguros
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 1 | **Dados:** `SANITY_PRODUCT`
- **História:** Como **Cliente Final (P1)**, quero navegar pelas categorias e visualizar páginas de produto com descrição, preço e imagens de preview, para decidir o que comprar com clareza.
- **Critérios de Aceite:**
  - **Dado** que existem produtos ativos cadastrados no Sanity, **quando** acesso a home ou uma categoria, **então** vejo título, preço e imagem de preview pública.
  - **Dado** que inspeciono o HTML/JSON da página de produto, **quando** verifico os dados retornados ao navegador, **então** `r2Key` e URLs privadas de entrega **não** estão expostos.

#### `US-02` — Consultar Termos de Uso e Política de Privacidade (LGPD)
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 1 | **Dados:** `legalPage` (Sanity)
- **História:** Como **Cliente Final (P1)**, quero acessar os Termos de Uso e a Política de Privacidade antes de comprar, para entender as regras de download, estorno e tratamento dos meus dados.
- **Critérios de Aceite:**
  - **Dado** que acesso o rodapé ou o checkout, **quando** clico em `/termos-de-uso` ou `/politica-de-privacidade`, **então** o conteúdo gerenciado no Sanity é exibido corretamente.

#### `US-03` — Inicializar ambiente com arquivo seed padrão do Sanity
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 7 | **Dados:** `siteSettings`, `homePage`, `category`, `product`, `legalPage`
- **História:** Como **Desenvolvedor (P3)**, quero executar um comando de seed versionado no repositório, para subir qualquer ambiente (local ou staging) com conteúdo padrão sem cadastrar tudo manualmente.
- **Critérios de Aceite:**
  - **Dado** um dataset vazio do Sanity, **quando** executo `pnpm sanity:seed`, **então** `siteSettings`, `homePage`, categorias, produtos de exemplo e páginas legais são criados.
  - **Dado** que executo `pnpm sanity:seed` uma segunda vez, **quando** o script finaliza, **então** nenhum documento é duplicado (execução idempotente via `_id` determinístico).

---

### Épico 2 — Identidade e Wallet Transparente (thirdweb)

#### `US-04` — Login sem fricção com criação automática de wallet
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 2 | **Dados:** `USERS` (D1) + thirdweb
- **História:** Como **Cliente Final (P1)**, quero entrar usando meu e-mail, Google ou passkey sem precisar instalar MetaMask, para comprar e acessar meus produtos de forma simples.
- **Critérios de Aceite:**
  - **Dado** que clico em "Entrar" e escolho e-mail/Google/passkey, **quando** concluo a autenticação, **então** o thirdweb provisiona/recupera minha In-App Wallet automaticamente e assina o payload SIWE.
  - **Dado** que a assinatura SIWE é validada pelo Worker, **quando** o login termina, **então** recebo um cookie JWT `HttpOnly`, `Secure`, `SameSite=Lax` e meu registro é criado/atualizado em `users` no D1.

#### `US-05` — Manter sessão segura e realizar logout
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 2 | **Dados:** `USERS`
- **História:** Como **Cliente Final (P1)**, quero permanecer logado enquanto navego e poder sair da minha conta quando quiser, para proteger o acesso aos meus downloads em dispositivos compartilhados.
- **Critérios de Aceite:**
  - **Dado** que estou autenticado, **quando** clico em "Sair", **então** o cookie de sessão é invalidado/removido e requisições subsequentes a `/api/download/:slug` retornam `401 Unauthorized`.

---

### Épico 3 — Compra e Liberação de Produto Digital

#### `US-06` — Finalizar compra de produto digital
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 3 | **Dados:** `ORDERS`, `ORDER_ITEMS`, `SANITY_PRODUCT`
- **História:** Como **Cliente Final (P1)**, quero pagar por um produto digital de forma rápida e segura, para liberar o arquivo na minha biblioteca logo após a confirmação.
- **Critérios de Aceite:**
  - **Dado** que estou autenticado e clico em "Comprar", **quando** o checkout é iniciado, **então** o Worker lê o preço oficial no Sanity (ignorando qualquer valor vindo do cliente), cria um registro `orders` com `status = pending` e retorna a sessão do gateway de pagamento.

#### `US-07` — Liberação automática e idempotente pós-webhook de pagamento
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 3 | **Dados:** `ORDERS`, `ENTITLEMENTS`
- **História:** Como **Administrador (P2)**, quero que a licença do produto seja liberada apenas após confirmação autenticada do gateway de pagamento, para evitar fraudes e duplicações.
- **Critérios de Aceite:**
  - **Dado** que o gateway envia um webhook com assinatura inválida, **quando** o Worker recebe a requisição, **então** responde `401` e não altera o banco.
  - **Dado** um webhook válido de pagamento aprovado, **quando** processado, **então** `orders.status` muda para `paid` e um registro em `entitlements` é criado com `status = active` e `max_downloads = 5`.
  - **Dado** que o mesmo webhook (`provider_order_id`) chega duas vezes, **quando** reprocessado, **então** o sistema responde `200 OK` sem criar um segundo `entitlement`.

#### `US-08` — Emissão de recibo/licença on-chain (ERC-1155)
- **Fase:** `Fase 1 — Operação` | **Fluxo:** Fluxo 3 | **Dados:** `ENTITLEMENTS` + QuickNode RPC
- **História:** Como **Cliente Final (P1)**, quero receber o recibo/licença ERC-1155 na minha wallet após a compra, para ter comprovação verificável da minha aquisição.
- **Critérios de Aceite:**
  - **Dado** que o pagamento foi confirmado e o produto possui `tokenId`, **quando** o mint é concluído via QuickNode RPC, **então** `entitlements.token_id` e `entitlements.tx_hash` são gravados no D1.

---

### Épico 4 — Minha Biblioteca e Download Seguro (Cloudflare Worker + R2)

#### `US-09` — Visualizar produtos comprados e cota restante
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS`, `SANITY_PRODUCT`
- **História:** Como **Cliente Final (P1)**, quero acessar "Minha Biblioteca" e ver todos os produtos que comprei junto com quantos downloads ainda tenho disponíveis, para baixar quando precisar.
- **Critérios de Aceite:**
  - **Dado** que estou autenticado e possuo `entitlements` ativos, **quando** abro "Minha Biblioteca", **então** vejo lista de produtos, botão "Baixar" e indicador `download_count / max_downloads`.

#### `US-10` — Baixar produto autenticado via endpoint próprio
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS`, `DOWNLOAD_LOGS`, `R2_OBJECT`
- **História:** Como **Cliente Final (P1)**, quero clicar em "Baixar" e receber o arquivo diretamente no meu dispositivo, sem ser redirecionado para telas externas do Google Drive.
- **Critérios de Aceite:**
  - **Dado** que tenho `entitlement` ativo e `download_count < max_downloads`, **quando** acesso `GET /api/download/:slug`, **então** o Worker faz streaming direto do R2 com `Content-Disposition: attachment` e `Cache-Control: private, no-store`, incrementa `download_count` e registra o evento em `download_logs`.

#### `US-11` — Bloqueio de link compartilhado por terceiros
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS`, `DOWNLOAD_LOGS`
- **História:** Como **Administrador (P2)**, quero que links de download copiados e enviados para terceiros não funcionem, para impedir pirataria por compartilhamento de URL.
- **Critérios de Aceite:**
  - **Dado** que um terceiro abre a URL `/api/download/:slug` sem estar logado, **quando** o Worker processa a requisição, **então** retorna `401 Unauthorized` e registra `denied` (`unauthenticated`).
  - **Dado** que outro usuário logado (que não comprou o produto) abre a mesma URL, **quando** o Worker processa, **então** retorna `403 Forbidden` e registra `denied` (`no_entitlement`).

#### `US-12` — Retomada de download em mobile (`HTTP Range`) sem punir a cota
- **Fase:** `Fase 1 — Operação` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS` + KV (`dl_window`)
- **História:** Como **Cliente Final (P1)**, quero que o download no celular possa retomar em caso de oscilação de internet sem consumir vários downloads da minha cota, para não ser bloqueado injustamente.
- **Critérios de Aceite:**
  - **Dado** que meu navegador faz múltiplas requisições `Range` dentro de 10 minutos, **quando** a chave `dl_window` no KV está ativa, **então** `download_count` é incrementado apenas 1 vez para aquela sessão de download.

#### `US-13` — Personalização do arquivo com marca d'água social e forense
- **Fase:** `Fase 2 — Anti-Vazamento` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS`, `R2_OBJECT`
- **História:** Como **Administrador (P2)**, quero que PDFs e ZIPs baixados carreguem uma identificação discreta e rastreável do pedido, para desestimular rateios e identificar a origem de vazamentos.
- **Critérios de Aceite:**
  - **Dado** que um cliente baixa um PDF elegível, **quando** o arquivo é entregue, **então** contém rodapé discreto com e-mail mascarado + ID do pedido e metadado XMP assinado com HMAC, preservando legibilidade e impressão normal.

---

### Épico 5 — Estornos, Suporte e Auditoria

#### `US-14` — Revogação automática de acesso em estorno ou chargeback
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 5 | **Dados:** `ORDERS`, `ENTITLEMENTS`, `DOWNLOAD_LOGS`
- **História:** Como **Administrador (P2)**, quero que o acesso ao download seja revogado automaticamente assim que um pedido for estornado ou contestado, para evitar prejuízo.
- **Critérios de Aceite:**
  - **Dado** um webhook assinado de estorno/chargeback, **quando** processado, **então** `orders.status` muda para `refunded`/`chargeback`, `entitlements.status` muda para `revoked` e qualquer tentativa futura de download retorna `403 Forbidden`.
  - **Dado** que o acesso foi revogado, **quando** consulto `download_logs`, **então** o histórico anterior permanece intacto para auditoria e defesa de chargeback.

#### `US-15` — Reajuste manual de cota de download pelo suporte
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 4 | **Dados:** `ENTITLEMENTS`
- **História:** Como **Administrador (P2)**, quero poder aumentar `max_downloads` de um cliente legítimo que trocou de dispositivo ou perdeu o arquivo, para manter um bom atendimento sem abrir brecha geral.
- **Critérios de Aceite:**
  - **Dado** um cliente com `download_count == max_downloads`, **quando** o suporte incrementa `max_downloads` no registro do `entitlement`, **então** o cliente volta a conseguir baixar imediatamente.

#### `US-16` — Auditoria de downloads e alerta de comportamento anômalo
- **Fase:** `Fase 1 — Operação` | **Fluxo:** Fluxo 4 | **Dados:** `DOWNLOAD_LOGS`
- **História:** Como **Administrador (P2)**, quero visualizar relatórios de downloads e ser alertado quando um mesmo pedido apresentar acessos de múltiplos IPs/países em curto intervalo, para agir rapidamente contra abuso.
- **Critérios de Aceite:**
  - **Dado** que um `entitlement` registra downloads de mais de 3 IPs/países distintos em 24h, **quando** a verificação roda, **então** o pedido é sinalizado para revisão administrativa.

---

### Épico 6 — Backoffice Criativo e Pipeline Google Drive -> R2 -> Sanity

#### `US-17` — Organizar arquivos no Google Drive por `slug` com rascunhos isolados
- **Fase:** `Fase 0 — MVP` | **Fluxo:** Fluxo 6 | **Dados:** Google Drive (`mitfofuras-produtos/<slug>/`)
- **História:** Como **Criador (P2)**, quero organizar cada produto em uma pasta com o mesmo `slug` do Sanity e manter meus rascunhos em `_rascunhos/`, para trabalhar no Drive sem risco de publicar arquivos inacabados.
- **Critérios de Aceite:**
  - **Dado** que coloco arquivos em `mitfofuras-produtos/<slug>/_rascunhos/`, **quando** a sincronização executa, **então** esses arquivos são completamente ignorados e não vão para o R2.

#### `US-18` — Sincronizar Google Drive -> R2 -> Sanity via GitHub Actions
- **Fase:** `Fase 1 — Operação` *(pode ser antecipada para Fase 0 se desejado)* | **Fluxo:** Fluxo 6 | **Dados:** `SANITY_PRODUCT`, `R2_OBJECT`, `SYNC_RUNS`
- **História:** Como **Criador / Desenvolvedor (P2/P3)**, quero disparar uma pipeline no GitHub Actions (para 1 `slug` específico ou todos) que copie arquivos novos/alterados do Drive para o R2 privado e atualize os metadados no Sanity, para eliminar uploads manuais repetitivos.
- **Critérios de Aceite:**
  - **Dado** que disparo `sync-drive-to-r2.yml` via `workflow_dispatch`, **quando** o job conclui, **então** apenas arquivos novos/modificados são transferidos para `produtos/<slug>/<arquivo>` no R2 usando Service Account *read-only*.
  - **Dado** que o produto existe no Sanity com o mesmo `slug`, **quando** o sync finaliza, **então** `r2Key`, `fileSizeBytes`, `checksumSha256` e `syncedAt` são atualizados e um resumo de conferência (incluindo pastas órfãs ou produtos sem arquivo) é exibido no *Job Summary*.

---

## 3. Resumo de Priorização por Fase (Roadmap)

| Fase | Histórias Incluídas | Objetivo da Entrega |
| --- | --- | --- |
| **Fase 0 — MVP Enxuto** | `US-01`, `US-02`, `US-03`, `US-04`, `US-05`, `US-06`, `US-07`, `US-09`, `US-10`, `US-11`, `US-14`, `US-15`, `US-17` | Loja no ar com seed do Sanity, login/wallet thirdweb, venda com liberação segura, download autenticado do R2 privado (bloqueando compartilhamento de link) e revogação em estorno. |
| **Fase 1 — Operação e Escala** | `US-08`, `US-12`, `US-16`, `US-18` | Pipeline automatizada `Drive -> R2 -> Sanity` (`rclone`), suporte a `HTTP Range` (mobile), alertas de anomalia e emissão opcional de licença on-chain ERC-1155 via QuickNode. |
| **Fase 2 — Anti-Vazamento** | `US-13` | Social + Forensic Watermarking em PDFs e ZIPs para rastreabilidade pós-download. |
