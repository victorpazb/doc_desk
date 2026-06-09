import type { FastifyInstance } from 'fastify';
import {
  idParamSchema,
  updateMappingSchema,
  pdfTemplateModeEnum,
} from '@doc-desk/shared';
import { TemplatesService } from './templates.service';
import { ValidationError } from '@/shared/errors';
import { signedDownloadUrl } from '@/infra/storage';

export async function templatesRoutes(app: FastifyInstance) {
  const service = new TemplatesService();

  app.addHook('onRequest', app.authenticate);

  app.get('/templates', async (req) => service.list(req.user.org));

  app.get(
    '/templates/:id',
    { schema: { params: idParamSchema } },
    async (req) => service.findById(req.user.org, req.params.id)
  );

  app.get(
    '/templates/:id/fields',
    { schema: { params: idParamSchema } },
    async (req) => service.extractFields(req.user.org, req.params.id)
  );

  app.get(
    '/templates/:id/pages',
    { schema: { params: idParamSchema } },
    async (req) => service.getPageInfo(req.user.org, req.params.id)
  );

  app.get(
    '/templates/:id/file',
    { schema: { params: idParamSchema } },
    async (req, reply) => {
      const template = await service.findById(req.user.org, req.params.id);
      const url = await signedDownloadUrl(template.storageKey, 300);
      reply.redirect(url);
    }
  );

  app.patch(
    '/templates/:id/mapping',
    { schema: { params: idParamSchema, body: updateMappingSchema } },
    async (req) =>
      service.updateMapping(req.user.org, req.params.id, req.body.fieldMapping)
  );

  app.delete(
    '/templates/:id',
    { schema: { params: idParamSchema } },
    async (req, reply) => {
      await service.remove(req.user.org, req.params.id);
      reply.code(204).send();
    }
  );

  // Upload multipart - aceita "file", "name", "mode"
  app.post('/templates', async (req, reply) => {
    const parts = req.parts();
    let fileBuffer: Buffer | null = null;
    let name = '';
    let mode: 'ACROFORM' | 'OVERLAY' = 'ACROFORM';

    for await (const part of parts) {
      if (part.type === 'file') {
        if (part.fieldname !== 'file') continue;
        const chunks: Buffer[] = [];
        for await (const chunk of part.file) chunks.push(chunk);
        fileBuffer = Buffer.concat(chunks);
      } else if (part.fieldname === 'name') {
        name = String(part.value);
      } else if (part.fieldname === 'mode') {
        const parsed = pdfTemplateModeEnum.safeParse(part.value);
        if (parsed.success) mode = parsed.data;
      }
    }

    if (!fileBuffer) throw new ValidationError({ file: ['Arquivo obrigatório'] });
    if (!name) throw new ValidationError({ name: ['Nome obrigatório'] });

    const template = await service.create(req.user.org, name, mode, fileBuffer);
    reply.code(201).send(template);
  });
}
