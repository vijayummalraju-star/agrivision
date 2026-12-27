#!/usr/bin/env node
/**
 * Runs tests/integration against a LOCAL Supabase stack (`npx supabase start`).
 *
 * Keys are read at runtime from `npx supabase status -o env` (or from
 * SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY if already set)
 * and passed only to the Jest child process. They are never printed or written
 * to disk. Refuses to run against non-local URLs.
 *
 * Usage:
 *   npm run test:integration                 # DB, RLS, storage
 *   npm run test:integration -- --functions  # + Edge Functions (needs `npx supabase functions serve`)
 */
import { execFileSync, spawnSync } from 'node:child_process';

const withFunctions = process.argv.includes('--functions');
const jestArgs = process.argv.slice(2).filter((a) => a !== '--functions');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function readStatusEnv() {
  let out;
  try {
    out = execFileSync(npx, ['supabase', 'status', '--workdir', 'database', '-o', 'env'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
  } catch {
    console.error(
      'Could not read `npx supabase status --workdir database`. Is Docker running and did you run `npx supabase start`?',
    );
    process.exit(1);
  }
  const env = {};
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

let url = process.env.SUPABASE_URL;
let anonKey = process.env.SUPABASE_ANON_KEY;
let serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  const status = readStatusEnv();
  url = status.API_URL;
  anonKey = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
  serviceKey = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;
}

if (!url || !anonKey || !serviceKey) {
  console.error('Local Supabase URL/keys not found in `supabase status` output.');
  process.exit(1);
}

const host = new URL(url).hostname;
if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
  console.error(`Refusing to run destructive integration tests against non-local URL (${host}).`);
  process.exit(1);
}

console.log(`Running integration tests against ${url}${withFunctions ? ' (with Edge Functions)' : ''}`);

const result = spawnSync(
  process.execPath,
  ['node_modules/jest/bin/jest.js', '--config', 'jest.integration.config.js', '--runInBand', ...jestArgs],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      INTEGRATION_SUPABASE_URL: url,
      INTEGRATION_ANON_KEY: anonKey,
      INTEGRATION_SERVICE_ROLE_KEY: serviceKey,
      INTEGRATION_FUNCTIONS: withFunctions ? '1' : '',
    },
  },
);
process.exit(result.status ?? 1);
