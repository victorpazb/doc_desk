import { buildApp } from './app';
import { env } from '@/config/env';
import { logger } from '@/infra/logger';

async function bootstrap() {
  const app = await buildApp();
  try {
    await app.listen({ port: env.API_PORT, host: env.API_HOST });
    logger.info(`🚀 API rodando em http://${env.API_HOST}:${env.API_PORT}`);
  } catch (err) {
    logger.error(err, 'Falha ao iniciar API');
    process.exit(1);
  }
}

bootstrap();

process.on('SIGTERM', async () => {
  logger.info('SIGTERM recebido, encerrando...');
  process.exit(0);
});
