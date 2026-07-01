'use client'

import React from 'react'

type StartJourneyGuideModalProps = {
  isOpen: boolean
  onClose: () => void
}

const StartJourneyGuideModal: React.FC<StartJourneyGuideModalProps> = ({ isOpen, onClose }) => {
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
              Start Journey Guide
            </h3>
            <p className="text-white text-xs sm:text-sm mt-1">
              Panduan singkat menggunakan halaman Start Journey.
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
            <div className="font-semibold text-white mb-2">Tujuan halaman ini:</div>
            <div className="space-y-2 text-white">
              <div>1. Mengingatkan tujuan utama kamu belajar bahasa Inggris</div>
              <div>2. Memastikan kamu siap melakukan komitmen belajar</div>
              <div>3. Membuka akses materi setelah checklist terpenuhi</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Langkah cepat:</div>
            <div className="space-y-2 text-white">
              <div>1. Tulis tujuan kamu belajar bahasa Inggris</div>
              <div>2. Ceklis hal-hal yang siap kamu lakukan</div>
              <div>3. Setelah checklist lengkap, materi akan terbuka</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Catatan:</div>
            <div className="space-y-2 text-white">
              <div>• Tujuan harus jelas agar progres bisa terarah</div>
              <div>• Checklist membantu menjaga konsistensi belajar</div>
            </div>
          </div>
        </div>

        <div className="mt-5 sm:mt-6 flex justify-end">
          <button
            className="px-3 sm:px-4 py-2 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-200 hover:bg-purple-500/30 transition-colors text-xs sm:text-sm"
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

export default StartJourneyGuideModal
