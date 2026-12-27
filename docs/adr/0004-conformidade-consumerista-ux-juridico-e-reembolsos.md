# ADR-0004: Conformidade Consumerista (CDC / Decreto 7.962/2013), UX Jurídico e Política de Reembolsos

- **Status:** Aceita (V0 implementado + Governança para V1 / V2)
- **Data:** 2026-12-27
- **Decisores:** Equipe `Mittyfofuras Papelaria Digital` (MEI)
- **ADRs Relacionadas:**
  - [ADR-0003 — V0: Site Vitrine com Checkout via Mensagem Formatada no WhatsApp](./0003-v0-vitrine-e-checkout-via-whatsapp.md)
  - [ADR-0002 — Entrega, Controle de Download e Proteção contra Compartilhamento](./0002-entrega-e-controle-de-conteudo-digital.md)
  - [ADR-0001 — Arquitetura Geral e Stack do Projeto](./0001-arquitetura-geral-do-projeto.md)

---

## 1. Contexto

O e-commerce **Mittyfofuras Papelaria Digital** (operado como **MEI — Razão Social e CNPJ em atualização**) comercializa arquivos digitais para plotter/papercraft (`.studio3`, `.svg`, `.dxf`, `.pdf`, `.png`, `.zip`), com perspectiva de evolução para clubes de assinatura recorrentes e eventuais produtos físicos/híbridos.

Uma auditoria de conformidade consumerista (CDC — Lei nº 8.078/1990, Decreto do E-commerce nº 7.962/2013 e LGPD — Lei nº 13.709/2018), UX Jurídico e operações identificou **risco crítico** no estado atual do V0:

1. **Ausência de Política de Trocas, Devoluções, Cancelamentos e Reembolsos:** não há rota dedicada nem cláusulas correspondentes nos Termos de Uso.
2. **Omissão de identificação obrigatória (Decreto 7.962/2013, art. 2º):** o rodapé e as páginas legais não exibem razão social (MEI), CNPJ, endereço físico e horário de atendimento.
3. **Ausência de regras formais de arrependimento (7 dias — CDC, art. 49) e garantia legal (CDC, art. 18):** falta definição clara sobre contagem de prazo, estorno (Pix e cartão), revogação de acesso e garantia contra arquivos corrompidos ou incompatíveis com o anunciado.
4. **Lacunas de UX pré-contratual (Decreto 7.962/2013, art. 4º):** ausência de sumário pré-contratual consolidado, requisitos técnicos de software/equipamento por produto e registro de ciência dos Termos/Políticas antes da finalização do pedido.
5. **Preparação para V1/V2:** mecanismos planejados na [ADR-0002](./0002-entrega-e-controle-de-conteudo-digital.md) (cota de `max_downloads = 5`, revogação via webhook e *Social/Forensic Watermarking*) e futuros clubes de assinatura exigem transparência prévia para não configurarem cláusula abusiva ou violação à LGPD.

---

## 2. Decisão

Adotar uma arquitetura de **Conformidade Consumerista e UX Jurídico por Design**, estruturada em 6 pilares aplicáveis desde o **V0** e extensíveis para **V1/V2**:

### 2.1. Identificação Ostensiva do Fornecedor (Decreto 7.962/2013, art. 2º)
- Expandir o schema `siteSettings` no Sanity CMS (`sanity/schemaTypes/siteSettings.ts`) com os campos estruturados:
  - `legalName` (Nome Fantasia / Razão Social MEI — ex.: `Mittyfofuras Papelaria Digital`)
  - `cnpj` (CNPJ formatado)
  - `physicalAddress` (Endereço físico completo)
  - `serviceHours` (Horário de atendimento)
- Exibir essas informações de forma permanente e legível no rodapé (`src/components/Footer.tsx`) e no cabeçalho das páginas legais, juntamente com o e-mail de suporte (`contato@mittyfofuras.com.br`) e WhatsApp oficial.
- Remover o link público `"Painel Editorial"` (`/studio`) do rodapé voltado ao consumidor final.

### 2.2. Política Dedicada de Trocas, Devoluções, Cancelamentos e Reembolsos
- Criar a rota dedicada `/politica-de-reembolso` (gerenciável via `legalPage` no Sanity CMS), vinculada no rodapé, no FAQ, nos Termos de Uso, no checkout e no `sitemap.ts`.
- Estruturar o documento separando claramente:
  1. **Natureza digital e requisitos técnicos** (extensões e softwares compatíveis).
  2. **Direito de arrependimento (7 dias corridos — CDC, art. 49):** efeito retroativo (*ex tunc*), restituição integral (incluindo frete para eventuais itens físicos), canal espelhado ao meio de contratação, confirmação imediata de protocolo e resposta em até 5 dias corridos.
  3. **Garantia legal contra vícios técnicos (CDC, art. 18):** correção/reenvio sem custo para arquivos corrompidos, links quebrados ou formatos divergentes do anunciado; impossibilitado o saneamento, substituição, abatimento ou reembolso integral.
  4. **Prazos e rito de estorno:**
     - **Pix:** devolução integral em até 2 dias úteis (preferencialmente imediata via PSP/banco).
     - **Cartão de Crédito:** comunicação imediata à administradora/gateway (em até 24h úteis) com envio de comprovante ao cliente, esclarecendo o ciclo de faturamento da operadora.
  5. **Clubes de assinatura e recorrência (modular):** transparência prévia de valor, periodicidade, renovação automática, calendário de liberação de kits e cancelamento sem fricção (*self-service* sem multa ou *dark patterns*).
  6. **Licença de uso, PI e antifraude:** licença pessoal e intransferível para uso pessoal/artesanal, proibição de redistribuição e aviso transparente sobre *watermarking* (V2) sem jamais obstruir o exercício legítimo de arrependimento ou garantia legal.

### 2.3. UX Pré-Contratual e Ficha Técnica Padronizada
- Padronizar na página de produto (`src/app/produto/[slug]/page.tsx`) a exibição clara de:
  - Extensões exatas incluídas (`.studio3`, `.svg`, `.dxf`, `.pdf`, `.png`, `.zip`).
  - Requisitos mínimos de software/equipamento (ex.: Silhouette Studio, leitor ZIP).
  - Aviso inequívoco de produto 100% digital (ou indicação explícita quando físico/híbrido).
- Incluir no carrinho (`src/components/CartDrawer.tsx`) e nas ações de compra (`src/components/ProductPurchaseActions.tsx`) aviso pré-contratual com links diretos para **Termos de Uso**, **Política de Reembolso** e **Política de Privacidade**.
- **No V1 (checkout online):** exigir checkbox de ciência (*clickwrap*, desmarcado por padrão) com registro de `timestamp`, versão do documento e IP.

### 2.4. SLA de Atendimento e Canal Espelhado de Cancelamento
- Estabelecer confirmação imediata de protocolo (mensagem automática no WhatsApp/e-mail no V0; registro transacional na área do cliente no V1) e SLA de resposta em até **2 dias úteis** (respeitando o teto legal de **5 dias corridos** do Decreto 7.962/2013, art. 4º, V).
- Garantir que o cancelamento possa ser solicitado pelo mesmo meio da contratação (WhatsApp/e-mail no V0; botão dedicado no detalhe do pedido e na área do assinante no V1).

### 2.5. Coerência Técnica com Controle de Downloads, Revogação e LGPD (V1 / V2)
- **Cota de downloads (`max_downloads = 5`):** informar previamente na página do produto e nos Termos; ao atingir o limite (`429`), exibir botão de UX amigável para solicitação gratuita de reset pelo suporte.
- **Revogação automática:** ao receber webhook `payment.refunded` ou `payment.chargeback`, revogar o `entitlement` (`status = 'revoked'`) preservando `download_logs` para auditoria/defesa de chargeback, mantendo o histórico do pedido acessível ao cliente.
- **Watermarking (V2):** atualizar a Política de Privacidade (LGPD) antes de ativar *Social/Forensic Watermarking* com base legal transparente (execução de contrato / proteção ao crédito e propriedade intelectual).

---

## 3. Consequências

### Positivas
- **Redução drástica do risco regulatório:** atendimento objetivo ao CDC e ao Decreto nº 7.962/2013.
- **Menor taxa de chargeback e disputas (MED Pix / cartão):** canal claro de reembolso e prova documental/técnica reduzem disputas bancárias e reclamações em Procon/Reclame Aqui.
- **Menor retrabalho na evolução V0 -> V1/V2:** a estrutura de dados no Sanity e os textos legais já nascem preparados para Pix/cartão automatizado, cota de downloads, *watermarking* e clubes de assinatura.

### Trade-offs e Cuidados
- Pequeno incremento de escopo no V0 (novos campos no Sanity, 1 nova rota legal e ajustes no rodapé/carrinho).
- Exige alinhamento operacional no atendimento humano da Andreia (Mit) via WhatsApp para emissão de protocolo e cumprimento dos prazos de estorno.

---

## 4. Plano de Implementação Incremental

### Fase V0 (Imediato — Antes de Tráfego Pago / Escala)
1. Atualizar `sanity/schemaTypes/siteSettings.ts` e `sanity/seed/default-content.json` com dados cadastrais do **MEI (Mittyfofuras Papelaria Digital)** e conteúdo da nova página `politica-de-reembolso`.
2. Atualizar `src/components/Footer.tsx` para exibir razão social, CNPJ, endereço, e-mail, link `/politica-de-reembolso` e remover `/studio`.
3. Criar rota `src/app/politica-de-reembolso/page.tsx` e incluí-la em `src/app/sitemap.ts`.
4. Atualizar `src/app/produto/[slug]/page.tsx`, `src/components/CartDrawer.tsx` e `src/components/ProductPurchaseActions.tsx` com ficha técnica de requisitos e aviso pré-contratual com links legais.
5. Configurar mensagem de confirmação imediata (protocolo) no WhatsApp Business / e-mail de suporte.

### Fase V1 / V2 (Checkout Automatizado, R2 e Assinaturas)
1. Implementar *clickwrap* auditável no checkout online (`POST /api/checkout`).
2. Criar botão *self-service* de solicitação de arrependimento/cancelamento no detalhe do pedido e na área do assinante.
3. Tratar erro `429` (cota de downloads) na UI com fluxo de reset gratuito pelo suporte.
4. Atualizar Política de Privacidade (LGPD) antes de ativar `download_logs` e *watermarking*.

---

## 5. Pontos em Aberto (Escalar para Revisão Jurídica Formal)

1. **Arrependimento pós-download:** definir formalmente com advogado consumerista a diretriz da **Mittyfofuras Papelaria Digital (MEI)** (reembolso incondicional dentro de 7 dias mesmo após download vs. cláusula de prevenção a abuso reiterado).
2. **Produtos personalizados sob encomenda:** validar redação de exceção e fluxo de aprovação prévia de arte caso a loja ofereça personalização exclusiva.
3. **Enquadramento fiscal (NF-e / NFS-e):** confirmar emissão e cancelamento de documento fiscal em estornos de bens digitais e assinaturas.
4. **Regras de fidelidade/carência em clubes de assinatura:** validar previamente qualquer regra de acesso retroativo a kits anteriores no cancelamento.
