<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { http } from '@/services/http';

interface Record {
  id: string;
  procedure: string;
  hospital: string;
  status: 'DRAFT' | 'FINALIZED' | 'ARCHIVED';
  scheduledAt: string;
  patient: { id: string; fullName: string };
}

const items = ref<Record[]>([]);
const loading = ref(true);

onMounted(async () => {
  const { data } = await http.get<{ items: Record[] }>('/records');
  items.value = data.items;
  loading.value = false;
});

async function downloadPdf(id: string) {
  window.open(`${import.meta.env.VITE_API_URL}/api/v1/records/${id}/pdf`, '_blank');
}

async function regenerate(id: string) {
  await http.post(`/records/${id}/regenerate-pdf`);
  alert('PDF sendo gerado. Atualize em alguns segundos.');
}

const statusColors = {
  DRAFT: 'bg-amber-100 text-amber-700',
  FINALIZED: 'bg-emerald-100 text-emerald-700',
  ARCHIVED: 'bg-slate-100 text-slate-600',
};
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold mb-6">Fichas Anestésicas</h1>

    <div v-if="loading" class="text-slate-500">Carregando...</div>

    <div v-else class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-left text-xs uppercase text-slate-500">
          <tr>
            <th class="px-4 py-3">Paciente</th>
            <th class="px-4 py-3">Procedimento</th>
            <th class="px-4 py-3">Hospital</th>
            <th class="px-4 py-3">Data</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="r in items" :key="r.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-medium">{{ r.patient.fullName }}</td>
            <td class="px-4 py-3">{{ r.procedure }}</td>
            <td class="px-4 py-3">{{ r.hospital }}</td>
            <td class="px-4 py-3">{{ new Date(r.scheduledAt).toLocaleString('pt-BR') }}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 rounded text-xs" :class="statusColors[r.status]">
                {{ r.status }}
              </span>
            </td>
            <td class="px-4 py-3 text-right space-x-2">
              <button @click="regenerate(r.id)" class="text-brand-600 hover:underline text-xs">
                Gerar PDF
              </button>
              <button @click="downloadPdf(r.id)" class="text-brand-600 hover:underline text-xs">
                Baixar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
