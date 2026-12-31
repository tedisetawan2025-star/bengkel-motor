import { reactive, computed } from 'vue'

const STORAGE_KEY = 'raya17_garage_data_v1'

export const MECHANIC_STATUSES = ['Aktif', 'Cuti', 'Izin', 'Resign']

export const ENGINE_PACKAGES = [
  {
    id: 'eng-rxking',
    brand: 'Yamaha',
    name: 'RX KING SPEK BLAYER',
    price: 13000000,
    priceLabel: 'Rp 13.000.000',
    badge: '2-Tak Blayer',
    specDetail: 'Porting blok harian/blayer, membran V-Force/custom, karbu PWK, pengapian & setting knalpot blayer.',
  },
  {
    id: 'eng-mio58',
    brand: 'Yamaha',
    name: 'MIO 58 BEBAS',
    price: 6000000,
    priceLabel: 'Rp 6.000.000',
    badge: 'Matic 58 Bebas',
    specDetail: 'Bore up piston 58mm bebas, noken as custom, klep lebar, porting head & racikan CVT responsif.',
  },
  {
    id: 'eng-vario',
    brand: 'Honda',
    name: 'VARIO ALL SPEK 53–60',
    price: 10000000,
    priceLabel: 'Cuma 10 Jutaan',
    badge: 'All Spek 53–60',
    specDetail: 'Bore up spek 53mm sampai 60mm, stroke/head porting, throttle body, remap/ECU & racik CVT full.',
  },
  {
    id: 'eng-beat',
    brand: 'Honda',
    name: 'BEAT ALL SPEK 53–60',
    price: 10000000,
    priceLabel: 'Cuma 10 Jutaan',
    badge: 'All Spek 53–60',
    specDetail: 'Bore up spek 53mm sampai 60mm, klep & noken custom, injektor/ECU tuning & upgrade kirian CVT.',
  },
  {
    id: 'eng-jupiter',
    brand: 'Yamaha',
    name: 'JUPITER Z / VEGA SPEK 55–58',
    price: 7500000,
    priceLabel: 'Rp 7.500.000',
    badge: 'Bebek 4-Tak',
    specDetail: 'Piston 55–58mm kompresi padat, porting polish, rasio/kopling racing & karbu PE/PWK setting.',
  },
  {
    id: 'eng-mxking',
    brand: 'Yamaha',
    name: 'MX KING 150 SPEK 62–65',
    price: 12500000,
    priceLabel: 'Rp 12.500.000',
    badge: 'Underbone / Cornering',
    specDetail: 'Blok ceramic 62–65mm, head 4-klep porting CNC/manual, ECU programmable & per kopling racing.',
  },
  {
    id: 'eng-sonic',
    brand: 'Honda',
    name: 'SONIC 150R / GTR SPEK 62',
    price: 13000000,
    priceLabel: 'Rp 13.000.000',
    badge: 'DOHC Kencang',
    specDetail: 'Bore up 62mm DOHC, cam custom durasi tinggi, throttle body 32–34mm & dyno/remap ECU.',
  },
  {
    id: 'eng-satriafu',
    brand: 'Suzuki',
    name: 'SATRIA FU 150 SPEK 66',
    price: 11000000,
    priceLabel: 'Rp 11.000.000',
    badge: 'Suzuki DOHC',
    specDetail: 'Piston 66mm, porting head DOHC, noken as racing, karbu PWK 28/30 & CDI programmable.',
  },
  {
    id: 'eng-shogun',
    brand: 'Suzuki',
    name: 'SMASH / SHOGUN 125 SPEK 55',
    price: 7000000,
    priceLabel: 'Rp 7.000.000',
    badge: 'Suzuki Bebek',
    specDetail: 'Bore up piston 55mm, noken as custom, klep & per klep Jepang, setting kopling manual.',
  },
  {
    id: 'eng-gsx',
    brand: 'Suzuki',
    name: 'GSX-R150 SPEK TRACK / FFA',
    price: 14500000,
    priceLabel: 'Rp 14.500.000',
    badge: 'Suzuki Sport',
    specDetail: 'Paket mesin balap/harian kencang, porting in-ex, ECU racing, quickshifter ready & setting rasio.',
  },
  {
    id: 'eng-ninja',
    brand: 'Kawasaki',
    name: 'NINJA 150 R / RR SPEK BLAYER',
    price: 15000000,
    priceLabel: 'Rp 15.000.000',
    badge: '2-Tak Super KIPS',
    specDetail: 'Porting blok & head buret, setting Super KIPS presisi, karbu PWK 33–38, membran & pengapian.',
  },
  {
    id: 'eng-klx',
    brand: 'Kawasaki',
    name: 'KLX 150 / D-TRACKER SPEK 63',
    price: 11500000,
    priceLabel: 'Rp 11.500.000',
    badge: 'Trail / Supermoto',
    specDetail: 'Bore up 63mm torsi badak, noken as custom, karbu PWK 28 & upgrade kopling anti selip.',
  },
]

export const ROAD_RACE_OPTIONS = {
  brands: {
    Yamaha: ['MX King 150', 'Jupiter Z1 / 5TP', 'Mio 130–150cc', 'RX King Underbone 2T'],
    Honda: ['Sonic 150R / Supra GTR', 'Beat / Vario Matic Road Race', 'Blade / Supra X 125'],
    Suzuki: ['Satria FU 150', 'Shogun 125', 'GSX-R150'],
    Kawasaki: ['Ninja 150 R / RR Underbone', 'KLX / D-Tracker Supermoto'],
  },
  classes: [
    {
      id: 'rr-pemula',
      name: 'Kelas Pemula / MP3–MP4 (Tune Up 130–150cc)',
      jasaPrice: 1500000,
      buildPrice: 5500000,
      desc: 'Setting harian kencang & balap pemula, fokus ketahanan mesin dan akselerasi keluar tikungan.',
    },
    {
      id: 'rr-expert',
      name: 'Kelas Expert / MP1–MP2 (Full Spec 53–62mm)',
      jasaPrice: 2500000,
      buildPrice: 8500000,
      desc: 'Porting presisi, noken as kompetisi, pengapian/ECU programmable, rasio close & setting track.',
    },
    {
      id: 'rr-ffa',
      name: 'Kelas FFA / Underbone 2T & Open Spec',
      jasaPrice: 3500000,
      buildPrice: 11500000,
      desc: 'Racikan tenaga puncak maksimal, kruk as balancing, buret kompresi kompetisi & test setting penuh.',
    },
  ],
  workModes: [
    {
      id: 'mode-jasa-mesin',
      name: 'Jasa + Bikin Mesin Lengkap',
      jasaMultiplier: 1,
      buildMultiplier: 1,
      note: 'Sudah termasuk part mesin balap, proses bubut/porting, rakit, dan setting sampai siap turun sirkuit.',
    },
    {
      id: 'mode-jasa-saja',
      name: 'Jasa Rakit & Setting Saja (Part dari Owner Motor)',
      jasaMultiplier: 1,
      buildMultiplier: 0,
      note: 'Hanya biaya jasa mekanik bongkar-pasang, ukur kompresi, porting dasar, dan setting mesin.',
    },
    {
      id: 'mode-full-track',
      name: 'Jasa + Bikin Mesin + Setup Kaki-Kaki Road Race',
      jasaMultiplier: 1.25,
      buildMultiplier: 1.15,
      note: 'Paket komplet mesin balap + setting suspensi depan/belakang, pengereman, dan gir set track.',
    },
  ],
}

function todayISO(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function createInitialData() {
  return {
    workshopInfo: {
      name: 'RAYA 17 GARAGE',
      tagline: 'Servis Motor Harian, Bikin Mesin Kencang & Spesialis Road Race',
      address: 'Jl. Raya Otomotif No. 17, Bandung',
      phone: '022-8891-2345',
      whatsapp: '6281234567890',
      hours: 'Senin - Minggu, 08:00 - 18:00 WIB',
    },
    services: [
      {
        id: 'srv-1',
        name: 'Servis Ringan / Tune Up',
        category: 'Umum',
        price: 65000,
        duration: '45 mnt',
        description: 'Pembersihan karburator/throttle body, setel klep, cek busi, filter udara & rantai.',
      },
      {
        id: 'srv-2',
        name: 'Ganti Oli & Cek Rutin',
        category: 'Umum',
        price: 35000,
        duration: '20 mnt',
        description: 'Jasa kuras dan ganti oli mesin/gardan plus pengecekan tekanan ban & rem.',
      },
      {
        id: 'srv-3',
        name: 'Servis CVT Matic Lengkap',
        category: 'Matic',
        price: 75000,
        duration: '45 mnt',
        description: 'Bongkar & bersihkan puli depan/belakang, roller, v-belt, serta greasing CVT.',
      },
      {
        id: 'srv-4',
        name: 'Servis Injeksi & Reset ECU',
        category: 'Injeksi',
        price: 95000,
        duration: '60 mnt',
        description: 'Pembersihan injektor ultrasonic, scan diagnosa ECU, dan reset sensor TPS.',
      },
      {
        id: 'srv-5',
        name: 'Servis Rem & Kaki-Kaki',
        category: 'Kaki-Kaki',
        price: 60000,
        duration: '40 mnt',
        description: 'Pembersihan kaliper cakram, bleeding minyak rem, cek komstir & shockbreaker.',
      },
      {
        id: 'srv-6',
        name: 'Servis Besar / Overhaul Ringan',
        category: 'Sport & Bebek',
        price: 250000,
        duration: '3 jam',
        description: 'Skir klep, pembersihan kerak piston & ruang bakar, ganti paking top set.',
      },
      {
        id: 'srv-7',
        name: 'BUAT MESIN: RX King Spek Blayer',
        category: 'Mesin & Road Race',
        price: 13000000,
        duration: '5-7 hari',
        description: 'Paket full mesin RX King spek blayer (porting, pengapian, karbu & setting blayer).',
      },
      {
        id: 'srv-8',
        name: 'BUAT MESIN: Mio 58 Bebas',
        category: 'Mesin & Road Race',
        price: 6000000,
        duration: '3-4 hari',
        description: 'Paket bikin mesin Mio spek 58 bebas lengkap + racikan CVT.',
      },
      {
        id: 'srv-9',
        name: 'BUAT MESIN: Vario / Beat All Spek 53–60',
        category: 'Mesin & Road Race',
        price: 10000000,
        duration: '4-6 hari',
        description: 'Paket bikin mesin Vario atau Beat all spek 53–60 lengkap + setting ECU/CVT.',
      },
      {
        id: 'srv-10',
        name: 'Road Race: Jasa + Bikin Mesin Kompetisi',
        category: 'Mesin & Road Race',
        price: 11000000,
        duration: '7-10 hari',
        description: 'Jasa mekanik balap + bikin mesin spek Road Race (Yamaha, Honda, Suzuki, Kawasaki).',
      },
    ],
    mechanics: [
      { id: 'mek-1', name: 'Andi Pratama', specialty: 'Spesialis Matic & CVT', status: 'Aktif' },
      { id: 'mek-2', name: 'Budi Santoso', specialty: 'Spesialis Injeksi & Kelistrikan', status: 'Aktif' },
      { id: 'mek-3', name: 'Dedi Kurniawan', specialty: 'Spesialis Mesin & Sport', status: 'Aktif' },
      { id: 'mek-4', name: 'Riko Saputra', specialty: 'Spesialis Rem & Kaki-Kaki', status: 'Cuti' },
      { id: 'mek-5', name: 'Feri Gunawan', specialty: 'Servis Ringan & Tune Up', status: 'Izin' },
    ],
    parts: [
      {
        id: 'prt-1',
        name: 'Oli MPX2 0.8L (Matic)',
        category: 'Oli & Cairan',
        sku: 'OLI-MPX2',
        stock: 24,
        minStock: 6,
        buyPrice: 42000,
        sellPrice: 58000,
      },
      {
        id: 'prt-2',
        name: 'Oli Yamalube Sport 1L',
        category: 'Oli & Cairan',
        sku: 'OLI-YML1',
        stock: 16,
        minStock: 5,
        buyPrice: 48000,
        sellPrice: 65000,
      },
      {
        id: 'prt-10',
        name: 'Oli Gardan Matic 120ml',
        category: 'Oli & Cairan',
        sku: 'OLI-GRD',
        stock: 20,
        minStock: 6,
        buyPrice: 12000,
        sellPrice: 20000,
      },
      {
        id: 'prt-11',
        name: 'Minyak Rem DOT 4 (300ml)',
        category: 'Oli & Cairan',
        sku: 'CLN-DOT4',
        stock: 8,
        minStock: 3,
        buyPrice: 24000,
        sellPrice: 38000,
      },
      {
        id: 'prt-9',
        name: 'Cairan Pembersih Rantai & Lube',
        category: 'Oli & Cairan',
        sku: 'CLN-RNT',
        stock: 11,
        minStock: 4,
        buyPrice: 28000,
        sellPrice: 45000,
      },
      {
        id: 'prt-3',
        name: 'Kampas Rem Depan Ori',
        category: 'Sparepart',
        sku: 'KMP-DPN',
        stock: 14,
        minStock: 5,
        buyPrice: 38000,
        sellPrice: 55000,
      },
      {
        id: 'prt-12',
        name: 'Kampas Rem Belakang Tromol',
        category: 'Sparepart',
        sku: 'KMP-BLK',
        stock: 10,
        minStock: 4,
        buyPrice: 32000,
        sellPrice: 48000,
      },
      {
        id: 'prt-4',
        name: 'V-Belt + Roller Set Matic',
        category: 'Sparepart',
        sku: 'CVT-SET',
        stock: 4,
        minStock: 5,
        buyPrice: 125000,
        sellPrice: 165000,
      },
      {
        id: 'prt-5',
        name: 'Busi NGK Iridium',
        category: 'Kelistrikan',
        sku: 'BSI-IRD',
        stock: 9,
        minStock: 4,
        buyPrice: 75000,
        sellPrice: 98000,
      },
      {
        id: 'prt-6',
        name: 'Filter Udara Injeksi',
        category: 'Sparepart',
        sku: 'FLT-UDR',
        stock: 0,
        minStock: 5,
        buyPrice: 35000,
        sellPrice: 52000,
      },
      {
        id: 'prt-13',
        name: 'Rantai & Gir Set SSS 428',
        category: 'Sparepart',
        sku: 'RNT-SSS',
        stock: 5,
        minStock: 3,
        buyPrice: 185000,
        sellPrice: 245000,
      },
      {
        id: 'prt-14',
        name: 'Aki Kering GS Astra GTZ5S 12V',
        category: 'Kelistrikan',
        sku: 'AKI-GTZ5',
        stock: 6,
        minStock: 3,
        buyPrice: 190000,
        sellPrice: 255000,
      },
      {
        id: 'prt-15',
        name: 'Bohlam Lampu Depan LED H6/H4',
        category: 'Kelistrikan',
        sku: 'LMP-LED',
        stock: 12,
        minStock: 4,
        buyPrice: 45000,
        sellPrice: 72000,
      },
      {
        id: 'prt-16',
        name: 'Ban Tubeless 90/90-14 Belakang',
        category: 'Ban & Kaki-Kaki',
        sku: 'BAN-9014',
        stock: 4,
        minStock: 2,
        buyPrice: 210000,
        sellPrice: 275000,
      },
      {
        id: 'prt-17',
        name: 'Cairan Anti Bocor Ban Tubeless',
        category: 'Ban & Kaki-Kaki',
        sku: 'CLN-TBSS',
        stock: 15,
        minStock: 5,
        buyPrice: 22000,
        sellPrice: 38000,
      },
      {
        id: 'prt-7',
        name: 'Kunci Busi & Sok T Set 8-14mm',
        category: 'Alat Bengkel',
        sku: 'ALT-SOKT',
        stock: 7,
        minStock: 3,
        buyPrice: 68000,
        sellPrice: 95000,
      },
      {
        id: 'prt-8',
        name: 'Pompa Ban Portable Mini',
        category: 'Alat Bengkel',
        sku: 'ALT-PMP',
        stock: 0,
        minStock: 3,
        buyPrice: 85000,
        sellPrice: 120000,
      },
      {
        id: 'prt-18',
        name: 'Kunci L Set Tekiro 9 Pcs',
        category: 'Alat Bengkel',
        sku: 'ALT-KL9',
        stock: 5,
        minStock: 2,
        buyPrice: 95000,
        sellPrice: 135000,
      },
      {
        id: 'prt-19',
        name: 'Spion Motor Universal CNC',
        category: 'Aksesoris',
        sku: 'AKS-SPN',
        stock: 6,
        minStock: 2,
        buyPrice: 55000,
        sellPrice: 85000,
      },
    ],
    orders: [
      {
        id: 'ord-1',
        code: 'SRV-2601',
        customerName: 'Rizky Ramadhan',
        phone: '081290001122',
        motorModel: 'Honda Vario 160',
        plateNumber: 'D 4821 KLM',
        serviceId: 'srv-3',
        serviceName: 'Servis CVT Matic Lengkap',
        servicePrice: 75000,
        date: todayISO(0),
        timeSlot: '09:00',
        notes: 'Tarikan awal agak gredek saat macet',
        status: 'Dikerjakan',
        mechanicId: 'mek-1',
        mechanicName: 'Andi Pratama',
        partsUsed: [
          { partId: 'prt-4', name: 'V-Belt + Roller Set Matic', qty: 1, sellPrice: 165000, buyPrice: 125000 },
        ],
        paymentStatus: 'Belum Lunas',
        source: 'Online',
        handledBy: 'Admin Bengkel',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'ord-2',
        code: 'SRV-2602',
        customerName: 'Siti Nurhaliza',
        phone: '085711223344',
        motorModel: 'Yamaha NMAX 155',
        plateNumber: 'D 6190 VXZ',
        serviceId: 'srv-4',
        serviceName: 'Servis Injeksi & Reset ECU',
        servicePrice: 95000,
        date: todayISO(0),
        timeSlot: '10:30',
        notes: 'Lampu indikator check engine sempat menyala',
        status: 'Menunggu',
        mechanicId: '',
        mechanicName: '',
        partsUsed: [],
        paymentStatus: 'Belum Lunas',
        source: 'Online',
        handledBy: 'Admin Bengkel',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'ord-3',
        code: 'SRV-2603',
        customerName: 'Bagas Saputra',
        phone: '081345678910',
        motorModel: 'Honda Beat FI',
        plateNumber: 'D 3312 ABC',
        serviceId: 'srv-1',
        serviceName: 'Servis Ringan / Tune Up',
        servicePrice: 65000,
        date: todayISO(0),
        timeSlot: '08:30',
        notes: 'Sekalian ganti oli dan cek rem depan',
        status: 'Selesai',
        mechanicId: 'mek-2',
        mechanicName: 'Budi Santoso',
        partsUsed: [
          { partId: 'prt-1', name: 'Oli MPX2 0.8L (Matic)', qty: 1, sellPrice: 58000, buyPrice: 42000 },
          { partId: 'prt-3', name: 'Kampas Rem Depan Ori', qty: 1, sellPrice: 55000, buyPrice: 38000 },
        ],
        paymentStatus: 'Lunas',
        source: 'Walk-in',
        handledBy: 'Admin Bengkel',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'ord-4',
        code: 'SRV-2598',
        customerName: 'Fajar Nugroho',
        phone: '082198765432',
        motorModel: 'Yamaha R15 V3',
        plateNumber: 'D 5509 RFT',
        serviceId: 'srv-6',
        serviceName: 'Servis Besar / Overhaul Ringan',
        servicePrice: 250000,
        date: todayISO(-1),
        timeSlot: '13:00',
        notes: 'Performa mesin turun di RPM tinggi',
        status: 'Diambil',
        mechanicId: 'mek-3',
        mechanicName: 'Dedi Kurniawan',
        partsUsed: [
          { partId: 'prt-2', name: 'Oli Yamalube Sport 1L', qty: 1, sellPrice: 65000, buyPrice: 48000 },
          { partId: 'prt-5', name: 'Busi NGK Iridium', qty: 1, sellPrice: 98000, buyPrice: 75000 },
        ],
        paymentStatus: 'Lunas',
        source: 'Online',
        handledBy: 'Admin Bengkel',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'ord-5',
        code: 'SRV-2594',
        customerName: 'Dewi Anggraini',
        phone: '087812349876',
        motorModel: 'Honda Scoopy',
        plateNumber: 'D 2188 HJK',
        serviceId: 'srv-5',
        serviceName: 'Servis Rem & Kaki-Kaki',
        servicePrice: 60000,
        date: todayISO(-2),
        timeSlot: '15:00',
        notes: 'Rem depan bunyi berdecit',
        status: 'Diambil',
        mechanicId: 'mek-1',
        mechanicName: 'Andi Pratama',
        partsUsed: [
          { partId: 'prt-3', name: 'Kampas Rem Depan Ori', qty: 1, sellPrice: 55000, buyPrice: 38000 },
        ],
        paymentStatus: 'Lunas',
        source: 'Walk-in',
        handledBy: 'Admin Bengkel',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
      },
    ],
    partSales: [
      {
        id: 'sale-1',
        code: 'JUAL-401',
        customerName: 'Hendra Wijaya',
        date: todayISO(0),
        paymentMethod: 'QRIS',
        notes: 'Beli perkakas & cairan rantai untuk di rumah',
        handledBy: 'Admin Bengkel',
        items: [
          { partId: 'prt-7', name: 'Kunci Busi & Sok T Set 8-14mm', qty: 1, sellPrice: 95000, buyPrice: 68000 },
          { partId: 'prt-9', name: 'Cairan Pembersih Rantai & Lube', qty: 1, sellPrice: 45000, buyPrice: 28000 },
        ],
        totalAmount: 140000,
        totalCost: 96000,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'sale-2',
        code: 'JUAL-399',
        customerName: 'Pelanggan Umum',
        date: todayISO(-1),
        paymentMethod: 'Tunai',
        notes: 'Pembelian oli matic bawa pulang',
        handledBy: 'Admin Bengkel',
        items: [
          { partId: 'prt-1', name: 'Oli MPX2 0.8L (Matic)', qty: 2, sellPrice: 58000, buyPrice: 42000 },
        ],
        totalAmount: 116000,
        totalCost: 84000,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        title: 'Listrik, Air & Kompresor Bengkel',
        category: 'Operasional',
        amount: 320000,
        date: todayISO(-2),
        notes: 'Tagihan utilitas bulanan',
        handledBy: 'Admin Bengkel',
      },
      {
        id: 'exp-2',
        title: 'Belanja Cairan Pembersih & Majun',
        category: 'Perlengkapan',
        amount: 145000,
        date: todayISO(-1),
        notes: 'Carbu cleaner 6 kaleng & kain majun',
        handledBy: 'Admin Bengkel',
      },
    ],
  }
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialData()
    const parsed = JSON.parse(raw)
    const base = createInitialData()
    const parts = Array.isArray(parsed.parts)
      ? parsed.parts.map((p) => ({ category: 'Sparepart', ...p }))
      : base.parts
    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.map((o) => ({ handledBy: 'Admin Bengkel', ...o }))
      : base.orders
    return {
      workshopInfo: { ...base.workshopInfo, ...(parsed.workshopInfo || {}) },
      services: Array.isArray(parsed.services) ? parsed.services : base.services,
      mechanics: Array.isArray(parsed.mechanics) ? parsed.mechanics : base.mechanics,
      parts,
      orders,
      partSales: Array.isArray(parsed.partSales) ? parsed.partSales : base.partSales,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : base.expenses,
    }
  } catch {
    return createInitialData()
  }
}

const store = reactive(loadStore())

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

export function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(num || 0))
}

export function getOrderPartsTotal(order) {
  return (order.partsUsed || []).reduce((sum, p) => sum + p.sellPrice * p.qty, 0)
}

export function getOrderPartsCost(order) {
  return (order.partsUsed || []).reduce((sum, p) => sum + (p.buyPrice || 0) * p.qty, 0)
}

export function getOrderTotal(order) {
  return Number(order.servicePrice || 0) + getOrderPartsTotal(order)
}

export function useBengkel() {
  const outOfStockParts = computed(() => store.parts.filter((p) => Number(p.stock) <= 0))
  const lowStockParts = computed(() => store.parts.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= Number(p.minStock)))
  const activeQueueCount = computed(
    () => store.orders.filter((o) => o.status === 'Menunggu' || o.status === 'Dikerjakan').length
  )

  const mechanicAvailability = computed(() =>
    store.mechanics.map((m) => {
      const assigned = store.orders.filter(
        (o) => o.mechanicId === m.id && (o.status === 'Menunggu' || o.status === 'Dikerjakan')
      )
      const inProgressCount = assigned.filter((o) => o.status === 'Dikerjakan').length
      const waitingCount = assigned.filter((o) => o.status === 'Menunggu').length
      const queueCount = assigned.length
      const isAvailable = m.status === 'Aktif'
      let availabilityLabel = `Tidak Tersedia (${m.status})`
      if (isAvailable) {
        if (inProgressCount > 0) availabilityLabel = `Sibuk (${queueCount} antrean)`
        else if (waitingCount > 0) availabilityLabel = `Siap (${waitingCount} menunggu)`
        else availabilityLabel = 'Tersedia (Kosong)'
      }
      return {
        ...m,
        queueCount,
        inProgressCount,
        waitingCount,
        isAvailable,
        availabilityLabel,
      }
    })
  )

  function getBestAvailableMechanic() {
    const activeList = mechanicAvailability.value.filter((m) => m.isAvailable)
    if (activeList.length === 0) return null
    return [...activeList].sort((a, b) => a.queueCount - b.queueCount)[0]
  }

  function generateOrderCode() {
    const num = Math.floor(1000 + Math.random() * 9000)
    return `SRV-${num}`
  }

  function createOrder(payload) {
    const service = store.services.find((s) => s.id === payload.serviceId)
    let mechanic = store.mechanics.find((m) => m.id === payload.mechanicId && m.status === 'Aktif')
    if (!mechanic && payload.autoAssignMechanic) {
      mechanic = getBestAvailableMechanic()
    }
    const newOrder = {
      id: `ord-${Date.now()}`,
      code: generateOrderCode(),
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      motorModel: payload.motorModel.trim(),
      plateNumber: payload.plateNumber.trim().toUpperCase(),
      serviceId: service ? service.id : '',
      serviceName: service ? service.name : payload.customServiceName || 'Servis Umum',
      servicePrice: service ? service.price : Number(payload.customPrice || 0),
      date: payload.date || todayISO(0),
      timeSlot: payload.timeSlot || '09:00',
      notes: (payload.notes || '').trim(),
      status: 'Menunggu',
      mechanicId: mechanic ? mechanic.id : '',
      mechanicName: mechanic ? mechanic.name : '',
      partsUsed: [],
      paymentStatus: 'Belum Lunas',
      source: payload.source || 'Booking Admin',
      handledBy: payload.handledBy || 'Admin Bengkel',
      createdAt: new Date().toISOString(),
    }
    store.orders.unshift(newOrder)
    persist()
    return newOrder
  }

  function updateOrderStatus(orderId, status) {
    const order = store.orders.find((o) => o.id === orderId)
    if (!order) return
    order.status = status
    persist()
  }

  function assignMechanic(orderId, mechanicId) {
    const order = store.orders.find((o) => o.id === orderId)
    if (!order) return { ok: false, message: 'Order tidak ditemukan.' }
    if (!mechanicId) {
      order.mechanicId = ''
      order.mechanicName = ''
      persist()
      return { ok: true }
    }
    const mech = store.mechanics.find((m) => m.id === mechanicId)
    if (!mech) return { ok: false, message: 'Mekanik tidak ditemukan.' }
    if (mech.status !== 'Aktif') {
      return {
        ok: false,
        message: `${mech.name} tidak tersedia karena berstatus ${mech.status}.`,
      }
    }
    order.mechanicId = mech.id
    order.mechanicName = mech.name
    persist()
    return { ok: true }
  }

  function togglePaymentStatus(orderId) {
    const order = store.orders.find((o) => o.id === orderId)
    if (!order) return
    order.paymentStatus = order.paymentStatus === 'Lunas' ? 'Belum Lunas' : 'Lunas'
    order.handledBy = 'Admin Bengkel'
    persist()
  }

  function addPartToOrder(orderId, partId, qty = 1) {
    const order = store.orders.find((o) => o.id === orderId)
    const part = store.parts.find((p) => p.id === partId)
    if (!order || !part) return { ok: false, message: 'Data tidak ditemukan.' }
    if (part.stock < qty) return { ok: false, message: `Stok ${part.name} tersisa ${part.stock}.` }

    part.stock -= qty
    const existing = order.partsUsed.find((p) => p.partId === partId)
    if (existing) {
      existing.qty += qty
    } else {
      order.partsUsed.push({
        partId: part.id,
        name: part.name,
        qty,
        sellPrice: part.sellPrice,
        buyPrice: part.buyPrice,
      })
    }
    persist()
    return { ok: true }
  }

  function removePartFromOrder(orderId, partId) {
    const order = store.orders.find((o) => o.id === orderId)
    if (!order) return
    const idx = order.partsUsed.findIndex((p) => p.partId === partId)
    if (idx === -1) return
    const removed = order.partsUsed[idx]
    const part = store.parts.find((p) => p.id === partId)
    if (part) {
      part.stock += removed.qty
    }
    order.partsUsed.splice(idx, 1)
    persist()
  }

  function deleteOrder(orderId) {
    const idx = store.orders.findIndex((o) => o.id === orderId)
    if (idx === -1) return
    store.orders.splice(idx, 1)
    persist()
  }

  function findOrdersByQuery(query) {
    const clean = (query || '').trim().toUpperCase()
    if (!clean) return []
    return store.orders.filter(
      (o) => o.code.toUpperCase() === clean || o.plateNumber.toUpperCase().replace(/\s+/g, '') === clean.replace(/\s+/g, '')
    )
  }

  // Services CRUD
  function saveService(serviceData) {
    if (serviceData.id) {
      const idx = store.services.findIndex((s) => s.id === serviceData.id)
      if (idx !== -1) {
        store.services[idx] = { ...store.services[idx], ...serviceData, price: Number(serviceData.price) }
      }
    } else {
      store.services.push({
        ...serviceData,
        id: `srv-${Date.now()}`,
        price: Number(serviceData.price),
      })
    }
    persist()
  }

  function deleteService(serviceId) {
    const idx = store.services.findIndex((s) => s.id === serviceId)
    if (idx !== -1) {
      store.services.splice(idx, 1)
      persist()
    }
  }

  // Parts & Tools CRUD
  function addPart(partData) {
    store.parts.unshift({
      id: `prt-${Date.now()}`,
      name: partData.name.trim(),
      category: partData.category || 'Alat Bengkel',
      sku: (partData.sku || `ALT-${Date.now().toString().slice(-4)}`).toUpperCase(),
      stock: Math.max(0, Number(partData.stock || 0)),
      minStock: Math.max(1, Number(partData.minStock || 3)),
      buyPrice: Math.max(0, Number(partData.buyPrice || 0)),
      sellPrice: Math.max(0, Number(partData.sellPrice || 0)),
    })
    persist()
  }

  function updatePart(partId, updates) {
    const part = store.parts.find((p) => p.id === partId)
    if (!part) return
    part.name = (updates.name ?? part.name).trim()
    part.category = updates.category ?? part.category
    part.sku = (updates.sku ?? part.sku).trim().toUpperCase()
    part.stock = Math.max(0, Number(updates.stock ?? part.stock))
    part.minStock = Math.max(1, Number(updates.minStock ?? part.minStock))
    part.buyPrice = Math.max(0, Number(updates.buyPrice ?? part.buyPrice))
    part.sellPrice = Math.max(0, Number(updates.sellPrice ?? part.sellPrice))
    persist()
  }

  function setPartOutOfStock(partId) {
    const part = store.parts.find((p) => p.id === partId)
    if (!part) return
    part.stock = 0
    persist()
  }

  function deletePart(partId) {
    const idx = store.parts.findIndex((p) => p.id === partId)
    if (idx === -1) return
    store.parts.splice(idx, 1)
    persist()
  }

  function restockPart(partId, addQty) {
    const part = store.parts.find((p) => p.id === partId)
    if (!part || addQty <= 0) return
    part.stock += Number(addQty)
    persist()
  }

  function updatePartPrices(partId, buyPrice, sellPrice) {
    const part = store.parts.find((p) => p.id === partId)
    if (!part) return
    part.buyPrice = Number(buyPrice)
    part.sellPrice = Number(sellPrice)
    persist()
  }

  // Direct Tool/Part Sales (managed by Admin)
  function createPartSale({ customerName, paymentMethod, items, notes, handledBy }) {
    if (!items || items.length === 0) {
      return { ok: false, message: 'Pilih minimal 1 alat atau barang untuk dijual.' }
    }

    for (const item of items) {
      const part = store.parts.find((p) => p.id === item.partId)
      if (!part) return { ok: false, message: 'Barang tidak ditemukan.' }
      if (item.qty <= 0) return { ok: false, message: `Jumlah ${part.name} tidak valid.` }
      if (part.stock < item.qty) {
        return { ok: false, message: `Stok ${part.name} tidak cukup (tersisa ${part.stock} pcs).` }
      }
    }

    let totalAmount = 0
    let totalCost = 0
    const saleItems = items.map((item) => {
      const part = store.parts.find((p) => p.id === item.partId)
      part.stock -= item.qty
      totalAmount += part.sellPrice * item.qty
      totalCost += part.buyPrice * item.qty
      return {
        partId: part.id,
        name: part.name,
        qty: item.qty,
        sellPrice: part.sellPrice,
        buyPrice: part.buyPrice,
      }
    })

    const saleRecord = {
      id: `sale-${Date.now()}`,
      code: `JUAL-${Math.floor(100 + Math.random() * 900)}`,
      customerName: (customerName || 'Pelanggan Umum').trim() || 'Pelanggan Umum',
      date: todayISO(0),
      paymentMethod: paymentMethod || 'Tunai',
      notes: (notes || '').trim(),
      handledBy: handledBy || 'Admin Bengkel',
      items: saleItems,
      totalAmount,
      totalCost,
      createdAt: new Date().toISOString(),
    }

    store.partSales.unshift(saleRecord)
    persist()
    return { ok: true, sale: saleRecord }
  }

  function deletePartSale(saleId) {
    const idx = store.partSales.findIndex((s) => s.id === saleId)
    if (idx === -1) return
    const removed = store.partSales[idx]
    for (const item of removed.items || []) {
      const part = store.parts.find((p) => p.id === item.partId)
      if (part) part.stock += item.qty
    }
    store.partSales.splice(idx, 1)
    persist()
  }

  // Mechanics
  function addMechanic(name, specialty, status = 'Aktif') {
    const validStatus = MECHANIC_STATUSES.includes(status) ? status : 'Aktif'
    store.mechanics.push({
      id: `mek-${Date.now()}`,
      name: name.trim(),
      specialty: specialty.trim() || 'Mekanik Umum',
      status: validStatus,
    })
    persist()
  }

  function setMechanicStatus(mechId, status) {
    if (!MECHANIC_STATUSES.includes(status)) return
    const mech = store.mechanics.find((m) => m.id === mechId)
    if (!mech) return
    mech.status = status
    persist()
  }

  function toggleMechanicStatus(mechId) {
    const mech = store.mechanics.find((m) => m.id === mechId)
    if (!mech) return
    const idx = MECHANIC_STATUSES.indexOf(mech.status)
    mech.status = MECHANIC_STATUSES[(idx + 1) % MECHANIC_STATUSES.length]
    persist()
  }

  // Expenses (input by Admin, monitored by Owner)
  function addExpense(expenseData) {
    store.expenses.unshift({
      id: `exp-${Date.now()}`,
      title: expenseData.title.trim(),
      category: expenseData.category || 'Operasional',
      amount: Number(expenseData.amount || 0),
      date: expenseData.date || todayISO(0),
      notes: (expenseData.notes || '').trim(),
      handledBy: expenseData.handledBy || 'Admin Bengkel',
    })
    persist()
  }

  function deleteExpense(expenseId) {
    const idx = store.expenses.findIndex((e) => e.id === expenseId)
    if (idx !== -1) {
      store.expenses.splice(idx, 1)
      persist()
    }
  }

  function updateWorkshopInfo(info) {
    store.workshopInfo = { ...store.workshopInfo, ...info }
    persist()
  }

  function resetDemoData() {
    const fresh = createInitialData()
    store.workshopInfo = fresh.workshopInfo
    store.services = fresh.services
    store.mechanics = fresh.mechanics
    store.parts = fresh.parts
    store.orders = fresh.orders
    store.partSales = fresh.partSales
    store.expenses = fresh.expenses
    persist()
  }

  return {
    store,
    outOfStockParts,
    lowStockParts,
    activeQueueCount,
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
    findOrdersByQuery,
    saveService,
    deleteService,
    addPart,
    updatePart,
    setPartOutOfStock,
    deletePart,
    restockPart,
    updatePartPrices,
    createPartSale,
    deletePartSale,
    addMechanic,
    setMechanicStatus,
    toggleMechanicStatus,
    addExpense,
    deleteExpense,
    updateWorkshopInfo,
    resetDemoData,
  }
}
