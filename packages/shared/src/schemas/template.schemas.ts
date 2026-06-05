import { z } from 'zod';

export const pdfTemplateModeEnum = z.enum(['ACROFORM', 'OVERLAY']);
export type PdfTemplateMode = z.infer<typeof pdfTemplateModeEnum>;

/**
 * Campos da ficha anestésica disponíveis para mapeamento.
 * Cada `path` é resolvido em runtime sobre o objeto da ficha (record + patient + doctor).
 */
export const recordFieldCatalog = [
  // ─── Paciente ──────────────────────────────────────────
  { path: 'patient.fullName', label: 'Paciente — Nome', group: 'Paciente' },
  { path: 'patient.cpf', label: 'Paciente — CPF', group: 'Paciente' },
  { path: 'patient.birthDate', label: 'Paciente — Data de nascimento', group: 'Paciente' },
  { path: 'patient.age', label: 'Paciente — Idade', group: 'Paciente' },
  { path: 'patient.sex', label: 'Paciente — Sexo', group: 'Paciente' },
  { path: 'patient.phone', label: 'Paciente — Telefone', group: 'Paciente' },
  { path: 'patient.insurance', label: 'Paciente — Convênio', group: 'Paciente' },

  // ─── Internação ────────────────────────────────────────
  { path: 'nursing.ward', label: 'Enfermaria', group: 'Internação' },
  { path: 'nursing.bed', label: 'Leito', group: 'Internação' },
  { path: 'nursing.recordNumber', label: 'Nº Prontuário', group: 'Internação' },

  // ─── Procedimento ──────────────────────────────────────
  { path: 'hospital', label: 'Hospital', group: 'Procedimento' },
  { path: 'procedure', label: 'Procedimento', group: 'Procedimento' },
  { path: 'anesthesiaType', label: 'Tipo de anestesia', group: 'Procedimento' },
  { path: 'scheduledAt', label: 'Data/hora agendada', group: 'Procedimento' },
  { path: 'startedAt', label: 'Início', group: 'Procedimento' },
  { path: 'finishedAt', label: 'Término', group: 'Procedimento' },
  { path: 'observations', label: 'Observações gerais', group: 'Procedimento' },

  // ─── Sinais vitais (admissão) ─────────────────────────
  { path: 'admissionVitals.bloodPressure', label: 'Adm — Pressão arterial', group: 'Sinais vitais (admissão)' },
  { path: 'admissionVitals.pulse', label: 'Adm — Pulso', group: 'Sinais vitais (admissão)' },
  { path: 'admissionVitals.respiration', label: 'Adm — Respiração', group: 'Sinais vitais (admissão)' },
  { path: 'admissionVitals.temperature', label: 'Adm — Temperatura', group: 'Sinais vitais (admissão)' },
  { path: 'admissionVitals.weight', label: 'Adm — Peso', group: 'Sinais vitais (admissão)' },
  { path: 'admissionVitals.height', label: 'Adm — Altura', group: 'Sinais vitais (admissão)' },

  // ─── Exames pré-op ─────────────────────────────────────
  { path: 'preOpExams.bloodType', label: 'Exames — Tipo sanguíneo', group: 'Exames pré-op' },
  { path: 'preOpExams.redCells', label: 'Exames — Hemácias', group: 'Exames pré-op' },
  { path: 'preOpExams.hemoglobin', label: 'Exames — Hemoglobina', group: 'Exames pré-op' },
  { path: 'preOpExams.hematocrit', label: 'Exames — Hematócrito', group: 'Exames pré-op' },
  { path: 'preOpExams.glucose', label: 'Exames — Glicemia', group: 'Exames pré-op' },
  { path: 'preOpExams.urea', label: 'Exames — Ureia', group: 'Exames pré-op' },
  { path: 'preOpExams.others', label: 'Exames — Outros', group: 'Exames pré-op' },
  { path: 'preOpExams.urine', label: 'Exames — Urina', group: 'Exames pré-op' },

  // ─── Exame físico ─────────────────────────────────────
  { path: 'physicalExam.respiratory', label: 'Físico — Ap. respiratório', group: 'Exame físico' },
  { path: 'physicalExam.asthma', label: 'Físico — Asma', group: 'Exame físico' },
  { path: 'physicalExam.bronchitis', label: 'Físico — Bronquite', group: 'Exame físico' },
  { path: 'physicalExam.circulatory', label: 'Físico — Ap. circulatório', group: 'Exame físico' },
  { path: 'physicalExam.ecg', label: 'Físico — ECG', group: 'Exame físico' },
  { path: 'physicalExam.digestive', label: 'Físico — Ap. digestivo', group: 'Exame físico' },
  { path: 'physicalExam.teeth', label: 'Físico — Dentes', group: 'Exame físico' },
  { path: 'physicalExam.neck', label: 'Físico — Pescoço', group: 'Exame físico' },
  { path: 'physicalExam.urinary', label: 'Físico — Ap. urinário', group: 'Exame físico' },
  { path: 'physicalExam.mentalState', label: 'Físico — Estado mental', group: 'Exame físico' },
  { path: 'physicalExam.ataraxics', label: 'Físico — Ataráxicos', group: 'Exame físico' },
  { path: 'physicalExam.corticoids', label: 'Físico — Corticóides', group: 'Exame físico' },
  { path: 'physicalExam.allergy', label: 'Físico — Alergia', group: 'Exame físico' },
  { path: 'physicalExam.hypotensors', label: 'Físico — Hipotensores', group: 'Exame físico' },

  // ─── Pré-op ────────────────────────────────────────────
  { path: 'preOp.diagnosis', label: 'Pré-op — Diagnóstico', group: 'Pré-op' },
  { path: 'preOp.physicalStatus', label: 'Pré-op — Estado físico (ASA)', group: 'Pré-op' },
  { path: 'preOp.risk', label: 'Pré-op — Risco', group: 'Pré-op' },
  { path: 'preOp.previousAnesthesia', label: 'Pré-op — Anestesias anteriores', group: 'Pré-op' },
  { path: 'preOp.preMedication', label: 'Pré-op — Pré-medicação', group: 'Pré-op' },
  { path: 'preOp.applied', label: 'Pré-op — Aplicadas', group: 'Pré-op' },
  { path: 'preOp.effect', label: 'Pré-op — Efeito', group: 'Pré-op' },

  // ─── Indução ───────────────────────────────────────────
  { path: 'induction.satisfactory', label: 'Indução — Satisfatória', group: 'Indução' },
  { path: 'induction.excitation', label: 'Indução — Excitação', group: 'Indução' },
  { path: 'induction.cough', label: 'Indução — Tosse', group: 'Indução' },
  { path: 'induction.laryngospasm', label: 'Indução — Laringoespasmo', group: 'Indução' },
  { path: 'induction.slow', label: 'Indução — Lenta', group: 'Indução' },
  { path: 'induction.nausea', label: 'Indução — Náuseas', group: 'Indução' },
  { path: 'induction.vomiting', label: 'Indução — Vômitos', group: 'Indução' },

  // ─── Manutenção ────────────────────────────────────────
  { path: 'maintenance.satisfactory', label: 'Manutenção — Satisfatória', group: 'Manutenção' },
  { path: 'maintenance.reasonIfNot', label: 'Manutenção — Motivo (se não)', group: 'Manutenção' },

  // ─── Despertar ─────────────────────────────────────────
  { path: 'recovery.reflexes', label: 'Despertar — Reflexos na SO', group: 'Despertar' },
  { path: 'recovery.obstruction', label: 'Despertar — Obstrução', group: 'Despertar' },
  { path: 'recovery.co2', label: 'Despertar — CO₂', group: 'Despertar' },
  { path: 'recovery.excitation', label: 'Despertar — Excitação', group: 'Despertar' },
  { path: 'recovery.nausea', label: 'Despertar — Náuseas', group: 'Despertar' },
  { path: 'recovery.vomiting', label: 'Despertar — Vômitos', group: 'Despertar' },
  { path: 'recovery.others', label: 'Despertar — Outros', group: 'Despertar' },
  { path: 'recovery.withCannula', label: 'Despertar — Com cânula', group: 'Despertar' },
  { path: 'recovery.toBed', label: 'Despertar — Para o leito', group: 'Despertar' },
  { path: 'recovery.conditions', label: 'Despertar — Condições', group: 'Despertar' },

  // ─── Conclusão ─────────────────────────────────────────
  { path: 'conclusion.position', label: 'Conclusão — Posição', group: 'Conclusão' },
  { path: 'conclusion.agents', label: 'Conclusão — Agentes', group: 'Conclusão' },
  { path: 'conclusion.cannula', label: 'Conclusão — Cânula', group: 'Conclusão' },
  { path: 'conclusion.technique', label: 'Conclusão — Técnica', group: 'Conclusão' },
  { path: 'conclusion.operation', label: 'Conclusão — Operação', group: 'Conclusão' },
  { path: 'conclusion.surgeons', label: 'Conclusão — Cirurgiões', group: 'Conclusão' },
  { path: 'conclusion.anesthesists', label: 'Conclusão — Anestesistas', group: 'Conclusão' },

  // ─── Médico ────────────────────────────────────────────
  { path: 'doctor.name', label: 'Médico — Nome', group: 'Médico' },
  { path: 'doctor.crm', label: 'Médico — CRM', group: 'Médico' },

  // ─── Sistema ───────────────────────────────────────────
  { path: 'generatedAt', label: 'Data de geração', group: 'Sistema' },
  { path: 'recordId', label: 'ID da ficha', group: 'Sistema' },
] as const;

export type RecordFieldPath = (typeof recordFieldCatalog)[number]['path'];

// ─── Tipos de mapping ──────────────────────────────────────
// ACROFORM: { "nomeDoCampoNoPDF": "patient.fullName" }
export const acroformMappingSchema = z.record(z.string(), z.string());
export type AcroformMapping = z.infer<typeof acroformMappingSchema>;

// OVERLAY: { "uuid": { dataPath, x, y, page, fontSize } }
export const overlayFieldSchema = z.object({
  dataPath: z.string(),
  x: z.number(),
  y: z.number(),
  page: z.number().int().min(1).default(1),
  fontSize: z.number().min(4).max(72).default(10),
  maxWidth: z.number().optional(),
});
export const overlayMappingSchema = z.record(z.string(), overlayFieldSchema);
export type OverlayField = z.infer<typeof overlayFieldSchema>;
export type OverlayMapping = z.infer<typeof overlayMappingSchema>;

export const updateMappingSchema = z.object({
  fieldMapping: z.record(z.string(), z.unknown()), // valida no service conforme o mode
});

export const createTemplateMetaSchema = z.object({
  name: z.string().min(1).max(200),
  mode: pdfTemplateModeEnum.default('ACROFORM'),
});

export type UpdateMappingInput = z.infer<typeof updateMappingSchema>;
export type CreateTemplateMetaInput = z.infer<typeof createTemplateMetaSchema>;

export interface PdfTemplateDto {
  id: string;
  name: string;
  version: number;
  mode: PdfTemplateMode;
  storageKey: string;
  fieldMapping: AcroformMapping | OverlayMapping;
  active: boolean;
  createdAt: string;
}

export interface PdfFieldInfo {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'unknown';
  page?: number;
}
