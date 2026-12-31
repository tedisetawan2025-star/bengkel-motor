<script setup>
import { ref, computed } from 'vue'
import { useAuth } from '../stores/authStore'
import {
  useBengkel,
  MECHANIC_STATUSES,
  formatRupiah,
  getOrderPartsTotal,
  getOrderTotal,
} from '../stores/bengkelStore'
import ReceiptModal from './ReceiptModal.vue'

const emit = defineEmits(['navigate'])
const { currentUser, logout } = useAuth()
const {
  store,
  outOfStockParts,
  lowStockParts,
  mechanicAvailability,
  getBestAvailableMechanic,
  todayISO,
  createOrder,
  updateOrderStatus,
  assignMechanic,
  togglePaymentStatus,
  addPartToOrder,
  removePartFromOrder,
  deleteOrder,
  saveService,
  deleteService,
  addPart,
  updatePart,
  setPartOutOfStock,
  deletePart,
  restockPart,
  createPartSale,
  deletePartSale,
  addMechanic,
  setMechanicStatus,
  addExpense,
  deleteExpense,
} = useBengkel()

const activeTab = ref('antrean')
const statusFilter = ref('Semua')
const searchQuery = ref('')
const assignAlert = ref('')

// Receipt Modal
const receiptOrder = ref(null)

// Direct Booking Form (Always open & ready to fill in Admin)
const bookingForm = ref({
  customerName: '',
  phone: '',
  motorModel: '',
  plateNumber: '',
  serviceId: store.services[0]?.id || '',
  mechanicId: 'AUTO',
  date: todayISO(0),
  timeSlot: '09:00',
  notes: '',
})
const bookingSuccess = ref(null)
const bookingError = ref('')

function submitDirectBooking() {
  bookingError.value = ''
  bookingSuccess.value = null

  if (
    !bookingForm.value.customerName.trim() ||
    !bookingForm.value.phone.trim() ||
    !bookingForm.value.motorModel.trim() ||
    !bookingForm.value.plateNumber.trim()
  ) {
    bookingError.value = 'Mohon lengkapi nama pelanggan, nomor HP/WA, tipe motor, dan plat nomor.'
    return
  }

  const isAuto = bookingForm.value.mechanicId === 'AUTO'
  const created = createOrder({
    ...bookingForm.value,
    mechanicId: isAuto ? '' : bookingForm.value.mechanicId,
    autoAssignMechanic: isAuto,
    source: 'Booking Admin',
    handledBy: currentUser.value?.name || 'Admin Bengkel',
  })

  bookingSuccess.value = created
  bookingForm.value = {
    customerName: '',
    phone: '',
    motorModel: '',
    plateNumber: '',
    serviceId: store.services[0]?.id || '',
    mechanicId: 'AUTO',
    date: todayISO(0),
    timeSlot: '09:00',
    notes: '',
  }
}

function handleAssignMechanic(orderId, mechanicId) {
  assignAlert.value = ''
  const res = assignMechanic(orderId, mechanicId)
  if (!res.ok) {
    assignAlert.value = res.message
  }
}

function autoAssignToBest(orderId) {
  assignAlert.value = ''
  const best = getBestAvailableMechanic()
  if (!best) {
    assignAlert.value = 'Tidak ada mekanik berstatus Aktif yang tersedia saat ini.'
    return
  }
  assignMechanic(orderId, best.id)
}

function mechanicStatusBadgeClass(status) {
  if (status === 'Aktif') return 'badge-lunas'
  if (status === 'Cuti') return 'badge-menunggu'
  if (status === 'Izin') return 'badge-dikerjakan'
  return 'badge-belum'
}

// Manage Parts inside a service order (with search!)
const managingOrderId = ref(null)
const managingOrder = computed(() => store.orders.find((o) => o.id === managingOrderId.value) || null)
const orderPartSearch = ref('')
const selectedPartId = ref('')
const partQty = ref(1)
const partAlert = ref('')

const filteredOrderParts = computed(() => {
  const q = orderPartSearch.value.trim().toLowerCase()
  return store.parts.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q)
  )
})

function openPartManager(orderId) {
  managingOrderId.value = orderId
  orderPartSearch.value = ''
  partAlert.value = ''
  const firstAvail = store.parts.find((p) => p.stock > 0) || store.parts[0]
  selectedPartId.value = firstAvail?.id || ''
  partQty.value = 1
}

function handleAddPartToOrder() {
  if (!managingOrder.value) return
  const targetId = selectedPartId.value || filteredOrderParts.value.find((p) => p.stock > 0)?.id
  if (!targetId) {
    partAlert.value = 'Pilih sparepart yang tersedia terlebih dahulu.'
    return
  }
  partAlert.value = ''
  const res = addPartToOrder(managingOrder.value.id, targetId, Number(partQty.value || 1))
  if (!res.ok) {
    partAlert.value = res.message
  }
}

// Filtered orders
const filteredOrders = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return store.orders.filter((o) => {
    const matchStatus = statusFilter.value === 'Semua' || o.status === statusFilter.value
    const matchQuery =
      !q ||
      o.code.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.plateNumber.toLowerCase().includes(q) ||
      o.motorModel.toLowerCase().includes(q) ||
      (o.mechanicName || '').toLowerCase().includes(q)
    return matchStatus && matchQuery
  })
})

// Today's income managed by Admin (Paid services + Direct tool/part sales)
const todayServiceIncome = computed(() =>
  store.orders
    .filter((o) => o.date === todayISO(0) && o.paymentStatus === 'Lunas' && o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + getOrderTotal(o), 0)
)
const todaySalesIncome = computed(() =>
  store.partSales
    .filter((s) => s.date === todayISO(0))
    .reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
)
const todayTotalIncome = computed(() => todayServiceIncome.value + todaySalesIncome.value)
const activeMechCount = computed(() => mechanicAvailability.value.filter((m) => m.isAvailable).length)

// Services CRUD
const serviceForm = ref({ id: '', name: '', category: 'Umum', price: 50000, duration: '30 mnt', description: '' })
const showServiceModal = ref(false)

function openNewService() {
  serviceForm.value = { id: '', name: '', category: 'Umum', price: 50000, duration: '30 mnt', description: '' }
  showServiceModal.value = true
}

function openEditService(srv) {
  serviceForm.value = { ...srv }
  showServiceModal.value = true
}

function submitService() {
  if (!serviceForm.value.name.trim()) return
  saveService(serviceForm.value)
  showServiceModal.value = false
}

// Alat & Sparepart Dijual / Stok Habis Management
const stockFilter = ref('Semua') // 'Semua' | 'Tersedia' | 'Menipis' | 'Habis'
const partCategoryFilter = ref('Semua')
const partSearch = ref('')

const partCategories = computed(() => {
  const set = new Set(store.parts.map((p) => p.category || 'Sparepart'))
  return ['Semua', ...Array.from(set)]
})

const filteredParts = computed(() => {
  const q = partSearch.value.trim().toLowerCase()
  return store.parts.filter((p) => {
    const matchCat = partCategoryFilter.value === 'Semua' || (p.category || 'Sparepart') === partCategoryFilter.value
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    let matchStock = true
    if (stockFilter.value === 'Habis') matchStock = p.stock <= 0
    else if (stockFilter.value === 'Menipis') matchStock = p.stock > 0 && p.stock <= p.minStock
    else if (stockFilter.value === 'Tersedia') matchStock = p.stock > 0
    return matchCat && matchSearch && matchStock
  })
})

const showPartModal = ref(false)
const partForm = ref({
  id: '',
  name: '',
  category: 'Alat Bengkel',
  sku: '',
  stock: 10,
  minStock: 3,
  buyPrice: 30000,
  sellPrice: 45000,
})

function openAddPartModal(asOutOfStock = false) {
  partForm.value = {
    id: '',
    name: '',
    category: 'Alat Bengkel',
    sku: '',
    stock: asOutOfStock ? 0 : 10,
    minStock: 3,
    buyPrice: 30000,
    sellPrice: 45000,
  }
  showPartModal.value = true
}

function openEditPartModal(prt) {
  partForm.value = {
    id: prt.id,
    name: prt.name,
    category: prt.category || 'Sparepart',
    sku: prt.sku,
    stock: prt.stock,
    minStock: prt.minStock,
    buyPrice: prt.buyPrice,
    sellPrice: prt.sellPrice,
  }
  showPartModal.value = true
}

function submitPartForm() {
  if (!partForm.value.name.trim()) return
  if (partForm.value.id) {
    updatePart(partForm.value.id, partForm.value)
  } else {
    addPart(partForm.value)
  }
  showPartModal.value = false
}

// Kasir Penjualan Alat & Barang Langsung (dengan Pencarian)
const salePartSearch = ref('')
const saleCart = ref([])
const saleSelectedPartId = ref('')
const saleQty = ref(1)
const saleCustomer = ref('')
const saleMethod = ref('Tunai')
const saleNotes = ref('')
const saleFeedback = ref({ ok: false, message: '' })

const sellableParts = computed(() => {
  const q = salePartSearch.value.trim().toLowerCase()
  return store.parts.filter(
    (p) =>
      p.stock > 0 &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q))
  )
})

function addItemToSaleCart() {
  saleFeedback.value = { ok: false, message: '' }
  const targetId =
    sellableParts.value.some((p) => p.id === saleSelectedPartId.value)
      ? saleSelectedPartId.value
      : sellableParts.value[0]?.id
  const part = store.parts.find((p) => p.id === targetId)
  if (!part) {
    saleFeedback.value = { ok: false, message: 'Tidak ada barang yang cocok / tersedia untuk dijual.' }
    return
  }
  const qty = Math.max(1, Number(saleQty.value || 1))
  const existing = saleCart.value.find((i) => i.partId === part.id)
  const currentInCart = existing ? existing.qty : 0
  if (currentInCart + qty > part.stock) {
    saleFeedback.value = { ok: false, message: `Stok ${part.name} hanya tersisa ${part.stock} pcs.` }
    return
  }
  if (existing) {
    existing.qty += qty
  } else {
    saleCart.value.push({
      partId: part.id,
      name: part.name,
      sellPrice: part.sellPrice,
      qty,
    })
  }
  saleQty.value = 1
}

function removeFromSaleCart(partId) {
  saleCart.value = saleCart.value.filter((i) => i.partId !== partId)
}

const saleCartTotal = computed(() =>
  saleCart.value.reduce((sum, item) => sum + item.sellPrice * item.qty, 0)
)

function submitDirectSale() {
  saleFeedback.value = { ok: false, message: '' }
  const res = createPartSale({
    customerName: saleCustomer.value || 'Pelanggan Umum',
    paymentMethod: saleMethod.value,
    items: saleCart.value.map((i) => ({ partId: i.partId, qty: i.qty })),
    notes: saleNotes.value,
    handledBy: currentUser.value?.name || 'Admin Bengkel',
  })
  if (!res.ok) {
    saleFeedback.value = { ok: false, message: res.message }
    return
  }
  saleFeedback.value = {
    ok: true,
    message: `Penjualan ${res.sale.code} sebesar ${formatRupiah(res.sale.totalAmount)} berhasil dicatat & masuk laporan pemasukan Owner.`,
  }
  saleCart.value = []
  saleCustomer.value = ''
  saleNotes.value = ''
}

// Kelola Mekanik (diurus oleh Admin)
const mechName = ref('')
const mechSpec = ref('')
const mechStatus = ref('Aktif')

function submitMechanic() {
  if (!mechName.value.trim()) return
  addMechanic(mechName.value, mechSpec.value, mechStatus.value)
  mechName.value = ''
  mechSpec.value = ''
  mechStatus.value = 'Aktif'
}

// Kelola Pengeluaran Bengkel (diinput oleh Admin untuk laporan Untung/Rugi Owner)
const expenseForm = ref({
  title: '',
  category: 'Operasional',
  amount: '',
  date: todayISO(0),
  notes: '',
})

function submitExpense() {
  if (!expenseForm.value.title.trim() || !expenseForm.value.amount) return
  addExpense({
    ...expenseForm.value,
    handledBy: currentUser.value?.name || 'Admin Bengkel',
  })
  expenseForm.value = { title: '', category: 'Operasional', amount: '', date: todayISO(0), notes: '' }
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
          <span class="brand-icon" style="width: 34px; height: 34px; font-size: 1rem;">🛡️</span>
          <div>
            <div style="font-weight: 800; font-size: 1rem;">Panel Admin — {{ store.workshopInfo.name }}</div>
            <div style="font-size: 0.76rem; color: #94a3b8;">Login sebagai: {{ currentUser?.name }}</div>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button class="btn btn-outline btn-sm" style="background: transparent; color: #e2e8f0; border-color: rgba(255,255,255,0.2);" @click="emit('navigate', '/')">
            Lihat Web Publik
          </button>
          <button class="btn btn-danger btn-sm" @click="handleLogout">Keluar</button>
        </div>
      </div>
    </header>

    <main class="container" style="padding-bottom: 48px;">
      <!-- Tabs -->
      <div class="dash-tabs">
        <button class="dash-tab" :class="{ active: activeTab === 'antrean' }" @click="activeTab = 'antrean'">
          📋 Booking &amp; Antrean ({{ store.orders.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'penjualan' }" @click="activeTab = 'penjualan'">
          🛒 Penjualan Alat &amp; Part ({{ store.partSales.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'alat' }" @click="activeTab = 'alat'">
          🧰 Kelola Alat &amp; Stok Habis ({{ outOfStockParts.length }} Habis)
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'mekanik' }" @click="activeTab = 'mekanik'">
          👷 Kelola Mekanik ({{ activeMechCount }}/{{ store.mechanics.length }} Aktif)
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'pengeluaran' }" @click="activeTab = 'pengeluaran'">
          💸 Pengeluaran ({{ store.expenses.length }})
        </button>
        <button class="dash-tab" :class="{ active: activeTab === 'layanan' }" @click="activeTab = 'layanan'">
          🔧 Katalog Layanan ({{ store.services.length }})
        </button>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Pemasukan Hari Ini (Dikelola Admin)</div>
          <div class="kpi-value" style="color: var(--success);">{{ formatRupiah(todayTotalIncome) }}</div>
          <div class="kpi-sub">Servis {{ formatRupiah(todayServiceIncome) }} + Alat {{ formatRupiah(todaySalesIncome) }}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Mekanik Aktif &amp; Siap Kerja</div>
          <div class="kpi-value" style="color: var(--info);">{{ activeMechCount }} / {{ store.mechanics.length }}</div>
          <div class="kpi-sub">Cuti/Izin/Resign otomatis dinonaktifkan</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Alat / Part Stok Habis</div>
          <div class="kpi-value" :style="{ color: outOfStockParts.length ? 'var(--danger)' : 'var(--success)' }">
            {{ outOfStockParts.length }} Item
          </div>
          <div class="kpi-sub">Stok = 0 pcs (perlu restok)</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Stok Menipis</div>
          <div class="kpi-value" style="color: var(--warning);">{{ lowStockParts.length }} Item</div>
          <div class="kpi-sub">Di bawah batas minimum</div>
        </div>
      </div>

      <!-- TAB 1: BOOKING LANGSUNG & ANTREAN -->
      <div v-if="activeTab === 'antrean'" style="display: flex; flex-direction: column; gap: 20px;">
        <!-- Form Booking Langsung Bisa Diisi (Hanya di Admin) -->
        <section class="card" style="padding: 22px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;">
            <div>
              <h3 style="font-size: 1.15rem;">📝 Form Booking Servis (Khusus Admin)</h3>
              <p style="font-size: 0.84rem; color: var(--text-muted);">
                Langsung isi data pelanggan dan motor di sini. Pemilihan mekanik otomatis menyesuaikan status ketersediaan &amp; jumlah antrean.
              </p>
            </div>
            <span class="badge badge-dikerjakan">Langsung Aktif</span>
          </div>

          <div v-if="bookingError" class="alert alert-error" style="margin-bottom: 14px;">{{ bookingError }}</div>
          <div v-if="bookingSuccess" class="alert alert-success" style="margin-bottom: 14px;">
            ✅ Booking <strong>{{ bookingSuccess.code }}</strong> ({{ bookingSuccess.customerName }} — {{ bookingSuccess.motorModel }}) berhasil masuk antrean!
            Mekanik: <strong>{{ bookingSuccess.mechanicName || 'Belum ditugaskan' }}</strong>.
          </div>

          <form class="form-grid" @submit.prevent="submitDirectBooking">
            <div class="field">
              <label>Nama Pelanggan</label>
              <input v-model="bookingForm.customerName" class="input" placeholder="Contoh: Ahmad Fauzi" required />
            </div>
            <div class="field">
              <label>No. HP / WhatsApp</label>
              <input v-model="bookingForm.phone" class="input" placeholder="0812xxxxxxxx" required />
            </div>
            <div class="field">
              <label>Tipe / Merk Motor</label>
              <input v-model="bookingForm.motorModel" class="input" placeholder="Contoh: Honda Vario 160" required />
            </div>
            <div class="field">
              <label>Plat Nomor</label>
              <input v-model="bookingForm.plateNumber" class="input" placeholder="Contoh: D 1234 XYZ" required />
            </div>
            <div class="field">
              <label>Paket Layanan</label>
              <select v-model="bookingForm.serviceId" class="select">
                <option v-for="s in store.services" :key="s.id" :value="s.id">
                  {{ s.name }} — {{ formatRupiah(s.price) }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>Mekanik (Sesuai Ketersediaan &amp; Antrean)</label>
              <select v-model="bookingForm.mechanicId" class="select">
                <option value="AUTO">⚡ Auto-Pilih Mekanik Aktif (Antrean Tersedikit)</option>
                <option value="">-- Tugaskan Nanti --</option>
                <option
                  v-for="m in mechanicAvailability"
                  :key="m.id"
                  :value="m.id"
                  :disabled="!m.isAvailable"
                >
                  {{ m.name }} — {{ m.status }} ({{ m.availabilityLabel }})
                </option>
              </select>
            </div>
            <div class="field">
              <label>Tanggal Servis</label>
              <input v-model="bookingForm.date" type="date" class="input" required />
            </div>
            <div class="field">
              <label>Jam Kedatangan</label>
              <select v-model="bookingForm.timeSlot" class="select">
                <option value="08:30">08:30 WIB</option>
                <option value="09:00">09:00 WIB</option>
                <option value="10:30">10:30 WIB</option>
                <option value="13:00">13:00 WIB</option>
                <option value="14:30">14:30 WIB</option>
                <option value="16:00">16:00 WIB</option>
              </select>
            </div>
            <div class="field full-span">
              <label>Keluhan / Catatan Motor</label>
              <input v-model="bookingForm.notes" class="input" placeholder="Opsional: suara CVT kasar, rem kurang pakem, dll" />
            </div>
            <div class="full-span" style="display: flex; justify-content: flex-end;">
              <button type="submit" class="btn btn-primary" style="padding: 11px 24px;">
                + Simpan Booking ke Antrean
              </button>
            </div>
          </form>
        </section>

        <!-- Ringkasan Ketersediaan Mekanik Saat Ini -->
        <section class="card" style="padding: 16px 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 10px;">
            <strong style="font-size: 0.92rem; color: var(--dark);">Ketersediaan &amp; Beban Antrean Mekanik</strong>
            <button class="btn btn-ghost btn-sm" @click="activeTab = 'mekanik'">Kelola Status Mekanik →</button>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px;">
            <div
              v-for="m in mechanicAvailability"
              :key="m.id"
              style="border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; background: var(--surface-alt);"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <strong style="font-size: 0.88rem;">{{ m.name }}</strong>
                <span class="badge" :class="mechanicStatusBadgeClass(m.status)">{{ m.status }}</span>
              </div>
              <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">
                {{ m.availabilityLabel }}
              </div>
            </div>
          </div>
        </section>

        <!-- Tabel Antrean & Servis -->
        <section class="card" style="padding: 20px;">
          <div v-if="assignAlert" class="alert alert-error" style="margin-bottom: 14px;">{{ assignAlert }}</div>

          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
            <div style="display: flex; gap: 10px; flex-wrap: wrap; flex: 1;">
              <input v-model="searchQuery" class="input" style="max-width: 300px;" placeholder="Cari kode, nama, plat, atau mekanik..." />
              <select v-model="statusFilter" class="select" style="max-width: 190px;">
                <option value="Semua">Semua Status</option>
                <option value="Menunggu">Menunggu</option>
                <option value="Dikerjakan">Dikerjakan</option>
                <option value="Selesai">Selesai</option>
                <option value="Diambil">Diambil</option>
                <option value="Dibatalkan">Dibatalkan</option>
              </select>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode &amp; Jadwal</th>
                  <th>Pelanggan &amp; Motor</th>
                  <th>Layanan &amp; Keluhan</th>
                  <th>Mekanik (Sesuai Antrean)</th>
                  <th>Status Servis</th>
                  <th>Tagihan &amp; Bayar</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="ord in filteredOrders" :key="ord.id">
                  <td>
                    <strong style="font-family: monospace;">{{ ord.code }}</strong>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">{{ ord.date }} • {{ ord.timeSlot }}</div>
                    <span class="badge badge-neutral" style="margin-top: 4px;">{{ ord.source }}</span>
                  </td>
                  <td>
                    <strong>{{ ord.customerName }}</strong>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">{{ ord.phone }}</div>
                    <div style="font-size: 0.82rem; font-weight: 600; margin-top: 3px;">{{ ord.motorModel }} ({{ ord.plateNumber }})</div>
                  </td>
                  <td style="max-width: 220px;">
                    <strong>{{ ord.serviceName }}</strong>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">{{ ord.notes || '-' }}</div>
                    <div v-if="ord.partsUsed.length" style="font-size: 0.76rem; color: var(--info); margin-top: 4px;">
                      + {{ ord.partsUsed.length }} sparepart ({{ formatRupiah(getOrderPartsTotal(ord)) }})
                    </div>
                  </td>
                  <td>
                    <div style="display: flex; flex-direction: column; gap: 5px;">
                      <select
                        class="select"
                        style="padding: 6px 8px; font-size: 0.8rem; min-width: 170px;"
                        :value="ord.mechanicId"
                        @change="handleAssignMechanic(ord.id, $event.target.value)"
                      >
                        <option value="">-- Belum Ditugaskan --</option>
                        <option
                          v-for="m in mechanicAvailability"
                          :key="m.id"
                          :value="m.id"
                          :disabled="!m.isAvailable && ord.mechanicId !== m.id"
                        >
                          {{ m.name }} ({{ m.isAvailable ? `${m.queueCount} antrean` : m.status }})
                        </option>
                      </select>
                      <button
                        v-if="!ord.mechanicId && ord.status !== 'Dibatalkan'"
                        class="btn btn-outline btn-sm"
                        style="font-size: 0.74rem; padding: 3px 8px;"
                        @click="autoAssignToBest(ord.id)"
                      >
                        ⚡ Auto-Pilih Tersedia
                      </button>
                    </div>
                  </td>
                  <td>
                    <select
                      class="select"
                      style="padding: 6px 8px; font-size: 0.82rem; min-width: 130px;"
                      :value="ord.status"
                      @change="updateOrderStatus(ord.id, $event.target.value)"
                    >
                      <option value="Menunggu">Menunggu</option>
                      <option value="Dikerjakan">Dikerjakan</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Diambil">Diambil</option>
                      <option value="Dibatalkan">Dibatalkan</option>
                    </select>
                  </td>
                  <td>
                    <strong>{{ formatRupiah(getOrderTotal(ord)) }}</strong>
                    <div style="margin-top: 5px;">
                      <button
                        class="badge"
                        :class="ord.paymentStatus === 'Lunas' ? 'badge-lunas' : 'badge-belum'"
                        style="border: none; cursor: pointer;"
                        title="Klik untuk ubah status pembayaran"
                        @click="togglePaymentStatus(ord.id)"
                      >
                        {{ ord.paymentStatus }}
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style="display: flex; flex-direction: column; gap: 6px;">
                      <button class="btn btn-outline btn-sm" @click="openPartManager(ord.id)">+ Sparepart</button>
                      <button class="btn btn-dark btn-sm" @click="receiptOrder = ord">Nota</button>
                      <button class="btn btn-danger btn-sm" @click="deleteOrder(ord.id)">Hapus</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="filteredOrders.length === 0">
                  <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 28px;">
                    Tidak ada data antrean yang sesuai filter.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- TAB 2: PENJUALAN ALAT & SPAREPART LANGSUNG (DENGAN PENCARIAN) -->
      <section v-if="activeTab === 'penjualan'" class="two-col">
        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 6px;">Kasir Penjualan Alat &amp; Sparepart</h3>
          <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 14px;">
            Cari dan jual alat bengkel, oli, aki, ban, atau sparepart langsung ke pembeli. Pemasukan otomatis dilaporkan ke Owner.
          </p>

          <div
            v-if="saleFeedback.message"
            class="alert"
            :class="saleFeedback.ok ? 'alert-success' : 'alert-error'"
            style="margin-bottom: 14px;"
          >
            {{ saleFeedback.message }}
          </div>

          <div style="margin-bottom: 10px;">
            <input
              v-model="salePartSearch"
              class="input"
              placeholder="🔍 Cari nama alat, sparepart, atau SKU sebelum memilih..."
            />
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;">
            <select
              :value="sellableParts.some((p) => p.id === saleSelectedPartId) ? saleSelectedPartId : sellableParts[0]?.id"
              class="select"
              style="flex: 1; min-width: 200px;"
              @change="saleSelectedPartId = $event.target.value"
            >
              <option v-if="sellableParts.length === 0" value="">-- Barang tidak ditemukan / stok kosong --</option>
              <option v-for="p in sellableParts" :key="p.id" :value="p.id">
                {{ p.name }} ({{ p.sku }} • Stok: {{ p.stock }}) — {{ formatRupiah(p.sellPrice) }}
              </option>
            </select>
            <input v-model.number="saleQty" type="number" min="1" class="input" style="width: 78px;" />
            <button type="button" class="btn btn-dark" :disabled="sellableParts.length === 0" @click="addItemToSaleCart">+ Keranjang</button>
          </div>

          <div v-if="saleCart.length === 0" style="padding: 14px; background: var(--surface-alt); border-radius: 10px; font-size: 0.86rem; color: var(--text-muted); margin-bottom: 14px;">
            Keranjang penjualan masih kosong. Cari &amp; pilih alat atau sparepart di atas.
          </div>

          <div v-else class="table-wrap" style="margin-bottom: 14px;">
            <table>
              <thead>
                <tr>
                  <th>Alat / Barang</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in saleCart" :key="item.partId">
                  <td>{{ item.name }}</td>
                  <td>{{ item.qty }}</td>
                  <td><strong>{{ formatRupiah(item.sellPrice * item.qty) }}</strong></td>
                  <td style="text-align: right;">
                    <button class="btn btn-danger btn-sm" @click="removeFromSaleCart(item.partId)">Hapus</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <form style="display: flex; flex-direction: column; gap: 12px;" @submit.prevent="submitDirectSale">
            <div class="form-grid">
              <div class="field">
                <label>Nama Pembeli</label>
                <input v-model="saleCustomer" class="input" placeholder="Pelanggan Umum" />
              </div>
              <div class="field">
                <label>Metode Pembayaran</label>
                <select v-model="saleMethod" class="select">
                  <option value="Tunai">Tunai</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Transfer">Transfer Bank</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label>Catatan (Opsional)</label>
              <input v-model="saleNotes" class="input" placeholder="Misal: Pembelian langsung di toko" />
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid var(--border);">
              <div>
                <div style="font-size: 0.78rem; color: var(--text-muted);">Total Penjualan</div>
                <strong style="font-size: 1.25rem; color: var(--dark);">{{ formatRupiah(saleCartTotal) }}</strong>
              </div>
              <button type="submit" class="btn btn-primary" :disabled="saleCart.length === 0">
                Simpan Penjualan
              </button>
            </div>
          </form>
        </div>

        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 14px;">Riwayat Penjualan Alat &amp; Part</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode &amp; Pembeli</th>
                  <th>Detail Barang</th>
                  <th>Total &amp; Metode</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="sale in store.partSales" :key="sale.id">
                  <td>
                    <strong style="font-family: monospace;">{{ sale.code }}</strong>
                    <div style="font-size: 0.8rem;">{{ sale.customerName }}</div>
                    <div style="font-size: 0.76rem; color: var(--text-muted);">{{ sale.date }}</div>
                  </td>
                  <td>
                    <ul style="margin: 0; padding-left: 16px; font-size: 0.82rem;">
                      <li v-for="it in sale.items" :key="it.partId">
                        {{ it.name }} ({{ it.qty }}x)
                      </li>
                    </ul>
                  </td>
                  <td>
                    <strong style="color: var(--success);">{{ formatRupiah(sale.totalAmount) }}</strong>
                    <div><span class="badge badge-neutral">{{ sale.paymentMethod }}</span></div>
                  </td>
                  <td style="text-align: right;">
                    <button class="btn btn-danger btn-sm" @click="deletePartSale(sale.id)">Batalkan</button>
                  </td>
                </tr>
                <tr v-if="store.partSales.length === 0">
                  <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 20px;">
                    Belum ada riwayat penjualan alat.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB 3: KELOLA ALAT DIJUAL & STOK HABIS -->
      <section v-if="activeTab === 'alat'" class="card" style="padding: 20px;">
        <div v-if="outOfStockParts.length > 0" class="alert alert-error" style="margin-bottom: 16px;">
          <strong>⚠️ Perhatian Stok Habis ({{ outOfStockParts.length }} item):</strong>
          {{ outOfStockParts.map((p) => p.name).join(', ') }} — segera lakukan restok!
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <input v-model="partSearch" class="input" style="min-width: 240px;" placeholder="🔍 Cari nama alat, part, kategori, atau SKU..." />
            <select v-model="partCategoryFilter" class="select" style="width: auto;">
              <option v-for="cat in partCategories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
            <div class="filter-pills">
              <button
                v-for="sf in ['Semua', 'Tersedia', 'Menipis', 'Habis']"
                :key="sf"
                class="pill-btn"
                :class="{ active: stockFilter === sf }"
                @click="stockFilter = sf"
              >
                {{ sf === 'Habis' ? `Habis (${outOfStockParts.length})` : sf }}
              </button>
            </div>
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="btn btn-outline btn-sm" @click="openAddPartModal(true)">+ Catat Alat Habis</button>
            <button class="btn btn-primary" @click="openAddPartModal(false)">+ Tambah Alat Dijual</button>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU &amp; Nama Alat / Part</th>
                <th>Kategori</th>
                <th>Status &amp; Stok</th>
                <th>Harga Beli / Jual</th>
                <th>Restok &amp; Kelola</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="prt in filteredParts" :key="prt.id">
                <td>
                  <strong>{{ prt.name }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted); font-family: monospace;">{{ prt.sku }}</div>
                </td>
                <td><span class="badge badge-neutral">{{ prt.category || 'Sparepart' }}</span></td>
                <td>
                  <span
                    class="badge"
                    :class="prt.stock <= 0 ? 'badge-belum' : prt.stock <= prt.minStock ? 'badge-menunggu' : 'badge-lunas'"
                  >
                    {{ prt.stock <= 0 ? 'STOK HABIS (0)' : prt.stock <= prt.minStock ? `Menipis (${prt.stock} pcs)` : `Tersedia (${prt.stock} pcs)` }}
                  </span>
                  <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 3px;">
                    Min. stok: {{ prt.minStock }} pcs
                  </div>
                </td>
                <td>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">Modal: {{ formatRupiah(prt.buyPrice) }}</div>
                  <strong>Jual: {{ formatRupiah(prt.sellPrice) }}</strong>
                </td>
                <td>
                  <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button class="btn btn-outline btn-sm" @click="restockPart(prt.id, 5)">+5</button>
                    <button class="btn btn-outline btn-sm" @click="restockPart(prt.id, 10)">+10</button>
                    <button
                      v-if="prt.stock > 0"
                      class="btn btn-outline btn-sm"
                      style="color: var(--warning);"
                      @click="setPartOutOfStock(prt.id)"
                    >
                      Set Habis
                    </button>
                    <button class="btn btn-dark btn-sm" @click="openEditPartModal(prt)">Edit</button>
                    <button class="btn btn-danger btn-sm" @click="deletePart(prt.id)">Hapus</button>
                  </div>
                </td>
              </tr>
              <tr v-if="filteredParts.length === 0">
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 24px;">
                  Tidak ada data alat atau sparepart pada filter ini.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 4: KELOLA MEKANIK (DIURUS OLEH ADMIN) -->
      <section v-if="activeTab === 'mekanik'" class="card" style="padding: 20px;">
        <div style="margin-bottom: 16px;">
          <h3>Kelola Mekanik, Status &amp; Antrean</h3>
          <p style="font-size: 0.86rem; color: var(--text-muted);">
            Admin mengatur data mekanik dan status kehadirannya: <strong>Aktif</strong> (siap menerima antrean), <strong>Cuti</strong>, <strong>Izin</strong>, dan <strong>Resign</strong>.
          </p>
        </div>

        <!-- Form Tambah Mekanik oleh Admin -->
        <form
          style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; padding: 14px; background: var(--surface-alt); border-radius: 12px;"
          @submit.prevent="submitMechanic"
        >
          <input v-model="mechName" class="input" style="flex: 1; min-width: 170px;" placeholder="Nama mekanik baru" required />
          <input v-model="mechSpec" class="input" style="flex: 1; min-width: 190px;" placeholder="Spesialisasi (misal: Matic & Injeksi)" />
          <select v-model="mechStatus" class="select" style="width: auto; min-width: 120px;">
            <option v-for="st in MECHANIC_STATUSES" :key="st" :value="st">{{ st }}</option>
          </select>
          <button type="submit" class="btn btn-primary">+ Tambah Mekanik</button>
        </form>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama &amp; Spesialisasi</th>
                <th>Status Mekanik</th>
                <th>Antrean Aktif</th>
                <th>Status Ketersediaan</th>
                <th>Ubah Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in mechanicAvailability" :key="m.id">
                <td>
                  <strong>{{ m.name }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">{{ m.specialty }}</div>
                </td>
                <td>
                  <span class="badge" :class="mechanicStatusBadgeClass(m.status)">{{ m.status }}</span>
                </td>
                <td>
                  <strong>{{ m.queueCount }} motor</strong>
                  <div style="font-size: 0.76rem; color: var(--text-muted);">
                    Dikerjakan: {{ m.inProgressCount }} • Menunggu: {{ m.waitingCount }}
                  </div>
                </td>
                <td>{{ m.availabilityLabel }}</td>
                <td>
                  <select
                    class="select"
                    style="width: auto; min-width: 130px; padding: 6px 10px; font-size: 0.84rem;"
                    :value="m.status"
                    @change="setMechanicStatus(m.id, $event.target.value)"
                  >
                    <option v-for="st in MECHANIC_STATUSES" :key="st" :value="st">{{ st }}</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- TAB 5: PENGELUARAN BENGKEL (DIINPUT ADMIN UNTUK LAPORAN OWNER) -->
      <section v-if="activeTab === 'pengeluaran'" class="two-col">
        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 6px;">Catat Pengeluaran Bengkel</h3>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 14px;">
            Catat biaya operasional, restok barang, atau gaji mekanik. Data otomatis dihitung pada laporan <strong>Untung / Rugi</strong> Owner.
          </p>
          <form style="display: flex; flex-direction: column; gap: 12px;" @submit.prevent="submitExpense">
            <div class="field">
              <label>Keterangan Pengeluaran</label>
              <input v-model="expenseForm.title" class="input" placeholder="Contoh: Restok Oli & Busi" required />
            </div>
            <div class="form-grid">
              <div class="field">
                <label>Kategori</label>
                <select v-model="expenseForm.category" class="select">
                  <option value="Operasional">Operasional</option>
                  <option value="Restok Sparepart">Restok Sparepart</option>
                  <option value="Gaji & Komisi">Gaji &amp; Komisi</option>
                  <option value="Perlengkapan">Perlengkapan</option>
                </select>
              </div>
              <div class="field">
                <label>Tanggal</label>
                <input v-model="expenseForm.date" type="date" class="input" required />
              </div>
            </div>
            <div class="field">
              <label>Nominal (Rp)</label>
              <input v-model.number="expenseForm.amount" type="number" min="0" class="input" required />
            </div>
            <div class="field">
              <label>Catatan</label>
              <input v-model="expenseForm.notes" class="input" placeholder="Opsional" />
            </div>
            <button type="submit" class="btn btn-primary">Simpan Pengeluaran</button>
          </form>
        </div>

        <div class="card" style="padding: 22px;">
          <h3 style="margin-bottom: 14px;">Daftar Pengeluaran Bengkel</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal &amp; Keterangan</th>
                  <th>Kategori</th>
                  <th>Nominal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="exp in store.expenses" :key="exp.id">
                  <td>
                    <strong>{{ exp.title }}</strong>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">{{ exp.date }} {{ exp.notes ? '• ' + exp.notes : '' }}</div>
                  </td>
                  <td><span class="badge badge-neutral">{{ exp.category }}</span></td>
                  <td><strong style="color: var(--danger);">{{ formatRupiah(exp.amount) }}</strong></td>
                  <td>
                    <button class="btn btn-danger btn-sm" @click="deleteExpense(exp.id)">Hapus</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB 5: KATALOG LAYANAN -->
      <section v-if="activeTab === 'layanan'" class="card" style="padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3>Daftar Paket Jasa Servis</h3>
          <button class="btn btn-primary" @click="openNewService">+ Tambah Layanan</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Layanan</th>
                <th>Kategori</th>
                <th>Durasi</th>
                <th>Tarif Jasa</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="srv in store.services" :key="srv.id">
                <td>
                  <strong>{{ srv.name }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">{{ srv.description }}</div>
                </td>
                <td><span class="badge badge-neutral">{{ srv.category }}</span></td>
                <td>{{ srv.duration }}</td>
                <td><strong>{{ formatRupiah(srv.price) }}</strong></td>
                <td>
                  <div style="display: flex; gap: 6px;">
                    <button class="btn btn-outline btn-sm" @click="openEditService(srv)">Edit</button>
                    <button class="btn btn-danger btn-sm" @click="deleteService(srv.id)">Hapus</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- Modal Kelola Sparepart Order (dengan Pencarian) -->
    <div v-if="managingOrder" class="modal-backdrop" @click.self="managingOrderId = null">
      <div class="modal-box">
        <div class="modal-head">
          <h3>Sparepart Order {{ managingOrder.code }}</h3>
          <button class="btn btn-ghost btn-sm" @click="managingOrderId = null">Tutup</button>
        </div>

        <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 12px;">
          {{ managingOrder.customerName }} — <strong>{{ managingOrder.motorModel }}</strong> ({{ managingOrder.plateNumber }})
        </p>

        <div v-if="partAlert" class="alert alert-error" style="margin-bottom: 12px;">{{ partAlert }}</div>

        <div style="margin-bottom: 10px;">
          <input
            v-model="orderPartSearch"
            class="input"
            placeholder="🔍 Cari sparepart / oli / SKU..."
          />
        </div>

        <form style="display: flex; gap: 8px; margin-bottom: 16px;" @submit.prevent="handleAddPartToOrder">
          <select v-model="selectedPartId" class="select" style="flex: 1;">
            <option v-for="p in filteredOrderParts" :key="p.id" :value="p.id" :disabled="p.stock <= 0">
              {{ p.name }} ({{ p.stock <= 0 ? 'HABIS' : `Stok: ${p.stock}` }}) — {{ formatRupiah(p.sellPrice) }}
            </option>
          </select>
          <input v-model.number="partQty" type="number" min="1" class="input" style="width: 80px;" />
          <button type="submit" class="btn btn-primary">Tambah</button>
        </form>

        <div v-if="managingOrder.partsUsed.length === 0" style="padding: 14px; background: var(--surface-alt); border-radius: 10px; font-size: 0.86rem; color: var(--text-muted);">
          Belum ada sparepart yang ditambahkan pada servis ini.
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sparepart</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in managingOrder.partsUsed" :key="p.partId">
                <td>{{ p.name }}</td>
                <td>{{ p.qty }}</td>
                <td>{{ formatRupiah(p.sellPrice * p.qty) }}</td>
                <td style="text-align: right;">
                  <button class="btn btn-danger btn-sm" @click="removePartFromOrder(managingOrder.id, p.partId)">
                    Hapus
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="margin-top: 16px; display: flex; justify-content: space-between; align-items: center;">
          <strong>Total Tagihan: {{ formatRupiah(getOrderTotal(managingOrder)) }}</strong>
          <button class="btn btn-dark btn-sm" @click="managingOrderId = null">Selesai</button>
        </div>
      </div>
    </div>

    <!-- Modal Service -->
    <div v-if="showServiceModal" class="modal-backdrop" @click.self="showServiceModal = false">
      <div class="modal-box">
        <div class="modal-head">
          <h3>{{ serviceForm.id ? 'Edit Layanan' : 'Tambah Layanan Baru' }}</h3>
          <button class="btn btn-ghost btn-sm" @click="showServiceModal = false">Tutup</button>
        </div>
        <form class="form-grid" @submit.prevent="submitService">
          <div class="field full-span">
            <label>Nama Layanan</label>
            <input v-model="serviceForm.name" class="input" required />
          </div>
          <div class="field">
            <label>Kategori</label>
            <select v-model="serviceForm.category" class="select">
              <option value="Umum">Umum</option>
              <option value="Matic">Matic</option>
              <option value="Injeksi">Injeksi</option>
              <option value="Kaki-Kaki">Kaki-Kaki</option>
              <option value="Sport & Bebek">Sport &amp; Bebek</option>
              <option value="Mesin & Road Race">Mesin &amp; Road Race</option>
            </select>
          </div>
          <div class="field">
            <label>Estimasi Durasi</label>
            <input v-model="serviceForm.duration" class="input" placeholder="45 mnt" required />
          </div>
          <div class="field full-span">
            <label>Tarif Jasa (Rp)</label>
            <input v-model.number="serviceForm.price" type="number" min="0" class="input" required />
          </div>
          <div class="field full-span">
            <label>Deskripsi Pekerjaan</label>
            <textarea v-model="serviceForm.description" rows="2" class="textarea"></textarea>
          </div>
          <div class="full-span" style="display: flex; justify-content: flex-end; gap: 8px;">
            <button type="button" class="btn btn-outline" @click="showServiceModal = false">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Tambah / Edit Alat & Sparepart -->
    <div v-if="showPartModal" class="modal-backdrop" @click.self="showPartModal = false">
      <div class="modal-box">
        <div class="modal-head">
          <h3>{{ partForm.id ? 'Edit Data Alat / Barang' : 'Tambah Alat / Sparepart' }}</h3>
          <button class="btn btn-ghost btn-sm" @click="showPartModal = false">Tutup</button>
        </div>
        <form class="form-grid" @submit.prevent="submitPartForm">
          <div class="field full-span">
            <label>Nama Alat / Barang</label>
            <input v-model="partForm.name" class="input" placeholder="Contoh: Kunci L Set Tekiro / Oli Shell" required />
          </div>
          <div class="field">
            <label>Kategori</label>
            <select v-model="partForm.category" class="select">
              <option value="Alat Bengkel">Alat Bengkel</option>
              <option value="Sparepart">Sparepart</option>
              <option value="Oli & Cairan">Oli &amp; Cairan</option>
              <option value="Kelistrikan">Kelistrikan</option>
              <option value="Ban & Kaki-Kaki">Ban &amp; Kaki-Kaki</option>
              <option value="Aksesoris">Aksesoris</option>
            </select>
          </div>
          <div class="field">
            <label>Kode SKU</label>
            <input v-model="partForm.sku" class="input" placeholder="ALT-001" />
          </div>
          <div class="field">
            <label>Stok Saat Ini (0 = Habis)</label>
            <input v-model.number="partForm.stock" type="number" min="0" class="input" required />
          </div>
          <div class="field">
            <label>Batas Stok Minimum</label>
            <input v-model.number="partForm.minStock" type="number" min="1" class="input" required />
          </div>
          <div class="field">
            <label>Harga Beli / Modal (Rp)</label>
            <input v-model.number="partForm.buyPrice" type="number" min="0" class="input" required />
          </div>
          <div class="field">
            <label>Harga Jual (Rp)</label>
            <input v-model.number="partForm.sellPrice" type="number" min="0" class="input" required />
          </div>
          <div class="full-span" style="display: flex; justify-content: flex-end; gap: 8px;">
            <button type="button" class="btn btn-outline" @click="showPartModal = false">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Data</button>
          </div>
        </form>
      </div>
    </div>

    <ReceiptModal :order="receiptOrder" @close="receiptOrder = null" />
  </div>
</template>
