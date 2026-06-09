import type { FastifyInstance } from 'fastify';
import { getObject } from '@/infra/storage';

/**
 * Serve arquivos do storage local (PDFs gerados / templates).
 * Rota pública (sem auth) que substitui a "signed URL" do S3 — a key vai
 * codificada em base64url no path. Equivalente, em segurança, à URL assinada
 * do S3 (ambas dependem do segredo da URL).
 */
export async function filesRoutes(app: FastifyInstance) {
  app.get('/files/:token', async (req, reply) => {
    const { token } = req.params as { token: string };

    let key: string;
    try {
      key = Buffer.from(token, 'base64url').toString('utf8');
    } catch {
      return reply.code(400).send({ error: 'Token inválido' });
    }

    try {
      const buffer = await getObject(key);
      const filename = key.split('/').pop() ?? 'arquivo.pdf';
      reply.header('Content-Type', 'application/pdf');
      reply.header('Content-Disposition', `inline; filename="${filename}"`);
      return reply.send(buffer);
    } catch {
      return reply.code(404).send({ error: 'Arquivo não encontrado' });
    }
  });
}
