import { prisma } from '@doc-desk/prisma';
import type { CreateRecordInput, UpdateRecordInput, PaginationQuery } from '@doc-desk/shared';
import { NotFoundError, ConflictError } from '@/shared/errors';
import { pdfQueue } from '@/infra/queue';

export class RecordsService {
  async list(orgId: string, query: PaginationQuery) {
    const where = { organizationId: orgId };

    const [items, total] = await Promise.all([
      prisma.anesthesiaRecord.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { scheduledAt: 'desc' },
        include: { patient: { select: { id: true, fullName: true } } },
      }),
      prisma.anesthesiaRecord.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findById(orgId: string, id: string) {
    const record = await prisma.anesthesiaRecord.findFirst({
      where: { id, organizationId: orgId },
      include: {
        patient: true,
        doctor: { select: { id: true, name: true, crm: true } },
        pdfVersions: { orderBy: { version: 'desc' } },
      },
    });
    if (!record) throw new NotFoundError('Ficha');
    return record;
  }

  async create(orgId: string, doctorId: string, data: CreateRecordInput) {
    const patient = await prisma.patient.findFirst({
      where: { id: data.patientId, organizationId: orgId, deletedAt: null },
    });
    if (!patient) throw new NotFoundError('Paciente');

    return prisma.anesthesiaRecord.create({
      data: {
        ...data,
        organizationId: orgId,
        doctorId,
        medications: data.medications,
        vitalSigns: data.vitalSigns,
      },
    });
  }

  async update(orgId: string, id: string, userId: string, data: UpdateRecordInput) {
    const current = await this.findById(orgId, id);
    if (current.status === 'FINALIZED') {
      throw new ConflictError('Ficha finalizada não pode ser editada');
    }

    await prisma.recordRevision.create({
      data: {
        recordId: id,
        userId,
        diff: { before: current, after: data },
      },
    });

    return prisma.anesthesiaRecord.update({
      where: { id },
      data: {
        ...data,
        medications: data.medications ?? undefined,
        vitalSigns: data.vitalSigns ?? undefined,
      },
    });
  }

  async finalize(orgId: string, id: string, userId: string) {
    const record = await this.findById(orgId, id);
    if (record.status === 'FINALIZED') {
      throw new ConflictError('Ficha já finalizada');
    }

    const updated = await prisma.anesthesiaRecord.update({
      where: { id },
      data: { status: 'FINALIZED' },
    });

    await pdfQueue.add('generate', {
      recordId: id,
      organizationId: orgId,
      triggeredBy: userId,
    });

    return updated;
  }

  async regeneratePdf(orgId: string, id: string, userId: string) {
    await this.findById(orgId, id);
    const job = await pdfQueue.add('generate', {
      recordId: id,
      organizationId: orgId,
      triggeredBy: userId,
    });
    return { jobId: job.id };
  }
}
