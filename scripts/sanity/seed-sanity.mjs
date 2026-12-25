#!/usr/bin/env node
/**
 * Sanity Idempotent Seed CLI — mittyfofuras (V0)
 *
 * Popula siteSettings, homePage, categories, products e legalPages
 * usando _id determinísticos (createOrReplace — sem duplicar documentos).
 *
 * Uso:
 *   npm run sanity:seed:dry
 *   npm run sanity:seed:staging
 *   npm run sanity:seed:prod
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = process.cwd();
const SEED_PATH = path.join(ROOT, 'sanity/seed/default-content.json');
const INFRA_PATH = path.join(ROOT, 'sanity/sanity.infrastructure.json');

function resolveWriteToken() {
  if (process.env.SANITY_API_WRITE_TOKEN) return process.env.SANITY_API_WRITE_TOKEN;
  if (process.env.SANITY_AUTH_TOKEN) return process.env.SANITY_AUTH_TOKEN;
  const cliConfigPath = path.join(os.homedir(), '.config', 'sanity', 'config.json');
  if (fs.existsSync(cliConfigPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(cliConfigPath, 'utf8'));
      if (typeof cfg.authToken === 'string' && cfg.authToken.trim().length > 0) {
        return cfg.authToken.trim();
      }
    } catch {
      // Ignora
    }
  }
  return null;
}

function parseArgs(argv) {
  const opts = {
    dataset: 'staging',
    dryRun: false,
    confirmProduction: false,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--confirm-production') opts.confirmProduction = true;
    else if (arg.startsWith('--dataset=')) opts.dataset = arg.slice('--dataset='.length);
  }
  return opts;
}

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function buildMutations(seed) {
  const mutations = [];

  if (!/^\d{12,15}$/.test(seed.siteSettings.whatsappNumber)) {
    throw new Error('siteSettings.whatsappNumber deve conter apenas 12 a 15 dígitos (DDI+DDD+número).');
  }

  mutations.push({ createOrReplace: seed.siteSettings });
  mutations.push({ createOrReplace: seed.homePage });

  for (const cat of seed.categories) {
    mutations.push({
      createOrReplace: {
        _id: cat._id,
        _type: 'category',
        title: cat.title,
        slug: { _type: 'slug', current: cat.slug },
        description: cat.description,
        sortOrder: cat.sortOrder,
        active: cat.active,
      },
    });
  }

  for (const prod of seed.products) {
    mutations.push({
      createOrReplace: {
        _id: prod._id,
        _type: 'product',
        title: prod.title,
        slug: { _type: 'slug', current: prod.slug },
        category: { _type: 'reference', _ref: prod.categoryId },
        shortDescription: prod.shortDescription,
        description: prod.description,
        priceCents: prod.priceCents,
        formats: prod.formats,
        featured: prod.featured,
        active: prod.active,
      },
    });
  }

  for (const page of Object.values(seed.legalPages)) {
    mutations.push({
      createOrReplace: {
        _id: page._id,
        _type: 'legalPage',
        title: page.title,
        slug: { _type: 'slug', current: page.slug },
        updatedLabel: page.updatedLabel,
        sections: page.sections,
      },
    });
  }

  return mutations;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  loadEnvLocal();

  if (opts.dataset === 'production' && !opts.confirmProduction && !opts.dryRun) {
    console.error('❌ Segurança: passe --confirm-production para escrever em production.');
    process.exit(1);
  }

  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  const mutations = buildMutations(seed);

  console.log(
    `🌱 mittyfofuras Sanity Seed (${opts.dataset}) — ${mutations.length} documentos determinísticos validados`
  );

  if (opts.dryRun) {
    console.log(
      `✅ [dry-run] Válido: 1 siteSettings, 1 homePage, ${seed.categories.length} categorias, ${seed.products.length} produtos, ${Object.keys(seed.legalPages).length} páginas legais.`
    );
    return;
  }

  const infra = fs.existsSync(INFRA_PATH)
    ? JSON.parse(fs.readFileSync(INFRA_PATH, 'utf8'))
    : {};
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || infra.projectId;
  const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || infra.apiVersion || '2026-12-01';
  const token = resolveWriteToken();

  if (!projectId || !token) {
    console.error('❌ Defina NEXT_PUBLIC_SANITY_PROJECT_ID (ou rode provision-sanity.mjs) e autentique com `npx sanity login`.');
    process.exit(1);
  }

  const res = await fetch(
    `https://${projectId}.api.sanity.io/v${apiVersion}/data/mutate/${opts.dataset}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mutations }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Falha ao aplicar seed no Sanity (HTTP ${res.status}): ${errText}`);
  }

  console.log(`✅ Seed aplicado com sucesso no dataset "${opts.dataset}" (${mutations.length} documentos).`);
}

main().catch((err) => {
  console.error('❌ Erro no seed do Sanity:', err.message);
  process.exit(1);
});
