import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from './env';
import { logger } from './logger';
import { processPdfJob } from './pdf-processor';

const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

const pdfWorker = new Worker('pdf-generation', processPdfJob, {
  connection,
  concurrency: 2,
});

pdfWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Job concluído');
});

pdfWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err }, 'Job falhou');
});

logger.info('🔧 Worker PDF rodando');

process.on('SIGTERM', async () => {
  logger.info('Encerrando worker...');
  await pdfWorker.close();
  await connection.quit();
  process.exit(0);
});
