import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface OverlayField {
  dataPath: string;
  x: number;
  y: number;
  page: number;
  fontSize: number;
  maxWidth?: number;
}

/**
 * Preenche um template PDF com campos AcroForm.
 * `mapping` mapeia nome do campo no PDF → caminho no objeto data (dot notation).
 */
export async function fillAcroForm(
  templateBuffer: Buffer,
  mapping: Record<string, string>,
  data: Record<string, unknown>
): Promise<Buffer> {
  const pdf = await PDFDocument.load(templateBuffer);
  const form = pdf.getForm();

  for (const [pdfField, dataPath] of Object.entries(mapping)) {
    const value = getByPath(data, dataPath);
    if (value == null) continue;

    try {
      const field = form.getTextField(pdfField);
      field.setText(formatValue(value));
    } catch {
      // pode ser checkbox/dropdown - ignorar silenciosamente
    }
  }

  form.flatten();
  return Buffer.from(await pdf.save());
}

/**
 * Desenha valores sobre o PDF em coordenadas absolutas (modo OVERLAY).
 * Origem (0,0) no canto INFERIOR esquerdo, coordenadas em pontos PDF.
 */
export async function overlayText(
  templateBuffer: Buffer,
  mapping: Record<string, OverlayField>,
  data: Record<string, unknown>
): Promise<Buffer> {
  const pdf = await PDFDocument.load(templateBuffer);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();

  for (const field of Object.values(mapping)) {
    const value = getByPath(data, field.dataPath);
    if (value == null) continue;

    const pageIndex = Math.max(0, Math.min(field.page - 1, pages.length - 1));
    const page = pages[pageIndex]!;
    const text = formatValue(value);

    const drawText = field.maxWidth
      ? truncate(text, font, field.fontSize, field.maxWidth)
      : text;

    page.drawText(drawText, {
      x: field.x,
      y: field.y,
      size: field.fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  }

  return Buffer.from(await pdf.save());
}

export function getByPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as object)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export function formatValue(value: unknown): string {
  if (value == null) return '';
  if (value instanceof Date) return value.toLocaleString('pt-BR');
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  return String(value);
}

function truncate(text: string, font: any, size: number, maxWidth: number): string {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && font.widthOfTextAtSize(result + '…', size) > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + '…';
}
