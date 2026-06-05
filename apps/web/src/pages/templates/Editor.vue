<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { templatesService } from '@/services/templates.service';
import type { PdfTemplateDto } from '@doc-desk/shared';
import AcroformEditor from '@/components/templates/AcroformEditor.vue';
import OverlayEditor from '@/components/templates/OverlayEditor.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();

const template = ref<PdfTemplateDto | null>(null);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    template.value = await templatesService.get(props.id);
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Erro ao carregar';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="p-8">
    <button
      @click="router.push('/templates')"
      class="text-sm text-slate-500 hover:text-slate-700 mb-2"
    >
      ← Templates
    </button>

    <div v-if="loading" class="text-slate-500">Carregando...</div>
    <div v-else-if="error" class="text-red-600 bg-red-50 p-3 rounded">{{ error }}</div>

    <template v-else-if="template">
      <AcroformEditor v-if="template.mode === 'ACROFORM'" :template="template" />
      <OverlayEditor v-else :template="template" />
    </template>
  </div>
</template>
