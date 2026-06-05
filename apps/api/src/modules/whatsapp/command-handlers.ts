import { prisma } from '@doc-desk/prisma';
import { pdfQueue } from '@/infra/queue';
import { signedDownloadUrl } from '@/infra/storage';
import { sendWhatsAppMessage, sendWhatsAppDocument } from '@/infra/whatsapp-client';
import type { Command } from './command-parser';

interface Context {
  userId: string;
  organizationId: string;
  phone: string;
}

const HELP = `🩺 *DocDesk Bot*

Comandos:
• criar paciente <nome>
• buscar paciente <nome>
• nova ficha para <nome>
• enviar ficha do <nome>
• ajuda`;

export async function handleCommand(cmd: Command, ctx: Context) {
  switch (cmd.intent) {
    case 'help':
      return sendWhatsAppMessage(ctx.phone, HELP);

    case 'find_patient': {
      const patient = await prisma.patient.findFirst({
        where: {
          organizationId: ctx.organizationId,
          fullName: { contains: cmd.name, mode: 'insensitive' },
          deletedAt: null,
        },
      });
      if (!patient) {
        return sendWhatsAppMessage(ctx.phone, `❌ Paciente "${cmd.name}" não encontrado.`);
      }
      return sendWhatsAppMessage(
        ctx.phone,
        `✅ ${patient.fullName}\nCPF: ${patient.cpf}\nID: ${patient.id}`
      );
    }

    case 'create_patient': {
      const created = await prisma.patient.create({
        data: {
          organizationId: ctx.organizationId,
          fullName: cmd.name,
          birthDate: new Date('1900-01-01'),
          cpf: `pending-${Date.now()}`,
          sex: 'OTHER',
        },
      });
      return sendWhatsAppMessage(
        ctx.phone,
        `✅ Paciente "${cmd.name}" criado.\nID: ${created.id}\n\nComplete os dados no painel web.`
      );
    }

    case 'send_record': {
      const patient = await prisma.patient.findFirst({
        where: {
          organizationId: ctx.organizationId,
          fullName: { contains: cmd.patientName, mode: 'insensitive' },
          deletedAt: null,
        },
        include: {
          records: {
            where: { status: 'FINALIZED' },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { pdfVersions: { orderBy: { version: 'desc' }, take: 1 } },
          },
        },
      });

      if (!patient || !patient.records[0]) {
        return sendWhatsAppMessage(
          ctx.phone,
          `❌ Nenhuma ficha finalizada encontrada para "${cmd.patientName}".`
        );
      }

      const version = patient.records[0].pdfVersions[0];
      if (!version) {
        return sendWhatsAppMessage(ctx.phone, '⏳ Gerando PDF, tente novamente em instantes...');
      }

      const url = await signedDownloadUrl(version.storageKey, 86400);
      return sendWhatsAppDocument(ctx.phone, url, `ficha_${patient.fullName}.pdf`);
    }

    case 'create_record': {
      const patient = await prisma.patient.findFirst({
        where: {
          organizationId: ctx.organizationId,
          fullName: { contains: cmd.patientName, mode: 'insensitive' },
          deletedAt: null,
        },
      });
      if (!patient) {
        return sendWhatsAppMessage(ctx.phone, `❌ Paciente "${cmd.patientName}" não encontrado.`);
      }
      const record = await prisma.anesthesiaRecord.create({
        data: {
          organizationId: ctx.organizationId,
          patientId: patient.id,
          doctorId: ctx.userId,
          hospital: 'A definir',
          procedure: 'A definir',
          anesthesiaType: 'GENERAL',
          scheduledAt: new Date(),
          medications: [],
          vitalSigns: [],
        },
      });
      return sendWhatsAppMessage(
        ctx.phone,
        `✅ Ficha criada para ${patient.fullName}.\nID: ${record.id}\n\nComplete os dados no painel.`
      );
    }

    case 'unknown':
    default:
      return sendWhatsAppMessage(ctx.phone, `🤔 Não entendi. Digite *ajuda* para ver os comandos.`);
  }
}
