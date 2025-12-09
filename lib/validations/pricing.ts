import { z } from 'zod';

// =============================================================================
// ENUMS
// =============================================================================
export const DeltaTypeSchema = z.enum(['FIXED', 'PERCENT']);
export const DiscountTypeSchema = z.enum(['FIXED', 'PERCENT']);
export const DiscountApplyOnSchema = z.enum(['RENT', 'FEES', 'DEPOSIT', 'TOTAL']);

// =============================================================================
// TABLES DE CORRESPONDANCE
// =============================================================================

export const ContractTypeCreateSchema = z.object({
    id: z.string().min(1, 'ID requis'),
    code: z.string().min(1, 'Code requis'),
    label: z.string().min(1, 'Label requis'),
    description: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
});

export const CampaignTypeCreateSchema = z.object({
    id: z.string().min(1, 'ID requis'),
    code: z.string().min(1, 'Code requis'),
    label: z.string().min(1, 'Label requis'),
    description: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
});

export const AttributeTypeCreateSchema = z.object({
    id: z.string().min(1, 'ID requis'),
    code: z.string().min(1, 'Code requis'),
    label: z.string().min(1, 'Label requis'),
    description: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
});

// =============================================================================
// RÈGLES DE TARIFICATION
// =============================================================================

// Floor Ceiling - Base schema sans refine pour permettre .partial()
const FloorCeilingBaseSchema = z.object({
    residenceId: z.string().min(1, 'ID résidence requis'),
    typologyId: z.string().min(1, 'ID typologie requis'),
    contractTypeId: z.string().min(1, 'ID type contrat requis'),
    priceFloor: z.number().nullable().optional(),
    priceCeiling: z.number().nullable().optional(),
    currency: z.string().default('EUR'),
    validFrom: z.string().datetime().nullable().optional(),
    validTo: z.string().datetime().nullable().optional(),
});

// Schema avec validation pour création
export const FloorCeilingCreateSchema = FloorCeilingBaseSchema.refine(
    (data) => data.priceFloor !== null || data.priceCeiling !== null,
    { message: 'Au moins un plancher ou un plafond est requis' }
);

// Schema partiel pour mise à jour (sans le refine)
export const FloorCeilingUpdateSchema = FloorCeilingBaseSchema.partial();

// Attribute Premium Rule
export const AttributePremiumRuleCreateSchema = z.object({
    label: z.string().min(1, 'Label requis'),
    attributeTypeId: z.string().min(1, 'ID type attribut requis'),
    contractTypeId: z.string().min(1, 'ID type contrat requis (ou "*" pour tous)'),
    deltaType: DeltaTypeSchema,
    deltaValue: z.number(),
    currency: z.string().nullable().optional(),
    residenceId: z.string().nullable().optional(),
    typologyId: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
});

export const AttributePremiumRuleUpdateSchema = AttributePremiumRuleCreateSchema.partial();

// Pricing Campaign
export const PricingCampaignCreateSchema = z.object({
    code: z.string().min(1, 'Code requis'),
    name: z.string().min(1, 'Nom requis'),
    description: z.string().nullable().optional(),
    campaignTypeId: z.string().min(1, 'ID type campagne requis'),
    stayStart: z.string().datetime().nullable().optional(),
    stayEnd: z.string().datetime().nullable().optional(),
    bookingStart: z.string().datetime().nullable().optional(),
    bookingEnd: z.string().datetime().nullable().optional(),
    discountType: DiscountTypeSchema,
    discountValue: z.number().positive('La valeur doit être positive'),
    applyOn: DiscountApplyOnSchema,
    residenceId: z.string().nullable().optional(),
    typologyId: z.string().nullable().optional(),
    channels: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
});

export const PricingCampaignUpdateSchema = PricingCampaignCreateSchema.partial().omit({ code: true });

// Promo Code
export const PromoCodeCreateSchema = z.object({
    code: z.string().min(1, 'Code requis').max(50, 'Code trop long'),
    description: z.string().nullable().optional(),
    campaignId: z.string().nullable().optional(),
    discountType: DiscountTypeSchema,
    discountValue: z.number().positive('La valeur doit être positive'),
    applyOn: DiscountApplyOnSchema,
    maxGlobalUsage: z.number().int().positive().nullable().optional(),
    maxUsagePerUser: z.number().int().positive().nullable().optional(),
    validFrom: z.string().datetime().nullable().optional(),
    validTo: z.string().datetime().nullable().optional(),
    isCombinable: z.boolean().default(false),
    isActive: z.boolean().default(true),
});

export const PromoCodeUpdateSchema = PromoCodeCreateSchema.partial().omit({ code: true });

// Referral Program
export const ReferralProgramCreateSchema = z.object({
    code: z.string().min(1, 'Code requis'),
    name: z.string().min(1, 'Nom requis'),
    description: z.string().nullable().optional(),
    startDate: z.string().datetime().nullable().optional(),
    endDate: z.string().datetime().nullable().optional(),
    residenceId: z.string().nullable().optional(),
    typologyId: z.string().nullable().optional(),
    rewardFilleulType: DiscountTypeSchema,
    rewardFilleulValue: z.number().nonnegative(),
    rewardFilleulMonths: z.number().int().positive().nullable().optional(),
    rewardParrainType: DiscountTypeSchema,
    rewardParrainValue: z.number().nonnegative(),
    rewardParrainOccurrences: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().default(true),
});

export const ReferralProgramUpdateSchema = ReferralProgramCreateSchema.partial().omit({ code: true });

// =============================================================================
// API CALCULATE - Input du PIM
// =============================================================================
export const CalculatePriceInputSchema = z.object({
    // Identifiants du PIM (obligatoires)
    residenceId: z.string().min(1, 'ID résidence requis'),
    typologyId: z.string().min(1, 'ID typologie requis'),
    contractTypeId: z.string().min(1, 'ID type contrat requis'),

    // Prix de base (obligatoire)
    baseRent: z.number().positive('Le loyer de base doit être positif'),
    currency: z.string().default('EUR'),

    // Période (obligatoire pour RMS)
    bookingDate: z.string().datetime({ message: 'Date de réservation requise (format ISO)' }),
    stayStart: z.string().datetime().nullable().optional(),
    stayEnd: z.string().datetime().nullable().optional(),

    // Attributs du logement
    attributeIds: z.array(z.string()).optional(),

    // Canal
    channel: z.string().nullable().optional(),

    // Promotions
    promoCode: z.string().nullable().optional(),

    // Parrainage
    referralProgramCode: z.string().nullable().optional(),
    isFilleul: z.boolean().optional(),
    isParrain: z.boolean().optional(),
});

// Alias pour la rétrocompatibilité
export const SimulationInputSchema = CalculatePriceInputSchema;

// =============================================================================
// TYPES EXPORTÉS
// =============================================================================
export type ContractTypeCreate = z.infer<typeof ContractTypeCreateSchema>;
export type CampaignTypeCreate = z.infer<typeof CampaignTypeCreateSchema>;
export type AttributeTypeCreate = z.infer<typeof AttributeTypeCreateSchema>;
export type FloorCeilingCreate = z.infer<typeof FloorCeilingCreateSchema>;
export type AttributePremiumRuleCreate = z.infer<typeof AttributePremiumRuleCreateSchema>;
export type PricingCampaignCreate = z.infer<typeof PricingCampaignCreateSchema>;
export type PromoCodeCreate = z.infer<typeof PromoCodeCreateSchema>;
export type ReferralProgramCreate = z.infer<typeof ReferralProgramCreateSchema>;
export type CalculatePriceInput = z.infer<typeof CalculatePriceInputSchema>;
