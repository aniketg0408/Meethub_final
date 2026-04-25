// ============================================================================
// UPGRADE VALIDATION UTILITIES
// File: utils/upgrade-utils.ts
// ============================================================================

export interface PlanTier {
  name: string;
  tier: number;
  minUsers: number;
  pricePerUser: number;
  features: string[];
}

// Define plan hierarchy and rules
export const PLAN_TIERS: Record<string, PlanTier> = {
  free: {
    name: 'Free',
    tier: 0,
    minUsers: 1,
    pricePerUser: 0,
    features: ['basic']
  },
  starter: {
    name: 'Starter',
    tier: 1,
    minUsers: 1,
    pricePerUser: 99,
    features: ['basic', 'analytics']
  },
  professional: {
    name: 'Professional',
    tier: 2,
    minUsers: 5,
    pricePerUser: 199,
    features: ['basic', 'analytics', 'advanced']
  },
  pro: {
    name: 'Pro',
    tier: 2,
    minUsers: 5,
    pricePerUser: 199,
    features: ['basic', 'analytics', 'advanced']
  },
  business: {
    name: 'Business',
    tier: 3,
    minUsers: 2,
    pricePerUser: 299,
    features: ['basic', 'analytics', 'advanced', 'enterprise']
  },
  enterprise: {
    name: 'Enterprise',
    tier: 4,
    minUsers: 10,
    pricePerUser: 499,
    features: ['all']
  }
};

/**
 * Validate if upgrade is allowed
 */
export function validateUpgrade(
  currentPlanName: string,
  newPlanName: string,
  currentUserCount: number
): {
  isValid: boolean;
  error?: string;
  minimumUsers?: number;
  reason?: string;
} {
  const current = PLAN_TIERS[currentPlanName.toLowerCase()];
  const newPlan = PLAN_TIERS[newPlanName.toLowerCase()];

  if (!current || !newPlan) {
    return {
      isValid: false,
      error: 'Invalid plan name'
    };
  }

  // Check 1: Prevent downgrades
  if (newPlan.tier < current.tier) {
    return {
      isValid: false,
      error: `Cannot downgrade from ${current.name} to ${newPlan.name}`,
      reason: 'DOWNGRADE_NOT_ALLOWED'
    };
  }

  // Check 2: Same tier with lower price per user (e.g., Pro to Starter)
  if (newPlan.tier === current.tier && newPlan.pricePerUser < current.pricePerUser) {
    return {
      isValid: false,
      error: `Cannot switch to a cheaper plan in the same tier`,
      reason: 'LATERAL_DOWNGRADE_NOT_ALLOWED'
    };
  }

  // Check 3: Enforce minimum users for new plan
  // User must purchase at least as many users as they currently have
  const minimumUsers = Math.max(newPlan.minUsers, currentUserCount);

  return {
    isValid: true,
    minimumUsers,
    reason: minimumUsers > newPlan.minUsers 
      ? `You must purchase at least ${minimumUsers} users to maintain your current team size`
      : undefined
  };
}

/**
 * Calculate upgrade pricing with prorated credit
 */
export function calculateUpgradePrice(params: {
  currentPlanPrice: number;
  currentUserCount: number;
  newPlanPricePerUser: number;
  newUserCount: number;
  remainingDays: number;
  totalDays: number;
}): {
  originalPrice: number;
  proratedCredit: number;
  discountedPrice: number;
  minimumPayment: number;
  finalAmount: number;
  gst: number;
  total: number;
  breakdown: {
    dailyRateOld: number;
    creditAmount: number;
    newPlanCost: number;
  };
} {
  const {
    currentPlanPrice,
    currentUserCount,
    newPlanPricePerUser,
    newUserCount,
    remainingDays,
    totalDays
  } = params;

  // Calculate new plan cost
  const originalPrice = newPlanPricePerUser * newUserCount;

  // Calculate prorated credit (only if current plan was paid)
  let proratedCredit = 0;
  if (currentPlanPrice > 0) {
    const totalPaid = currentPlanPrice * currentUserCount;
    const dailyRateOld = totalPaid / totalDays;
    proratedCredit = Number((dailyRateOld * remainingDays).toFixed(2));
  }

  // Apply credit
  const discountedPrice = Math.max(
    originalPrice - proratedCredit,
    originalPrice * 0.1 // Minimum 10% of original price
  );

  const minimumPayment = originalPrice * 0.1;
  const finalAmount = Number(discountedPrice.toFixed(2));
  const gst = Number((finalAmount * 0.18).toFixed(2));
  const total = Number((finalAmount + gst).toFixed(2));

  return {
    originalPrice,
    proratedCredit,
    discountedPrice,
    minimumPayment,
    finalAmount,
    gst,
    total,
    breakdown: {
      dailyRateOld: currentPlanPrice > 0 ? currentPlanPrice * currentUserCount / totalDays : 0,
      creditAmount: proratedCredit,
      newPlanCost: originalPrice
    }
  };
}

/**
 * Get recommended minimum users for upgrade
 */
export function getMinimumUsersForUpgrade(
  currentPlanName: string,
  currentUserCount: number,
  newPlanName: string
): number {
  const validation = validateUpgrade(currentPlanName, newPlanName, currentUserCount);
  
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid upgrade');
  }

  return validation.minimumUsers || 1;
}

/**
 * Format upgrade message for UI
 */
export function getUpgradeMessage(
  currentPlanName: string,
  newPlanName: string,
  currentUserCount: number
): string {
  const validation = validateUpgrade(currentPlanName, newPlanName, currentUserCount);
  
  if (!validation.isValid) {
    return validation.error || 'Upgrade not allowed';
  }

  if (validation.minimumUsers && validation.minimumUsers > currentUserCount) {
    return `To upgrade to ${newPlanName}, you must purchase at least ${validation.minimumUsers} users to match your current team size.`;
  }

  return `Ready to upgrade to ${newPlanName}!`;
}