<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { patientsService } from '@/services/patients.service';

const props = defineProps<{ id?: string }>();
const router = useRouter();
const isEdit = computed(() => Boolean(props.id));

const form = ref({
  fullName: '',
  cpf: '',
  birthDate: '',
  sex: 'M' as 'M' | 'F' | 'OTHER',
  phone: '',
  email: '',
  insurance: '',
  medicalNotes: '',
});

const loading = ref(false);
const error = ref('');

onMounted(async () => {
  if (props.id) {
    const data = await patientsService.get(props.id);
    form.value = {
      fullName: data.fullName,
      cpf: data.cpf,
      birthDate: data.birthDate.slice(0, 10),
      sex: data.sex,
      phone: data.phone ?? '',
      email: data.email ?? '',
      insurance: data.insurance ?? '',
      medicalNotes: '',
    };
  }
});

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const payload = { ...form.value, birthDate: new Date(form.value.birthDate) };
    if (props.id) {
      await patientsService.update(props.id, payload);
    } else {
      await patientsService.create(payload);
    }
    router.push('/patients');
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Erro ao salvar';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <h1 class="text-2xl font-bold mb-6">
      {{ isEdit ? 'Editar paciente' : 'Novo paciente' }}
    </h1>

    <form @submit.prevent="submit" class="card p-6 space-y-4">
      <div>
        <label class="label">Nome completo</label>
        <input v-model="form.fullName" required class="input" />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="label">CPF</label>
          <input v-model="form.cpf" required class="input" placeholder="000.000.000-00" />
        </div>
        <div>
          <label class="label">Data de nascimento</label>
          <input v-model="form.birthDate" type="date" required class="input" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="label">Sexo</label>
          <select v-model="form.sex" class="input">
            <option value="M">Masculino</option>
            <option value="F">Feminino</option>
            <option value="OTHER">Outro</option>
          </select>
        </div>
        <div>
          <label class="label">Telefone</label>
          <input v-model="form.phone" class="input" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="label">E-mail</label>
          <input v-model="form.email" type="email" class="input" />
        </div>
        <div>
          <label class="label">Convênio</label>
          <input v-model="form.insurance" class="input" />
        </div>
      </div>

      <div>
        <label class="label">Observações médicas</label>
        <textarea v-model="form.medicalNotes" rows="3" class="input"></textarea>
      </div>

      <div v-if="error" class="text-sm text-red-600 bg-red-50 p-2 rounded">{{ error }}</div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" @click="router.back()" class="btn-secondary">Cancelar</button>
        <button type="submit" :disabled="loading" class="btn-primary">
          {{ loading ? 'Salvando...' : 'Salvar' }}
        </button>
      </div>
    </form>
  </div>
</template>
