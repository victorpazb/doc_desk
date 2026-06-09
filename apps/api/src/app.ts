import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import multipart from '@fastify/multipart';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import { env } from '@/config/env';
import { logger } from '@/infra/logger';
import authPlugin from '@/plugins/auth';
import errorHandler from '@/plugins/error-handler';

import { authRoutes } from '@/modules/auth/auth.routes';
import { patientsRoutes } from '@/modules/patients/patients.routes';
import { recordsRoutes } from '@/modules/records/records.routes';
import { dashboardRoutes } from '@/modules/dashboard/dashboard.routes';
import { whatsappRoutes } from '@/modules/whatsapp/webhook.routes';
import { templatesRoutes } from '@/modules/templates/templates.routes';
import { filesRoutes } from '@/modules/files/files.routes';

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
    disableRequestLogging: false,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet, { global: true });
  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });
  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  });
  await app.register(sensible);
  await app.register(errorHandler);
  await app.register(authPlugin);

  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  await app.register(
    async (api) => {
      await api.register(authRoutes);
      await api.register(patientsRoutes);
      await api.register(recordsRoutes);
      await api.register(dashboardRoutes);
      await api.register(whatsappRoutes);
      await api.register(templatesRoutes);
      await api.register(filesRoutes);
    },
    { prefix: '/api/v1' }
  );

  return app;
}
