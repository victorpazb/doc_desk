import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parseCommand } from './command-parser';
import { handleCommand } from './command-handlers';
import { prisma } from '@doc-desk/prisma';

const evolutionWebhookSchema = z.object({
  event: z.string().optional(),
  data: z
    .object({
      key: z.object({ remoteJid: z.string(), fromMe: z.boolean() }).optional(),
      message: z.unknown().optional(),
    })
    .optional(),
}).passthrough();

export async function whatsappRoutes(app: FastifyInstance) {
  app.post('/webhooks/whatsapp', async (req, reply) => {
    const parseResult = evolutionWebhookSchema.safeParse(req.body);
    if (!parseResult.success) {
      reply.code(200).send({ ok: true });
      return;
    }

    const payload = parseResult.data;
    if (payload.data?.key?.fromMe) {
      reply.code(200).send({ ok: true });
      return;
    }

    const phone = payload.data?.key?.remoteJid?.split('@')[0];
    const text = extractText(payload.data?.message);

    if (!phone || !text) {
      reply.code(200).send({ ok: true });
      return;
    }

    const user = await prisma.user.findUnique({ where: { whatsappNumber: phone } });
    if (!user) {
      reply.code(200).send({ ok: true });
      return;
    }

    const command = parseCommand(text);
    await handleCommand(command, { userId: user.id, organizationId: user.organizationId, phone });

    reply.code(200).send({ ok: true });
  });
}

function extractText(message: unknown): string | null {
  if (!message || typeof message !== 'object') return null;
  const m = message as Record<string, any>;
  return m.conversation ?? m.extendedTextMessage?.text ?? null;
}
