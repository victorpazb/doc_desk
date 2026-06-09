import fp from 'fastify-plugin';
import { ZodError } from 'zod';
import { AppError } from '@/shared/errors';

export default fp(async function errorHandler(app) {
  app.setErrorHandler((error, req, reply) => {
    req.log.error({ err: error }, 'Request error');

    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }

    if (error instanceof ZodError) {
      return reply.code(422).send({
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        errors: error.flatten().fieldErrors,
      });
    }

    if ('statusCode' in error && typeof error.statusCode === 'number') {
      return reply.code(error.statusCode).send({
        code: error.code ?? 'ERROR',
        message: error.message,
      });
    }

    reply.code(500).send({
      code: 'INTERNAL_ERROR',
      message: 'Erro interno do servidor',
    });
  });
});
