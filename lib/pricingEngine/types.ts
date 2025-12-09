// lib/pricingEngine/types.ts

/**
 * Input pour le calcul de prix - envoyé par le PIM
 * Utilise des IDs pour référencer les entités du PIM
 */
export interface PricingInput {
    // === IDENTIFIANTS DU PIM (obligatoires) ===
    residenceId: string;      // ID de la résidence dans le PIM
    typologyId: string;       // ID de la typologie dans le PIM
    contractTypeId: string;   // ID du type de contrat (ex: "CT001")

    // === PRIX DE BASE (obligatoire) ===
    baseRent: number;         // Prix de base fourni par le PIM
    currency: string;         // Devise (EUR, USD, etc.)

    // === PÉRIODE (pour le calcul RMS) ===
    bookingDate: Date | string;    // Date de réservation (OBLIGATOIRE pour RMS)
    stayStart?: Date | string;     // Début du séjour
    stayEnd?: Date | string;       // Fin du séjour

    // === ATTRIBUTS DU LOGEMENT ===
    attributeIds?: string[];       // IDs des attributs du logement (référence AttributeType.id)

    // === CANAL DE DISTRIBUTION ===
    channel?: string;              // Canal (DIRECT_WEB, PARTNER, etc.)

    // === PROMOTIONS ===
    promoCode?: string;            // Code promo saisi par le client

    // === PARRAINAGE ===
    referralProgramCode?: string;
    isFilleul?: boolean;
    isParrain?: boolean;
}

/**
 * Ligne du détail de calcul
 */
export interface PricingBreakdownLine {
    label: string;
    type: 'BASE' | 'FLOOR_CEILING' | 'ATTRIBUTE' | 'CAMPAIGN' | 'PROMO' | 'REFERRAL' | 'OTHER';
    amount: number;
    details?: string;
}

/**
 * Résultat du calcul de prix - renvoyé au PIM
 */
export interface PricingResult {
    // === PRIX FINAL ===
    finalPrice: number;
    currency: string;

    // === CONTEXTE DE LA REQUÊTE (pour traçabilité) ===
    request: {
        residenceId: string;
        typologyId: string;
        contractTypeId: string;
        bookingDate: string;       // Date de réservation (ISO)
        stayStart?: string;        // Début séjour (ISO)
        stayEnd?: string;          // Fin séjour (ISO)
    };

    // === DÉTAIL DU CALCUL ===
    breakdown: PricingBreakdownLine[];

    // === PROMOTIONS APPLIQUÉES ===
    appliedPromoCode?: string;   // Code promo qui a été appliqué (si applicable)

    // === RÈGLES APPLIQUÉES ===
    appliedRules: {
        floorCeiling?: {
            priceFloor?: number;
            priceCeiling?: number;
        };
        attributes: string[];      // IDs des attributs qui ont généré des primes/malus
        campaign?: string;         // Code de la campagne appliquée
        referralProgram?: string;  // Code du programme de parrainage
    };

    // === AVERTISSEMENTS ===
    warnings?: string[];
}

// =============================================================================
// TYPES POUR LES TABLES DE CORRESPONDANCE
// =============================================================================

export interface ContractTypeRef {
    id: string;
    code: string;
    label: string;
}

export interface CampaignTypeRef {
    id: string;
    code: string;
    label: string;
}

export interface AttributeTypeRef {
    id: string;
    code: string;
    label: string;
}

// =============================================================================
// TYPES POUR LES RÈGLES
// =============================================================================

export interface FloorCeilingRule {
    id: string;
    residenceId: string;
    typologyId: string;
    contractTypeId: string;
    priceFloor: number | null;
    priceCeiling: number | null;
    currency: string;
    validFrom: Date | null;
    validTo: Date | null;
}

export interface AttributeRule {
    id: string;
    label: string;
    attributeTypeId: string;
    contractTypeId: string;
    deltaType: 'FIXED' | 'PERCENT';
    deltaValue: number;
    currency: string | null;
    residenceId: string | null;
    typologyId: string | null;
    isActive: boolean;
}

export interface CampaignRule {
    id: string;
    code: string;
    name: string;
    campaignTypeId: string;
    stayStart: Date | null;
    stayEnd: Date | null;
    bookingStart: Date | null;
    bookingEnd: Date | null;
    discountType: 'FIXED' | 'PERCENT';
    discountValue: number;
    applyOn: string;
    residenceId: string | null;
    typologyId: string | null;
    channels: string | null;
    isActive: boolean;
}

export interface PromoCodeRule {
    id: string;
    code: string;
    discountType: 'FIXED' | 'PERCENT';
    discountValue: number;
    applyOn: string;
    maxGlobalUsage: number | null;
    maxUsagePerUser: number | null;
    currentUsage: number;
    validFrom: Date | null;
    validTo: Date | null;
    isCombinable: boolean;
    isActive: boolean;
    campaignId: string | null;
}

export interface ReferralRule {
    id: string;
    code: string;
    name: string;
    startDate: Date | null;
    endDate: Date | null;
    residenceId: string | null;
    typologyId: string | null;
    rewardFilleulType: 'FIXED' | 'PERCENT';
    rewardFilleulValue: number;
    rewardFilleulMonths: number | null;
    rewardParrainType: 'FIXED' | 'PERCENT';
    rewardParrainValue: number;
    rewardParrainOccurrences: number | null;
    isActive: boolean;
}
