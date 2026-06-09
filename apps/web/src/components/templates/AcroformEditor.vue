<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { templatesService } from '@/services/templates.service';
import { recordFieldCatalog } from '@doc-desk/shared';
import type { PdfTemplateDto, PdfFieldInfo } from '@doc-desk/shared';

const props = defineProps<{ template: PdfTemplateDto }>();

const pdfFields = ref<PdfFieldInfo[]>([]);
const mapping = ref<Record<string, string>>({ ...(props.template.fieldMapping as Record<string, string>) });
const loading = ref(true);
const saving = ref(false);
const saved = ref(false);
const pdfUrl = templatesService.fileUrl(props.template.id);

const groups = computed(() => {
  const map = new Map<string, typeof recordFieldCatalog[number][]>();
  for (const field of recordFieldCatalog) {
    const list = map.get(field.group) ?? [];
    list.push(field);
    map.set(field.group, list);
  }
  return Array.from(map.entries());
});

const mappedCount = computed(() => Object.values(mapping.value).filter(Boolean).length);

onMounted(async () => {
  try {
    pdfFields.value = await templatesService.getFields(props.template.id);
  } finally {
    loading.value = false;
  }
});

function setMapping(pdfField: string, dataPath: string) {
  if (!dataPath) {
    delete mapping.value[pdfField];
    mapping.value = { ...mapping.value };
  } else {
    mapping.value = { ...mapping.value, [pdfField]: dataPath };
  }
}

async function save() {
  saving.value = true;
  try {
    await templatesService.updateMapping(props.template.id, mapping.value);
    saved.value = true;
    setTimeout(() => (saved.value = false), 2000);
  } finally {
    saving.value = false;
  }
}

const typeIcons: Record<PdfFieldInfo['type'], string> = {
  text: '📝', checkbox: '☑️', dropdown: '▾', radio: '◉', unknown: '❓',
};
</script>

<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold">{{ template.name }}</h1>
        <div class="text-sm text-slate-500 mt-1">
          AcroForm · {{ mappedCount }} / {{ pdfFields.length }} campos mapeados
        </div>
      </div>
      <div class="flex items-center gap-3">
        <span v-if="saved" class="text-sm text-emerald-600">✓ Salvo</span>
        <button @click="save" :disabled="saving" class="btn-primary">
          {{ saving ? 'Salvando...' : 'Salvar mapeamento' }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card p-6">
        <h2 class="font-semibold mb-1">Campos do PDF</h2>
        <p class="text-xs text-slate-500 mb-4">Vincule cada campo a um dado da ficha.</p>

        <div v-if="loading" class="text-sm text-slate-500">Carregando campos...</div>
        <div v-else-if="!pdfFields.length" class="text-sm text-slate-500 py-6 text-center">
          Este PDF não tem campos AcroForm. Considere recriar o template em modo Overlay.
        </div>

        <div v-else class="space-y-3 max-h-[600px] overflow-y-auto pr-2">
          <div
            v-for="field in pdfFields"
            :key="field.name"
            class="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <span class="text-lg">{{ typeIcons[field.type] }}</span>
            <div class="flex-1 min-w-0">
              <div class="font-mono text-sm truncate">{{ field.name }}</div>
              <div class="text-xs text-slate-500">{{ field.type }}</div>
            </div>
            <select
              :value="mapping[field.name] ?? ''"
              @change="setMapping(field.name, ($event.target as HTMLSelectElement).value)"
              class="input flex-1 text-sm"
            >
              <option value="">— Não mapear —</option>
              <optgroup v-for="[group, fields] in groups" :key="group" :label="group">
                <option v-for="f in fields" :key="f.path" :value="f.path">
                  {{ f.label }}
                </option>
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      <div class="card p-6">
        <h2 class="font-semibold mb-1">Preview do PDF</h2>
        <iframe :src="pdfUrl" class="w-full h-[600px] border rounded mt-4" />
      </div>
    </div>
  </div>
</template>
