<script setup>
import { ref, watch } from 'vue'
import { useAuth } from '../stores/authStore'
import { useBengkel } from '../stores/bengkelStore'

const props = defineProps({
  highlightRole: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['navigate', 'success'])

const { loginUnified } = useAuth()
const { store } = useBengkel()

const selectedRole = ref(props.highlightRole === 'admin' || props.highlightRole === 'owner' ? props.highlightRole : 'auto')
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const errorMessage = ref('')

watch(
  () => props.highlightRole,
  (val) => {
    selectedRole.value = val === 'admin' || val === 'owner' ? val : 'auto'
    errorMessage.value = ''
  }
)

function handleLogin() {
  errorMessage.value = ''
  const res = loginUnified(username.value, password.value, selectedRole.value)
  if (!res.ok) {
    errorMessage.value = res.message
    return
  }
  emit('success', res.session.role)
}
</script>

<template>
  <div class="login-shell">
    <div class="login-card" style="max-width: 460px;">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px;">
        <span class="login-role-tag" :class="selectedRole === 'owner' ? 'owner' : 'admin'" style="margin-bottom: 0;">
          🔐 Login Owner &amp; Admin
        </span>
        <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 600;">
          {{ store.workshopInfo.name }}
        </span>
      </div>

      <h1 style="font-size: 1.55rem; font-weight: 800; margin-bottom: 6px;">
        Masuk Portal Internal
      </h1>
      <p style="font-size: 0.87rem; color: var(--text-muted); margin-bottom: 18px;">
        Satu halaman login untuk <strong>Owner</strong> dan <strong>Admin</strong>. Sistem akan mengarahkan ke dashboard sesuai akun Anda.
      </p>

      <!-- Mode Pilihan Akses -->
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; background: var(--surface-alt); padding: 5px; border-radius: 10px; margin-bottom: 18px;">
        <button
          type="button"
          class="btn btn-sm"
          :class="selectedRole === 'auto' ? 'btn-dark' : 'btn-ghost'"
          style="width: 100%;"
          @click="selectedRole = 'auto'"
        >
          Otomatis
        </button>
        <button
          type="button"
          class="btn btn-sm"
          :class="selectedRole === 'admin' ? 'btn-dark' : 'btn-ghost'"
          style="width: 100%;"
          @click="selectedRole = 'admin'"
        >
          🛡️ Admin
        </button>
        <button
          type="button"
          class="btn btn-sm"
          :class="selectedRole === 'owner' ? 'btn-primary' : 'btn-ghost'"
          style="width: 100%;"
          @click="selectedRole = 'owner'"
        >
          👑 Owner
        </button>
      </div>

      <div v-if="errorMessage" class="alert alert-error" style="margin-bottom: 14px;">
        {{ errorMessage }}
      </div>

      <form style="display: flex; flex-direction: column; gap: 14px;" @submit.prevent="handleLogin">
        <div class="field">
          <label>Username</label>
          <input
            v-model="username"
            class="input"
            autocomplete="username"
            :placeholder="selectedRole === 'owner' ? 'Username owner' : selectedRole === 'admin' ? 'Username admin' : 'Masukkan username admin atau owner'"
            required
          />
        </div>

        <div class="field">
          <label>Password</label>
          <div style="display: flex; gap: 8px;">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="input"
              autocomplete="current-password"
              placeholder="Masukkan password"
              required
            />
            <button
              type="button"
              class="btn btn-outline btn-sm"
              style="min-width: 72px;"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? 'Tutup' : 'Lihat' }}
            </button>
          </div>
        </div>

        <button
          type="submit"
          class="btn"
          :class="selectedRole === 'owner' ? 'btn-primary' : 'btn-dark'"
          style="width: 100%; padding: 12px; margin-top: 4px;"
        >
          Masuk Sekarang
        </button>
      </form>

      <div style="margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
        <button type="button" class="btn btn-ghost btn-sm" @click="emit('navigate', '/')">
          ← Kembali ke Halaman Pelanggan
        </button>
      </div>
    </div>
  </div>
</template>
