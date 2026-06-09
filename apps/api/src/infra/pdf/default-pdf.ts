import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Renderizador padrão (usado quando a ficha NÃO tem template).
 *
 * No worker de produção isto é feito com Puppeteer (HTML→PDF), que baixa o
 * Chromium. Para rodar local sem Docker e sem depender do download do Chromium,
 * geramos um PDF simples direto com pdf-lib. É mais sóbrio visualmente, mas
 * 100% offline e sem dependências pesadas.
 */
export async function renderDefaultPdf(data: Record<string, any>): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([595, 842]); // A4 em pontos
  const margin = 50;
  const width = 595 - margin * 2;
  let y = 842 - margin;

  const newPageIfNeeded = (needed = 18) => {
    if (y - needed < margin) {
      page = pdf.addPage([595, 842]);
      y = 842 - margin;
    }
  };

  const line = (text: string, size = 10, useBold = false) => {
    newPageIfNeeded(size + 6);
    page.drawText(text, { x: margin, y, size, font: useBold ? bold : font, color: rgb(0, 0, 0) });
    y -= size + 6;
  };

  const section = (title: string) => {
    y -= 8;
    newPageIfNeeded(22);
    page.drawText(title, { x: margin, y, size: 13, font: bold, color: rgb(0.1, 0.1, 0.4) });
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: margin + width, y },
      thickness: 1,
      color: rgb(0.1, 0.1, 0.4),
    });
    y -= 12;
  };

  const kv = (label: string, value: unknown) => {
    if (value == null || value === '') return;
    line(`${label}: ${String(value)}`, 10);
  };

  // Cabeçalho
  line('FICHA ANESTÉSICA', 18, true);
  line(`Gerado em ${data.generatedAt ?? ''}`, 9);
  y -= 6;

  section('Paciente');
  kv('Nome', data.patient?.fullName);
  kv('CPF', data.patient?.cpf);
  kv('Nascimento', data.patient?.birthDate);
  kv('Idade', data.patient?.age);
  kv('Sexo', data.patient?.sex);
  kv('Telefone', data.patient?.phone);
  kv('Convênio', data.patient?.insurance);

  section('Procedimento');
  kv('Hospital', data.hospital);
  kv('Procedimento', data.procedure);
  kv('Tipo de anestesia', data.anesthesiaType);
  kv('Agendado para', data.scheduledAt);
  kv('Início', data.startedAt);
  kv('Término', data.finishedAt);
  kv('Médico', data.doctor?.name);
  kv('CRM', data.doctor?.crm);

  if (Array.isArray(data.medications) && data.medications.length) {
    section('Medicações');
    for (const m of data.medications) {
      line(`• ${m.name ?? ''} — ${m.dose ?? ''} ${m.route ?? ''} ${m.time ?? ''}`.trim(), 10);
    }
  }

  if (Array.isArray(data.vitalSigns) && data.vitalSigns.length) {
    section('Sinais vitais');
    for (const v of data.vitalSigns) {
      line(
        `• ${v.time ?? ''}  FC ${v.hr ?? '-'}  PA ${v.bp ?? '-'}  SpO2 ${v.spo2 ?? '-'}  T ${v.temp ?? '-'}`.trim(),
        10
      );
    }
  }

  if (data.observations) {
    section('Observações');
    for (const chunk of wrap(String(data.observations), 95)) line(chunk, 10);
  }

  return Buffer.from(await pdf.save());
}

function wrap(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}
