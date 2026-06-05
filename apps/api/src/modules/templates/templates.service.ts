import { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup } from 'pdf-lib';
import { prisma } from '@doc-desk/prisma';
import type { PdfFieldInfo, PdfTemplateMode } from '@doc-desk/shared';
import { overlayFieldSchema } from '@doc-desk/shared';
import { putObject, getObject, deleteObject } from '@/infra/storage';
import { NotFoundError, ValidationError } from '@/shared/errors';
import { z } from 'zod';

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const PDF_MAGIC = Buffer.from('%PDF');

export interface TemplatePageInfo {
  page: number;
  width: number;
  height: number;
}

export class TemplatesService {
  async list(orgId: string) {
    return prisma.pdfTemplate.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(orgId: string, id: string) {
    const template = await prisma.pdfTemplate.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!template) throw new NotFoundError('Template');
    return template;
  }

  async create(orgId: string, name: string, mode: PdfTemplateMode, fileBuffer: Buffer) {
    this.validatePdf(fileBuffer);

    const storageKey = `org/${orgId}/templates/${Date.now()}-${slug(name)}.pdf`;
    await putObject(storageKey, fileBuffer);

    return prisma.pdfTemplate.create({
      data: {
        organizationId: orgId,
        name,
        mode,
        storageKey,
        fieldMapping: {},
      },
    });
  }

  async extractFields(orgId: string, id: string): Promise<PdfFieldInfo[]> {
    const template = await this.findById(orgId, id);
    const buffer = await getObject(template.storageKey);
    const pdf = await PDFDocument.load(buffer);
    const form = pdf.getForm();

    return form.getFields().map((field) => {
      let type: PdfFieldInfo['type'] = 'unknown';
      if (field instanceof PDFTextField) type = 'text';
      else if (field instanceof PDFCheckBox) type = 'checkbox';
      else if (field instanceof PDFDropdown) type = 'dropdown';
      else if (field instanceof PDFRadioGroup) type = 'radio';

      return { name: field.getName(), type };
    });
  }

  /** Retorna dimensões de cada página em pontos PDF (para o editor de overlay). */
  async getPageInfo(orgId: string, id: string): Promise<TemplatePageInfo[]> {
    const template = await this.findById(orgId, id);
    const buffer = await getObject(template.storageKey);
    const pdf = await PDFDocument.load(buffer);

    return pdf.getPages().map((p, i) => {
      const { width, height } = p.getSize();
      return { page: i + 1, width, height };
    });
  }

  async updateMapping(orgId: string, id: string, mapping: Record<string, unknown>) {
    const template = await this.findById(orgId, id);

    const validated =
      template.mode === 'OVERLAY'
        ? validateOverlayMapping(mapping)
        : validateAcroformMapping(mapping);

    return prisma.pdfTemplate.update({
      where: { id },
      data: { fieldMapping: validated, version: { increment: 1 } },
    });
  }

  async remove(orgId: string, id: string) {
    const template = await this.findById(orgId, id);
    await prisma.pdfTemplate.delete({ where: { id } });
    await deleteObject(template.storageKey).catch(() => null);
  }

  private validatePdf(buffer: Buffer) {
    if (buffer.length > MAX_PDF_BYTES) {
      throw new ValidationError({ file: ['Arquivo excede 10MB'] });
    }
    if (!buffer.subarray(0, 4).equals(PDF_MAGIC)) {
      throw new ValidationError({ file: ['Arquivo não é um PDF válido'] });
    }
  }
}

function validateAcroformMapping(mapping: Record<string, unknown>) {
  const schema = z.record(z.string(), z.string());
  const result = schema.safeParse(mapping);
  if (!result.success) {
    throw new ValidationError({ fieldMapping: ['Mapping AcroForm inválido'] });
  }
  return result.data;
}

function validateOverlayMapping(mapping: Record<string, unknown>) {
  const schema = z.record(z.string(), overlayFieldSchema);
  const result = schema.safeParse(mapping);
  if (!result.success) {
    throw new ValidationError({
      fieldMapping: ['Mapping Overlay inválido', result.error.message],
    });
  }
  return result.data;
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}
