#!/usr/bin/env node
/**
 * Sync local de variáveis/segredos (.env.local -> Cloudflare Worker) via Wrangler CLI.
 * Usa a sessão autenticada localmente (`npx wrangler login`), sem precisar de GitHub Secrets.
 *
 * Uso:
 *   npm run cf:env:dry
 *   npm run cf:env:sync
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env.local');
const isApply = process.argv.includes('--apply');

const SYNC_KEYS = [
  'NEXT_PUBLIC_SANITY_PROJECT_ID',
  'NEXT_PUBLIC_SANITY_DATASET',
  'NEXT_PUBLIC_SANITY_API_VERSION',
  'NEXT_PUBLIC_WHATSAPP_NUMBER',
  'PUBLIC_APP_URL',
  'NEXT_PUBLIC_DPO_EMAIL',
];

function loadEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (val) vars[key] = val;
  }
  return vars;
}

function main() {
  const localVars = loadEnvFile(ENV_PATH);
  const toSync = SYNC_KEYS.filter((k) => Boolean(localVars[k] || process.env[k])).map((k) => ({
    key: k,
    value: localVars[k] || process.env[k],
  }));

  console.log(`\n[Cloudflare Env Sync] Modo: ${isApply ? 'APPLY' : 'DRY-RUN (sem alterações)'}`);
  console.log(`[Cloudflare Env Sync] Origem: .env.local (${toSync.length} variáveis encontradas)\n`);

  if (toSync.length === 0) {
    console.log('ℹ️  Nenhuma variável preenchida em .env.local (as públicas padrão já estão em wrangler.jsonc).');
    return;
  }

  for (const { key } of toSync) {
    console.log(`  • ${isApply ? '[SYNC]' : '[PLANEJADO]'} ${key}`);
  }

  if (!isApply) {
    console.log('\nPara aplicar na Cloudflare usando seu login local do Wrangler, rode: npm run cf:env:sync\n');
    return;
  }

  for (const { key, value } of toSync) {
    const res = spawnSync('npx', ['wrangler', 'secret', 'put', key], {
      input: `${value}\n`,
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    if (res.status !== 0) {
      console.error(`❌ Falha ao sincronizar ${key}. Verifique se rodou "npx wrangler login".`);
      process.exit(res.status || 1);
    }
  }

  console.log('\n✅ Variáveis sincronizadas com sucesso no Worker Cloudflare.');
}

main();
