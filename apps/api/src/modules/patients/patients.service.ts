import { prisma } from '@doc-desk/prisma';
import type {
  CreatePatientInput,
  UpdatePatientInput,
  PaginationQuery,
  PaginatedResult,
} from '@doc-desk/shared';
import { NotFoundError, ConflictError } from '@/shared/errors';

export class PatientsService {
  async list(orgId: string, query: PaginationQuery): Promise<PaginatedResult<unknown>> {
    const where = {
      organizationId: orgId,
      deletedAt: null,
      // SQLite: `contains` já é case-insensitive para ASCII (LIKE), por isso
      // não usamos `mode: 'insensitive'` (não suportado pelo connector sqlite).
      ...(query.search && {
        OR: [
          { fullName: { contains: query.search } },
          { cpf: { contains: query.search } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { fullName: 'asc' },
      }),
      prisma.patient.count({ where }),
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
    const patient = await prisma.patient.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
    });
    if (!patient) throw new NotFoundError('Paciente');
    return patient;
  }

  async create(orgId: string, data: CreatePatientInput) {
    const existing = await prisma.patient.findUnique({
      where: { organizationId_cpf: { organizationId: orgId, cpf: data.cpf } },
    });
    if (existing) throw new ConflictError('Já existe um paciente com este CPF');

    return prisma.patient.create({
      data: {
        ...data,
        organizationId: orgId,
        address: data.address ?? undefined,
        clinicalHistory: data.clinicalHistory ?? undefined,
      },
    });
  }

  async update(orgId: string, id: string, data: UpdatePatientInput) {
    await this.findById(orgId, id);
    return prisma.patient.update({
      where: { id },
      data: {
        ...data,
        address: data.address ?? undefined,
        clinicalHistory: data.clinicalHistory ?? undefined,
      },
    });
  }

  async softDelete(orgId: string, id: string) {
    await this.findById(orgId, id);
    await prisma.patient.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
