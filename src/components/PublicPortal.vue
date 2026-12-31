<script setup>
import { ref, computed, watch } from 'vue'
import {
  useBengkel,
  ENGINE_PACKAGES,
  ROAD_RACE_OPTIONS,
  formatRupiah,
  getOrderTotal,
} from '../stores/bengkelStore'

const emit = defineEmits(['navigate'])

const { store, activeQueueCount, findOrdersByQuery } = useBengkel()

// BUAT MESIN SAKIT HATI - Brand Filter
const selectedEngineBrand = ref('Semua')
const engineBrands = ['Semua', 'Yamaha', 'Honda', 'Suzuki', 'Kawasaki']

const filteredEnginePackages = computed(() => {
  if (selectedEngineBrand.value === 'Semua') return ENGINE_PACKAGES
  return ENGINE_PACKAGES.filter((item) => item.brand === selectedEngineBrand.value)
})

// OPSI PILIHAN MESIN ROAD RACE (JASA + BIKIN MESIN)
const rrBrand = ref('Yamaha')
const rrMotor = ref(ROAD_RACE_OPTIONS.brands.Yamaha[0])
const rrClassId = ref(ROAD_RACE_OPTIONS.classes[1].id)
const rrModeId = ref(ROAD_RACE_OPTIONS.workModes[0].id)

watch(rrBrand, (newBrand) => {
  const list = ROAD_RACE_OPTIONS.brands[newBrand] || []
  rrMotor.value = list[0] || ''
})

const rrMotorList = computed(() => ROAD_RACE_OPTIONS.brands[rrBrand.value] || [])
const rrSelectedClass = computed(
  () => ROAD_RACE_OPTIONS.classes.find((c) => c.id === rrClassId.value) || ROAD_RACE_OPTIONS.classes[0]
)
const rrSelectedMode = computed(
  () => ROAD_RACE_OPTIONS.workModes.find((m) => m.id === rrModeId.value) || ROAD_RACE_OPTIONS.workModes[0]
)

const rrJasaCost = computed(() =>
  Math.round(rrSelectedClass.value.jasaPrice * rrSelectedMode.value.jasaMultiplier)
)
const rrBuildCost = computed(() =>
  Math.round(rrSelectedClass.value.buildPrice * rrSelectedMode.value.buildMultiplier)
)
const rrTotalCost = computed(() => rrJasaCost.value + rrBuildCost.value)

const rrWhatsappUrl = computed(() => {
  const text = `Halo ${store.workshopInfo.name}, saya mau konsultasi/order Road Race:%0A- Merk/Motor: ${rrBrand.value} ${rrMotor.value}%0A- Kelas: ${rrSelectedClass.value.name}%0A- Opsi: ${rrSelectedMode.value.name}%0A- Estimasi Jasa: ${formatRupiah(rrJasaCost.value)}%0A- Estimasi Bikin Mesin: ${formatRupiah(rrBuildCost.value)}%0A- Total Estimasi: ${formatRupiah(rrTotalCost.value)}`
  return `https://wa.me/${store.workshopInfo.whatsapp}?text=${text}`
})

// Service filter
const selectedCategory = ref('Semua')
const categories = computed(() => {
  const set = new Set(store.services.map((s) => s.category))
  return ['Semua', ...Array.from(set)]
})

const filteredServices = computed(() => {
  if (selectedCategory.value === 'Semua') return store.services
  return store.services.filter((s) => s.category === selectedCategory.value)
})

// Alat & Sparepart Search & Filter
const partSearch = ref('')
const partCategory = ref('Semua')
const partStockFilter = ref('Semua')

const partCategories = computed(() => {
  const set = new Set(store.parts.map((p) => p.category || 'Sparepart'))
  return ['Semua', ...Array.from(set)]
})

const filteredParts = computed(() => {
  const q = partSearch.value.trim().toLowerCase()
  return store.parts.filter((p) => {
    const matchCat = partCategory.value === 'Semua' || (p.category || 'Sparepart') === partCategory.value
    const matchQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    let matchStock = true
    if (partStockFilter.value === 'Tersedia') matchStock = p.stock > 0
    else if (partStockFilter.value === 'Habis') matchStock = p.stock <= 0
    return matchCat && matchQuery && matchStock
  })
})

// Live Status Tracker
const trackerQuery = ref('')
const trackedOrders = ref([])
const hasSearched = ref(false)

function runTrackerSearch() {
  hasSearched.value = true
  trackedOrders.value = findOrdersByQuery(trackerQuery.value)
}

function statusStepIndex(status) {
  if (status === 'Menunggu') return 0
  if (status === 'Dikerjakan') return 1
  if (status === 'Selesai') return 2
  if (status === 'Diambil') return 3
  return -1
}

function statusBadgeClass(status) {
  const map = {
    Menunggu: 'badge-menunggu',
    Dikerjakan: 'badge-dikerjakan',
    Selesai: 'badge-selesai',
    Diambil: 'badge-diambil',
    Dibatalkan: 'badge-dibatalkan',
  }
  return map[status] || 'badge-neutral'
}

function brandBadgeStyle(brand) {
  const styles = {
    Yamaha: { background: '#dbeafe', color: '#1d4ed8' },
    Honda: { background: '#fee2e2', color: '#b91c1c' },
    Suzuki: { background: '#e0e7ff', color: '#3730a3' },
    Kawasaki: { background: '#dcfce7', color: '#15803d' },
  }
  return styles[brand] || { background: 'var(--surface-alt)', color: 'var(--dark)' }
}

// Discreet 5x click secret trigger on footer copyright
const tapCount = ref(0)
let tapTimer = null

function handleSecretTap() {
  tapCount.value += 1
  clearTimeout(tapTimer)
  tapTimer = setTimeout(() => {
    tapCount.value = 0
  }, 2500)

  if (tapCount.value >= 5) {
    tapCount.value = 0
    emit('navigate', '/login')
  }
}
</script>

<template>
  <div>
    <!-- Public Navigation -->
    <header class="navbar">
      <div class="container navbar-inner">
        <a href="#beranda" class="brand">
          <span class="brand-icon">🏁</span>
          <span>{{ store.workshopInfo.name }}</span>
        </a>

        <nav class="nav-links">
          <a href="#mesin-sakit-hati">Mesin Sakit Hati</a>
          <a href="#road-race">Road Race</a>
          <a href="#layanan">Servis</a>
          <a href="#alat-sparepart">Alat &amp; Part</a>
          <a href="#cek-status">Cek Status</a>
        </nav>

        <a href="#cek-status" class="btn btn-primary btn-sm">Cek Status Servis</a>
      </div>
    </header>

    <!-- Hero -->
    <section id="beranda" class="hero">
      <div class="container hero-grid">
        <div>
          <div class="hero-pill">🔥 {{ store.workshopInfo.name }} • Spesialis Bikin Mesin &amp; Road Race</div>
          <h1>{{ store.workshopInfo.tagline }}</h1>
          <p>
            Dari servis harian hingga racikan mesin kompetisi lintas merk <strong>Yamaha, Honda, Suzuki, dan Kawasaki</strong>. Cek paket mesin andalan, rakit opsi Road Race, dan pantau status motor secara real-time.
          </p>
          <div class="hero-actions">
            <a href="#mesin-sakit-hati" class="btn btn-primary">🔥 Lihat Buat Mesin Sakit Hati</a>
            <a href="#road-race" class="btn btn-outline" style="background: rgba(255,255,255,0.08); color: #fff; border-color: rgba(255,255,255,0.2);">
              🏁 Opsi Mesin Road Race
            </a>
          </div>
        </div>

        <div class="hero-panel">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.85rem; color: #cbd5e1; font-weight: 600;">Status {{ store.workshopInfo.name }}</span>
            <span class="badge" style="background: rgba(34, 197, 94, 0.2); color: #86efac;">● Buka Hari Ini</span>
          </div>
          <div class="hero-stat-grid">
            <div class="hero-stat">
              <strong>{{ activeQueueCount }} Motor</strong>
              <span>Antrean &amp; Proses Servis</span>
            </div>
            <div class="hero-stat">
              <strong>{{ store.mechanics.filter((m) => m.status === 'Aktif').length }} Mekanik</strong>
              <span>Teknisi &amp; Tuner Aktif</span>
            </div>
            <div class="hero-stat">
              <strong>4 Merk</strong>
              <span>Yamaha • Honda • Suzuki • Kawasaki</span>
            </div>
            <div class="hero-stat">
              <strong>{{ store.parts.filter((p) => p.stock > 0).length }} Item</strong>
              <span>Alat &amp; Sparepart Ready</span>
            </div>
          </div>
          <p style="margin-top: 14px; font-size: 0.82rem; color: #94a3b8;">
            📍 {{ store.workshopInfo.address }}<br />
            🕒 {{ store.workshopInfo.hours }}
          </p>
        </div>
      </div>
    </section>

    <!-- Value Props -->
    <div class="container">
      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon">🔥</div>
          <h3 style="font-size: 1rem; margin-bottom: 4px;">Mesin Sakit Hati</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted);">RX King Blayer, Mio 58 Bebas, Vario &amp; Beat 53–60, hingga Ninja 2-Tak.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">🏁</div>
          <h3 style="font-size: 1rem; margin-bottom: 4px;">Opsi Road Race</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted);">Pilih jasa saja atau paket jasa + bikin mesin siap turun sirkuit.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">📦</div>
          <h3 style="font-size: 1rem; margin-bottom: 4px;">Alat &amp; Part Lengkap</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted);">Suku cadang ori, oli resmi, aki, ban, hingga perkakas bengkel.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">📱</div>
          <h3 style="font-size: 1rem; margin-bottom: 4px;">Pantau Status Online</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted);">Cek progres motor Anda cukup dengan kode servis atau plat nomor.</p>
        </div>
      </div>
    </div>

    <!-- BAGIAN AWAL TAMPILAN: BUAT MESIN SAKIT HATI -->
    <section id="mesin-sakit-hati" class="section">
      <div class="container">
        <div
          class="card"
          style="padding: 26px; margin-bottom: 24px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #fff; border: 1px solid rgba(249, 115, 22, 0.35);"
        >
          <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap;">
            <div>
              <span class="hero-pill" style="margin-bottom: 10px;">🔥 PAKET UNGGULAN RAYA 17 GARAGE</span>
              <h2 style="color: #fff; font-size: clamp(1.6rem, 3vw, 2.25rem); font-weight: 900; letter-spacing: -0.02em;">
                BUAT MESIN SAKIT HATI
              </h2>
              <p style="color: #cbd5e1; margin-top: 6px; max-width: 720px; font-size: 0.94rem;">
                Racikan mesin harian kencang, spek blayer, hingga balap untuk seluruh motor <strong>Yamaha, Honda, Suzuki, dan Kawasaki</strong>.
              </p>
            </div>

            <div class="filter-pills">
              <button
                v-for="brand in engineBrands"
                :key="brand"
                class="pill-btn"
                :class="{ active: selectedEngineBrand === brand }"
                :style="selectedEngineBrand === brand ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' } : {}"
                @click="selectedEngineBrand = brand"
              >
                {{ brand }}
              </button>
            </div>
          </div>
        </div>

        <div class="services-grid">
          <div v-for="pkg in filteredEnginePackages" :key="pkg.id" class="card service-card">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px;">
                <span class="badge" :style="brandBadgeStyle(pkg.brand)">{{ pkg.brand }}</span>
                <span class="badge badge-neutral">{{ pkg.badge }}</span>
              </div>
              <h3 style="font-size: 1.12rem; font-weight: 800; margin-bottom: 8px;">{{ pkg.name }}</h3>
              <p style="font-size: 0.86rem; color: var(--text-muted);">{{ pkg.specDetail }}</p>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid var(--border);">
              <div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">Estimasi Paket</div>
                <strong style="font-size: 1.15rem; color: var(--primary-hover);">{{ pkg.priceLabel }}</strong>
              </div>
              <a
                :href="`https://wa.me/${store.workshopInfo.whatsapp}?text=${encodeURIComponent(`Halo ${store.workshopInfo.name}, saya minat paket BUAT MESIN SAKIT HATI: ${pkg.name} (${pkg.priceLabel})`)}`"
                target="_blank"
                rel="noopener"
                class="btn btn-dark btn-sm"
              >
                Tanya / Daftar
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- OPSI PILIHAN MESIN ROAD RACE (JASA + BIKIN MESIN) -->
    <section id="road-race" class="section section-alt">
      <div class="container">
        <div class="section-header" style="margin-bottom: 24px;">
          <div>
            <span class="badge badge-menunggu" style="margin-bottom: 8px;">🏁 KONFIGURATOR BALAP &amp; TRACK</span>
            <h2>Opsi Pilihan Mesin Road Race (Jasa + Bikin Mesin)</h2>
            <p>Pilih merk motor, basis mesin, kelas balap, dan opsi paket jasa atau jasa + bikin mesin lengkap.</p>
          </div>
        </div>

        <div class="two-col">
          <!-- Pilihan Konfigurasi Road Race -->
          <div class="card" style="padding: 24px;">
            <div style="display: flex; flex-direction: column; gap: 16px;">
              <div class="field">
                <label>1. Pilih Merk Motor</label>
                <div class="filter-pills">
                  <button
                    v-for="brand in ['Yamaha', 'Honda', 'Suzuki', 'Kawasaki']"
                    :key="brand"
                    type="button"
                    class="pill-btn"
                    :class="{ active: rrBrand === brand }"
                    @click="rrBrand = brand"
                  >
                    {{ brand }}
                  </button>
                </div>
              </div>

              <div class="field">
                <label>2. Pilih Basis Mesin / Tipe Motor ({{ rrBrand }})</label>
                <select v-model="rrMotor" class="select">
                  <option v-for="m in rrMotorList" :key="m" :value="m">{{ m }}</option>
                </select>
              </div>

              <div class="field">
                <label>3. Pilih Kelas / Spek Mesin Road Race</label>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <label
                    v-for="cls in ROAD_RACE_OPTIONS.classes"
                    :key="cls.id"
                    style="display: flex; gap: 10px; align-items: flex-start; padding: 12px; border: 1px solid var(--border); border-radius: 10px; cursor: pointer;"
                    :style="rrClassId === cls.id ? { borderColor: 'var(--primary)', background: 'var(--primary-soft)' } : {}"
                  >
                    <input v-model="rrClassId" type="radio" :value="cls.id" style="margin-top: 4px;" />
                    <div>
                      <strong style="font-size: 0.92rem; color: var(--dark);">{{ cls.name }}</strong>
                      <div style="font-size: 0.8rem; color: var(--text-muted);">{{ cls.desc }}</div>
                    </div>
                  </label>
                </div>
              </div>

              <div class="field">
                <label>4. Pilih Opsi Pekerjaan (Jasa / Jasa + Bikin Mesin)</label>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <label
                    v-for="mode in ROAD_RACE_OPTIONS.workModes"
                    :key="mode.id"
                    style="display: flex; gap: 10px; align-items: flex-start; padding: 12px; border: 1px solid var(--border); border-radius: 10px; cursor: pointer;"
                    :style="rrModeId === mode.id ? { borderColor: 'var(--dark)', background: 'var(--surface-alt)' } : {}"
                  >
                    <input v-model="rrModeId" type="radio" :value="mode.id" style="margin-top: 4px;" />
                    <div>
                      <strong style="font-size: 0.92rem; color: var(--dark);">{{ mode.name }}</strong>
                      <div style="font-size: 0.8rem; color: var(--text-muted);">{{ mode.note }}</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- Ringkasan Estimasi Jasa + Bikin Mesin -->
          <div class="card" style="padding: 26px; border: 2px solid var(--dark);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <h3 style="font-size: 1.25rem;">Ringkasan Spek Road Race</h3>
              <span class="badge" :style="brandBadgeStyle(rrBrand)">{{ rrBrand }}</span>
            </div>

            <div style="background: var(--surface-alt); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 10px; font-size: 0.9rem; margin-bottom: 18px;">
              <div>
                <div style="font-size: 0.76rem; color: var(--text-muted);">Motor Pilihan</div>
                <strong>{{ rrBrand }} — {{ rrMotor }}</strong>
              </div>
              <div>
                <div style="font-size: 0.76rem; color: var(--text-muted);">Kelas &amp; Spek</div>
                <strong>{{ rrSelectedClass.name }}</strong>
              </div>
              <div>
                <div style="font-size: 0.76rem; color: var(--text-muted);">Opsi Pengerjaan</div>
                <strong>{{ rrSelectedMode.name }}</strong>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; gap: 10px; padding: 14px 0; border-top: 1px dashed var(--border); border-bottom: 1px dashed var(--border); margin-bottom: 18px;">
              <div style="display: flex; justify-content: space-between;">
                <span>Biaya Jasa Mekanik / Tuner</span>
                <strong>{{ formatRupiah(rrJasaCost) }}</strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>Biaya Bikin Mesin &amp; Part Balap</span>
                <strong>{{ rrBuildCost > 0 ? formatRupiah(rrBuildCost) : 'Part bawa sendiri (Rp 0)' }}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid var(--border); font-size: 1.15rem;">
                <strong>Total (Jasa + Bikin Mesin)</strong>
                <strong style="color: var(--primary-hover);">{{ formatRupiah(rrTotalCost) }}</strong>
              </div>
            </div>

            <a :href="rrWhatsappUrl" target="_blank" rel="noopener" class="btn btn-primary" style="width: 100%; padding: 12px;">
              Konsultasi &amp; Kirim Spek ke {{ store.workshopInfo.name }}
            </a>
            <p style="font-size: 0.78rem; color: var(--text-muted); text-align: center; margin-top: 10px;">
              Pendaftaran antrean resmi dicatat langsung oleh Admin bengkel.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Katalog Layanan Servis -->
    <section id="layanan" class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Paket Layanan Servis &amp; Bikin Mesin</h2>
            <p>Daftar paket perawatan harian hingga pengerjaan mesin di {{ store.workshopInfo.name }}.</p>
          </div>
          <div class="filter-pills">
            <button
              v-for="cat in categories"
              :key="cat"
              class="pill-btn"
              :class="{ active: selectedCategory === cat }"
              @click="selectedCategory = cat"
            >
              {{ cat }}
            </button>
          </div>
        </div>

        <div class="services-grid">
          <div v-for="srv in filteredServices" :key="srv.id" class="card service-card">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px;">
                <span class="badge badge-neutral">{{ srv.category }}</span>
                <span style="font-size: 0.8rem; color: var(--text-muted);">⏱️ {{ srv.duration }}</span>
              </div>
              <h3 style="font-size: 1.12rem; margin-bottom: 8px;">{{ srv.name }}</h3>
              <p style="font-size: 0.88rem; color: var(--text-muted);">{{ srv.description }}</p>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid var(--border);">
              <div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">Biaya Jasa / Paket</div>
                <strong style="font-size: 1.12rem; color: var(--primary-hover);">{{ formatRupiah(srv.price) }}</strong>
              </div>
              <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 600;">Daftar via Admin Bengkel</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Katalog Alat & Sparepart Lengkap dengan Pencarian -->
    <section id="alat-sparepart" class="section" style="padding-top: 0;">
      <div class="container">
        <div class="section-header" style="margin-bottom: 18px;">
          <div>
            <h2>Alat Bengkel &amp; Sparepart Dijual</h2>
            <p>Cari alat motor, oli, kelistrikan, ban, dan suku cadang resmi yang tersedia di bengkel ({{ store.parts.length }} item).</p>
          </div>
        </div>

        <!-- Search & Filter Bar -->
        <div class="card" style="padding: 16px; margin-bottom: 20px;">
          <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
            <input
              v-model="partSearch"
              class="input"
              style="flex: 1; min-width: 220px;"
              placeholder="🔍 Cari nama alat, sparepart, oli, atau kode SKU..."
            />
            <select v-model="partCategory" class="select" style="width: auto; min-width: 165px;">
              <option v-for="cat in partCategories" :key="cat" :value="cat">Kategori: {{ cat }}</option>
            </select>
            <div class="filter-pills">
              <button
                v-for="sf in ['Semua', 'Tersedia', 'Habis']"
                :key="sf"
                class="pill-btn"
                :class="{ active: partStockFilter === sf }"
                @click="partStockFilter = sf"
              >
                {{ sf }}
              </button>
            </div>
          </div>
        </div>

        <div v-if="filteredParts.length === 0" class="alert alert-warn">
          Alat atau sparepart yang dicari tidak ditemukan. Coba ubah kata kunci pencarian atau filter.
        </div>

        <div v-else class="services-grid">
          <div v-for="prt in filteredParts" :key="prt.id" class="card service-card" style="gap: 12px;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px;">
                <span class="badge badge-neutral">{{ prt.category || 'Sparepart' }}</span>
                <span
                  class="badge"
                  :class="prt.stock <= 0 ? 'badge-belum' : prt.stock <= prt.minStock ? 'badge-menunggu' : 'badge-lunas'"
                >
                  {{ prt.stock <= 0 ? 'Stok Habis' : `Stok: ${prt.stock}` }}
                </span>
              </div>
              <h3 style="font-size: 1.04rem; margin-bottom: 4px;">{{ prt.name }}</h3>
              <p style="font-size: 0.78rem; color: var(--text-muted); font-family: monospace;">Kode: {{ prt.sku }}</p>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid var(--border);">
              <div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">Harga Jual</div>
                <strong style="font-size: 1.08rem; color: var(--dark);">{{ formatRupiah(prt.sellPrice) }}</strong>
              </div>
              <span style="font-size: 0.78rem; color: var(--text-muted);">
                {{ prt.stock > 0 ? 'Tersedia di kasir' : 'Sedang kosong' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Live Status Tracker (Tanpa Booking Publik) -->
    <section id="cek-status" class="section section-alt">
      <div class="container" style="max-width: 780px;">
        <div class="card" style="padding: 28px;">
          <h2 style="font-size: 1.5rem; margin-bottom: 6px;">Cek Status Servis &amp; Bikin Mesin</h2>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 18px;">
            Masukkan <strong>Kode Servis</strong> dari Admin (misal: <code>SRV-2601</code>) atau <strong>Plat Nomor</strong> (misal: <code>D 4821 KLM</code>) untuk memantau pengerjaan motor Anda.
          </p>

          <form style="display: flex; gap: 10px; margin-bottom: 18px;" @submit.prevent="runTrackerSearch">
            <input
              v-model="trackerQuery"
              class="input"
              placeholder="Kode Servis atau Plat Nomor..."
            />
            <button type="submit" class="btn btn-dark">Cek Status</button>
          </form>

          <div v-if="hasSearched && trackedOrders.length === 0" class="alert alert-warn">
            Data servis tidak ditemukan. Pastikan kode servis atau plat nomor sesuai.
          </div>

          <div v-for="item in trackedOrders" :key="item.id" style="border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px;">
              <div>
                <strong style="font-family: monospace; font-size: 1rem;">{{ item.code }}</strong>
                <div style="font-size: 0.85rem; color: var(--text-muted);">{{ item.motorModel }} • {{ item.plateNumber }}</div>
              </div>
              <span class="badge" :class="statusBadgeClass(item.status)">{{ item.status }}</span>
            </div>

            <div v-if="item.status !== 'Dibatalkan'" class="stepper">
              <div
                v-for="(label, idx) in ['Menunggu', 'Dikerjakan', 'Selesai', 'Diambil']"
                :key="label"
                class="step-box"
                :class="{
                  done: statusStepIndex(item.status) > idx,
                  current: statusStepIndex(item.status) === idx,
                }"
              >
                {{ label }}
              </div>
            </div>

            <div style="font-size: 0.86rem; display: flex; flex-direction: column; gap: 4px; margin-top: 8px;">
              <div>Layanan: <strong>{{ item.serviceName }}</strong></div>
              <div>Jadwal: <strong>{{ item.date }} ({{ item.timeSlot }})</strong></div>
              <div>Mekanik: <strong>{{ item.mechanicName || 'Menunggu penugasan' }}</strong></div>
              <div v-if="item.partsUsed?.length">
                Sparepart:
                <ul style="margin: 4px 0 4px 18px; padding: 0;">
                  <li v-for="p in item.partsUsed" :key="p.partId">
                    {{ p.name }} ({{ p.qty }}x) — {{ formatRupiah(p.sellPrice * p.qty) }}
                  </li>
                </ul>
              </div>
              <div style="margin-top: 6px; padding-top: 8px; border-top: 1px dashed var(--border); display: flex; justify-content: space-between; align-items: center;">
                <span>Estimasi / Total Biaya:</span>
                <strong style="font-size: 1.05rem; color: var(--dark);">
                  {{ formatRupiah(getOrderTotal(item)) }}
                  <span style="font-size: 0.76rem; font-weight: 600;" :style="{ color: item.paymentStatus === 'Lunas' ? 'var(--success)' : 'var(--danger)' }">
                    ({{ item.paymentStatus }})
                  </span>
                </strong>
              </div>
            </div>
          </div>

          <div v-if="!hasSearched" style="background: var(--surface-alt); border-radius: 12px; padding: 14px; font-size: 0.84rem; color: var(--text-muted);">
            💡 Untuk melakukan booking servis atau bikin mesin, silakan hubungi {{ store.workshopInfo.name }} atau datang langsung ke meja Admin. Contoh kode aktif: <strong>SRV-2601</strong>, <strong>SRV-2602</strong>, atau <strong>SRV-2603</strong>.
          </div>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer id="kontak" class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <h4>{{ store.workshopInfo.name }}</h4>
            <p style="font-size: 0.88rem; max-width: 340px;">
              {{ store.workshopInfo.tagline }}. Melayani servis harian, bikin mesin kencang, dan racikan Road Race untuk motor Yamaha, Honda, Suzuki, dan Kawasaki.
            </p>
          </div>
          <div>
            <h4>Alamat &amp; Jam Buka</h4>
            <p style="font-size: 0.88rem;">{{ store.workshopInfo.address }}</p>
            <p style="font-size: 0.88rem; margin-top: 6px;">{{ store.workshopInfo.hours }}</p>
          </div>
          <div>
            <h4>Hubungi Kami</h4>
            <p style="font-size: 0.88rem;">Telepon: {{ store.workshopInfo.phone }}</p>
            <p style="font-size: 0.88rem; margin-top: 6px;">WhatsApp: +{{ store.workshopInfo.whatsapp }}</p>
          </div>
        </div>

        <div class="footer-bottom">
          <span class="secret-trigger" @click="handleSecretTap">
            © {{ new Date().getFullYear() }} {{ store.workshopInfo.name }}. Seluruh hak cipta dilindungi.
          </span>
          <span>Spesialis Servis &amp; Bikin Mesin Motor</span>
        </div>
      </div>
    </footer>
  </div>
</template>
