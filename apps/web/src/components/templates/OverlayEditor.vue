<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import { templatesService, type TemplatePageInfo } from '@/services/templates.service';
import { recordFieldCatalog } from '@doc-desk/shared';
import type { PdfTemplateDto, OverlayMapping, OverlayField } from '@doc-desk/shared';
// @ts-expect-error - PDF.js types
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
// @ts-expect-error - worker URL
import workerSrc from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const props = defineProps<{ template: PdfTemplateDto }>();

const mapping = ref<OverlayMapping>({ ...(props.template.fieldMapping as OverlayMapping) });
const pages = ref<TemplatePageInfo[]>([]);
const currentPage = ref(1);
const saving = ref(false);
const saved = ref(false);
const loading = ref(true);
const selectedId = ref<string | null>(null);

const canvasRef = ref<HTMLCanvasElement | null>(null);
const overlayRef = ref<HTMLDivElement | null>(null);
const renderScale = ref(1.4); // px por ponto PDF

let pdfDoc: any = null;

const groupedFields = computed(() => {
  const map = new Map<string, typeof recordFieldCatalog[number][]>();
  for (const field of recordFieldCatalog) {
    const list = map.get(field.group) ?? [];
    list.push(field);
    map.set(field.group, list);
  }
  return Array.from(map.entries());
});

const pageInfo = computed(() =>
  pages.value.find((p) => p.page === currentPage.value)
);

const fieldsOnPage = computed(() =>
  Object.entries(mapping.value).filter(([, f]) => f.page === currentPage.value)
);

onMounted(async () => {
  pages.value = await templatesService.getPages(props.template.id);
  const url = templatesService.fileUrl(props.template.id);
  pdfDoc = await pdfjsLib.getDocument(url).promise;
  await renderPage();
  loading.value = false;
});

async function renderPage() {
  if (!pdfDoc) return;
  const page = await pdfDoc.getPage(currentPage.value);
  const viewport = page.getViewport({ scale: renderScale.value });

  await nextTick();
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
}

async function changePage(p: number) {
  currentPage.value = p;
  selectedId.value = null;
  await renderPage();
}

function onOverlayClick(e: MouseEvent) {
  if (!overlayRef.value || !pageInfo.value) return;
  const rect = overlayRef.value.getBoundingClientRect();
  const cssX = e.clientX - rect.left;
  const cssY = e.clientY - rect.top;

  // CSS px → ponto PDF (origem inferior-esquerdo)
  const x = cssX / renderScale.value;
  const y = pageInfo.value.height - cssY / renderScale.value;

  const id = `f_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  mapping.value = {
    ...mapping.value,
    [id]: {
      dataPath: '',
      x: round(x),
      y: round(y),
      page: currentPage.value,
      fontSize: 10,
    },
  };
  selectedId.value = id;
}

function updateField(id: string, patch: Partial<OverlayField>) {
  mapping.value = {
    ...mapping.value,
    [id]: { ...mapping.value[id]!, ...patch },
  };
}

function removeField(id: string) {
  const next = { ...mapping.value };
  delete next[id];
  mapping.value = next;
  if (selectedId.value === id) selectedId.value = null;
}

function cssPos(field: OverlayField) {
  if (!pageInfo.value) return { left: '0px', top: '0px' };
  return {
    left: `${field.x * renderScale.value}px`,
    top: `${(pageInfo.value.height - field.y) * renderScale.value}px`,
  };
}

function fieldLabel(path: string) {
  return recordFieldCatalog.find((f) => f.path === path)?.label ?? path;
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}

async function save() {
  saving.value = true;
  try {
    // Validar que todo field tem dataPath antes de salvar
    const cleaned: OverlayMapping = {};
    for (const [id, f] of Object.entries(mapping.value)) {
      if (f.dataPath) cleaned[id] = f;
    }
    await templatesService.updateMapping(props.template.id, cleaned);
    saved.value = true;
    setTimeout(() => (saved.value = false), 2000);
  } finally {
    saving.value = false;
  }
}

const totalMapped = computed(
  () => Object.values(mapping.value).filter((f) => f.dataPath).length
);
</script>

<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-bold">{{ template.name }}</h1>
        <div class="text-sm text-slate-500 mt-1">
          Overlay · {{ totalMapped }} campo(s) configurado(s)
        </div>
      </div>

      <div class="flex items-center gap-3">
        <span v-if="saved" class="text-sm text-emerald-600">✓ Salvo</span>
        <button @click="save" :disabled="saving" class="btn-primary">
          {{ saving ? 'Salvando...' : 'Salvar mapeamento' }}
        </button>
      </div>
    </div>

    <div class="card p-4 mb-4 flex items-center gap-4">
      <span class="text-sm text-slate-700">
        💡 <strong>Clique no PDF</strong> para posicionar um novo campo. Depois selecione o dado correspondente no painel da direita.
      </span>
    </div>

    <div v-if="loading" class="text-slate-500">Carregando PDF...</div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- PDF canvas + overlay -->
      <div class="lg:col-span-2">
        <div class="card p-4">
          <div class="flex justify-between items-center mb-3">
            <div class="flex gap-1">
              <button
                v-for="p in pages"
                :key="p.page"
                @click="changePage(p.page)"
                :class="[
                  'px-3 py-1 rounded text-sm',
                  p.page === currentPage
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200',
                ]"
              >Pg {{ p.page }}</button>
            </div>

            <div class="flex items-center gap-2 text-xs text-slate-500">
              <label>Zoom</label>
              <input
                v-model.number="renderScale"
                @change="renderPage"
                type="range"
                min="0.8"
                max="2.5"
                step="0.1"
                class="w-32"
              />
              <span>{{ renderScale.toFixed(1) }}x</span>
            </div>
          </div>

          <div class="relative inline-block overflow-auto border border-slate-200 max-h-[700px]">
            <canvas ref="canvasRef" />
            <div
              ref="overlayRef"
              @click="onOverlayClick"
              class="absolute inset-0 cursor-crosshair"
            >
              <div
                v-for="[id, field] in fieldsOnPage"
                :key="id"
                @click.stop="selectedId = id"
                :style="cssPos(field)"
                :class="[
                  'absolute px-1.5 py-0.5 text-[10px] font-medium rounded shadow-md cursor-pointer transition border',
                  selectedId === id
                    ? 'bg-amber-300 border-amber-600 z-20'
                    : field.dataPath
                    ? 'bg-emerald-200/80 border-emerald-500'
                    : 'bg-red-200/80 border-red-500',
                ]"
                style="transform: translateY(-100%)"
              >
                {{ field.dataPath ? fieldLabel(field.dataPath) : '— escolher —' }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Painel lateral -->
      <div class="card p-5 max-h-[760px] overflow-y-auto">
        <h2 class="font-semibold mb-1">Campos posicionados</h2>
        <p class="text-xs text-slate-500 mb-4">Página {{ currentPage }}</p>

        <div v-if="!fieldsOnPage.length" class="text-sm text-slate-500 text-center py-6">
          Clique no PDF para adicionar um campo.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="[id, field] in fieldsOnPage"
            :key="id"
            @click="selectedId = id"
            :class="[
              'border rounded-lg p-3 cursor-pointer transition',
              selectedId === id ? 'border-brand-500 bg-brand-50' : 'border-slate-200',
            ]"
          >
            <select
              :value="field.dataPath"
              @change="updateField(id, { dataPath: ($event.target as HTMLSelectElement).value })"
              @click.stop
              class="input text-xs mb-2"
            >
              <option value="">— Selecionar dado —</option>
              <optgroup v-for="[group, fields] in groupedFields" :key="group" :label="group">
                <option v-for="f in fields" :key="f.path" :value="f.path">{{ f.label }}</option>
              </optgroup>
            </select>

            <div class="grid grid-cols-3 gap-2 text-xs">
              <label class="block">
                <span class="text-slate-500">X</span>
                <input
                  :value="field.x"
                  @input="updateField(id, { x: Number(($event.target as HTMLInputElement).value) })"
                  @click.stop
                  type="number"
                  step="0.5"
                  class="input text-xs py-1"
                />
              </label>
              <label class="block">
                <span class="text-slate-500">Y</span>
                <input
                  :value="field.y"
                  @input="updateField(id, { y: Number(($event.target as HTMLInputElement).value) })"
                  @click.stop
                  type="number"
                  step="0.5"
                  class="input text-xs py-1"
                />
              </label>
              <label class="block">
                <span class="text-slate-500">Font</span>
                <input
                  :value="field.fontSize"
                  @input="updateField(id, { fontSize: Number(($event.target as HTMLInputElement).value) })"
                  @click.stop
                  type="number"
                  min="4" max="72"
                  class="input text-xs py-1"
                />
              </label>
            </div>

            <button
              @click.stop="removeField(id)"
              class="mt-2 text-xs text-red-600 hover:underline"
            >Remover</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
