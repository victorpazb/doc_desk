import { http } from './http';
import type {
  PdfTemplateDto,
  PdfFieldInfo,
  PdfTemplateMode,
  OverlayMapping,
  AcroformMapping,
} from '@doc-desk/shared';

export interface TemplatePageInfo {
  page: number;
  width: number;
  height: number;
}

export const templatesService = {
  list: () => http.get<PdfTemplateDto[]>('/templates').then((r) => r.data),

  get: (id: string) => http.get<PdfTemplateDto>(`/templates/${id}`).then((r) => r.data),

  getFields: (id: string) =>
    http.get<PdfFieldInfo[]>(`/templates/${id}/fields`).then((r) => r.data),

  getPages: (id: string) =>
    http.get<TemplatePageInfo[]>(`/templates/${id}/pages`).then((r) => r.data),

  upload: (name: string, mode: PdfTemplateMode, file: File) => {
    const form = new FormData();
    form.append('name', name);
    form.append('mode', mode);
    form.append('file', file);
    return http
      .post<PdfTemplateDto>('/templates', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  updateMapping: (id: string, fieldMapping: AcroformMapping | OverlayMapping) =>
    http
      .patch<PdfTemplateDto>(`/templates/${id}/mapping`, { fieldMapping })
      .then((r) => r.data),

  remove: (id: string) => http.delete(`/templates/${id}`),

  fileUrl: (id: string) =>
    `${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/api/v1/templates/${id}/file`,
};
