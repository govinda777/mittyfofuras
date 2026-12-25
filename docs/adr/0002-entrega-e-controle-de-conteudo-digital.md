# ADR-0002: Entrega, Controle de Download e Proteção contra Compartilhamento de Conteúdo Digital

- **Status:** Proposta (Evolução Futura — V1 / V2)
- **Data:** 2026-12-22
- **Decisores:** Equipe `mittyfofuras`
- **ADRs Relacionadas:**
  - [ADR-0003 — V0: Site Vitrine com Checkout via WhatsApp (Vigente no Presente)](./0003-v0-vitrine-e-checkout-via-whatsapp.md)
  - [ADR-0001 — Arquitetura Geral e Stack do Projeto](./0001-arquitetura-geral-do-projeto.md)

> **Escopo Vigente:** No **V0**, a entrega do link do Google Drive continua manual pelo WhatsApp da Andreia (Mit), conforme a [ADR-0003](./0003-v0-vitrine-e-checkout-via-whatsapp.md). Esta ADR documenta a evolução técnica de proteção e automação de entrega para **V1 / V2**.

---

## 1. Contexto

O **mittyfofuras** vende produtos digitais cujos arquivos originais encontram-se atualmente armazenados no **Google Drive**. Como o produto é um bem digital, surge um problema clássico de e-commerce de mídia:

- Precisamos **controlar a capacidade do cliente baixar o conteúdo** (apenas quem comprou, dentro de uma política justa de downloads e com revogação em caso de reembolso/chargeback).
- Precisamos **impedir ou desestimular o compartilhamento de links** e a redistribuição indevida dos arquivos.
- A solução precisa ser **eficiente operacionalmente**, escalável em picos de venda, compatível com a stack escolhida (Cloudflare, Sanity, thirdweb, QuickNode, GitHub Actions) e **sem prejudicar a experiência do comprador legítimo**.

---

## 2. Fundamentação na Literatura (Modelo de Ameaças)

A literatura consolidada de segurança de bens digitais, controle de acesso e proteção de direitos autorais — incluindo estudos sobre o *Analog Hole*, marcas d'água digitais (*Cox et al., Digital Watermarking and Steganography*), *Traitor Tracing* / *Collusion-Secure Fingerprinting* (*Boneh & Shaw*), diretrizes da *OWASP API Security* e a experiência prática de mercado com *Social DRM* (adotada por editoras e plataformas digitais como O'Reilly, Pragmatic Programmers e Leanpub) — estabelece uma premissa fundamental:

> **Nenhum arquivo entregue para download local pode ser 100% imune à cópia.** Se o comprador legítimo consegue abrir, imprimir ou usar o arquivo offline, ele pode tecnicamente copiá-lo ou re-hospedá-lo.

Por isso, a literatura separa o problema em **dois vetores de ataque distintos**, tratados em camadas (*Defense-in-Depth*):

1. **Vetor 1 — Pirataria de Link (*Link Sharing* / *Hotlinking*):** o cliente copia a URL de download e publica em grupos de WhatsApp, Telegram ou fóruns.
   - **Mitigação técnica (~99% eficaz):** eliminar URLs públicas permanentes; exigir autenticação ativa; usar tokens de uso único ou curtíssima duração; aplicar cotas atômicas de download; monitorar anomalias (múltiplos IPs/países) e revogar acesso automaticamente em estornos.
2. **Vetor 2 — Redistribuição Pós-Download (*File Leakage*):** o cliente baixa o arquivo uma única vez e envia o arquivo em si para terceiros.
   - **Mitigação por Atrito + Dissuasão + Rastreabilidade (*Traitor Tracing*):**
     - **Social Watermarking (Social DRM):** estampar de forma discreta dados identificáveis do comprador (ex.: e-mail mascarado e número do pedido) no documento. A literatura e dados de mercado mostram que isso reduz drasticamente o compartilhamento casual sem gerar o atrito e o alto custo de suporte de DRMs rígidos.
     - **Forensic Watermarking (Fingerprinting):** embutir um identificador criptográfico (HMAC de `orderId` + `walletAddress`) em metadados do arquivo (XMP/Info em PDF, chunks `tEXt`/`iTXt` em PNG, comentário de arquivo ZIP) ou marca d'água invisível robusta, permitindo provar a origem de um vazamento.

---

## 3. Diagnóstico: Por que NÃO usar o Google Drive como Servidor de Entrega

Manter o Google Drive como camada de entrega direta ao cliente (seja por link compartilhado ou via Google Drive API em tempo real) introduz riscos estruturais conhecidos:

- **Limites de ACL por arquivo:** conceder permissão por e-mail via Drive API exige que o comprador tenha conta Google e esbarra no limite de permissões diretas por item do Google Drive, quebrando exatamente quando um produto vende bem.
- **Bloqueios automáticos de tráfego:** o Google Drive aplica limites dinâmicos de download em arquivos populares, exibindo o erro *"Too many users have viewed or downloaded this file recently"* durante campanhas ou lançamentos.
- **Quotas da Drive API e Termos de Serviço:** chamadas concorrentes geram erros `403`/`429` (*rate limit*), além do risco de suspensão de conta ao utilizar o Google Drive como CDN comercial.
- **Experiência e segurança precárias:** expõe telas/avisos do Google, dificulta telemetria por pedido e não oferece controle fino de cota ou marca d'água por comprador.

### Papel correto do Google Drive nesta arquitetura

O Google Drive continua sendo excelente como **Backoffice de Produção (Origem Criativa)**: a equipe cria, revisa e organiza os arquivos mestres no Drive, e um pipeline controlado publica versões imutáveis para um bucket **Cloudflare R2 100% privado**. O cliente final **nunca** interage com o Google Drive nem conhece o `driveFileId`.

---

## 4. Alternativas Arquiteturais Analisadas

### Alternativa 1 — Entrega Direta via Google Drive API (ACL por E-mail ou Proxy pelo Worker)

- **Funcionamento:** arquivos permanecem apenas no Google Drive. Após a compra, o Worker adiciona o e-mail do comprador como leitor no arquivo (ACL) ou faz proxy streamando os bytes da Drive API para o cliente.
- **Prós:** zero migração de arquivos; edições no Drive refletem imediatamente.
- **Contras:** limites rígidos de ACL e quotas da Drive API (`403`/`429`); exige conta Google (modo ACL); alta latência (duplo salto Drive -> Worker -> Cliente); risco de bloqueio de download em picos de venda; impossibilidade prática de escalar com marca d'água.
- **Veredito:** **Rejeitada para produção** (viável apenas em teste manual com poucas dezenas de vendas).

---

### Alternativa 2 — Ingestão Drive -> Cloudflare R2 Privado + Presigned URLs Efêmeras

- **Funcionamento:** pipeline de publicação copia o arquivo do Google Drive para o **Cloudflare R2 privado**. Quando o cliente autenticado (JWT thirdweb) clica em "Baixar", o Worker valida o entitlement (D1 / QuickNode), decrementa a cota e gera uma **Presigned URL S3/R2 válida por 60 a 120 segundos** (usando `aws4fetch`), redirecionando o cliente para download direto do R2.
- **Prós:** taxa zero de egress no R2; suporta arquivos gigantes (até 5 TiB) sem passar bytes pelo Worker; escala globalmente; links expirados em poucos minutos.
- **Contras:** durante a janela de 60–120s, a URL assinada funciona fora da sessão autenticada caso seja copiada imediatamente; não aplica marca d'água dinâmica; não dá controle preciso se o download foi interrompido ou concluído.
- **Veredito:** **Boa opção complementar para arquivos muito grandes (> 500 MB)** onde o streaming via Worker possa sofrer timeout.

---

### Alternativa 3 — Ingestão Drive -> Cloudflare R2 Privado + Worker Gatekeeper (Streaming Autenticado + Token Single-Use + Cota Atômica)

- **Funcionamento:** arquivos ficam em bucket **R2 100% privado** (sem acesso público nem presigned URLs expostas). O download ocorre exclusivamente em `GET /api/downloads/:token`:
  1. O cliente autenticado na "Minha Biblioteca" solicita um download; o Worker verifica o cookie JWT (`thirdweb Auth`), confirma que o entitlement está ativo no **D1** (sem estorno/chargeback) e, quando aplicável, valida a posse do ERC-1155 via **QuickNode** (com cache curto no KV).
  2. Um **Durable Object** (ou transação atômica no D1) verifica a cota restante (ex.: 5 downloads por produto) e emite um token *single-use* vinculado à sessão/IP, com TTL de 30 segundos.
  3. Ao iniciar `GET /api/downloads/:token`, o Worker valida o cookie de sessão + token, registra telemetria (`ip`, `country`, `asn`, `userAgent`, `timestamp`) e faz **streaming direto** do objeto R2 (`object.body` via Web Streams API) com cabeçalhos `Content-Disposition: attachment` e `Cache-Control: private, no-store`.
- **Atenção técnica obrigatória (`HTTP Range` / `206 Partial Content`):** navegadores móveis e gerenciadores de download frequentemente fazem múltiplas requisições `Range` para um único download. A contabilização da cota deve considerar uma **sessão de download** (janela de 10–15 minutos para o mesmo `downloadSessionId`), e não cada requisição HTTP `206`, evitando consumir toda a cota do cliente em um único arquivo.
- **Prós:** **link compartilhado é 100% inútil** (exige cookie da sessão autenticada da wallet e token já consumido); zero egress do R2; streaming sem carregar o arquivo inteiro em RAM; controle exato de cota, alertas de anomalia (múltiplos IPs/países) e revogação instantânea em estornos.
- **Contras:** não impede redistribuição do arquivo após baixado (Vetor 2).
- **Veredito:** **Melhor custo-benefício para o MVP (Fase 1).**

---

### Alternativa 4 — Alternativa 3 + Social & Forensic Watermarking Dinâmico (*Traitor Tracing* / *Social DRM*)

- **Funcionamento:** mantém integralmente o Worker Gatekeeper e as proteções de link da **Alternativa 3**, adicionando personalização e rastreabilidade ao próprio arquivo entregue:
  - **PDFs:** inserção de rodapé discreto (*Social Watermark*, ex.: *"Licenciado para jo***@email.com — Pedido #1042"*) + metadados XMP/PDF Info com assinatura HMAC (*Forensic Watermark*).
    - *PDFs leves (até ~15–20 MB):* processamento on-the-fly no Worker com `pdf-lib` (respeitando o limite padrão de 128 MB de RAM do Worker).
    - *PDFs pesados (> 20 MB):* processamento assíncrono pós-compra via **Cloudflare Queues** + worker/serviço dedicado, gravando a cópia personalizada em prefixo temporário no R2 com regra de expiração automática (*lifecycle* de 24h).
  - **ZIPs (kits digitais / pacotes de artes):** inclusão de arquivo `LICENCA.txt` personalizado + comentário do cabeçalho ZIP assinado com HMAC (e PDFs internos carimbados quando aplicável).
  - **Imagens (PNG/JPG):** injeção de chunks `tEXt`/`iTXt` (PNG) ou metadados EXIF/XMP (JPEG) com assinatura HMAC; para ativos de altíssimo valor, possibilidade de marca d'água invisível robusta (DWT-SVD) em serviço assíncrono.
- **Prós:** protege contra **ambos os vetores** (compartilhamento de link *e* vazamento pós-download); excelente UX para clientes honestos (sem instaladores ou DRM restritivo; arquivos continuam imprimíveis e utilizáveis normalmente); gera prova técnica em caso de rateio/pirataria.
- **Contras:** maior complexidade de engenharia; exige cuidado com limites de memória/CPU dos Workers para arquivos grandes.
- **Veredito:** **Arquitetura-alvo recomendada (Fase 2).**

---

### Alternativa 5 — Consumo Sem Download (Streaming / Visualizador Web / DRM Rígido)

- **Funcionamento:** o cliente nunca recebe o arquivo bruto. Vídeos são entregues via Cloudflare Stream (HLS com tokens assinados), documentos via visualizador web autenticado (PDF.js em `<canvas>` com overlay dinâmico de e-mail/CPF), ou DRM comercial (Widevine/FairPlay/Adobe ADEPT).
- **Prós:** maior barreira contra cópia direta do arquivo original.
- **Contras:** **inviável se o produto precisar ser impresso, cortado ou editado offline** (ex.: papelaria personalizada, moldes, arquivos SVG/Studio, kits gráficos); alto custo de licenciamento em DRM comercial; experiência ruim para clientes legítimos; ainda vulnerável ao *Analog Hole* (captura de tela).
- **Veredito:** **Aplicável apenas a produtos estritamente de consumo online** (ex.: vídeo-aulas ou apostilas somente leitura), não como solução única para bens digitais baixáveis.

---

## 5. Matriz Comparativa das Alternativas

| Critério | Alt. 1 (Drive API) | Alt. 2 (R2 + Presigned URL) | Alt. 3 (R2 + Worker Gatekeeper) | Alt. 4 (Alt. 3 + Watermarking) | Alt. 5 (Sem Download / DRM) |
| --- | --- | --- | --- | --- | --- |
| **Bloqueio de link compartilhado** | Baixo | Alto (expira em 60–120s) | **Muito Alto** (sessão + token único) | **Muito Alto** (sessão + token único) | Muito Alto |
| **Rastreabilidade pós-download** | Nenhuma | Nenhuma | Baixa (apenas log de quem baixou) | **Alta** (Social + Forensic) | Média (overlay/stream) |
| **UX do cliente legítimo** | Ruim | Excelente | Excelente | Excelente | Ruim (se precisar imprimir/usar offline) |
| **Escala e Quotas** | Crítica (bloqueios do Drive) | Excelente | Excelente | Muito Boa (com fila para arquivos pesados) | Boa |
| **Arquivos muito grandes (> 500 MB)** | Ruim | **Excelente** (até 5 TiB) | Boa (streaming; atenção a timeouts) | Requer processamento assíncrono | Excelente (vídeo via Stream) |
| **Custo operacional** | Baixo (com risco de bloqueio) | Muito Baixo (R2 zero egress) | Muito Baixo (R2 zero egress) | Baixo | Médio a Alto |
| **Complexidade de implementação** | Baixa | Baixa | Média | Média-Alta | Alta |

---

## 6. Decisão Recomendada (Estratégia Evolutiva: Fase 0 -> Fase 1 -> Fase 2)

Adotar uma estratégia **incremental**, desacoplando imediatamente o Google Drive da entrega comercial e estabelecendo **uma fronteira única desde o Dia 1**:

> **Princípio-chave:** o botão "Baixar" do cliente **nunca** aponta para um link do Google Drive nem do Sanity — ele sempre chama um endpoint próprio (ex.: `GET /api/download/:productId`). Assim, evoluímos as camadas de proteção por trás dessa mesma rota sem retrabalho no frontend nem impacto para o comprador.

### 6.1. Fase 0 — MVP Enxuto (colocar no ar rápido, sem overengineering)
- **Armazenamento:** 1 bucket **Cloudflare R2 privado** (zero egress). No Dia 1, o upload pode ser manual pelo painel da Cloudflare (ou já usando o workflow básico `sync-drive-to-r2.yml` da seção 6.4), salvando apenas o `r2Key` no produto no Sanity.
- **Banco de controle (Cloudflare D1 — 2 tabelas simples):**
  - `purchases`: `wallet_address`, `product_id`, `status` (`active` | `revoked`), `download_count`, `max_downloads` (ex.: `5`).
  - `download_logs`: `purchase_id`, `ip`, `created_at` (auditoria básica).
- **Entrega (1 rota no Worker: `GET /api/download/:productId`):**
  1. Valida o cookie de sessão autenticado do **thirdweb Auth** (`HttpOnly`).
  2. Verifica no **D1** se existe `purchase` ativa (`status = 'active'`) e `download_count < max_downloads`.
  3. Incrementa `download_count` e faz **streaming direto do R2** (`env.BUCKET.get(r2Key)`) com `Content-Disposition: attachment` e `Cache-Control: private, no-store`.
- **O que fica explicitamente fora do MVP:** Durable Objects, tokens *single-use* separados, watermarking, Cloudflare Queues e consulta RPC on-chain a cada clique.

### 6.2. Fase 1 — Evolução Operacional (conforme o catálogo e as vendas crescerem)
- **Janela de download para `HTTP Range` (mobile):** chave temporária no **Cloudflare KV** (TTL de 10 minutos) para que retomadas/partes `206 Partial Content` no celular contem como **1 único download** na cota.
- **Pipeline automatizada `Google Drive -> R2 -> Sanity`:** ativação completa do workflow `sync-drive-to-r2.yml` no GitHub Actions com `rclone` + atualização automática de metadados no Sanity (detalhada na seção 6.4).
- **Alertas simples de anomalia:** sinalizar pedidos com downloads oriundos de múltiplos IPs/cidades distintos em curto intervalo.

### 6.3. Fase 2 — Maturidade Anti-Vazamento (Alternativa 4, sob demanda)
- **Social + Forensic Watermarking** apenas nos formatos que realmente justificarem o investimento (ex.: rodapé discreto com e-mail mascarado + nº do pedido em PDFs via `pdf-lib`, ou `LICENCA.txt` + comentário ZIP assinado com HMAC).
- **Durable Objects** apenas se o volume concorrente gerar contenção de escrita no D1.
- **Fallback de Presigned URL curta (60s)** apenas se o catálogo passar a incluir arquivos gigantes (> 500 MB).

---

### 6.4. Pipeline de Ingestão (`Google Drive -> GitHub Actions -> R2 -> Sanity`)

Para manter o **Google Drive** como origem criativa de forma simples e organizada (sem copiar `driveFileId` manualmente):

#### Convenção de pastas no Google Drive
Usar o **`slug` do produto no Sanity** como nome da pasta:

```text
mittyfofuras-produtos/              <-- Única pasta compartilhada com a Service Account (somente leitura)
  ├── kit-pascoa-fofo/            <-- Nome exato do `slug` no Sanity
  │     ├── kit-pascoa-fofo.zip   <-- Arquivo final entregue ao cliente
  │     └── _rascunhos/           <-- Prefixo `_` = ignorado pela pipeline
  ├── planner-2026/
  │     └── planner-2026.pdf
  └── _arquivo-morto/             <-- Ignorado pela pipeline
```

#### Fluxo do workflow `sync-drive-to-r2.yml` (GitHub Actions)

```mermaid
flowchart LR
    A["Google Drive (mittyfofuras-produtos/slug/)"] -->|"Service Account (Somente Leitura)"| B["GitHub Actions (sync-drive-to-r2.yml)"]
    B -->|"1. Sync incremental (rclone)"| C["Cloudflare R2 (Bucket Privado)"]
    B -->|"2. Atualiza r2Key, tamanho e hash pelo slug"| D["Sanity CMS"]
    C -->|"3. Streaming autenticado"| E["Cloudflare Worker (/api/download/slug)"]
    E --> F["Cliente (Minha Biblioteca)"]
```

1. **Segurança (privilégio mínimo):** criar uma **Google Cloud Service Account** adicionada apenas na pasta `mittyfofuras-produtos/` com permissão **Leitor (`Viewer`)**. Segredos isolados no GitHub Actions: `GDRIVE_SA_JSON`, credenciais R2 restritas ao bucket e `SANITY_API_TOKEN`.
2. **Disparo controlado (Trigger):** disparo manual (`workflow_dispatch`, com input opcional de `slug` para sincronizar apenas 1 produto ou vazio para todos) + agendamento opcional (`cron` diário). *Evolução futura de UX:* botão "Sincronizar do Drive" direto no Sanity Studio chamando `workflow_dispatch` via API do GitHub.
3. **Sincronização incremental (`rclone`):** o `rclone` ignora `_*/**`, compara tamanho/hash e transfere apenas arquivos novos ou modificados para `produtos/<slug>/<arquivo>` no **Cloudflare R2 privado**.
4. **Vínculo e validação no Sanity:** script curto em Node/TS atualiza automaticamente os campos técnicos do produto correspondente pelo `slug` (`r2Key`, `fileSizeBytes`, `checksumSha256`, `syncedAt`) e publica um resumo no *Job Summary* do GitHub Actions apontando pastas órfãs no Drive ou produtos no Sanity sem arquivo.

#### Cuidados práticos da pipeline
- **Arquivos nativos do Google (Docs/Slides/Sheets):** manter na pasta apenas arquivos exportados (`.pdf`, `.zip`, `.png`, `.svg`), evitando documentos nativos do Google Docs.
- **Múltiplos arquivos num mesmo kit:** adotar uma regra única — ou o time sobe 1 `.zip` pronto na pasta do Drive, ou a pipeline compacta automaticamente múltiplos arquivos em `<slug>.zip`.
- **Evolução para versionamento imutável:** ao atualizar produtos com tráfego alto, salvar no R2 com hash curto no caminho (`produtos/<slug>/<hash>/<arquivo>`) e atualizar o `r2Key` no Sanity atomicamente, evitando sobrescrever downloads em andamento.

---

## 7. Fluxo de Entrega Segura (Sequência)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant App as Minha Biblioteca
    participant W as Worker Gatekeeper
    participant D1 as Cloudflare D1 / KV
    participant QN as QuickNode RPC
    participant DO as Durable Object (Cota)
    participant R2 as Cloudflare R2 (Privado)

    C->>App: Clica em Baixar produto
    App->>W: POST /api/downloads/request (cookie JWT)
    W->>D1: Verifica entitlement ativo e sem estorno
    opt Validacao On-Chain (cache miss KV)
        W->>QN: balanceOf(walletAddress, tokenId)
    end
    W->>DO: Valida cota restante e gera token single-use (TTL 30s)
    DO-->>W: Token + downloadSessionId
    W-->>App: Retorna URL temporaria /api/downloads/:token

    App->>W: GET /api/downloads/:token (cookie JWT + Range opcional)
    W->>DO: Valida sessao, consome token e vincula janela Range
    W->>R2: get(r2ObjectKey)
    R2-->>W: Stream do arquivo privado
    Note over W: Fase 2: aplica Social e Forensic Watermark
    W->>D1: Registra log de auditoria (IP, pais, timestamp) via waitUntil
    W-->>C: Stream (Content-Disposition: attachment, Cache-Control: private, no-store)
```

---

## 8. Pontos em Aberto para Fechar a Decisão

1. **Formatos e tamanhos reais dos arquivos:** quais extensões existem hoje no Google Drive (PDF, PNG, SVG, Studio/Silhouette, ZIP, vídeo) e qual o tamanho médio/máximo por produto? Isso define se o watermarking da Fase 2 será síncrono no Worker ou assíncrono em fila.
2. **Modo de uso pelo cliente:** todos os produtos exigem download local (ex.: impressão, corte, uso offline) ou existe algum conteúdo destinado apenas a consumo online?
3. **Política comercial de cota e estorno:** quantos downloads por compra serão permitidos por padrão (ex.: 5 downloads, com possibilidade de reset pelo suporte) e como a política de reembolso será tratada frente ao CDC (art. 49) e à LGPD (aviso transparente sobre marca d'água com dados do comprador)?
