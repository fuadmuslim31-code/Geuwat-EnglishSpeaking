import { supabase, supabaseLoose } from './supabase';
import type { Tier } from '@/types/database';

const TIER_CONFIG_CACHE_KEY = 'member_tier_config_cache_v1';
const TIER_CONFIG_CACHE_TTL_MS = 30 * 60 * 1000;

let tierConfigMemoryCache: { data: Tier[]; cachedAt: number } | null = null;

// Interface for referral statistics
export interface ReferralStats {
  totalReferrals: number;
  totalEarnings: number;
}

// Interface for withdrawal request (form data)
export interface WithdrawalRequest {
  amount: number;
  walletType?: 'gopay' | 'dana';
  whatsappNumber: string;
  email: string;
}

// Interface for withdrawal result
export interface WithdrawalResult {
  success: boolean;
  error?: string;
}

export interface WithdrawRequestRow {
  id: string;
  user_id: string;
  amount: number;
  wallet_type?: 'gopay' | 'dana' | null;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  created_at: string;
}

const isTierConfigFresh = (cachedAt: number) =>
  Number.isFinite(cachedAt) && Date.now() - cachedAt <= TIER_CONFIG_CACHE_TTL_MS;

const readTierConfigCache = (): Tier[] | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TIER_CONFIG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: Tier[]; cachedAt?: number };
    if (!Array.isArray(parsed.data) || !isTierConfigFresh(Number(parsed.cachedAt))) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
};

const writeTierConfigCache = (data: Tier[]) => {
  const payload = { data, cachedAt: Date.now() };
  tierConfigMemoryCache = payload;
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TIER_CONFIG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage failure
  }
};

export const getCachedTierConfigSnapshot = (): Tier[] | null => {
  if (tierConfigMemoryCache && isTierConfigFresh(tierConfigMemoryCache.cachedAt)) {
    return tierConfigMemoryCache.data;
  }

  const cached = readTierConfigCache();
  if (cached && cached.length > 0) {
    tierConfigMemoryCache = { data: cached, cachedAt: Date.now() };
    return cached;
  }

  return null;
};

/**
 * Get referral statistics for a user
 */
export async function getReferralStats(userId: string): Promise<ReferralStats> {
  try {
    // Get total referrals from the referral ledger.
    const { count: totalReferrals, error: referralError } = await supabase
      .from('referrals')
      .select('*', { count: 'exact', head: true })
      .eq('referrer_id', userId);

    if (referralError) {
      console.error('Error fetching referral stats:', referralError);
      return {
        totalReferrals: 0,
        totalEarnings: 0
      };
    }

    const totalEarnings = (totalReferrals || 0) * 10000;

    return {
      totalReferrals: totalReferrals || 0,
      totalEarnings
    };
  } catch (error) {
    console.error('Error in getReferralStats:', error);
    return {
      totalReferrals: 0,
      totalEarnings: 0
    };
  }
}

/**
 * Submit withdrawal request
 */
export async function submitWithdrawal(
  userId: string, 
  withdrawalData: WithdrawalRequest
): Promise<WithdrawalResult> {
  try {
    // Check user balance
    const { data: profileData, error: profileError } = await supabaseLoose
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single();

    if (profileError || !profileData) {
      return {
        success: false,
        error: 'User not found'
      };
    }

    // Balance tracking is now expected to be calculated by a financial ledger.
    // The legacy users.balance field is no longer available in the new schema.
    // For now, we do not validate actual withdrawal availability here.

    const currentBalance = await getUserBalance(userId);
    const withdrawalAmount = withdrawalData.amount;
    const adminFee = 5000;
    const totalAmount = withdrawalAmount + adminFee;

    // Check if user has sufficient balance
    if (currentBalance < totalAmount) {
      return {
        success: false,
        error: 'Insufficient balance'
      };
    }

    // Create withdrawal record
    const { error: withdrawalError } = await supabaseLoose
      .from('withdraw_requests')
      .insert({
        user_id: userId,
        amount: String(withdrawalAmount),
        wallet_type: withdrawalData.walletType || null,
        status: 'pending',
        created_at: new Date().toISOString()
      });

    if (withdrawalError) {
      console.error('Error creating withdrawal record:', withdrawalError);
      return {
        success: false,
        error: 'Failed to create withdrawal request'
      };
    }

    // Do not update balance here. Balance will be updated by admin approval flow.

    return {
      success: true
    };
  } catch (error) {
    console.error('Error in submitWithdrawal:', error);
    return {
      success: false,
      error: 'An unexpected error occurred'
    };
  }
}

/**
 * Get latest withdrawal request for a user
 */
export async function getLatestWithdrawRequest(userId: string): Promise<WithdrawRequestRow | null> {
  try {
    const { data, error } = await supabaseLoose
      .from('withdraw_requests')
      .select('id, user_id, amount, wallet_type, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching latest withdraw request:', error);
      return null;
    }

    if (!data) return null;
    return {
      ...data,
      amount: Number((data as { amount?: string }).amount ?? 0),
    } as WithdrawRequestRow;
  } catch (error) {
    console.error('Error in getLatestWithdrawRequest:', error);
    return null;
  }
}

/**
 * Get tier configuration from database
 */
export async function getTierConfig(options?: { forceRefresh?: boolean }): Promise<Tier[] | null> {
  const forceRefresh = options?.forceRefresh === true;
  const cachedSnapshot = getCachedTierConfigSnapshot();
  if (!forceRefresh && cachedSnapshot && cachedSnapshot.length > 0) {
    return cachedSnapshot;
  }

  try {
    const { data, error } = await supabase
      .from('tiers')
      .select('*')
      .order('min_referrals', { ascending: true });

    if (error) {
      console.error('Error fetching tier config:', error);
      return null;
    }

    const normalized = (data ?? []) as Tier[];
    if (normalized.length > 0) {
      writeTierConfigCache(normalized);
    }
    return normalized;
  } catch (error) {
    console.error('Error in getTierConfig:', error);
    return cachedSnapshot ?? null;
  }
}

/**
 * Get user balance
 */
export async function getUserBalance(userId: string): Promise<number> {
  try {
    const { data, error } = await supabaseLoose
      .from('wallet_transactions')
      .select('amount, status')
      .eq('user_id', userId)
      .in('status', ['completed', 'approved', 'paid'])

    if (error || !data) {
      console.error('Error fetching user balance:', error);
      return 0;
    }

    return (data as Array<{ amount?: string | null }>).reduce((sum, row) => {
      const amount = Number(row.amount ?? '0')
      return sum + (Number.isFinite(amount) ? amount : 0)
    }, 0)
  } catch (error) {
    console.error('Error in getUserBalance:', error);
    return 0;
  }
}

/**
 * Calculate tier progress
 */
export function calculateTierProgress(
  currentTier: 'Rookie' | 'Pro' | 'Legend',
  referralCount: number
): {
  Rookie: number;
  Pro: number;
  Legend: number;
} {
  const tierRequirements = {
    Rookie: 0,
    Pro: 10,
    Legend: 50
  };

  const progress = {
    Rookie: 100,
    Pro: 0,
    Legend: 0
  };

  // Calculate progress for each tier
  if (referralCount >= tierRequirements.Legend) {
    progress.Legend = 100;
    progress.Pro = 100;
    progress.Rookie = 100;
  } else if (referralCount >= tierRequirements.Pro) {
    progress.Pro = 100;
    progress.Rookie = 100;
    progress.Legend = Math.round((referralCount / tierRequirements.Legend) * 100);
  } else {
    progress.Rookie = 100;
    progress.Pro = Math.round((referralCount / tierRequirements.Pro) * 100);
    progress.Legend = Math.round((referralCount / tierRequirements.Legend) * 100);
  }

  return progress;
}
