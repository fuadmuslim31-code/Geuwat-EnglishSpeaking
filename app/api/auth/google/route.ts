import { NextResponse } from 'next/server'
import { supabaseServiceRole } from '@/lib/supabase.server'
import { Profile, ProfileInsert, UserSubscription, UserSubscriptionInsert } from '@/types/database'

function normalizeSubscriptionStatus(status: string | null, endDate: string | null): 'active' | 'inactive' {
  const normalized = typeof status === 'string' ? status.toLowerCase() : ''
  const inactiveStatuses = new Set(['inactive', 'suspend', 'ban', 'unpaid', 'expired', 'free'])

  if (inactiveStatuses.has(normalized)) {
    return 'inactive'
  }

  if (endDate) {
    const expiry = new Date(endDate)
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() <= Date.now()) {
      return 'inactive'
    }
  }

  return 'active'
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const accessToken = body?.accessToken

    if (!accessToken || typeof accessToken !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Token Google diperlukan.' },
        { status: 400 },
      )
    }

    const googleResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (!googleResponse.ok) {
      return NextResponse.json(
        { success: false, error: 'Token Google tidak valid atau kadaluarsa.' },
        { status: 401 },
      )
    }

    const googleProfile = await googleResponse.json() as {
      sub?: string
      email?: string
      email_verified?: boolean | string
      name?: string
      picture?: string
    }

    const { email, email_verified, name, picture } = googleProfile

    if (!email || (!email_verified && email_verified !== 'true')) {
      return NextResponse.json(
        { success: false, error: 'Data profil Google tidak lengkap atau belum terverifikasi.' },
        { status: 400 },
      )
    }

    const timestamp = new Date().toISOString()

    const { data: existingProfileData, error: profileFetchError } = await supabaseServiceRole
      .from('profiles')
      .select('id, email, full_name, avatar_url, updated_at')
      .eq('email', email)
      .maybeSingle()

    const existingProfile = existingProfileData as unknown as Profile | null

    if (profileFetchError) {
      console.error('Google auth profile fetch error:', profileFetchError)
      return NextResponse.json(
        { success: false, error: 'Gagal memeriksa profil pengguna.' },
        { status: 500 },
      )
    }

    let profile = existingProfile

    if (!profile) {
      const profileData: ProfileInsert = {
        email,
        full_name: name ?? null,
        avatar_url: picture ?? null,
        updated_at: timestamp,
      }
      const { data: insertedProfileData, error: profileInsertError } = await supabaseServiceRole
        .from('profiles')
        .insert(profileData as any)
        .select()
        .single()

      const insertedProfile = insertedProfileData as unknown as Profile

      if (profileInsertError || !insertedProfile) {
        console.error('Google auth profile insert error:', profileInsertError)
        return NextResponse.json(
          { success: false, error: 'Gagal menyimpan profil pengguna.' },
          { status: 500 },
        )
      }

      profile = insertedProfile
    } else {
      const needsUpdate =
        profile.full_name !== (name ?? null) ||
        profile.avatar_url !== (picture ?? null)

      if (needsUpdate) {
        // @ts-ignore - Supabase type inference issue
        const { data: updatedProfileData, error: profileUpdateError } = await (supabaseServiceRole as any)
          .from('profiles')
          .update({
            full_name: name ?? null,
            avatar_url: picture ?? null,
            updated_at: timestamp,
          })
          .eq('id', profile.id)
          .select()
          .single()

        const updatedProfile = updatedProfileData as unknown as Profile

        if (profileUpdateError || !updatedProfile) {
          console.error('Google auth profile update error:', profileUpdateError)
          return NextResponse.json(
            { success: false, error: 'Gagal menyimpan profil pengguna.' },
            { status: 500 },
          )
        }

        profile = updatedProfile
      }
    }

    let subscription: UserSubscription | null = null
    const { data: existingSubscriptionData, error: subscriptionError } = await supabaseServiceRole
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', profile.id)
      .maybeSingle()

    const existingSubscription = existingSubscriptionData as unknown as UserSubscription | null

    if (subscriptionError) {
      console.error('Google auth subscription fetch error:', subscriptionError)
      return NextResponse.json(
        { success: false, error: 'Gagal memeriksa langganan pengguna.' },
        { status: 500 },
      )
    }

    if (existingSubscription) {
      subscription = existingSubscription
    } else {
      const subscriptionData: UserSubscriptionInsert = {
        user_id: profile.id,
        status: 'inactive',
        start_date: timestamp,
        end_date: null,
      }
      const { data: insertedSubscriptionData, error: insertSubscriptionError } = await supabaseServiceRole
        .from('user_subscriptions')
        .insert(subscriptionData as any)
        .select()
        .single()

      const insertedSubscription = insertedSubscriptionData as unknown as UserSubscription

      if (insertSubscriptionError || !insertedSubscription) {
        console.error('Google auth subscription insert error:', insertSubscriptionError)
        return NextResponse.json(
          { success: false, error: 'Gagal membuat langganan pengguna.' },
          { status: 500 },
        )
      }

      subscription = insertedSubscription
    }

    const normalizedStatus = normalizeSubscriptionStatus(subscription?.status ?? null, subscription?.end_date ?? null)

    const user = {
      id: profile.id,
      email: profile.email ?? '',
      fullname: profile.full_name ?? '',
      avatar_url: profile.avatar_url ?? null,
      whatsapp: null,
      role: 'member',
      status: normalizedStatus,
      tier: 'Rookie',
      tier_period: null,
      referral_code: '',
      referred_by: null,
      membership_start: null,
      subscription_expires_at: subscription?.end_date ?? null,
      balance: '0',
      referral_period: timestamp.slice(0, 7),
      monthly_referral_count: 0,
      created_at: profile.updated_at ?? timestamp,
      updated_at: profile.updated_at ?? null,
    }

    return NextResponse.json({ success: true, user })
  } catch (error) {
    console.error('Google auth route error:', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat memproses login Google.' },
      { status: 500 },
    )
  }
}
