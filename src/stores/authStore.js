import { reactive, computed } from 'vue'

const AUTH_SESSION_KEY = 'motocare_auth_session_v1'
const AUTH_CRED_KEY = 'motocare_auth_creds_v1'

// Pure-JS SHA-256 so password verification works reliably over HTTP, localhost, or file://
export function sha256(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount))
  const mathPow = Math.pow
  const maxWord = mathPow(2, 32)
  let result = ''
  const words = []
  const asciiBitLength = ascii.length * 8

  let hash = (sha256.h = sha256.h || [])
  let k = (sha256.k = sha256.k || [])
  let primeCounter = k.length
  const isComposite = {}

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0
    }
  }

  // Encode UTF-8 string cleanly
  const utf8 = unescape(encodeURIComponent(ascii))
  const bitLen = utf8.length * 8
  let padded = utf8 + '\x80'
  while ((padded.length % 64) - 56) padded += '\x00'

  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i)
    if (j >> 8) return ''
    words[i >> 2] |= j << (((3 - i) % 4) * 8)
  }
  words[words.length] = (bitLen / maxWord) | 0
  words[words.length] = bitLen

  const hashCopy = hash.slice(0, 8)
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16))
    const oldHash = hashCopy.slice(0)

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15]
      const w2 = w[i - 2]
      const a = hashCopy[0]
      const e = hashCopy[4]
      const temp1 =
        hashCopy[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hashCopy[5]) ^ (~e & hashCopy[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0)
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hashCopy[1]) ^ (a & hashCopy[2]) ^ (hashCopy[1] & hashCopy[2]))

      hashCopy.unshift((temp1 + temp2) | 0)
      hashCopy[4] = (hashCopy[4] + temp1) | 0
      hashCopy.pop()
    }

    for (let i = 0; i < 8; i++) {
      hashCopy[i] = (hashCopy[i] + oldHash[i]) | 0
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hashCopy[i] >> (j * 8)) & 255
      result += (b < 16 ? '0' : '') + b.toString(16)
    }
  }
  return result
}

const DEFAULT_CREDS = {
  admin: {
    username: 'admin',
    name: 'Admin Bengkel',
    role: 'admin',
    passwordHash: '588f192433f14564d3800cfad676a2554446b2bae9776dea25088885b5caf3eb',
  },
  owner: {
    username: 'owner',
    name: 'Owner Bengkel',
    role: 'owner',
    passwordHash: '416bc6acf821a6f1a47b16b2ffd63a3e5cd7f3ed7bd66b0138e86845bf646872',
  },
}

function loadCredentials() {
  try {
    const raw = localStorage.getItem(AUTH_CRED_KEY)
    if (!raw) return structuredClone(DEFAULT_CREDS)
    const parsed = JSON.parse(raw)
    return {
      admin: { ...DEFAULT_CREDS.admin, ...(parsed.admin || {}) },
      owner: { ...DEFAULT_CREDS.owner, ...(parsed.owner || {}) },
    }
  } catch {
    return structuredClone(DEFAULT_CREDS)
  }
}

function loadSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const state = reactive({
  credentials: loadCredentials(),
  session: loadSession(),
})

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(state.session?.role))
  const currentRole = computed(() => state.session?.role || null)
  const currentUser = computed(() => state.session || null)

  function login(expectedRole, usernameInput, passwordInput) {
    const cred = state.credentials[expectedRole]
    if (!cred) return { ok: false, message: 'Role tidak valid.' }

    const cleanUser = (usernameInput || '').trim().toLowerCase()
    const passHash = sha256(passwordInput || '')

    if (cleanUser !== cred.username.toLowerCase() || passHash !== cred.passwordHash) {
      return {
        ok: false,
        message: 'Username atau password salah. Periksa kembali akses Anda.',
      }
    }

    const sessionData = {
      role: cred.role,
      username: cred.username,
      name: cred.name,
      loginAt: new Date().toISOString(),
    }
    state.session = sessionData
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionData))
    return { ok: true, session: sessionData }
  }

  function loginUnified(usernameInput, passwordInput, rolePreference = 'auto') {
    if (rolePreference === 'admin' || rolePreference === 'owner') {
      return login(rolePreference, usernameInput, passwordInput)
    }
    const cleanUser = (usernameInput || '').trim().toLowerCase()
    const passHash = sha256(passwordInput || '')

    for (const roleKey of ['admin', 'owner']) {
      const cred = state.credentials[roleKey]
      if (cleanUser === cred.username.toLowerCase() && passHash === cred.passwordHash) {
        const sessionData = {
          role: cred.role,
          username: cred.username,
          name: cred.name,
          loginAt: new Date().toISOString(),
        }
        state.session = sessionData
        sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionData))
        return { ok: true, session: sessionData }
      }
    }

    return {
      ok: false,
      message: 'Username atau password salah untuk akun Admin maupun Owner.',
    }
  }

  function logout() {
    state.session = null
    sessionStorage.removeItem(AUTH_SESSION_KEY)
  }

  function updatePassword(targetRole, ownerCurrentPassword, newPassword) {
    if (state.session?.role !== 'owner') {
      return { ok: false, message: 'Hanya Owner yang dapat mengubah password.' }
    }
    const ownerHash = sha256(ownerCurrentPassword || '')
    if (ownerHash !== state.credentials.owner.passwordHash) {
      return { ok: false, message: 'Password Owner saat ini tidak sesuai.' }
    }
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, message: 'Password baru minimal 6 karakter.' }
    }

    state.credentials[targetRole].passwordHash = sha256(newPassword)
    localStorage.setItem(AUTH_CRED_KEY, JSON.stringify(state.credentials))
    return { ok: true, message: `Password ${targetRole.toUpperCase()} berhasil diperbarui.` }
  }

  function resetAuthCredentials() {
    state.credentials = structuredClone(DEFAULT_CREDS)
    localStorage.removeItem(AUTH_CRED_KEY)
  }

  return {
    isAuthenticated,
    currentRole,
    currentUser,
    login,
    loginUnified,
    logout,
    updatePassword,
    resetAuthCredentials,
  }
}
