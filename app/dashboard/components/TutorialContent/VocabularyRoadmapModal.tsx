'use client'

import React from 'react'

type VocabularyRoadmapModalProps = {
  isOpen: boolean
  onClose: () => void
  zIndex?: number
}

// Vocabulary feature removed - showing placeholder modal
const VocabularyRoadmapModal: React.FC<VocabularyRoadmapModalProps> = ({
  isOpen,
  onClose,
  zIndex = 200,
}) => {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      style={{ zIndex }}
      onClick={onClose}
    >
      <div
        className="relative w-[90%] max-w-2xl rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-2xl text-gray-500 hover:text-gray-700"
        >
          ×
        </button>
        
        <h2 className="mb-4 text-2xl font-bold text-gray-800">
          Fitur Vocabulary Dihapus
        </h2>
        
        <p className="mb-4 text-gray-600">
          Fitur Vocabulary Roadmap sudah tidak tersedia. Silakan gunakan fitur Speaking untuk latihan.
        </p>
        
        <button
          onClick={onClose}
          className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
        >
          Tutup
        </button>
      </div>
    </div>
  )
}

export default VocabularyRoadmapModal
