import { prisma } from '@doc-desk/prisma';
import { logger } from '@/infra/logger';
import { fillAcroForm, overlayText, type OverlayField } from './engine';
import { renderDefaultPdf } from './default-pdf';
import { getObject, putObject } from '@/infra/storage';

export interface PdfJobData {
  recordId: string;
  organizationId: string;
  triggeredBy: string;
}

/**
 * Gera o PDF de uma ficha e salva uma nova PdfVersion.
 * Em produção isto roda no worker (via BullMQ/Redis). No modo local puro
 * roda inline na própria API — ver infra/queue.ts.
 */
export async function generatePdfForRecord(data: PdfJobData) {
  const { recordId, organizationId, triggeredBy } = data;
  logger.info({ recordId }, 'Gerando PDF');

  const record = await prisma.anesthesiaRecord.findFirst({
    where: { id: recordId, organizationId },
    include: {
      patient: true,
      doctor: { select: { id: true, name: true, crm: true } },
      template: true,
    },
  });

  if (!record) throw new Error(`Record ${recordId} não encontrado`);

  const renderData = buildRenderData(record);

  let pdfBuffer: Buffer;
  if (record.template) {
    const templateBuffer = await getObject(record.template.storageKey);
    if (record.template.mode === 'OVERLAY') {
      pdfBuffer = await overlayText(
        templateBuffer,
        record.template.fieldMapping as unknown as Record<string, OverlayField>,
        renderData
      );
    } else {
      pdfBuffer = await fillAcroForm(
        templateBuffer,
        record.template.fieldMapping as unknown as Record<string, string>,
        renderData
      );
    }
  } else {
    pdfBuffer = await renderDefaultPdf(renderData);
  }

  const lastVersion = await prisma.pdfVersion.findFirst({
    where: { recordId },
    orderBy: { version: 'desc' },
  });
  const nextVersion = (lastVersion?.version ?? 0) + 1;

  const storageKey = `org/${organizationId}/records/${recordId}/v${nextVersion}.pdf`;
  await putObject(storageKey, pdfBuffer);

  await prisma.pdfVersion.create({
    data: {
      recordId,
      version: nextVersion,
      storageKey,
      sizeBytes: pdfBuffer.length,
      generatedBy: triggeredBy,
    },
  });

  logger.info({ recordId, version: nextVersion, size: pdfBuffer.length }, '✅ PDF gerado');
  return { version: nextVersion, storageKey };
}

function buildRenderData(record: any) {
  const ageYears = record.patient.birthDate
    ? Math.floor(
        (Date.now() - new Date(record.patient.birthDate).getTime()) / 31_557_600_000
      )
    : null;

  return {
    recordId: record.id,
    hospital: record.hospital,
    procedure: record.procedure,
    anesthesiaType: record.anesthesiaType,
    scheduledAt: record.scheduledAt.toLocaleString('pt-BR'),
    startedAt: record.startedAt?.toLocaleString('pt-BR') ?? '',
    finishedAt: record.finishedAt?.toLocaleString('pt-BR') ?? '',
    observations: record.observations ?? '',
    medications: record.medications as any[],
    vitalSigns: record.vitalSigns as any[],
    patient: {
      fullName: record.patient.fullName,
      cpf: record.patient.cpf,
      birthDate: record.patient.birthDate.toLocaleDateString('pt-BR'),
      age: ageYears != null ? `${ageYears} anos` : '',
      sex: record.patient.sex,
      phone: record.patient.phone ?? '',
      insurance: record.patient.insurance ?? '',
    },
    doctor: record.doctor,
    nursing: record.nursing ?? {},
    admissionVitals: record.admissionVitals ?? {},
    preOpExams: record.preOpExams ?? {},
    physicalExam: record.physicalExam ?? {},
    preOp: record.preOp ?? {},
    induction: record.induction ?? {},
    maintenance: record.maintenance ?? {},
    recovery: record.recovery ?? {},
    conclusion: record.conclusion ?? {},
    generatedAt: new Date().toLocaleString('pt-BR'),
  };
}
