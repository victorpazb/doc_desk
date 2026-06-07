<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const email = ref('admin@docdesk.com');
const password = ref('admin123');
const loading = ref(false);
const error = ref('');

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

async function handleLogin() {
  loading.value = true;
  error.value = '';
  try {
    await auth.login({ email: email.value, password: password.value });
    // #const redirect = (route.query.redirect as string) ?? '/dashboard';
    const redirect = '/dashboard';
    router.push(redirect);
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Erro ao entrar';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
    <div class="card w-full max-w-sm p-8">
      <div class="text-center mb-6">
        <h1 class="text-2xl font-bold text-brand-700">DocDesk</h1>
        <p class="text-sm text-slate-500 mt-1">Acesse sua conta</p>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="label">E-mail</label>
          <input v-model="email" type="email" required class="input" />
        </div>
        <div>
          <label class="label">Senha</label>
          <input v-model="password" type="password" required class="input" />
        </div>

        <div v-if="error" class="text-sm text-red-600 bg-red-50 p-2 rounded">
          {{ error }}
        </div>

        <button type="submit" :disabled="loading" class="btn-primary w-full">
          {{ loading ? 'Entrando...' : 'Entrar' }}
        </button>
      </form>
    </div>
  </div>
</template>
