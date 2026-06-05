<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { patientsService, type Patient } from '@/services/patients.service';
import { useDebounceFn } from '@vueuse/core';

const items = ref<Patient[]>([]);
const total = ref(0);
const page = ref(1);
const limit = 20;
const search = ref('');
const loading = ref(false);

async function fetch() {
  loading.value = true;
  try {
    const data = await patientsService.list({
      page: page.value,
      limit,
      search: search.value || undefined,
    });
    items.value = data.items;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

const debouncedFetch = useDebounceFn(() => {
  page.value = 1;
  fetch();
}, 300);

watch(search, debouncedFetch);
onMounted(fetch);

async function remove(id: string) {
  if (!confirm('Excluir paciente?')) return;
  await patientsService.remove(id);
  fetch();
}
</script>

<template>
  <div class="p-8">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold">Pacientes</h1>
      <RouterLink to="/patients/new" class="btn-primary">+ Novo paciente</RouterLink>
    </div>

    <div class="card p-4 mb-4">
      <input v-model="search" placeholder="Buscar por nome ou CPF..." class="input" />
    </div>

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-left text-xs uppercase text-slate-500">
          <tr>
            <th class="px-4 py-3">Nome</th>
            <th class="px-4 py-3">CPF</th>
            <th class="px-4 py-3">Telefone</th>
            <th class="px-4 py-3">Convênio</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-if="loading">
            <td colspan="5" class="px-4 py-6 text-center text-slate-500">Carregando...</td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="5" class="px-4 py-6 text-center text-slate-500">
              Nenhum paciente encontrado.
            </td>
          </tr>
          <tr v-for="p in items" :key="p.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-medium">{{ p.fullName }}</td>
            <td class="px-4 py-3">{{ p.cpf }}</td>
            <td class="px-4 py-3">{{ p.phone ?? '—' }}</td>
            <td class="px-4 py-3">{{ p.insurance ?? '—' }}</td>
            <td class="px-4 py-3 text-right space-x-2">
              <RouterLink
                :to="`/patients/${p.id}`"
                class="text-brand-600 hover:underline text-xs"
              >Editar</RouterLink>
              <button
                @click="remove(p.id)"
                class="text-red-600 hover:underline text-xs"
              >Excluir</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-4 flex justify-between text-sm text-slate-500">
      <div>{{ total }} pacientes</div>
      <div class="space-x-2">
        <button
          @click="page--; fetch()"
          :disabled="page === 1"
          class="btn-secondary text-xs"
        >Anterior</button>
        <span>Página {{ page }}</span>
        <button
          @click="page++; fetch()"
          :disabled="page * limit >= total"
          class="btn-secondary text-xs"
        >Próxima</button>
      </div>
    </div>
  </div>
</template>
