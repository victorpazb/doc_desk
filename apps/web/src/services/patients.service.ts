import { http } from './http';
import type {
  CreatePatientInput,
  UpdatePatientInput,
  PaginatedResult,
} from '@doc-desk/shared';

export interface Patient {
  id: string;
  fullName: string;
  cpf: string;
  birthDate: string;
  sex: 'M' | 'F' | 'OTHER';
  phone?: string;
  email?: string;
  insurance?: string;
}

export const patientsService = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    http.get<PaginatedResult<Patient>>('/patients', { params }).then((r) => r.data),
  get: (id: string) => http.get<Patient>(`/patients/${id}`).then((r) => r.data),
  create: (data: CreatePatientInput) =>
    http.post<Patient>('/patients', data).then((r) => r.data),
  update: (id: string, data: UpdatePatientInput) =>
    http.patch<Patient>(`/patients/${id}`, data).then((r) => r.data),
  remove: (id: string) => http.delete(`/patients/${id}`),
};
