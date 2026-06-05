import type { FastifyInstance } from 'fastify';
import {
  createPatientSchema,
  updatePatientSchema,
  paginationSchema,
  idParamSchema,
} from '@doc-desk/shared';
import { PatientsService } from './patients.service';

export async function patientsRoutes(app: FastifyInstance) {
  const service = new PatientsService();

  app.addHook('onRequest', app.authenticate);

  app.get(
    '/patients',
    { schema: { querystring: paginationSchema } },
    async (req) => service.list(req.user.org, req.query)
  );

  app.get(
    '/patients/:id',
    { schema: { params: idParamSchema } },
    async (req) => service.findById(req.user.org, req.params.id)
  );

  app.post(
    '/patients',
    { schema: { body: createPatientSchema } },
    async (req, reply) => {
      const patient = await service.create(req.user.org, req.body);
      reply.code(201).send(patient);
    }
  );

  app.patch(
    '/patients/:id',
    { schema: { params: idParamSchema, body: updatePatientSchema } },
    async (req) => service.update(req.user.org, req.params.id, req.body)
  );

  app.delete(
    '/patients/:id',
    { schema: { params: idParamSchema } },
    async (req, reply) => {
      await service.softDelete(req.user.org, req.params.id);
      reply.code(204).send();
    }
  );
}
