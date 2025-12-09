import { NextRequest, NextResponse } from 'next/server';
import { computePrice } from '@/lib/pricingEngine';
import { SimulationInputSchema } from '@/lib/validations/pricing';
import type { PricingInput } from '@/lib/pricingEngine/types';

/**
 * POST - Simulation de prix (usage interne UI)
 * Identique à /api/pricing/calculate mais pour l'interface admin
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const validation = SimulationInputSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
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
        console.error('Error simulating price:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la simulation' },
            { status: 500 }
        );
    }
}
