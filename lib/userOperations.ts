import { supabase, supabaseLoose } from './supabase'
import type { Profile, ProfileUpdate } from '@/types/database'

// Get user profile
export async function getUserProfile(userId: string): Promise<{ user: Profile | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Error fetching user profile:', error)
      return { user: null, error: error.message }
    }

    return { user: data, error: null }
  } catch (error) {
    console.error('Unexpected error:', error)
    return { user: null, error: 'An unexpected error occurred' }
  }
}

// Update user profile
export async function updateUserProfile(userId: string, updates: ProfileUpdate): Promise<{ user: Profile | null; error: string | null }> {
  try {
    const { data, error } = await supabaseLoose
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single()

    if (error) {
      console.error('Error updating user profile:', error)
      return { user: null, error: error.message }
    }

    return { user: data, error: null }
  } catch (error) {
    console.error('Unexpected error:', error)
    return { user: null, error: 'An unexpected error occurred' }
  }
}

// Update user password is not supported with direct Google login.
export async function updateUserPassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error: string | null }> {
  return {
    success: false,
    error: 'Perubahan password tidak didukung. Gunakan login Google.',
  }
}

// Check if user can login based on status
export function canUserLogin(status: string): boolean {
  const allowedStatuses = ['active', 'paid', 'unpaid']
  return allowedStatuses.includes(status.toLowerCase())
}
