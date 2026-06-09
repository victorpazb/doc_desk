import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { dirname, resolve, isAbsolute } from 'node:path';

/**
 * Monorepo env loader.
 *
 * Cada app roda no seu próprio diretório (apps/api, packages/prisma, ...),
 * então `dotenv/config` (que lê só ./.env) nunca encontra o .env da raiz.
 * Aqui subimos a árvore de diretórios até achar o pnpm-workspace.yaml e
 * carregamos o .env de lá — funciona independente do CWD.
 */
function findRepoRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 12; i++) {
    if (existsSync(resolve(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return start;
}

export const repoRoot = findRepoRoot(process.cwd());

config({ path: resolve(repoRoot, '.env') });

/**
 * SQLite: o caminho relativo do `file:` é resolvido pelo Prisma de forma
 * ambígua dependendo do CWD. Convertemos para absoluto, ancorado em
 * packages/prisma (onde fica o schema), para que API e CLI usem o MESMO arquivo.
 */
const dbUrl = process.env.DATABASE_URL;
if (dbUrl && dbUrl.startsWith('file:')) {
  const rel = dbUrl.slice('file:'.length);
  if (!isAbsolute(rel)) {
    const abs = resolve(repoRoot, 'packages', 'prisma', rel).replace(/\\/g, '/');
    process.env.DATABASE_URL = `file:${abs}`;
  }
}

/** Diretório base do storage local, sempre absoluto e ancorado na raiz do repo. */
export function resolveStorageDir(): string {
  const dir = process.env.STORAGE_DIR ?? 'storage';
  return isAbsolute(dir) ? dir : resolve(repoRoot, dir);
}
