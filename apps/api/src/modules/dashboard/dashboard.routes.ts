import type { FastifyInstance } from 'fastify';
import { prisma } from '@doc-desk/prisma';

export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/dashboard/stats', async (req) => {
    const orgId = req.user.org;
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [patients, records, recordsThisWeek, draftRecords] = await Promise.all([
      prisma.patient.count({ where: { organizationId: orgId, deletedAt: null } }),
      prisma.anesthesiaRecord.count({ where: { organizationId: orgId } }),
      prisma.anesthesiaRecord.count({
        where: { organizationId: orgId, createdAt: { gte: weekAgo } },
      }),
      prisma.anesthesiaRecord.count({
        where: { organizationId: orgId, status: 'DRAFT' },
      }),
    ]);

    return { patients, records, recordsThisWeek, draftRecords };
  });

  app.get('/dashboard/recent-activity', async (req) => {
    return prisma.anesthesiaRecord.findMany({
      where: { organizationId: req.user.org },
      take: 10,
      orderBy: { updatedAt: 'desc' },
      include: {
        patient: { select: { id: true, fullName: true } },
        doctor: { select: { id: true, name: true } },
      },
    });
  });
}
