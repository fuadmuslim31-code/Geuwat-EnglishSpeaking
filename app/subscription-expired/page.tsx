"use client"

import React from 'react'
import { useAuth } from '@/contexts/MemberAuthContext'
import { useRouter } from 'next/navigation'

const ADMIN_WHATSAPP_NUMBER = '6285846007119'

export default function SubscriptionExpiredPage() {
  const { user } = useAuth()
  const router = useRouter()

  const message = encodeURIComponent(
    `Halo admin, saya ingin memperpanjang langganan GEUWAT Member.\n\nNama: ${user?.fullname || '-'}\nEmail: ${user?.email || '-'}\n\nMohon bantu aktivasi.`
  )

  const waHref = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${message}`

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-slate-100 p-6">
      <div className="max-w-xl w-full bg-black/60 border border-slate-800 rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-rose-300">Langganan Berakhir</h1>
        <p className="mt-3 text-slate-300">Sepertinya langganan GEUWAT Member Anda sudah tidak aktif. Untuk mengakses fitur penuh, silakan perpanjang langganan dengan menghubungi admin.</p>

        <div className="mt-6 space-y-3">
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-block w-full text-center rounded-lg bg-emerald-500 px-4 py-3 font-semibold text-black hover:bg-emerald-400"
          >
            Hubungi Admin via WhatsApp
          </a>

          <button
            type="button"
            onClick={() => router.replace('/login')}
            className="inline-block w-full rounded-lg border border-slate-700 bg-black px-4 py-3 text-slate-200 hover:border-emerald-400"
          >
            Kembali ke Login
          </button>
        </div>
      </div>
    </div>
  )
}
