import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/auth/Login.vue'),
      meta: { layout: 'auth' },
    },
    {
      path: '/',
      component: () => import('@/layouts/DefaultLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/dashboard' },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/pages/Dashboard.vue'),
        },
        {
          path: 'patients',
          name: 'patients',
          component: () => import('@/pages/patients/List.vue'),
        },
        {
          path: 'patients/new',
          name: 'patients-new',
          component: () => import('@/pages/patients/Form.vue'),
        },
        {
          path: 'patients/:id',
          name: 'patients-edit',
          component: () => import('@/pages/patients/Form.vue'),
          props: true,
        },
        {
          path: 'records',
          name: 'records',
          component: () => import('@/pages/records/List.vue'),
        },
        {
          path: 'templates',
          name: 'templates',
          component: () => import('@/pages/templates/List.vue'),
        },
        {
          path: 'templates/upload',
          name: 'templates-upload',
          component: () => import('@/pages/templates/Upload.vue'),
        },
        {
          path: 'templates/:id/editor',
          name: 'templates-editor',
          component: () => import('@/pages/templates/Editor.vue'),
          props: true,
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.name === 'login' && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }
});
