import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { resolveStorageDir } from '@/config/load-env';
import { env } from '@/config/env';

/**
 * Storage local em disco — substitui o S3/MinIO para rodar sem Docker.
 * As "keys" (ex: org/{id}/records/{id}/v1.pdf) viram caminhos de arquivo
 * dentro de STORAGE_DIR. A mesma interface (putObject/getObject/...) é mantida,
 * então o restante do código não muda.
 */
const STORAGE_ROOT = resolveStorageDir();

function keyToPath(key: string): string {
  // Sanitiza a key para impedir path traversal (../) e barras absolutas.
  const safe = key
    .split(/[\\/]+/)
    .filter((p) => p && p !== '.' && p !== '..')
    .join('/');
  const full = normalize(join(STORAGE_ROOT, safe));
  if (!full.startsWith(normalize(STORAGE_ROOT))) {
    throw new Error('Invalid storage key');
  }
  return full;
}

export async function putObject(key: string, body: Buffer, _contentType = 'application/pdf') {
  const filePath = keyToPath(key);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, body);
}

export async function getObject(key: string): Promise<Buffer> {
  return readFile(keyToPath(key));
}

export async function deleteObject(key: string) {
  await unlink(keyToPath(key)).catch(() => null);
}

/**
 * No S3 isto gerava uma URL assinada temporária. Localmente, devolvemos uma
 * URL para a rota pública /api/v1/files/:token que faz o stream do arquivo.
 * A key vai codificada em base64url no path.
 */
export async function signedDownloadUrl(key: string, _expiresIn = 300) {
  const token = Buffer.from(key, 'utf8').toString('base64url');
  return `${env.PUBLIC_API_URL}/api/v1/files/${token}`;
}
