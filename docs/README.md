# Documentação do Projeto — mittyfofuras

Porta de entrada para a documentação do **mittyfofuras**, separada entre o **foco atual (V0)** e as **decisões de evolução futura (V1 / V2)**.

## Foco Atual — V0 (Site Vitrine + Checkout via WhatsApp)

No **V0**, priorizamos simplicidade máxima e custo fixo **US\$ 0/mês**: o cliente navega pela vitrine (Sanity + Cloudflare), monta o pedido e envia uma **mensagem formatada direto para o WhatsApp da Andreia (Mit)**, que tira dúvidas, confirma o pagamento e envia manualmente o link do Google Drive.

| Documento | Papel no V0 |
| --- | --- |
| [Protótipo Visual (Google Stitch)](https://stitch.google.com/projects/17969473655375857095) | **Referência visual oficial do V0:** telas da vitrine, página de produto e carrinho/checkout via WhatsApp. |
| [ADR-0003 (`adr/0003-v0-vitrine-e-checkout-via-whatsapp.md`)](./adr/0003-v0-vitrine-e-checkout-via-whatsapp.md) | **Decisão vigente do V0:** escopo enxuto, exemplo da mensagem do WhatsApp, itens adiados e gatilhos para evoluir. |
| [Modelo de Dados e DER (`modelo-dados-der.md`)](./modelo-dados-der.md) | **Parte 1 (V0):** DER sem banco SQL (Sanity CMS + carrinho no `localStorage` + vínculo lógico por `slug` com Google Drive) e seed padrão. |
| [Principais Fluxos (`fluxos-principais.md`)](./fluxos-principais.md) | Fluxos **V0.1 a V0.3** (vitrine, jornada de checkout no WhatsApp da Andreia/Mit, seed e deploy). |
| [Histórias de Usuário (`historias-de-usuario.md`)](./historias-de-usuario.md) | Backlog prioritário **`US-V0-01` a `US-V0-07`** com critérios de aceite. |
| [Visão Geral de Infraestrutura (`infraestrutura.md`)](./infraestrutura.md) | Topologia enxuta do V0 (Cloudflare + Sanity + GitHub Actions, US\$ 0/mês). |
| [Roteiro de Implementação e BDD (`roteiro-implementacao.md`)](./roteiro-implementacao.md) | Plano executável do V0 em **4 marcos**, com teste manual e cenários BDD (Gherkin PT) para cada parte. |

---

## Evolução Futura — V1 / V2 (Automação, Pagamento, R2 e Web3)

Estes documentos preservam o desenho técnico planejado para quando o atendimento manual no WhatsApp ou o compartilhamento de links do Google Drive justificarem automação:

| Documento | Papel no Futuro (V1 / V2) |
| --- | --- |
| [Índice de ADRs (`adr/README.md`)](./adr/README.md) | Visão consolidada entre a ADR-0003 (presente) e as ADRs 0001/0002 (futuro). |
| [ADR-0001 (`adr/0001-arquitetura-geral-do-projeto.md`)](./adr/0001-arquitetura-geral-do-projeto.md) | Arquitetura automatizada (Cloudflare Workers/D1/R2/KV, Sanity, thirdweb, QuickNode e GitHub Actions). |
| [ADR-0002 (`adr/0002-entrega-e-controle-de-conteudo-digital.md`)](./adr/0002-entrega-e-controle-de-conteudo-digital.md) | Defesa contra pirataria de link e vazamento pós-download (`Drive -> rclone -> R2` + Gatekeeper + Watermarking). |
| [Modelo de Dados e DER (`modelo-dados-der.md`)](./modelo-dados-der.md) | Modelagem relacional no Cloudflare D1, chaves KV, caminhos R2 e LGPD. |
| [Checkout, Webhook e Entitlement (`checkout-webhook-entitlement.md`)](./checkout-webhook-entitlement.md) | Checkout automatizado, validação HMAC + Double-Check na API do PSP, idempotência e revogação. |
