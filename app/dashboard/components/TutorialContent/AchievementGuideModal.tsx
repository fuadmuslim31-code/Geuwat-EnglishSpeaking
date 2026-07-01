'use client'

import React from 'react'

type AchievementGuideModalProps = {
  isOpen: boolean
  onClose: () => void
}

const AchievementGuideModal: React.FC<AchievementGuideModalProps> = ({ isOpen, onClose }) => {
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
              Achievement Content Overview
            </h3>
            <p className="text-white text-xs sm:text-sm mt-1">
              Panduan singkat memahami halaman Achievements.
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
            <div className="font-semibold text-white mb-2">Apa yang akan kamu pelajari:</div>
            <div className="space-y-2 text-white">
              <div>1. Memahami struktur Achievement CPU Pronunciation dan apa arti setiap kategori.</div>
              <div>2. Mengetahui area latihan mana yang perlu ditingkatkan untuk membuka setiap badge.</div>
              <div>3. Menetapkan target: setiap kategori butuh minimal 80% untuk unlock.</div>
              <div>4. Menggunakan fitur halaman untuk melacak progress dan membuat rencana belajar lebih efektif.</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Strategi belajar cepat:</div>
            <div className="space-y-2 text-white">
              <div>1. Fokus dulu pada satu kategori yang paling rendah progresnya, lalu kembangkan secara bertahap.</div>
              <div>2. Gunakan roadmap latihan sebagai panduan harian agar tiap sesi lebih terarah.</div>
              <div>3. Evaluasi kembali progress dan sesuaikan target mingguan untuk hasil lebih stabil.</div>
            </div>
          </div>

          <div className="bg-white/60 border border-white/50 rounded-xl p-3 sm:p-4">
            <div className="font-semibold text-white mb-2">Langkah praktis:</div>
            <div className="space-y-2 text-white">
              <div>1. Klik CPU chip untuk langsung menuju View Progress dan lihat detail tugas.</div>
              <div>2. Jika chip belum unlock, gunakan itu sebagai sinyal untuk memperkuat topik terkait.</div>
              <div>3. Kerjakan latihan pengucapan dan roadmap secara konsisten setiap hari.</div>
              <div>4. Review kembali hasil latihan dan terus tingkatkan sampai badge terbuka.</div>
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

export default AchievementGuideModal
