<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuth } from './stores/authStore'
import PublicPortal from './components/PublicPortal.vue'
import LoginPage from './components/LoginPage.vue'
import AdminDashboard from './components/AdminDashboard.vue'
import OwnerDashboard from './components/OwnerDashboard.vue'

const { currentRole } = useAuth()

function parseRoute() {
  const hash = window.location.hash || ''
  if (hash === '#/login') return '/login'
  if (hash === '#/admin-login') return '/admin-login'
  if (hash === '#/owner-login') return '/owner-login'
  if (hash === '#/admin') return '/admin'
  if (hash === '#/owner') return '/owner'
  return '/'
}

const route = ref(parseRoute())

function navigate(path) {
  if (path === '/') {
    window.location.hash = ''
    route.value = '/'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  window.location.hash = `#${path}`
  route.value = path
  window.scrollTo({ top: 0 })
}

function handleHashChange() {
  route.value = parseRoute()
}

function handleKeydown(e) {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault()
    navigate('/admin-login')
  } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'o') {
    e.preventDefault()
    navigate('/owner-login')
  } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
    e.preventDefault()
    navigate('/login')
  }
}

onMounted(() => {
  window.addEventListener('hashchange', handleHashChange)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', handleHashChange)
  window.removeEventListener('keydown', handleKeydown)
})

const activeView = computed(() => {
  if (route.value === '/admin') {
    return currentRole.value === 'admin' ? 'admin-dashboard' : 'login-admin'
  }
  if (route.value === '/owner') {
    return currentRole.value === 'owner' ? 'owner-dashboard' : 'login-owner'
  }
  if (route.value === '/login') {
    if (currentRole.value === 'owner') return 'owner-dashboard'
    if (currentRole.value === 'admin') return 'admin-dashboard'
    return 'login'
  }
  if (route.value === '/admin-login') {
    return currentRole.value === 'admin' ? 'admin-dashboard' : 'login-admin'
  }
  if (route.value === '/owner-login') {
    return currentRole.value === 'owner' ? 'owner-dashboard' : 'login-owner'
  }
  return 'public'
})

function onLoginSuccess(role) {
  navigate(role === 'owner' ? '/owner' : '/admin')
}
</script>

<template>
  <PublicPortal v-if="activeView === 'public'" @navigate="navigate" />

  <LoginPage
    v-else-if="activeView === 'login' || activeView === 'login-admin' || activeView === 'login-owner'"
    :highlight-role="activeView === 'login-admin' ? 'admin' : activeView === 'login-owner' ? 'owner' : ''"
    @navigate="navigate"
    @success="onLoginSuccess"
  />

  <AdminDashboard
    v-else-if="activeView === 'admin-dashboard'"
    @navigate="navigate"
  />

  <OwnerDashboard
    v-else-if="activeView === 'owner-dashboard'"
    @navigate="navigate"
  />
</template>
