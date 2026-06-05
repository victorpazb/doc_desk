import { z } from 'zod';

export const sexEnum = z.enum(['M', 'F', 'OTHER']);

export const addressSchema = z.object({
  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  state: z.string().length(2).optional(),
  zip: z.string().optional(),
});

export const clinicalHistorySchema = z.object({
  allergies: z.array(z.string()).default([]),
  conditions: z.array(z.string()).default([]),
  medications: z.array(z.string()).default([]),
  surgeries: z.array(z.string()).default([]),
});

export const createPatientSchema = z.object({
  fullName: z.string().min(2).max(200),
  birthDate: z.coerce.date(),
  cpf: z.string().regex(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, 'CPF inválido'),
  sex: sexEnum,
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: addressSchema.optional(),
  insurance: z.string().optional(),
  medicalNotes: z.string().optional(),
  clinicalHistory: clinicalHistorySchema.optional(),
});

export const updatePatientSchema = createPatientSchema.partial();

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type Address = z.infer<typeof addressSchema>;
export type ClinicalHistory = z.infer<typeof clinicalHistorySchema>;
