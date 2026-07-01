'use client'

import React from 'react'

type SettingsGuideModalProps = {
  isOpen: boolean
  onClose: () => void
}

const SettingsGuideModal: React.FC<SettingsGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[200] bg-white/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[90vw] sm:max-w-2xl bg-white border border-purple-500/30 rounded-2xl p-4 sm:p-6 md:p-8 shadow-[0_0_30px_rgba(168,85,247,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-display font-bold text-white">
              Using Dashboard Settings
            </h3>
            <p className="text-white text-xs sm:text-sm mt-1">
              Panduan cepat untuk mengelola akun di halaman Settings.
            </p>
          </div>
          <button
            className="text-white hover:text-white transition-colors text-sm"
            onClick={onClose}
            type="button"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 sm:space-y-4 text-white text-xs sm:text-sm">
          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Yang bisa kamu atur:</div>
            <div className="space-y-2 text-white">
              <div>1. Lihat informasi member (read-only)</div>
              <div>2. Ajukan perpanjangan langganan</div>
              <div>3. Ganti password akun</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Langkah cepat:</div>
            <div className="space-y-2 text-white">
              <div>1. Buka menu Sidebar → Settings</div>
              <div>2. Untuk ganti password, isi Current/New/Confirm</div>
              <div>3. Klik “Change Password” untuk menyimpan</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Pengajuan perpanjangan:</div>
            <div className="space-y-2 text-white">
              <div>1. Klik tombol “Request Extension”</div>
              <div>2. Ikuti instruksi pembayaran di modal</div>
              <div>3. Klik “Submit Request” untuk kirim</div>
              <div>4. Kamu akan diarahkan ke WhatsApp admin</div>
            </div>
          </div>
        </div>

        <div className="mt-5 sm:mt-6 flex justify-end">
          <button
            className="px-3 sm:px-4 py-2 rounded-lg bg-white border border-cyan-500/20 text-cyan-600 hover:bg-cyan-50 transition-colors text-xs sm:text-sm"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default SettingsGuideModal
