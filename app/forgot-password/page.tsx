'use client'

import { useRouter } from 'next/navigation'

export default function ForgotPasswordPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-black text-slate-200 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-black/50 p-6 shadow-xl text-center">
        <h1 className="text-xl font-bold text-white mb-2">Reset Password Tidak Tersedia</h1>
        <p className="text-sm text-slate-400 mb-6">
          Aplikasi ini menggunakan login Google saja. Tidak ada mekanisme reset password internal.
        </p>

        <button
          type="button"
          onClick={() => router.push('/login')}
          className="w-full rounded-xl bg-amber-500 text-slate-900 font-semibold py-3 text-sm hover:bg-amber-400"
        >
          Kembali ke Login
        </button>
      </div>
    </div>
  )
}
