<script setup>
import { ref, computed } from 'vue'
import { useAuth } from '../stores/authStore'
import {
  useBengkel,
  formatRupiah,
  getOrderPartsCost,
  getOrderPartsTotal,
  getOrderTotal,
} from '../stores/bengkelStore'
import ReceiptModal from './ReceiptModal.vue'

const emit = defineEmits(['navigate'])
const { currentUser, logout, updatePassword, resetAuthCredentials } = useAuth()
const {
  store,
  outOfStockParts,
  lowStockParts,
  mechanicAvailability,
  todayISO,
  resetDemoData,
} = useBengkel()

const activeTab = ref('ringkasan')
const periodFilter = ref('all') // 'all' | 'month' | 'today'
const incomeSourceFilter = ref('Semua') // 'Semua' | 'Servis Motor' | 'Penjualan Alat'
const receiptOrder = ref(null)

function matchesPeriod(dateStr) {
  if (periodFilter.value === 'all') return true
  const today = todayISO(0)
  if (periodFilter.value === 'today') return dateStr === today
  if (periodFilter.value === 'month') return (dateStr || '').slice(0, 7) === today.slice(0, 7)
  return true
}

const filteredOrders = computed(() => store.orders.filter((o) => matchesPeriod(o.date)))
const filteredPartSales = computed(() => store.partSales.filter((s) => matchesPeriod(s.date)))
const filteredExpenses = computed(() => store.expenses.filter((e) => matchesPeriod(e.date)))

// 1. TOTAL HARGA (Seluruh nilai transaksi servis aktif + penjualan alat)
const totalServicePriceValue = computed(() =>
  filteredOrders.value
    .filter((o) => o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + getOrderTotal(o), 0)
)
const partSalesRevenue = computed(() =>
  filteredPartSales.value.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
)
const totalGrossPrice = computed(() => totalServicePriceValue.value + partSalesRevenue.value)

// 2. PENDAPATAN (Uang masuk yang sudah Lunas / terbayar)
const servicePaidRevenue = computed(() =>
  filteredOrders.value
    .filter((o) => o.paymentStatus === 'Lunas' && o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + getOrderTotal(o), 0)
)
const totalIncome = computed(() => servicePaidRevenue.value + partSalesRevenue.value)

const unpaidRevenue = computed(() =>
  filteredOrders.value
    .filter((o) => o.paymentStatus !== 'Lunas' && o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + getOrderTotal(o), 0)
)

// 3. MODAL, PENGELUARAN & UNTUNG / RUGI
const totalServicePartsCost = computed(() =>
  filteredOrders.value
    .filter((o) => o.paymentStatus === 'Lunas' && o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + getOrderPartsCost(o), 0)
)
const totalDirectSalesCost = computed(() =>
  filteredPartSales.value.reduce((sum, s) => sum + Number(s.totalCost || 0), 0)
)
const totalPartsModalCost = computed(() => totalServicePartsCost.value + totalDirectSalesCost.value)
const totalOperationalExpenses = computed(() =>
  filteredExpenses.value.reduce((sum, e) => sum + Number(e.amount || 0), 0)
)
const totalCostAndExpenses = computed(() => totalPartsModalCost.value + totalOperationalExpenses.value)
const grossProfit = computed(() => totalIncome.value - totalPartsModalCost.value)
const netProfit = computed(() => grossProfit.value - totalOperationalExpenses.value)

const profitStatus = computed(() => {
  if (netProfit.value > 0) return 'UNTUNG'
  if (netProfit.value < 0) return 'RUGI'
  return 'IMPAS'
})

const profitMarginPct = computed(() => {
  if (totalIncome.value <= 0) return 0
  return Math.round((netProfit.value / totalIncome.value) * 100)
})

// Unified ledger of all transactions managed by Admin
const adminIncomeLedger = computed(() => {
  const fromServices = filteredOrders.value
    .filter((o) => o.status !== 'Dibatalkan')
    .map((o) => {
      const totalHarga = getOrderTotal(o)
      const isPaid = o.paymentStatus === 'Lunas'
      const pendapatan = isPaid ? totalHarga : 0
      const modal = getOrderPartsCost(o)
      const keuntungan = isPaid ? totalHarga - modal : 0
      return {
        id: o.id,
        code: o.code,
        date: o.date,
        source: 'Servis Motor',
        customer: `${o.customerName} (${o.plateNumber})`,
        detail: `${o.serviceName}${o.partsUsed.length ? ` + ${o.partsUsed.length} part` : ''}`,
        handledBy: o.handledBy || 'Admin Bengkel',
        paymentStatus: o.paymentStatus,
        totalHarga,
        pendapatan,
        modal,
        keuntungan,
      }
    })

  const fromSales = filteredPartSales.value.map((s) => {
    const totalHarga = Number(s.totalAmount || 0)
    const modal = Number(s.totalCost || 0)
    return {
      id: s.id,
      code: s.code,
      date: s.date,
      source: 'Penjualan Alat',
      customer: `${s.customerName} (${s.paymentMethod})`,
      detail: (s.items || []).map((i) => `${i.name} (${i.qty}x)`).join(', '),
      handledBy: s.handledBy || 'Admin Bengkel',
      paymentStatus: 'Lunas',
      totalHarga,
      pendapatan: totalHarga,
      modal,
      keuntungan: totalHarga - modal,
    }
  })

  return [...fromServices, ...fromSales]
    .filter((row) => incomeSourceFilter.value === 'Semua' || row.source === incomeSourceFilter.value)
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0))
})

// Service & Sales Breakdown
const serviceBreakdown = computed(() => {
  const map = new Map()
  for (const o of filteredOrders.value) {
    if (o.status === 'Dibatalkan') continue
    const prev = map.get(o.serviceName) || { name: o.serviceName, count: 0, revenue: 0 }
    prev.count += 1
    prev.revenue += getOrderTotal(o)
    map.set(o.serviceName, prev)
  }
  if (partSalesRevenue.value > 0) {
    map.set('Penjualan Alat & Sparepart Langsung', {
      name: 'Penjualan Alat & Sparepart Langsung',
      count: filteredPartSales.value.length,
      revenue: partSalesRevenue.value,
    })
  }
  const arr = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue)
  const maxRev = arr[0]?.revenue || 1
  return arr.map((item) => ({ ...item, pct: Math.round((item.revenue / maxRev) * 100) }))
})

// Mechanic Performance + Read-only Availability Monitoring
const mechanicStats = computed(() => {
  return mechanicAvailability.value.map((m) => {
    const handled = filteredOrders.value.filter(
      (o) => o.mechanicId === m.id && o.status !== 'Dibatalkan'
    )
    const completed = handled.filter((o) => o.status === 'Selesai' || o.status === 'Diambil').length
    const revenue = handled
      .filter((o) => o.paymentStatus === 'Lunas')
      .reduce((sum, o) => sum + getOrderTotal(o), 0)
    return { ...m, totalJobs: handled.length, completed, revenue }
  })
})

function mechanicStatusBadgeClass(status) {
  if (status === 'Aktif') return 'badge-lunas'
  if (status === 'Cuti') return 'badge-menunggu'
  if (status === 'Izin') return 'badge-dikerjakan'
  return 'badge-belum'
}

// Password Management (Owner account security)
const passForm = ref({
  targetRole: 'admin',
  currentOwnerPassword: '',
  newPassword: '',
})
const passFeedback = ref({ ok: false, message: '' })

function submitPasswordChange() {
  const res = updatePassword(
    passForm.value.targetRole,
    passForm.value.currentOwnerPassword,
    passForm.value.newPassword
  )
  passFeedback.value = res
  if (res.ok) {
    passForm.value.currentOwnerPassword = ''
    passForm.value.newPassword = ''
  }
}

const resetFeedback = ref('')
function handleResetAll() {
  resetDemoData()
  resetAuthCredentials()
  resetFeedback.value = 'Data demo dan password default berhasil dikembalikan.'
  setTimeout(() => (resetFeedback.value = ''), 3500)
}

function handleLogout() {
  logout()
  emit('navigate', '/')
}
</script>

<template>
  <div class="dash-shell">
    <header class="dash-topbar">
      <div class="container dash-topbar-inner">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span class="brand-icon" style="width: 34px; height: 34px; font-size: 1rem; background: linear-gradient(135deg, #eab308, #f97316);">👑</span>
          <div>
            <div style="font-weight: 800; font-size: 1rem;">Dashboard Owner / Bos — {{ store.workshopInfo.name }}</div>
            <div style="font-size: 0.76rem; color: #94a3b8;">Mode Pemantauan Laporan Admin (Untung / Rugi, Pemasukan, Pengeluaran &amp; Stok)</div>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select v-model="periodFilter" class="select" style="width: auto; padding: 6px 12px; font-size: 0.84rem;">
            <option value="all">Semua Waktu</option>
            <option value="month">Bulan Ini</option>
            <option value="today">Hari Ini</option>
          </select>
          <button class="btn btn-outline btn-sm" style="background: transparent; color: #e2e8f0; border-color: rgba(255,255,255,0.2);" @click="emit('navigate', '/')">
            Web Publik
          </button>
          <button class="btn btn-danger btn-sm" @click="handleLogout">Keluar</button>
        </div>
      </div>
    </header>

    <main class="container" style="padding-bottom: 48px;">
      <div class="dash-tabs">
        <button class="dash-tab" :class="{ active: activeTab === 'ringkasan' }" @click="activeTab = 'ringkasan'">
          📊 Pantauan Untung / Rugi
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'pemasukan' }" @click="activeTab = 'pemasukan'">
          💰 Laporan Pemasukan Admin ({{ adminIncomeLedger.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'pengeluaran' }" @click="activeTab = 'pengeluaran'">
          💸 Laporan Pengeluaran Admin ({{ filteredExpenses.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'transaksi' }" @click="activeTab = 'transaksi'">
          🧾 Pantauan Order &amp; Nota ({{ filteredOrders.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'keamanan' }" @click="activeTab = 'keamanan'">
          🔐 Keamanan &amp; Profil
        </button>
      </div>

      <!-- Banner Status Usaha: UNTUNG / RUGI -->
      <div
        class="card"
        style="padding: 18px 22px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;"
        :style="{
          borderLeft: `6px solid ${profitStatus === 'UNTUNG' ? 'var(--success)' : profitStatus === 'RUGI' ? 'var(--danger)' : 'var(--warning)'}`,
          background: profitStatus === 'UNTUNG' ? '#f0fdf4' : profitStatus === 'RUGI' ? '#fef2f2' : '#fffbeb',
        }"
      >
        <div>
          <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted);">
            Ringkasan Laba / Rugi Periode Dipilih
          </div>
          <div style="font-size: 1.3rem; font-weight: 800; margin-top: 2px;" :style="{ color: profitStatus === 'UNTUNG' ? 'var(--success)' : profitStatus === 'RUGI' ? 'var(--danger)' : 'var(--warning)' }">
            STATUS BENGKEL: {{ profitStatus }} {{ netProfit >= 0 ? '+' : '-' }}{{ formatRupiah(Math.abs(netProfit)) }}
          </div>
          <div style="font-size: 0.84rem; color: var(--text); margin-top: 2px;">
            Pendapatan Lunas {{ formatRupiah(totalIncome) }} − (Modal Part {{ formatRupiah(totalPartsModalCost) }} + Pengeluaran {{ formatRupiah(totalOperationalExpenses) }})
          </div>
        </div>
        <div style="text-align: right;">
          <span
            class="badge"
            :class="profitStatus === 'UNTUNG' ? 'badge-lunas' : profitStatus === 'RUGI' ? 'badge-belum' : 'badge-menunggu'"
            style="font-size: 0.9rem; padding: 6px 14px;"
          >
            Margin: {{ profitMarginPct }}%
          </span>
        </div>
      </div>

      <!-- KPI Cards: Total Harga, Pendapatan, Pengeluaran & Modal, Untung/Rugi -->
      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Total Harga (Nilai Transaksi)</div>
          <div class="kpi-value" style="color: var(--info);">{{ formatRupiah(totalGrossPrice) }}</div>
          <div class="kpi-sub">Servis {{ formatRupiah(totalServicePriceValue) }} + Alat {{ formatRupiah(partSalesRevenue) }}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Pendapatan (Uang Masuk Lunas)</div>
          <div class="kpi-value" style="color: var(--success);">{{ formatRupiah(totalIncome) }}</div>
          <div class="kpi-sub">Belum lunas: {{ formatRupiah(unpaidRevenue) }}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Modal &amp; Pengeluaran Admin</div>
          <div class="kpi-value" style="color: var(--danger);">{{ formatRupiah(totalCostAndExpenses) }}</div>
          <div class="kpi-sub">Modal {{ formatRupiah(totalPartsModalCost) }} + Ops {{ formatRupiah(totalOperationalExpenses) }}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Keuntungan / Kerugian Bersih</div>
          <div class="kpi-value" :style="{ color: netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }">
            {{ netProfit >= 0 ? '+' : '-' }}{{ formatRupiah(Math.abs(netProfit)) }}
          </div>
          <div class="kpi-sub">Laba kotor {{ formatRupiah(grossProfit) }} sebelum biaya ops</div>
        </div>
      </div>

      <!-- TAB 1: RINGKASAN UNTUNG / RUGI -->
      <div v-if="activeTab === 'ringkasan'" style="display: flex; flex-direction: column; gap: 22px;">
        <div class="two-col">
          <div class="card" style="padding: 22px;">
            <h3 style="margin-bottom: 16px;">Pantauan Sumber Pendapatan</h3>
            <div v-if="serviceBreakdown.length === 0" style="color: var(--text-muted); font-size: 0.9rem;">
              Belum ada transaksi pada periode ini.
            </div>
            <div v-for="item in serviceBreakdown" :key="item.name" class="bar-row">
              <div>
                <strong>{{ item.name }}</strong>
                <div style="font-size: 0.76rem; color: var(--text-muted);">{{ item.count }}x transaksi</div>
              </div>
              <div class="bar-track">
                <div class="bar-fill" :style="{ width: item.pct + '%' }"></div>
              </div>
              <strong style="text-align: right;">{{ formatRupiah(item.revenue) }}</strong>
            </div>
          </div>

          <div class="card" style="padding: 22px;">
            <h3 style="margin-bottom: 6px;">Pantauan Mekanik &amp; Antrean (Diurus Admin)</h3>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 14px;">
              Tampilan pantauan status kehadiran mekanik dan kontribusi pendapatan bengkel.
            </p>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mekanik</th>
                    <th>Status</th>
                    <th>Antrean</th>
                    <th>Selesai</th>
                    <th>Pendapatan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="m in mechanicStats" :key="m.id">
                    <td>
                      <strong>{{ m.name }}</strong>
                      <div style="font-size: 0.76rem; color: var(--text-muted);">{{ m.specialty }}</div>
                    </td>
                    <td>
                      <span class="badge" :class="mechanicStatusBadgeClass(m.status)">{{ m.status }}</span>
                    </td>
                    <td>{{ m.isAvailable ? `${m.queueCount} antrean` : 'Tidak Tersedia' }}</td>
                    <td>{{ m.completed }} motor</td>
                    <td><strong>{{ formatRupiah(m.revenue) }}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Monitoring Alat/Barang Habis & Menipis dari Admin -->
        <div class="card" style="padding: 22px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px;">
            <h3>Pantauan Stok Alat &amp; Barang Habis (Laporan Admin)</h3>
            <div style="display: flex; gap: 8px;">
              <span class="badge badge-belum">Habis: {{ outOfStockParts.length }} item</span>
              <span class="badge badge-menunggu">Menipis: {{ lowStockParts.length }} item</span>
            </div>
          </div>
          <div v-if="outOfStockParts.length === 0 && lowStockParts.length === 0" class="alert alert-success">
            Semua alat dan sparepart yang dikelola Admin saat ini stoknya aman.
          </div>
          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama Alat / Barang</th>
                  <th>Kategori &amp; SKU</th>
                  <th>Status Stok</th>
                  <th>Harga Modal / Jual</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in [...outOfStockParts, ...lowStockParts]" :key="p.id">
                  <td><strong>{{ p.name }}</strong></td>
                  <td>{{ p.category || 'Sparepart' }} • <span style="font-family: monospace;">{{ p.sku }}</span></td>
                  <td>
                    <span class="badge" :class="p.stock <= 0 ? 'badge-belum' : 'badge-menunggu'">
                      {{ p.stock <= 0 ? 'HABIS (0 pcs)' : `Menipis (${p.stock} pcs)` }}
                    </span>
                  </td>
                  <td>{{ formatRupiah(p.buyPrice) }} / <strong>{{ formatRupiah(p.sellPrice) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 2: LAPORAN PEMASUKAN ADMIN -->
      <section v-if="activeTab === 'pemasukan'" class="card" style="padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
          <div>
            <h3>Laporan Pemasukan dari Admin</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted);">
              Pantauan total harga, pendapatan lunas, dan keuntungan kotor dari transaksi yang dikelola Admin.
            </p>
          </div>
          <div class="filter-pills">
            <button
              v-for="src in ['Semua', 'Servis Motor', 'Penjualan Alat']"
              :key="src"
              class="pill-btn"
              :class="{ active: incomeSourceFilter === src }"
              @click="incomeSourceFilter = src"
            >
              {{ src }}
            </button>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode &amp; Tanggal</th>
                <th>Sumber</th>
                <th>Pelanggan / Rincian</th>
                <th>Dikelola Oleh</th>
                <th>Status Bayar</th>
                <th>Total Harga</th>
                <th>Pendapatan</th>
                <th>Keuntungan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in adminIncomeLedger" :key="row.id">
                <td>
                  <strong style="font-family: monospace;">{{ row.code }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">{{ row.date }}</div>
                </td>
                <td>
                  <span class="badge" :class="row.source === 'Penjualan Alat' ? 'badge-dikerjakan' : 'badge-lunas'">
                    {{ row.source }}
                  </span>
                </td>
                <td style="max-width: 240px;">
                  <strong>{{ row.customer }}</strong>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">{{ row.detail }}</div>
                </td>
                <td><span class="badge badge-neutral">{{ row.handledBy }}</span></td>
                <td>
                  <span class="badge" :class="row.paymentStatus === 'Lunas' ? 'badge-lunas' : 'badge-belum'">
                    {{ row.paymentStatus }}
                  </span>
                </td>
                <td><strong>{{ formatRupiah(row.totalHarga) }}</strong></td>
                <td><strong style="color: var(--success);">{{ formatRupiah(row.pendapatan) }}</strong></td>
                <td><strong style="color: var(--primary-hover);">{{ formatRupiah(row.keuntungan) }}</strong></td>
              </tr>
              <tr v-if="adminIncomeLedger.length === 0">
                <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 24px;">
                  Belum ada transaksi pada filter ini.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 3: LAPORAN PENGELUARAN ADMIN (READ-ONLY) -->
      <section v-if="activeTab === 'pengeluaran'" class="card" style="padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
          <div>
            <h3>Laporan Pengeluaran Bengkel (Input Admin)</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted);">
              Owner memantau seluruh biaya operasional, restok, dan perlengkapan yang dicatat oleh Admin.
            </p>
          </div>
          <div class="badge badge-belum" style="font-size: 0.88rem; padding: 6px 14px;">
            Total Pengeluaran: {{ formatRupiah(totalOperationalExpenses) }}
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Keterangan Pengeluaran</th>
                <th>Kategori</th>
                <th>Dicatat Oleh</th>
                <th>Nominal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="exp in filteredExpenses" :key="exp.id">
                <td>{{ exp.date }}</td>
                <td>
                  <strong>{{ exp.title }}</strong>
                  <div v-if="exp.notes" style="font-size: 0.78rem; color: var(--text-muted);">{{ exp.notes }}</div>
                </td>
                <td><span class="badge badge-neutral">{{ exp.category }}</span></td>
                <td><span class="badge badge-neutral">{{ exp.handledBy || 'Admin Bengkel' }}</span></td>
                <td><strong style="color: var(--danger);">{{ formatRupiah(exp.amount) }}</strong></td>
              </tr>
              <tr v-if="filteredExpenses.length === 0">
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 24px;">
                  Tidak ada catatan pengeluaran pada periode ini.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 4: PANTAUAN ORDER SERVIS & NOTA (READ-ONLY) -->
      <section v-if="activeTab === 'transaksi'" class="card" style="padding: 20px;">
        <h3 style="margin-bottom: 14px;">Pantauan Order Servis &amp; Nota (Read-Only)</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode &amp; Tanggal</th>
                <th>Pelanggan / Motor</th>
                <th>Layanan &amp; Mekanik</th>
                <th>Total Harga</th>
                <th>Pendapatan</th>
                <th>Keuntungan</th>
                <th>Status</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ord in filteredOrders" :key="ord.id">
                <td>
                  <strong style="font-family: monospace;">{{ ord.code }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">{{ ord.date }}</div>
                </td>
                <td>
                  <strong>{{ ord.customerName }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">{{ ord.motorModel }} ({{ ord.plateNumber }})</div>
                </td>
                <td>
                  <div>{{ ord.serviceName }}</div>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">Mekanik: {{ ord.mechanicName || '-' }}</div>
                </td>
                <td>
                  <strong>{{ formatRupiah(getOrderTotal(ord)) }}</strong>
                  <div style="font-size: 0.74rem; color: var(--text-muted);">
                    Jasa {{ formatRupiah(ord.servicePrice) }} + Part {{ formatRupiah(getOrderPartsTotal(ord)) }}
                  </div>
                </td>
                <td>
                  <strong style="color: var(--success);">
                    {{ ord.paymentStatus === 'Lunas' && ord.status !== 'Dibatalkan' ? formatRupiah(getOrderTotal(ord)) : formatRupiah(0) }}
                  </strong>
                </td>
                <td>
                  <strong style="color: var(--primary-hover);">
                    {{ ord.paymentStatus === 'Lunas' && ord.status !== 'Dibatalkan' ? formatRupiah(getOrderTotal(ord) - getOrderPartsCost(ord)) : formatRupiah(0) }}
                  </strong>
                </td>
                <td>
                  <span class="badge" :class="ord.paymentStatus === 'Lunas' ? 'badge-lunas' : 'badge-belum'">
                    {{ ord.paymentStatus }}
                  </span>
                </td>
                <td>
                  <button class="btn btn-outline btn-sm" @click="receiptOrder = ord">Lihat</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 5: KEAMANAN & PROFIL BENGKEL -->
      <section v-if="activeTab === 'keamanan'" class="two-col">
        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 14px;">Informasi Bengkel</h3>
          <div style="display: flex; flex-direction: column; gap: 10px; font-size: 0.9rem;">
            <div>
              <span style="color: var(--text-muted); font-size: 0.78rem;">Nama Bengkel</span>
              <div><strong>{{ store.workshopInfo.name }}</strong></div>
            </div>
            <div>
              <span style="color: var(--text-muted); font-size: 0.78rem;">Tagline</span>
              <div>{{ store.workshopInfo.tagline }}</div>
            </div>
            <div>
              <span style="color: var(--text-muted); font-size: 0.78rem;">Alamat</span>
              <div>{{ store.workshopInfo.address }}</div>
            </div>
            <div>
              <span style="color: var(--text-muted); font-size: 0.78rem;">Telepon &amp; Jam Buka</span>
              <div>{{ store.workshopInfo.phone }} • {{ store.workshopInfo.hours }}</div>
            </div>
          </div>

          <hr style="border: 0; border-top: 1px solid var(--border); margin: 18px 0;" />

          <h4 style="margin-bottom: 6px;">Reset Data Demo</h4>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 12px;">
            Mengembalikan seluruh data demo dan kredensial login ke pengaturan awal.
          </p>
          <div v-if="resetFeedback" class="alert alert-success" style="margin-bottom: 10px;">{{ resetFeedback }}</div>
          <button class="btn btn-danger btn-sm" @click="handleResetAll">Reset Data Demo</button>
        </div>

        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 6px;">Keamanan Password Owner &amp; Admin</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 14px;">
            Owner dapat mengganti password login untuk akun Admin maupun Owner.
          </p>
          <div
            v-if="passFeedback.message"
            class="alert"
            :class="passFeedback.ok ? 'alert-success' : 'alert-error'"
            style="margin-bottom: 12px;"
          >
            {{ passFeedback.message }}
          </div>
          <form style="display: flex; flex-direction: column; gap: 12px;" @submit.prevent="submitPasswordChange">
            <div class="field">
              <label>Akun Target</label>
              <select v-model="passForm.targetRole" class="select">
                <option value="admin">Admin Bengkel (username: admin)</option>
                <option value="owner">Owner Bengkel (username: owner)</option>
              </select>
            </div>
            <div class="field">
              <label>Password Owner Saat Ini (Verifikasi)</label>
              <input v-model="passForm.currentOwnerPassword" type="password" class="input" required />
            </div>
            <div class="field">
              <label>Password Baru (min. 6 karakter)</label>
              <input v-model="passForm.newPassword" type="password" class="input" minlength="6" required />
            </div>
            <button type="submit" class="btn btn-primary">Perbarui Password</button>
          </form>
        </div>
      </section>
    </main>

    <ReceiptModal :order="receiptOrder" @close="receiptOrder = null" />
  </div>
</template>
