import { describe, it, expect, vi, beforeEach } from 'vitest';
import { computePrice } from './computePrice';
import type { PricingInput } from './types';

// Mock Prisma
vi.mock('@/lib/prisma', () => ({
  default: {
    attributePremiumRule: {
      findMany: vi.fn(),
    },
    pricingCampaign: {
      findMany: vi.fn(),
    },
    promoCode: {
      findUnique: vi.fn(),
    },
    referralProgram: {
      findUnique: vi.fn(),
    },
    pricingFloorCeiling: {
      findFirst: vi.fn(),
    },
  },
}));

import prisma from '@/lib/prisma';

const mockPrisma = prisma as unknown as {
  attributePremiumRule: { findMany: ReturnType<typeof vi.fn> };
  pricingCampaign: { findMany: ReturnType<typeof vi.fn> };
  promoCode: { findUnique: ReturnType<typeof vi.fn> };
  referralProgram: { findUnique: ReturnType<typeof vi.fn> };
  pricingFloorCeiling: { findFirst: ReturnType<typeof vi.fn> };
};

describe('computePrice', () => {
  const baseInput: PricingInput = {
    residenceId: 'res-1',
    typologyId: 'typ-1',
    contractType: 'LONG_STAY',
    baseRent: 800,
    currency: 'EUR',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Default mocks - return empty arrays/null
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([]);
    mockPrisma.pricingCampaign.findMany.mockResolvedValue([]);
    mockPrisma.promoCode.findUnique.mockResolvedValue(null);
    mockPrisma.referralProgram.findUnique.mockResolvedValue(null);
    mockPrisma.pricingFloorCeiling.findFirst.mockResolvedValue(null);
  });

  it('should return base price when no rules apply', async () => {
    const result = await computePrice(baseInput);

    expect(result.finalPrice).toBe(800);
    expect(result.currency).toBe('EUR');
    expect(result.breakdown).toHaveLength(1);
    expect(result.breakdown[0]).toEqual({
      label: 'Prix de base',
      type: 'BASE',
      amount: 800,
    });
  });

  it('should apply fixed attribute premium', async () => {
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Balcon',
        attributeCode: 'BALCONY',
        deltaType: 'FIXED',
        deltaValue: 50,
        currency: 'EUR',
      },
    ]);

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['BALCONY'],
    });

    expect(result.finalPrice).toBe(850);
    expect(result.breakdown).toHaveLength(2);
    expect(result.appliedRules.attributes).toContain('BALCONY');
  });

  it('should apply percentage attribute premium', async () => {
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Vue ville (+5%)',
        attributeCode: 'VIEW_CITY',
        deltaType: 'PERCENT',
        deltaValue: 5,
      },
    ]);

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['VIEW_CITY'],
    });

    expect(result.finalPrice).toBe(840); // 800 + 5% = 840
    expect(result.appliedRules.attributes).toContain('VIEW_CITY');
  });

  it('should apply multiple attribute premiums', async () => {
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Balcon',
        attributeCode: 'BALCONY',
        deltaType: 'FIXED',
        deltaValue: 50,
        currency: 'EUR',
      },
      {
        id: 'rule-2',
        label: 'Étage élevé',
        attributeCode: 'FLOOR_HIGH',
        deltaType: 'FIXED',
        deltaValue: 30,
        currency: 'EUR',
      },
    ]);

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['BALCONY', 'FLOOR_HIGH'],
    });

    expect(result.finalPrice).toBe(880); // 800 + 50 + 30
    expect(result.breakdown).toHaveLength(3);
  });

  it('should apply negative attribute (malus)', async () => {
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Rez-de-chaussée',
        attributeCode: 'FLOOR_LOW',
        deltaType: 'FIXED',
        deltaValue: -25,
        currency: 'EUR',
      },
    ]);

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['FLOOR_LOW'],
    });

    expect(result.finalPrice).toBe(775); // 800 - 25
  });

  it('should apply fixed campaign discount', async () => {
    mockPrisma.pricingCampaign.findMany.mockResolvedValue([
      {
        id: 'camp-1',
        code: 'FLASH_SALE',
        name: 'Flash Sale',
        discountType: 'FIXED',
        discountValue: 100,
        applyOn: 'RENT',
        channels: null,
      },
    ]);

    const result = await computePrice(baseInput);

    expect(result.finalPrice).toBe(700); // 800 - 100
    expect(result.appliedRules.campaign).toBe('FLASH_SALE');
  });

  it('should apply percentage campaign discount', async () => {
    mockPrisma.pricingCampaign.findMany.mockResolvedValue([
      {
        id: 'camp-1',
        code: 'EARLY_BIRD',
        name: 'Early Bird',
        discountType: 'PERCENT',
        discountValue: 10,
        applyOn: 'RENT',
        channels: null,
      },
    ]);

    const result = await computePrice(baseInput);

    expect(result.finalPrice).toBe(720); // 800 - 10%
    expect(result.appliedRules.campaign).toBe('EARLY_BIRD');
  });

  it('should apply promo code', async () => {
    mockPrisma.promoCode.findUnique.mockResolvedValue({
      id: 'promo-1',
      code: 'ECLA150',
      discountType: 'FIXED',
      discountValue: 150,
      applyOn: 'RENT',
      isActive: true,
      isCombinable: true,
      validFrom: null,
      validTo: null,
      maxGlobalUsage: null,
      currentUsage: 0,
    });

    const result = await computePrice({
      ...baseInput,
      promoCode: 'ECLA150',
    });

    expect(result.finalPrice).toBe(650); // 800 - 150
    expect(result.appliedRules.promoCode).toBe('ECLA150');
  });

  it('should warn on expired promo code', async () => {
    mockPrisma.promoCode.findUnique.mockResolvedValue({
      id: 'promo-1',
      code: 'EXPIRED',
      discountType: 'FIXED',
      discountValue: 100,
      applyOn: 'RENT',
      isActive: true,
      isCombinable: true,
      validFrom: null,
      validTo: new Date('2020-01-01'),
      maxGlobalUsage: null,
      currentUsage: 0,
    });

    const result = await computePrice({
      ...baseInput,
      promoCode: 'EXPIRED',
    });

    expect(result.finalPrice).toBe(800); // Not applied
    expect(result.warnings).toContain('Code promo expiré');
    expect(result.appliedRules.promoCode).toBeUndefined();
  });

  it('should apply referral program for filleul', async () => {
    mockPrisma.referralProgram.findUnique.mockResolvedValue({
      id: 'ref-1',
      code: 'PARRAINAGE',
      name: 'Programme Parrainage',
      isActive: true,
      startDate: null,
      endDate: null,
      residenceId: null,
      typologyId: null,
      rewardFilleulType: 'FIXED',
      rewardFilleulValue: 100,
      rewardFilleulMonths: 3,
      rewardParrainType: 'FIXED',
      rewardParrainValue: 150,
      rewardParrainOccurrences: 1,
    });

    const result = await computePrice({
      ...baseInput,
      referralProgramCode: 'PARRAINAGE',
      isFilleul: true,
    });

    expect(result.finalPrice).toBe(700); // 800 - 100
    expect(result.appliedRules.referralProgram).toBe('PARRAINAGE');
  });

  it('should apply referral program for parrain', async () => {
    mockPrisma.referralProgram.findUnique.mockResolvedValue({
      id: 'ref-1',
      code: 'PARRAINAGE',
      name: 'Programme Parrainage',
      isActive: true,
      startDate: null,
      endDate: null,
      residenceId: null,
      typologyId: null,
      rewardFilleulType: 'FIXED',
      rewardFilleulValue: 100,
      rewardFilleulMonths: 3,
      rewardParrainType: 'FIXED',
      rewardParrainValue: 150,
      rewardParrainOccurrences: 1,
    });

    const result = await computePrice({
      ...baseInput,
      referralProgramCode: 'PARRAINAGE',
      isParrain: true,
    });

    expect(result.finalPrice).toBe(650); // 800 - 150
  });

  it('should apply floor constraint', async () => {
    mockPrisma.pricingFloorCeiling.findFirst.mockResolvedValue({
      id: 'fc-1',
      priceFloor: 750,
      priceCeiling: null,
    });

    mockPrisma.promoCode.findUnique.mockResolvedValue({
      id: 'promo-1',
      code: 'BIG_DISCOUNT',
      discountType: 'FIXED',
      discountValue: 200,
      applyOn: 'RENT',
      isActive: true,
      isCombinable: true,
      validFrom: null,
      validTo: null,
      maxGlobalUsage: null,
      currentUsage: 0,
    });

    const result = await computePrice({
      ...baseInput,
      promoCode: 'BIG_DISCOUNT',
    });

    // Would be 600 (800-200) but floor is 750
    expect(result.finalPrice).toBe(750);
    expect(result.warnings).toContain('Prix ajusté au plancher minimum');
  });

  it('should apply ceiling constraint', async () => {
    mockPrisma.pricingFloorCeiling.findFirst.mockResolvedValue({
      id: 'fc-1',
      priceFloor: null,
      priceCeiling: 900,
    });

    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Premium',
        attributeCode: 'PREMIUM',
        deltaType: 'FIXED',
        deltaValue: 200,
        currency: 'EUR',
      },
    ]);

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['PREMIUM'],
    });

    // Would be 1000 (800+200) but ceiling is 900
    expect(result.finalPrice).toBe(900);
    expect(result.warnings).toContain('Prix ajusté au plafond maximum');
  });

  it('should never return negative price', async () => {
    mockPrisma.promoCode.findUnique.mockResolvedValue({
      id: 'promo-1',
      code: 'HUGE',
      discountType: 'FIXED',
      discountValue: 1000,
      applyOn: 'RENT',
      isActive: true,
      isCombinable: true,
      validFrom: null,
      validTo: null,
      maxGlobalUsage: null,
      currentUsage: 0,
    });

    const result = await computePrice({
      ...baseInput,
      promoCode: 'HUGE',
    });

    expect(result.finalPrice).toBeGreaterThanOrEqual(0);
  });

  it('should combine attributes, campaign and floor/ceiling', async () => {
    mockPrisma.attributePremiumRule.findMany.mockResolvedValue([
      {
        id: 'rule-1',
        label: 'Balcon',
        attributeCode: 'BALCONY',
        deltaType: 'FIXED',
        deltaValue: 50,
        currency: 'EUR',
      },
    ]);

    mockPrisma.pricingCampaign.findMany.mockResolvedValue([
      {
        id: 'camp-1',
        code: 'SUMMER',
        name: 'Summer Sale',
        discountType: 'PERCENT',
        discountValue: 10,
        applyOn: 'RENT',
        channels: null,
      },
    ]);

    mockPrisma.pricingFloorCeiling.findFirst.mockResolvedValue({
      id: 'fc-1',
      priceFloor: 700,
      priceCeiling: 900,
    });

    const result = await computePrice({
      ...baseInput,
      attributeCodes: ['BALCONY'],
    });

    // 800 + 50 (balcon) = 850
    // 850 - 10% (campaign) = 765
    // Floor 700, ceiling 900 → 765 OK
    expect(result.finalPrice).toBe(765);
    expect(result.breakdown.length).toBeGreaterThan(1);
  });
});

