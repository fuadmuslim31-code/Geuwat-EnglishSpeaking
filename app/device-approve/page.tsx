'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/MemberAuthContext'

type ApprovePairingRpcResponse = {
  error: { message: string } | null
}

export default function DeviceApprovePage() {
  const router = useRouter()
  const { hasSession, loading, signOut } = useAuth()
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !hasSession) {
      router.replace('/login')
    }
  }, [loading, hasSession, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setError(null)

    const cleaned = code.replace(/[^0-9]/g, '')
    const rpcClient = supabase as unknown as {
      rpc: (
        fn: 'approve_pairing',
        args: { p_code: string },
      ) => Promise<ApprovePairingRpcResponse>
    }
    const { error: rpcError } = await rpcClient.rpc('approve_pairing', {
      p_code: cleaned,
    })

    if (rpcError) {
      setStatus('error')
      setError(rpcError.message)
      return
    }

    setStatus('success')
    await signOut()
    router.replace('/login')
  }

  return (
    <div className="min-h-screen bg-black text-slate-100 flex items-center justify-center px-6">
      <div
        className="w-full max-w-xl bg-black/40 border border-slate-800 rounded-2xl p-8 relative"
        data-tour="device-approve-form"
      >
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="absolute right-4 top-4 text-slate-400 hover:text-white"
          aria-label="Kembali ke Dashboard"
        >
          ✕
        </button>
        <h1 className="text-2xl font-bold" data-tour="device-approve-title">
          Setujui Device Baru
        </h1>
        <p className="mt-2 text-slate-400">
          Masukkan kode pairing yang muncul di device baru.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            id="device-approve-code"
            name="deviceApproveCode"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123-456"
            className="w-full rounded-lg border border-slate-700 bg-black px-4 py-3 text-slate-100 outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={status === 'loading' || code.trim().length === 0}
            data-tour="device-approve-submit"
            className="w-full rounded-lg bg-emerald-500/90 hover:bg-emerald-400 text-black font-semibold py-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === 'loading' ? 'Memproses...' : 'Approve'}
          </button>
        </form>

        {status === 'success' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 p-3 text-emerald-200">
              Device baru berhasil disetujui.
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="w-full rounded-lg border border-slate-700 bg-black px-4 py-3 text-slate-100 hover:border-emerald-400 transition-colors"
            >
              Kembali ke Dashboard
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="mt-4 rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-red-200">
            {error || 'Gagal approve kode.'}
          </div>
        )}

        <div className="mt-6 text-sm text-slate-400">
          Setelah approve, device baru akan otomatis masuk dashboard.
        </div>
      </div>
    </div>
  )
}
