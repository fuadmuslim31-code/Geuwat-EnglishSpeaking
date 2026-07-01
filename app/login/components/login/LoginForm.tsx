'use client'

import { useState } from 'react'
import { signInWithGoogle } from '@/lib/auth'
import { FormBackground } from './ui/FormBackground'
import { LoginHeader } from './ui/LoginHeader'
import { LoginErrorPopup } from './form/LoginErrorPopup'
import { useHaptic } from '@/lib/haptic/useHaptic'
import { useAudio } from '@/lib/audio/useAudio'

export const LoginForm = () => {
  const { triggerHaptic } = useHaptic()
  const { triggerCyberError } = useAudio()
  
  const [showErrorPopup, setShowErrorPopup] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const isFullyActive = false
  const isPartiallyActive = false

  const closeErrorPopup = () => {
    setShowErrorPopup(false)
    setErrorMessage('')
  }

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true)
    setShowErrorPopup(false)
    setErrorMessage('')

    try {
      const result = await signInWithGoogle()

      if (result.error) {
        console.error('❌ Google auth error:', result.error)
        triggerHaptic('error')
        triggerCyberError()
        setErrorMessage('Gagal masuk dengan Google. Silakan coba lagi.')
        setShowErrorPopup(true)
        return
      }

      if (result.url) {
        window.location.assign(result.url)
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menggunakan Google Auth.'
      console.error('❌ Unexpected Google auth error:', err)
      triggerHaptic('error')
      triggerCyberError()
      setErrorMessage(message)
      setShowErrorPopup(true)
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="relative w-full max-w-md mx-auto perspective-1000">
      {/* Background Ambience */}
      <FormBackground isFullyActive={isFullyActive} />

      {/* Error Popup */}
      <LoginErrorPopup
        isOpen={showErrorPopup}
        errorMessage={errorMessage}
        onClose={closeErrorPopup}
      />
      {showErrorPopup && (
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={closeErrorPopup}
            className="inline-flex items-center justify-center rounded-full border border-amber-400/60 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/10"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Content Card */}
      <div className="relative p-2">
        {/* Header & Logo Section */}
        <LoginHeader
          isFullyActive={isFullyActive}
          isPartiallyActive={isPartiallyActive}
        />

        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-700/70 bg-slate-950/70 px-6 py-6 text-center shadow-[0_0_30px_rgba(15,23,42,0.35)]">
            <p className="text-sm leading-6 text-slate-300">
              Masuk menggunakan akun Google Anda. Setelah berhasil, Anda akan diarahkan ke dashboard.
            </p>
          </div>

          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/30 disabled:cursor-wait disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <span className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
                  Memuat...
                </span>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.64 9.2045C17.64 8.5645 17.584 7.951 17.476 7.3575H9V10.8425H13.84C13.6925 11.8755 13.097 12.7125 12.1545 13.3095V15.567H14.9515C16.7215 14.031 17.64 11.778 17.64 9.2045Z" fill="#4285F4"/>
                    <path d="M9 18C11.43 18 13.45 17.1555 14.9515 15.567L12.1545 13.3095C11.3655 13.8775 10.3255 14.1825 9 14.1825C6.6555 14.1825 4.66125 12.7135 3.8565 10.6705H1.0035V12.981C2.5005 15.9955 5.502 18 9 18Z" fill="#34A853"/>
                    <path d="M3.8565 10.6705C3.702 10.1425 3.6255 9.579 3.6255 9C3.6255 8.421 3.702 7.8575 3.8565 7.3295V5.019H1.0035C0.3675 6.37725 0 7.8825 0 9.0005C0 10.1185 0.3675 11.6235 1.0035 12.981L3.8565 10.6705Z" fill="#FBBC05"/>
                    <path d="M9 3.8175C10.3205 3.8175 11.4805 4.2835 12.318 5.1645L14.994 2.4885C13.4395 1.0155 11.43 0 9 0C5.502 0 2.5005 2.00475 1.0035 5.019L3.8565 7.3295C4.66125 5.286 6.6555 3.8175 9 3.8175Z" fill="#EA4335"/>
                  </svg>
                  Masuk dengan Google
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
