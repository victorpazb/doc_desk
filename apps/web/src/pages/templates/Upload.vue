<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { templatesService } from '@/services/templates.service';
import type { PdfTemplateMode } from '@doc-desk/shared';

const router = useRouter();

const name = ref('');
const mode = ref<PdfTemplateMode>('OVERLAY');
const file = ref<File | null>(null);
const dragOver = ref(false);
const loading = ref(false);
const error = ref('');

function onFile(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files?.[0]) selectFile(target.files[0]);
}

function selectFile(f: File) {
  if (f.type !== 'application/pdf') {
    error.value = 'Apenas arquivos PDF são aceitos';
    return;
  }
  if (f.size > 10 * 1024 * 1024) {
    error.value = 'Arquivo excede 10MB';
    return;
  }
  file.value = f;
  if (!name.value) name.value = f.name.replace(/\.pdf$/i, '');
  error.value = '';
}

function onDrop(e: DragEvent) {
  e.preventDefault();
  dragOver.value = false;
  const f = e.dataTransfer?.files[0];
  if (f) selectFile(f);
}

async function submit() {
  if (!file.value || !name.value) return;
  loading.value = true;
  error.value = '';
  try {
    const created = await templatesService.upload(name.value, mode.value, file.value);
    router.push(`/templates/${created.id}/editor`);
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Erro ao enviar';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <h1 class="text-2xl font-bold mb-6">Novo template PDF</h1>

    <form @submit.prevent="submit" class="card p-6 space-y-4">
      <div>
        <label class="label">Nome do template</label>
        <input v-model="name" required class="input" placeholder="Ex: Ficha Hospital São Lucas" />
      </div>

      <div>
        <label class="label">Modo de preenchimento</label>
        <div class="grid grid-cols-2 gap-3">
          <label
            class="border rounded-lg p-3 cursor-pointer transition"
            :class="mode === 'OVERLAY'
              ? 'border-brand-500 bg-brand-50'
              : 'border-slate-200 hover:border-slate-300'"
          >
            <input v-model="mode" type="radio" value="OVERLAY" class="sr-only" />
            <div class="font-medium text-sm">Overlay (recomendado)</div>
            <div class="text-xs text-slate-500 mt-1">
              Desenha sobre o PDF por coordenadas. Funciona com qualquer PDF.
            </div>
          </label>

          <label
            class="border rounded-lg p-3 cursor-pointer transition"
            :class="mode === 'ACROFORM'
              ? 'border-brand-500 bg-brand-50'
              : 'border-slate-200 hover:border-slate-300'"
          >
            <input v-model="mode" type="radio" value="ACROFORM" class="sr-only" />
            <div class="font-medium text-sm">AcroForm</div>
            <div class="text-xs text-slate-500 mt-1">
              Preenche campos editáveis já existentes no PDF.
            </div>
          </label>
        </div>
      </div>

      <div>
        <label class="label">Arquivo PDF</label>
        <label
          @dragover.prevent="dragOver = true"
          @dragleave.prevent="dragOver = false"
          @drop="onDrop"
          :class="[
            'flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8 cursor-pointer transition',
            dragOver ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:border-slate-400',
          ]"
        >
          <input type="file" accept="application/pdf" class="hidden" @change="onFile" />
          <div v-if="file" class="text-center">
            <div class="text-3xl">📄</div>
            <div class="font-medium mt-2">{{ file.name }}</div>
            <div class="text-xs text-slate-500">{{ (file.size / 1024).toFixed(1) }} KB</div>
          </div>
          <div v-else class="text-center text-slate-500">
            <div class="text-3xl">⬆️</div>
            <div class="mt-2">Arraste o PDF aqui ou clique para selecionar</div>
            <div class="text-xs mt-1">Máx. 10 MB</div>
          </div>
        </label>
      </div>

      <div v-if="error" class="text-sm text-red-600 bg-red-50 p-2 rounded">{{ error }}</div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" @click="router.back()" class="btn-secondary">Cancelar</button>
        <button type="submit" :disabled="!file || !name || loading" class="btn-primary">
          {{ loading ? 'Enviando...' : 'Enviar e mapear' }}
        </button>
      </div>
    </form>
  </div>
</template>
