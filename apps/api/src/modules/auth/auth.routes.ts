  import type { FastifyInstance } from 'fastify';
import { loginSchema, refreshSchema } from '@doc-desk/shared';
import { AuthService } from './auth.service';

export async function authRoutes(app: FastifyInstance) {
  const service = new AuthService(app);

  app.post('/auth/login', { schema: { body: loginSchema } }, async (req) => {
    return service.login(req.body.email, req.body.password);
  });

  app.post('/auth/refresh', { schema: { body: refreshSchema } }, async (req) => {
    return service.refresh(req.body.refreshToken);
  });

  app.post(
    '/auth/logout',
    { schema: { body: refreshSchema } },
    async (req, reply) => {
      await service.logout(req.body.refreshToken);
      reply.code(204).send();
    }
  );

  app.get(
    '/auth/me',
    { onRequest: [app.authenticate] },
    async (req) => {
      return { userId: req.user.sub, organizationId: req.user.org, role: req.user.role };
    }
  );
}
