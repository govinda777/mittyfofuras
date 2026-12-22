# Documentação do Projeto — mitfofuras

Porta de entrada para a documentação arquitetural, de dados, de fluxos e de produto do e-commerce de produtos digitais **mitfofuras**.

## Índice Geral

| Documento | Descrição |
| --- | --- |
| [ADRs (`docs/adr/`)](./adr/README.md) | Registros de Decisões Arquiteturais (stack Cloudflare, Sanity + seed, thirdweb, QuickNode, GitHub Actions e entrega segura de arquivos). |
| [Modelo de Dados e DER (`modelo-dados-der.md`)](./modelo-dados-der.md) | Mapa de onde cada dado fica hospedado, Diagrama Entidade-Relacionamento (D1 + referências externas), dicionário de dados por fase e notas de LGPD. |
| [Principais Fluxos (`fluxos-principais.md`)](./fluxos-principais.md) | Diagramas de fluxo e sequência dos 7 processos críticos (vitrine, autenticação/wallet, compra, download seguro, estorno, pipeline Drive -> R2 -> Sanity e bootstrap). |
| [Checkout, Webhook e Entitlement (`checkout-webhook-entitlement.md`)](./checkout-webhook-entitlement.md) | Especificação técnica de checkout, validação HMAC/idempotência de webhooks, máquina de estados, reconciliação e liberação atômica de licenças. |
| [Histórias de Usuário (`historias-de-usuario.md`)](./historias-de-usuario.md) | Personas, 6 épicos (`US-01` a `US-18`) com critérios de aceite testáveis e priorização por fase (Fase 0 MVP, Fase 1 e Fase 2). |
