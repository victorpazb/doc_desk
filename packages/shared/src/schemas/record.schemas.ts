import { z } from 'zod';

export const anesthesiaTypeEnum = z.enum([
  'GENERAL',
  'REGIONAL',
  'LOCAL',
  'SEDATION',
  'COMBINED',
]);

export const recordStatusEnum = z.enum(['DRAFT', 'FINALIZED', 'ARCHIVED']);

export const medicationSchema = z.object({
  name: z.string().min(1),
  dose: z.string().min(1),
  route: z.string().min(1),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Use formato HH:MM'),
});

export const vitalSignSchema = z.object({
  time: z.string().regex(/^\d{2}:\d{2}$/),
  hr: z.number().int().min(0).max(300).optional(),
  bp: z.string().optional(),
  spo2: z.number().int().min(0).max(100).optional(),
  temp: z.number().min(20).max(45).optional(),
  notes: z.string().optional(),
});

// ─── Blocos opcionais usados em templates clássicos ────────
export const nursingSchema = z.object({
  ward: z.string().optional(),
  bed: z.string().optional(),
  recordNumber: z.string().optional(),
});

export const admissionVitalsSchema = z.object({
  bloodPressure: z.string().optional(),
  pulse: z.string().optional(),
  respiration: z.string().optional(),
  temperature: z.string().optional(),
  weight: z.string().optional(),
  height: z.string().optional(),
});

export const preOpExamsSchema = z.object({
  bloodType: z.string().optional(),
  redCells: z.string().optional(),
  hemoglobin: z.string().optional(),
  hematocrit: z.string().optional(),
  glucose: z.string().optional(),
  urea: z.string().optional(),
  others: z.string().optional(),
  urine: z.string().optional(),
});

export const physicalExamSchema = z.object({
  respiratory: z.string().optional(),
  asthma: z.string().optional(),
  bronchitis: z.string().optional(),
  circulatory: z.string().optional(),
  ecg: z.string().optional(),
  digestive: z.string().optional(),
  teeth: z.string().optional(),
  neck: z.string().optional(),
  urinary: z.string().optional(),
  mentalState: z.string().optional(),
  ataraxics: z.string().optional(),
  corticoids: z.string().optional(),
  allergy: z.string().optional(),
  hypotensors: z.string().optional(),
});

export const preOpSchema = z.object({
  diagnosis: z.string().optional(),
  physicalStatus: z.string().optional(), // ASA I-V
  risk: z.string().optional(),
  previousAnesthesia: z.string().optional(),
  preMedication: z.string().optional(),
  applied: z.string().optional(),
  effect: z.string().optional(),
});

export const inductionSchema = z.object({
  satisfactory: z.string().optional(),
  excitation: z.string().optional(),
  cough: z.string().optional(),
  laryngospasm: z.string().optional(),
  slow: z.string().optional(),
  nausea: z.string().optional(),
  vomiting: z.string().optional(),
});

export const maintenanceSchema = z.object({
  satisfactory: z.enum(['SIM', 'NÃO']).optional(),
  reasonIfNot: z.string().optional(),
});

export const recoverySchema = z.object({
  reflexes: z.string().optional(),
  obstruction: z.string().optional(),
  co2: z.string().optional(),
  excitation: z.string().optional(),
  nausea: z.string().optional(),
  vomiting: z.string().optional(),
  others: z.string().optional(),
  withCannula: z.string().optional(),
  toBed: z.enum(['SIM', 'NÃO']).optional(),
  conditions: z.string().optional(),
});

export const conclusionSchema = z.object({
  position: z.string().optional(),
  agents: z.string().optional(),
  cannula: z.string().optional(),
  technique: z.string().optional(),
  operation: z.string().optional(),
  surgeons: z.string().optional(),
  anesthesists: z.string().optional(),
});

// ─── Ficha completa ────────────────────────────────────────
export const createRecordSchema = z.object({
  patientId: z.string().cuid(),
  templateId: z.string().cuid().optional(),
  hospital: z.string().min(1).max(200),
  procedure: z.string().min(1).max(500),
  anesthesiaType: anesthesiaTypeEnum,
  scheduledAt: z.coerce.date(),
  startedAt: z.coerce.date().optional(),
  finishedAt: z.coerce.date().optional(),
  medications: z.array(medicationSchema).default([]),
  vitalSigns: z.array(vitalSignSchema).default([]),
  observations: z.string().optional(),
  signatureData: z.string().optional(),

  // Opcionais — usados quando o template exige
  nursing: nursingSchema.optional(),
  admissionVitals: admissionVitalsSchema.optional(),
  preOpExams: preOpExamsSchema.optional(),
  physicalExam: physicalExamSchema.optional(),
  preOp: preOpSchema.optional(),
  induction: inductionSchema.optional(),
  maintenance: maintenanceSchema.optional(),
  recovery: recoverySchema.optional(),
  conclusion: conclusionSchema.optional(),
});

export const updateRecordSchema = createRecordSchema.partial().omit({ patientId: true });

export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
export type Medication = z.infer<typeof medicationSchema>;
export type VitalSign = z.infer<typeof vitalSignSchema>;
