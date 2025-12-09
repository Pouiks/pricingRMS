import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { FloorCeilingCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des planchers/plafonds
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const residenceId = searchParams.get('residenceId');
        const typologyId = searchParams.get('typologyId');
        const contractTypeId = searchParams.get('contractTypeId');

        const where: Record<string, unknown> = {};
        if (residenceId) where.residenceId = residenceId;
        if (typologyId) where.typologyId = typologyId;
        if (contractTypeId) where.contractTypeId = contractTypeId;

        const items = await prisma.pricingFloorCeiling.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(items);
    } catch (error) {
        console.error('Error fetching floor ceilings:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la récupération des données' },
            { status: 500 }
        );
    }
}

// POST - Création
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const validation = FloorCeilingCreateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.pricingFloorCeiling.create({
            data: {
                residenceId: data.residenceId,
                typologyId: data.typologyId,
                contractTypeId: data.contractTypeId,
                priceFloor: data.priceFloor,
                priceCeiling: data.priceCeiling,
                currency: data.currency,
                validFrom: data.validFrom ? new Date(data.validFrom) : null,
                validTo: data.validTo ? new Date(data.validTo) : null,
            },
        });

        return NextResponse.json(item, { status: 201 });
    } catch (error) {
        console.error('Error creating floor ceiling:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la création' },
            { status: 500 }
        );
    }
}
