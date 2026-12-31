<script setup>
import { formatRupiah, getOrderPartsTotal, getOrderTotal, useBengkel } from '../stores/bengkelStore'

defineProps({
  order: { type: Object, default: null },
})

const emit = defineEmits(['close'])
const { store } = useBengkel()

function printReceipt() {
  window.print()
}
</script>

<template>
  <div v-if="order" class="modal-backdrop" @click.self="emit('close')">
    <div class="modal-box printable-receipt">
      <div class="modal-head no-print">
        <h3>Nota Servis Motor</h3>
        <button class="btn btn-ghost btn-sm" @click="emit('close')">Tutup</button>
      </div>

      <div style="border: 1px dashed var(--border); border-radius: 12px; padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: start; gap: 12px; margin-bottom: 16px;">
          <div>
            <h2 style="font-size: 1.25rem; font-weight: 800;">{{ store.workshopInfo.name }}</h2>
            <p style="font-size: 0.82rem; color: var(--text-muted);">{{ store.workshopInfo.address }}</p>
            <p style="font-size: 0.82rem; color: var(--text-muted);">Telp: {{ store.workshopInfo.phone }}</p>
          </div>
          <div style="text-align: right;">
            <span class="badge badge-neutral" style="font-family: monospace; font-size: 0.85rem;">{{ order.code }}</span>
            <p style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">{{ order.date }} • {{ order.timeSlot }}</p>
          </div>
        </div>

        <hr style="border: 0; border-top: 1px solid var(--border); margin: 12px 0;" />

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.86rem; margin-bottom: 14px;">
          <div>
            <div style="color: var(--text-muted); font-size: 0.76rem;">Pelanggan</div>
            <strong>{{ order.customerName }}</strong> ({{ order.phone }})
          </div>
          <div>
            <div style="color: var(--text-muted); font-size: 0.76rem;">Kendaraan</div>
            <strong>{{ order.motorModel }}</strong> • {{ order.plateNumber }}
          </div>
          <div>
            <div style="color: var(--text-muted); font-size: 0.76rem;">Mekanik</div>
            <strong>{{ order.mechanicName || 'Belum ditentukan' }}</strong>
          </div>
          <div>
            <div style="color: var(--text-muted); font-size: 0.76rem;">Status Pembayaran</div>
            <span class="badge" :class="order.paymentStatus === 'Lunas' ? 'badge-lunas' : 'badge-belum'">
              {{ order.paymentStatus }}
            </span>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item Pekerjaan / Sparepart</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>{{ order.serviceName }}</strong>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">Jasa Servis</div>
                </td>
                <td style="text-align: center;">1</td>
                <td style="text-align: right;">{{ formatRupiah(order.servicePrice) }}</td>
              </tr>
              <tr v-for="part in order.partsUsed" :key="part.partId">
                <td>
                  {{ part.name }}
                  <div style="font-size: 0.78rem; color: var(--text-muted);">Sparepart</div>
                </td>
                <td style="text-align: center;">{{ part.qty }}</td>
                <td style="text-align: right;">{{ formatRupiah(part.sellPrice * part.qty) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="margin-top: 14px; display: flex; flex-direction: column; gap: 4px; align-items: flex-end; font-size: 0.9rem;">
          <div>Jasa Servis: <strong>{{ formatRupiah(order.servicePrice) }}</strong></div>
          <div>Total Sparepart: <strong>{{ formatRupiah(getOrderPartsTotal(order)) }}</strong></div>
          <div style="font-size: 1.15rem; color: var(--dark); margin-top: 4px;">
            Total Tagihan: <strong>{{ formatRupiah(getOrderTotal(order)) }}</strong>
          </div>
        </div>

        <p style="margin-top: 16px; font-size: 0.78rem; color: var(--text-muted); text-align: center;">
          Terima kasih telah mempercayakan perawatan motor Anda kepada {{ store.workshopInfo.name }}. Garansi servis berlaku 14 hari.
        </p>
      </div>

      <div class="no-print" style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px;">
        <button class="btn btn-outline" @click="emit('close')">Tutup</button>
        <button class="btn btn-primary" @click="printReceipt">Cetak Nota</button>
      </div>
    </div>
  </div>
</template>
