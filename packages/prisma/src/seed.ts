import 'dotenv/config';
import { PrismaClient, Role, Sex, AnesthesiaType, RecordStatus, PdfTemplateMode } from '@prisma/client';
import bcrypt from 'bcrypt';
import { S3Client, PutObjectCommand, CreateBucketCommand } from '@aws-sdk/client-s3';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:9000',
  region: process.env.S3_REGION ?? 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY ?? 'minioadmin',
    secretAccessKey: process.env.S3_SECRET_KEY ?? 'minioadmin',
  },
  forcePathStyle: true,
});
const BUCKET = process.env.S3_BUCKET ?? 'doc-desk';

async function ensureBucket() {
  try {
    await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
    console.log(`📦 Bucket "${BUCKET}" criado`);
  } catch (e: any) {
    if (e.name !== 'BucketAlreadyOwnedByYou' && e.name !== 'BucketAlreadyExists') {
      console.warn(`⚠️  Não foi possível criar o bucket: ${e.message}`);
    }
  }
}

async function uploadTemplatePdf(orgId: string) {
  const pdfPath = join(__dirname, '..', 'seed-assets', 'ficha_anestesica.pdf');
  let buffer: Buffer;
  try {
    buffer = await readFile(pdfPath);
  } catch {
    console.warn('⚠️  ficha_anestesica.pdf não encontrado em seed-assets/. Pulando template seed.');
    return;
  }

  const storageKey = `org/${orgId}/templates/seed-ficha-bruno.pdf`;
  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: storageKey,
        Body: buffer,
        ContentType: 'application/pdf',
      })
    );
  } catch (e: any) {
    console.warn(`⚠️  Upload S3 falhou (${e.message}). Verifique se o MinIO está rodando.`);
    return;
  }

  await prisma.pdfTemplate.upsert({
    where: { id: 'seed-bruno-template' },
    update: {},
    create: {
      id: 'seed-bruno-template',
      organizationId: orgId,
      name: 'Ficha de Anestesia — Bruno Maciel',
      mode: PdfTemplateMode.OVERLAY,
      storageKey,
      fieldMapping: {},
    },
  });
  console.log('📄 Template "Ficha Bruno Maciel" criado em modo OVERLAY');
}

async function main() {
  console.log('🌱 Seeding database...');
  await ensureBucket();

  const org = await prisma.organization.upsert({
    where: { cnpj: '00.000.000/0001-00' },
    update: {},
    create: {
      name: 'Clínica Demo',
      cnpj: '00.000.000/0001-00',
    },
  });

  const passwordHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@docdesk.com' },
    update: {},
    create: {
      organizationId: org.id,
      email: 'admin@docdesk.com',
      passwordHash,
      name: 'Dr. Admin Demo',
      crm: 'CRM/SP 123456',
      role: Role.ADMIN,
    },
  });

  const patient = await prisma.patient.upsert({
    where: {
      organizationId_cpf: { organizationId: org.id, cpf: '123.456.789-00' },
    },
    update: {},
    create: {
      organizationId: org.id,
      fullName: 'João Silva',
      birthDate: new Date('1980-05-15'),
      cpf: '123.456.789-00',
      sex: Sex.M,
      phone: '+5511999990000',
      email: 'joao@example.com',
      address: {
        street: 'Rua das Flores',
        number: '123',
        city: 'São Paulo',
        state: 'SP',
        zip: '01000-000',
      },
      insurance: 'Particular',
      clinicalHistory: {
        allergies: ['Dipirona'],
        conditions: ['Hipertensão'],
        medications: ['Losartana 50mg'],
      },
    },
  });

  await prisma.anesthesiaRecord.create({
    data: {
      organizationId: org.id,
      patientId: patient.id,
      doctorId: admin.id,
      hospital: 'Hospital Demo',
      procedure: 'Apendicectomia',
      anesthesiaType: AnesthesiaType.GENERAL,
      scheduledAt: new Date(),
      medications: [
        { name: 'Propofol', dose: '2mg/kg', route: 'IV', time: '08:00' },
        { name: 'Fentanil', dose: '2mcg/kg', route: 'IV', time: '08:02' },
      ],
      vitalSigns: [
        { time: '08:00', hr: 80, bp: '120/80', spo2: 99, temp: 36.5 },
      ],
      observations: 'Paciente estável durante o procedimento.',
      status: RecordStatus.DRAFT,
      nursing: { ward: '3º andar', bed: '305', recordNumber: 'PRT-2024-0815' },
      admissionVitals: {
        bloodPressure: '120/80',
        pulse: '80',
        respiration: '16',
        temperature: '36.5',
        weight: '78',
        height: '1.75',
      },
      preOpExams: {
        bloodType: 'O+',
        hemoglobin: '14.2',
        hematocrit: '42',
        glucose: '95',
        urea: '38',
      },
      preOp: {
        diagnosis: 'Apendicite aguda',
        physicalStatus: 'ASA II',
        risk: 'Baixo',
      },
    },
  });

  await uploadTemplatePdf(org.id);

  console.log('✅ Seed concluído!');
  console.log('   Login: admin@docdesk.com / admin123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
