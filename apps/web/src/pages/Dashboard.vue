<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { http } from '@/services/http';

interface Stats {
  patients: number;
  records: number;
  recordsThisWeek: number;
  draftRecords: number;
}

const stats = ref<Stats | null>(null);
const activity = ref<any[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    const [s, a] = await Promise.all([
      http.get<Stats>('/dashboard/stats'),
      http.get<any[]>('/dashboard/recent-activity'),
    ]);
    stats.value = s.data;
    activity.value = a.data;
  } finally {
    loading.value = false;
  }
});

const cards = [
  { key: 'patients', label: 'Pacientes', icon: '👥' },
  { key: 'records', label: 'Fichas totais', icon: '📋' },
  { key: 'recordsThisWeek', label: 'Esta semana', icon: '📅' },
  { key: 'draftRecords', label: 'Em rascunho', icon: '✏️' },
] as const;
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold text-slate-900 mb-6">Dashboard</h1>

    <div v-if="loading" class="text-slate-500">Carregando...</div>

    <div v-else-if="stats" class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      <div v-for="c in cards" :key="c.key" class="card p-5">
        <div class="text-2xl">{{ c.icon }}</div>
        <div class="text-3xl font-bold text-slate-900 mt-2">{{ stats[c.key] }}</div>
        <div class="text-sm text-slate-500 mt-1">{{ c.label }}</div>
      </div>
    </div>

    <div class="card p-6">
      <h2 class="text-lg font-semibold mb-4">Atividade recente</h2>
      <div v-if="!activity.length" class="text-slate-500 text-sm">Sem atividade.</div>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="r in activity" :key="r.id" class="py-3 flex justify-between text-sm">
          <div>
            <div class="font-medium">{{ r.patient.fullName }}</div>
            <div class="text-slate-500">{{ r.procedure }}</div>
          </div>
          <div class="text-right text-slate-500">
            <div>{{ r.status }}</div>
            <div class="text-xs">{{ new Date(r.updatedAt).toLocaleString('pt-BR') }}</div>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
