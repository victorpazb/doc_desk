<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { templatesService } from '@/services/templates.service';
import type { PdfTemplateDto } from '@doc-desk/shared';

const items = ref<PdfTemplateDto[]>([]);
const loading = ref(true);

async function fetch() {
  loading.value = true;
  try {
    items.value = await templatesService.list();
  } finally {
    loading.value = false;
  }
}

onMounted(fetch);

async function remove(id: string) {
  if (!confirm('Excluir template?')) return;
  await templatesService.remove(id);
  fetch();
}
</script>

<template>
  <div class="p-8">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold">Templates PDF</h1>
      <RouterLink to="/templates/upload" class="btn-primary">+ Novo template</RouterLink>
    </div>

    <div v-if="loading" class="text-slate-500">Carregando...</div>

    <div v-else-if="!items.length" class="card p-12 text-center text-slate-500">
      Nenhum template cadastrado.
      <div class="mt-4">
        <RouterLink to="/templates/upload" class="btn-primary">Fazer upload</RouterLink>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="t in items" :key="t.id" class="card p-5">
        <div class="flex justify-between items-start">
          <div>
            <div class="font-semibold">{{ t.name }}</div>
            <div class="text-xs text-slate-500 mt-1">v{{ t.version }}</div>
          </div>
          <span
            class="text-xs px-2 py-0.5 rounded"
            :class="t.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'"
          >
            {{ t.active ? 'Ativo' : 'Inativo' }}
          </span>
        </div>

        <div class="text-xs text-slate-500 mt-3">
          {{ Object.keys(t.fieldMapping).length }} campos mapeados
        </div>

        <div class="flex gap-2 mt-4">
          <RouterLink
            :to="`/templates/${t.id}/editor`"
            class="btn-secondary text-xs flex-1"
          >Mapear campos</RouterLink>
          <button @click="remove(t.id)" class="text-red-600 text-xs px-2">Excluir</button>
        </div>
      </div>
    </div>
  </div>
</template>
