'use client'

import React from 'react'

type ViewProgressGuideModalProps = {
  isOpen: boolean
  onClose: () => void
}

const ViewProgressGuideModal: React.FC<ViewProgressGuideModalProps> = ({ isOpen, onClose }) => {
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
              View Progress Overview
            </h3>
            <p className="text-white text-xs sm:text-sm mt-1">
              Panduan singkat membaca halaman View Progress.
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
            <div className="font-semibold text-white mb-2">Bagian utama:</div>
            <div className="space-y-2 text-white">
              <div>1. Average Score: rata-rata progress dari skill yang terbuka</div>
              <div>2. Skills Overview: daftar skill dan progress bar</div>
              <div>3. Topic Progress: detail per topik saat skill dipilih</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Cara pakai:</div>
            <div className="space-y-2 text-white">
              <div>1. Klik skill yang tidak terkunci untuk melihat detail</div>
              <div>2. Klik topik untuk menampilkan progress bar</div>
              <div>3. Gunakan informasi ini untuk menentukan fokus belajar</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Catatan:</div>
            <div className="space-y-2 text-white">
              <div>• Skill yang terkunci akan tampil tanpa persentase</div>
              <div>• Progress dihitung dari data latihan yang sudah disimpan</div>
              <div>• Data progress disimpan di LocalStorage pada perangkat ini</div>
              <div>• Risiko: data bisa hilang jika cache dibersihkan atau ganti perangkat/browser</div>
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

export default ViewProgressGuideModal
