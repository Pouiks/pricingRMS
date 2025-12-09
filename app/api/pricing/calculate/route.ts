import { NextRequest, NextResponse } from 'next/server';
import { computePrice } from '@/lib/pricingEngine';
import { CalculatePriceInputSchema } from '@/lib/validations/pricing';
import type { PricingInput } from '@/lib/pricingEngine/types';

/**
 * POST /api/pricing/calculate
 * 
 * Point d'entrée principal pour le calcul de prix RMS.
 * Appelé par le PIM pour obtenir le prix final d'un produit.
 * 
 * Le Pricing Center est AGNOSTIQUE : il ne stocke pas de produits/résidences.
 * Le PIM envoie toutes les informations nécessaires via des IDs.
 * 
 * @example Request
 * ```json
 * {
 *   "residenceId": "RES-001",
 *   "typologyId": "TYP-STUDIO-001",
 *   "contractTypeId": "CT-LONG",
 *   "baseRent": 650,
 *   "currency": "EUR",
 *   "bookingDate": "2025-03-15T00:00:00.000Z",
 *   "stayStart": "2025-09-01T00:00:00.000Z",
 *   "stayEnd": "2026-08-31T00:00:00.000Z",
 *   "attributeIds": ["ATTR-BALCONY", "ATTR-FLOOR-HIGH"],
 *   "promoCode": "ECLA150"
 * }
 * ```
 * 
 * @example Response
 * ```json
 * {
 *   "finalPrice": 580,
 *   "currency": "EUR",
 *   "request": {
 *     "residenceId": "RES-001",
 *     "typologyId": "TYP-STUDIO-001",
 *     "contractTypeId": "CT-LONG",
 *     "bookingDate": "2025-03-15T00:00:00.000Z",
 *     "stayStart": "2025-09-01T00:00:00.000Z",
 *     "stayEnd": "2026-08-31T00:00:00.000Z"
 *   },
 *   "breakdown": [...],
 *   "appliedPromoCode": "ECLA150",
 *   "appliedRules": {...}
 * }
 * ```
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = CalculatePriceInputSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Données invalides', 
          details: validation.error.flatten(),
          example: {
            residenceId: 'RES-001',
            typologyId: 'TYP-STUDIO-001',
            contractTypeId: 'CT-LONG',
            baseRent: 650,
            currency: 'EUR',
            bookingDate: new Date().toISOString(),
            attributeIds: ['ATTR-BALCONY', 'ATTR-FLOOR-HIGH'],
          }
        },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Construire l'input pour le moteur de calcul
    const pricingInput: PricingInput = {
      residenceId: data.residenceId,
      typologyId: data.typologyId,
      contractTypeId: data.contractTypeId,
      baseRent: data.baseRent,
      currency: data.currency || 'EUR',
      bookingDate: new Date(data.bookingDate),
      stayStart: data.stayStart ? new Date(data.stayStart) : undefined,
      stayEnd: data.stayEnd ? new Date(data.stayEnd) : undefined,
      channel: data.channel || undefined,
      attributeIds: data.attributeIds,
      promoCode: data.promoCode || undefined,
      referralProgramCode: data.referralProgramCode || undefined,
      isFilleul: data.isFilleul,
      isParrain: data.isParrain,
    };

    const result = await computePrice(pricingInput);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error calculating price:', error);
    return NextResponse.json(
      { error: 'Erreur lors du calcul du prix' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/pricing/calculate
 * Retourne la documentation de l'API
 */
export async function GET() {
  return NextResponse.json({
    name: 'Pricing Center RMS API',
    version: '3.0',
    description: 'API de calcul de prix basée sur les IDs du PIM',
    endpoint: 'POST /api/pricing/calculate',
    input: {
      residenceId: { type: 'string', required: true, description: 'ID de la résidence (PIM)' },
      typologyId: { type: 'string', required: true, description: 'ID de la typologie (PIM)' },
      contractTypeId: { type: 'string', required: true, description: 'ID du type de contrat' },
      baseRent: { type: 'number', required: true, description: 'Prix de base (fourni par le PIM)' },
      currency: { type: 'string', default: 'EUR' },
      bookingDate: { type: 'ISO 8601 datetime', required: true, description: 'Date de réservation (crucial pour RMS)' },
      stayStart: { type: 'ISO 8601 datetime', description: 'Début du séjour' },
      stayEnd: { type: 'ISO 8601 datetime', description: 'Fin du séjour' },
      attributeIds: { type: 'string[]', description: 'IDs des attributs du logement' },
      channel: { type: 'string', description: 'Canal de distribution' },
      promoCode: { type: 'string', description: 'Code promotionnel saisi par le client' },
      referralProgramCode: { type: 'string', description: 'Code du programme de parrainage' },
      isFilleul: { type: 'boolean', description: 'Le client est un filleul' },
      isParrain: { type: 'boolean', description: 'Le client est un parrain' },
    },
    output: {
      finalPrice: { type: 'number', description: 'Prix final calculé' },
      currency: { type: 'string' },
      request: { type: 'object', description: 'Contexte de la requête (IDs, dates) pour traçabilité' },
      breakdown: { type: 'array', description: 'Détail du calcul ligne par ligne' },
      appliedPromoCode: { type: 'string', description: 'Code promo appliqué (si applicable)' },
      appliedRules: { type: 'object', description: 'Règles appliquées' },
      warnings: { type: 'string[]', description: 'Avertissements éventuels' },
    },
    referenceEndpoints: {
      contractTypes: 'GET /api/pricing/reference/contract-types',
      campaignTypes: 'GET /api/pricing/reference/campaign-types',
      attributeTypes: 'GET /api/pricing/reference/attribute-types',
    },
  });
}
