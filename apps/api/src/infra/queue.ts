import { logger } from '@/infra/logger';
import { generatePdfForRecord, type PdfJobData } from '@/infra/pdf/generate';

export type { PdfJobData };

/**
 * Modo local puro (sem Redis/BullMQ): a "fila" gera o PDF inline, no próprio
 * processo da API. Mantemos a interface `pdfQueue.add(name, data)` para que
 * os chamadores (records.service, command-handlers) continuem iguais.
 *
 * Em produção, troque esta implementação por uma Queue real (BullMQ) e rode
 * o app `worker` — ver apps/worker.
 */
export const pdfQueue = {
  async add(_name: string, data: PdfJobData) {
    // Não bloqueia a resposta HTTP em caso de erro: loga e segue.
    // O usuário pode reprocessar via POST /records/:id/regenerate-pdf.
    void generatePdfForRecord(data).catch((err) => {
      logger.error({ err, recordId: data.recordId }, 'Falha ao gerar PDF (inline)');
    });
    return { id: `inline-${data.recordId}-${Date.now()}` };
  },
};
