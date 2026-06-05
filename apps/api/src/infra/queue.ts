import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '@/config/env';

export const redis = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

export const pdfQueue = new Queue('pdf-generation', { connection: redis });

export interface PdfJobData {
  recordId: string;
  organizationId: string;
  triggeredBy: string;
}
