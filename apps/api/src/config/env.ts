import './load-env';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PORT: z.coerce.number().default(3000),
  API_HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.string().default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  // Aceita tanto URLs (postgres://) quanto file: (sqlite local)
  DATABASE_URL: z.string().min(1),

  // URL pública da API — usada para montar links de download de PDF locais
  PUBLIC_API_URL: z.string().default('http://localhost:3000'),
  // Diretório do storage local (relativo à raiz do repo). Default: ./storage
  STORAGE_DIR: z.string().optional(),

  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.coerce.number().default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().default(7),

  // Infra opcional (só usada nos modos com Docker/produção)
  REDIS_URL: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),

  WHATSAPP_PROVIDER: z.enum(['evolution', 'meta']).default('evolution'),
  EVOLUTION_URL: z.string().url().optional(),
  EVOLUTION_KEY: z.string().optional(),
  EVOLUTION_INSTANCE: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
