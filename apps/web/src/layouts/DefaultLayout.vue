<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const auth = useAuthStore();
const router = useRouter();

async function handleLogout() {
  // await auth.logout();
  router.push({ name: 'login' });
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/patients', label: 'Pacientes', icon: '👥' },
  { to: '/records', label: 'Fichas', icon: '📋' },
  { to: '/templates', label: 'Templates PDF', icon: '📄' },
];
</script>

<template>
  <div class="min-h-screen flex">
    <aside class="w-64 bg-white border-r border-slate-200 flex flex-col">
      <div class="p-6 border-b border-slate-200">
        <h1 class="text-xl font-bold text-brand-700">DocDesk</h1>
        <p class="text-xs text-slate-500 mt-1">Gestão Anestésica</p>
      </div>

      <nav class="flex-1 p-3 space-y-1">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 transition"
          active-class="bg-brand-50 text-brand-700 font-medium"
        >
          <span>{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="p-4 border-t border-slate-200">
        <div class="text-sm font-medium text-slate-800">{{ auth.user?.name }}</div>
        <div class="text-xs text-slate-500">{{ auth.user?.email }}</div>
        <button
          @click="handleLogout"
          class="mt-3 text-xs text-slate-500 hover:text-slate-700"
        >
          Sair
        </button>
      </div>
    </aside>

    <main class="flex-1 overflow-auto">
      <RouterView />
    </main>
  </div>
</template>
