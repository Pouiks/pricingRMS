// lib/pricingEngine/computePrice.ts

import { Decimal } from 'decimal.js';
import prisma from '@/lib/prisma';
import type {
    PricingInput,
    PricingResult,
    PricingBreakdownLine
} from './types';

/**
 * Moteur de calcul de prix RMS
 * 
 * Calcule le prix final en fonction de :
 * - Résidence (ID)
 * - Typologie (ID)
 * - Type de contrat (ID)
 * - Attributs du logement (IDs)
 * - Période (date de réservation, dates de séjour)
 * - Promotions
 * 
 * Ordre d'application des règles :
 * 1. Prix de base (fourni par le PIM)
 * 2. Primes/malus attributs
 * 3. Campagnes tarifaires (basées sur la période)
 * 4. Codes promo
 * 5. Programme de parrainage
 * 6. Plancher/plafond (clamp final)
 */
export async function computePrice(input: PricingInput): Promise<PricingResult> {
    const breakdown: PricingBreakdownLine[] = [];
    const warnings: string[] = [];
    const appliedRules: PricingResult['appliedRules'] = {
        attributes: [],
    };

    // Normaliser les dates
    const bookingDate = input.bookingDate ? new Date(input.bookingDate) : new Date();
    const stayStart = input.stayStart ? new Date(input.stayStart) : undefined;
    const stayEnd = input.stayEnd ? new Date(input.stayEnd) : undefined;
    const now = new Date();

    // Initialiser le prix avec Decimal pour la précision
    let price = new Decimal(input.baseRent);

    // Ajouter la ligne de base
    breakdown.push({
        label: 'Prix de base',
        type: 'BASE',
        amount: price.toNumber(),
    });

    // =========================================================================
    // 1. PRIMES / MALUS PAR ATTRIBUTS
    // =========================================================================
    if (input.attributeIds && input.attributeIds.length > 0) {
        const attributeRules = await prisma.attributePremiumRule.findMany({
            where: {
                isActive: true,
                attributeTypeId: { in: input.attributeIds },
                OR: [
                    { contractTypeId: '*' }, // Règle globale
                    { contractTypeId: input.contractTypeId },
                ],
                AND: [
                    {
                        OR: [
                            { residenceId: null },
                            { residenceId: input.residenceId },
                        ],
                    },
                    {
                        OR: [
                            { typologyId: null },
                            { typologyId: input.typologyId },
                        ],
                    },
                ],
            },
            orderBy: [
                { residenceId: 'desc' }, // Les règles spécifiques d'abord
                { typologyId: 'desc' },
            ],
        });

        // Éviter les doublons par attributeTypeId (prendre la règle la plus spécifique)
        const appliedAttributeIds = new Set<string>();

        for (const rule of attributeRules) {
            if (appliedAttributeIds.has(rule.attributeTypeId)) continue;
            appliedAttributeIds.add(rule.attributeTypeId);

            let delta: Decimal;
            if (rule.deltaType === 'FIXED') {
                delta = new Decimal(rule.deltaValue.toString());
            } else {
                // PERCENT
                delta = price.mul(new Decimal(rule.deltaValue.toString())).div(100);
            }

            price = price.plus(delta);
            appliedRules.attributes.push(rule.attributeTypeId);

            breakdown.push({
                label: rule.label,
                type: 'ATTRIBUTE',
                amount: delta.toNumber(),
                details: `${rule.deltaType === 'FIXED' ? '' : `${rule.deltaValue}%`}`,
            });
        }
    }

    // =========================================================================
    // 2. CAMPAGNES TARIFAIRES (basées sur la période)
    // =========================================================================
    const campaigns = await prisma.pricingCampaign.findMany({
        where: {
            isActive: true,
            AND: [
                {
                    OR: [
                        { residenceId: null },
                        { residenceId: input.residenceId },
                    ],
                },
                {
                    OR: [
                        { typologyId: null },
                        { typologyId: input.typologyId },
                    ],
                },
                // Fenêtre de réservation (la date de booking doit être dans la fenêtre)
                {
                    OR: [
                        { bookingStart: null },
                        { bookingStart: { lte: bookingDate } },
                    ],
                },
                {
                    OR: [
                        { bookingEnd: null },
                        { bookingEnd: { gte: bookingDate } },
                    ],
                },
                // Fenêtre de séjour
                ...(stayStart ? [{
                    OR: [
                        { stayStart: null },
                        { stayStart: { lte: stayStart } },
                    ],
                }] : []),
                ...(stayEnd ? [{
                    OR: [
                        { stayEnd: null },
                        { stayEnd: { gte: stayEnd } },
                    ],
                }] : []),
            ],
        },
        orderBy: { createdAt: 'asc' },
    });

    // Appliquer la première campagne valide
    for (const campaign of campaigns) {
        // Vérifier le canal si spécifié
        if (campaign.channels && input.channel) {
            const channels = campaign.channels.split(',').map(c => c.trim());
            if (!channels.includes(input.channel)) continue;
        }

        // Appliquer uniquement sur RENT ou TOTAL pour l'instant
        if (campaign.applyOn !== 'RENT' && campaign.applyOn !== 'TOTAL') continue;

        let discount: Decimal;
        if (campaign.discountType === 'FIXED') {
            discount = new Decimal(campaign.discountValue.toString()).neg();
        } else {
            discount = price.mul(new Decimal(campaign.discountValue.toString())).div(100).neg();
        }

        price = price.plus(discount);
        appliedRules.campaign = campaign.code;

        breakdown.push({
            label: `Campagne: ${campaign.name}`,
            type: 'CAMPAIGN',
            amount: discount.toNumber(),
            details: campaign.code,
        });

        // Une seule campagne à la fois
        break;
    }

    // =========================================================================
    // 3. CODE PROMO
    // =========================================================================
    let appliedPromoCode: string | undefined;

    if (input.promoCode) {
        const promo = await prisma.promoCode.findUnique({
            where: { code: input.promoCode },
        });

        if (promo && promo.isActive) {
            let isValid = true;
            const promoWarnings: string[] = [];

            // Vérifier les dates
            if (promo.validFrom && new Date(promo.validFrom) > now) {
                isValid = false;
                promoWarnings.push('Code promo pas encore valide');
            }
            if (promo.validTo && new Date(promo.validTo) < now) {
                isValid = false;
                promoWarnings.push('Code promo expiré');
            }

            // Vérifier l'usage global
            if (promo.maxGlobalUsage !== null && promo.currentUsage >= promo.maxGlobalUsage) {
                isValid = false;
                promoWarnings.push('Limite d\'utilisation atteinte');
            }

            // Vérifier la combinabilité avec une campagne
            if (!promo.isCombinable && appliedRules.campaign) {
                isValid = false;
                promoWarnings.push('Code non cumulable avec une campagne');
            }

            if (isValid) {
                if (promo.applyOn === 'RENT' || promo.applyOn === 'TOTAL') {
                    let discount: Decimal;
                    if (promo.discountType === 'FIXED') {
                        discount = new Decimal(promo.discountValue.toString()).neg();
                    } else {
                        discount = price.mul(new Decimal(promo.discountValue.toString())).div(100).neg();
                    }

                    price = price.plus(discount);
                    appliedPromoCode = promo.code;

                    breakdown.push({
                        label: `Code promo: ${promo.code}`,
                        type: 'PROMO',
                        amount: discount.toNumber(),
                    });
                }
            } else {
                warnings.push(...promoWarnings);
            }
        } else {
            warnings.push('Code promo invalide ou inactif');
        }
    }

    // =========================================================================
    // 4. PROGRAMME DE PARRAINAGE
    // =========================================================================
    if (input.referralProgramCode && (input.isFilleul || input.isParrain)) {
        const referral = await prisma.referralProgram.findUnique({
            where: { code: input.referralProgramCode },
        });

        if (referral && referral.isActive) {
            let isValid = true;

            // Vérifier les dates
            if (referral.startDate && new Date(referral.startDate) > now) {
                isValid = false;
                warnings.push('Programme de parrainage pas encore actif');
            }
            if (referral.endDate && new Date(referral.endDate) < now) {
                isValid = false;
                warnings.push('Programme de parrainage expiré');
            }

            // Vérifier le scope
            if (referral.residenceId && referral.residenceId !== input.residenceId) {
                isValid = false;
            }
            if (referral.typologyId && referral.typologyId !== input.typologyId) {
                isValid = false;
            }

            if (isValid) {
                let discount: Decimal = new Decimal(0);
                let label = '';

                if (input.isFilleul) {
                    if (referral.rewardFilleulType === 'FIXED') {
                        discount = new Decimal(referral.rewardFilleulValue.toString()).neg();
                    } else {
                        discount = price.mul(new Decimal(referral.rewardFilleulValue.toString())).div(100).neg();
                    }
                    label = `Parrainage (filleul): ${referral.name}`;
                    if (referral.rewardFilleulMonths) {
                        label += ` (sur ${referral.rewardFilleulMonths} mois)`;
                    }
                } else if (input.isParrain) {
                    if (referral.rewardParrainType === 'FIXED') {
                        discount = new Decimal(referral.rewardParrainValue.toString()).neg();
                    } else {
                        discount = price.mul(new Decimal(referral.rewardParrainValue.toString())).div(100).neg();
                    }
                    label = `Parrainage (parrain): ${referral.name}`;
                    if (referral.rewardParrainOccurrences) {
                        label += ` (sur ${referral.rewardParrainOccurrences} loyer(s))`;
                    }
                }

                if (!discount.isZero()) {
                    price = price.plus(discount);
                    appliedRules.referralProgram = referral.code;

                    breakdown.push({
                        label,
                        type: 'REFERRAL',
                        amount: discount.toNumber(),
                    });
                }
            }
        } else {
            warnings.push('Programme de parrainage invalide ou inactif');
        }
    }

    // =========================================================================
    // 5. PLANCHER / PLAFOND
    // =========================================================================
    const floorCeiling = await prisma.pricingFloorCeiling.findFirst({
        where: {
            residenceId: input.residenceId,
            typologyId: input.typologyId,
            OR: [
                { contractTypeId: '*' },
                { contractTypeId: input.contractTypeId },
            ],
            AND: [
                {
                    OR: [
                        { validFrom: null },
                        { validFrom: { lte: now } },
                    ],
                },
                {
                    OR: [
                        { validTo: null },
                        { validTo: { gte: now } },
                    ],
                },
            ],
        },
        orderBy: [
            { contractTypeId: 'asc' },
        ],
    });

    if (floorCeiling) {
        appliedRules.floorCeiling = {
            priceFloor: floorCeiling.priceFloor ? Number(floorCeiling.priceFloor) : undefined,
            priceCeiling: floorCeiling.priceCeiling ? Number(floorCeiling.priceCeiling) : undefined,
        };

        const originalPrice = price;

        // Appliquer le plancher
        if (floorCeiling.priceFloor !== null) {
            const floor = new Decimal(floorCeiling.priceFloor.toString());
            if (price.lt(floor)) {
                price = floor;
                const adjustment = price.minus(originalPrice);
                breakdown.push({
                    label: 'Ajustement plancher',
                    type: 'FLOOR_CEILING',
                    amount: adjustment.toNumber(),
                    details: `Plancher: ${floor.toNumber()} ${input.currency}`,
                });
                warnings.push('Prix ajusté au plancher minimum');
            }
        }

        // Appliquer le plafond
        if (floorCeiling.priceCeiling !== null) {
            const ceiling = new Decimal(floorCeiling.priceCeiling.toString());
            if (price.gt(ceiling)) {
                const adjustment = ceiling.minus(price);
                price = ceiling;
                breakdown.push({
                    label: 'Ajustement plafond',
                    type: 'FLOOR_CEILING',
                    amount: adjustment.toNumber(),
                    details: `Plafond: ${ceiling.toNumber()} ${input.currency}`,
                });
                warnings.push('Prix ajusté au plafond maximum');
            }
        }
    }

    // =========================================================================
    // RÉSULTAT FINAL
    // =========================================================================
    return {
        finalPrice: Math.max(0, price.toDecimalPlaces(2).toNumber()),
        currency: input.currency,

        // Contexte de la requête pour traçabilité
        request: {
            residenceId: input.residenceId,
            typologyId: input.typologyId,
            contractTypeId: input.contractTypeId,
            bookingDate: bookingDate.toISOString(),
            stayStart: stayStart?.toISOString(),
            stayEnd: stayEnd?.toISOString(),
        },

        breakdown,
        appliedPromoCode,
        warnings: warnings.length > 0 ? warnings : undefined,
        appliedRules,
    };
}
