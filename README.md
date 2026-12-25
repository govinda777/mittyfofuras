# mittyfofuras

![Design](https://img.shields.io/badge/prot%C3%B3tipo-Google%20Stitch-5c6bc0?style=flat-square)

Mini e-commerce de produtos digitais criativos (**V0 — Vitrine + Sanity CMS com seed + Checkout via mensagem formatada no WhatsApp da Andreia/Mit + registro de pedidos no Cloudflare D1**).

- **Protótipo Visual (Google Stitch):** [Abrir protótipo do mittyfofuras](https://stitch.google.com/projects/17969473655375857095)

## Stack (V0)

- **Frontend / Edge:** Next.js 15 (App Router), React 18, Tailwind CSS 3, Cloudflare Workers (`@opennextjs/cloudflare`)
- **CMS:** Sanity v3 (Studio embutido em `/studio`) + seed idempotente (`scripts/sanity/seed-sanity.mjs`)
- **Banco de Pedidos (Híbrido):** Cloudflare D1 (`db/migrations/0001_init.sql`, com fallback em memória em dev local)
- **Testes BDD / E2E:** Playwright (`tests/e2e/bdd-v0.spec.ts`)

## Comandos Principais

```bash
npm install --legacy-peer-deps
npm run dev                  # Sobe a vitrine local em http://localhost:3000
npm run sanity:seed:dry      # Valida o arquivo seed padrão do Sanity
npm run type-check           # Valida TypeScript
npm run lint                 # Valida ESLint
npm run build                # Build de produção Next.js
npm run test:e2e             # Roda a suíte BDD/E2E com Playwright
npm run cf:build             # Build para Cloudflare Workers (OpenNext)
```

## Documentação

Consulte o índice completo em [docs/README.md](./docs/README.md) (ADRs, DER, fluxos, infraestrutura e roteiro de implementação).
