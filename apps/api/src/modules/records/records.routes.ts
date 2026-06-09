import type { FastifyInstance } from 'fastify';
import {
  createRecordSchema,
  updateRecordSchema,
  paginationSchema,
  idParamSchema,
} from '@doc-desk/shared';
import { RecordsService } from './records.service';
import { signedDownloadUrl } from '@/infra/storage';
import { prisma } from '@doc-desk/prisma';
import { NotFoundError } from '@/shared/errors';

export async function recordsRoutes(app: FastifyInstance) {
  const service = new RecordsService();

  app.addHook('onRequest', app.authenticate);

  app.get(
    '/records',
    { schema: { querystring: paginationSchema } },
    async (req) => service.list(req.user.org, req.query)
  );

  app.get(
    '/records/:id',
    { schema: { params: idParamSchema } },
    async (req) => service.findById(req.user.org, req.params.id)
  );

  app.post(
    '/records',
    { schema: { body: createRecordSchema } },
    async (req, reply) => {
      const record = await service.create(req.user.org, req.user.sub, req.body);
      reply.code(201).send(record);
    }
  );

  app.patch(
    '/records/:id',
    { schema: { params: idParamSchema, body: updateRecordSchema } },
    async (req) => service.update(req.user.org, req.params.id, req.user.sub, req.body)
  );

  app.post(
    '/records/:id/finalize',
    { schema: { params: idParamSchema } },
    async (req) => service.finalize(req.user.org, req.params.id, req.user.sub)
  );

  app.post(
    '/records/:id/regenerate-pdf',
    { schema: { params: idParamSchema } },
    async (req, reply) => {
      const result = await service.regeneratePdf(
        req.user.org,
        req.params.id,
        req.user.sub
      );
      reply.code(202).send(result);
    }
  );

  app.get(
    '/records/:id/pdf',
    { schema: { params: idParamSchema } },
    async (req, reply) => {
      const latest = await prisma.pdfVersion.findFirst({
        where: { record: { id: req.params.id, organizationId: req.user.org } },
        orderBy: { version: 'desc' },
      });
      if (!latest) throw new NotFoundError('PDF');
      const url = await signedDownloadUrl(latest.storageKey, 300);
      reply.redirect(url);
    }
  );
}
