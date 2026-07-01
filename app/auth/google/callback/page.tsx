'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authenticateWithGoogleToken } from '@/lib/auth'

export default function GoogleCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Memverifikasi login Google...')

  useEffect(() => {
    const handleCallback = async () => {
      const hash = typeof window !== 'undefined' ? window.location.hash : ''
      const search = hash.startsWith('#') ? hash.slice(1) : hash
      const params = new URLSearchParams(search)
      const accessToken = params.get('access_token')

      if (!accessToken) {
        setStatus('error')
        setMessage('Token Google tidak ditemukan. Silakan coba lagi.')
        return
      }

      const result = await authenticateWithGoogleToken(accessToken)
      if (result.success) {
        setStatus('success')
        router.replace('/dashboard')
      } else {
        setStatus('error')
        setMessage(result.error ?? 'Gagal memproses login Google. Silakan coba lagi.')
      }
    }

    handleCallback()
  }, [router])

  return (
    <div className="min-h-screen bg-black text-slate-200 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl rounded-3xl border border-slate-700/80 bg-slate-950/95 p-8 text-center shadow-[0_0_30px_rgba(0,0,0,0.35)]">
        <h1 className="text-2xl font-semibold text-white">Masuk dengan Google</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">{message}</p>

        {status === 'loading' && (
          <div className="mt-8 flex items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          </div>
        )}

        {status === 'error' && (
          <div className="mt-8 space-y-4">
            <button
              type="button"
              onClick={() => router.replace('/login')}
              className="inline-flex items-center justify-center rounded-2xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Kembali ke Login
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
