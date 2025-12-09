import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { FloorCeilingUpdateSchema } from '@/lib/validations/pricing';

// GET - Récupérer un plancher/plafond par ID
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const item = await prisma.pricingFloorCeiling.findUnique({
            where: { id: params.id },
        });

        if (!item) {
            return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
        }

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error fetching floor ceiling:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la récupération' },
            { status: 500 }
        );
    }
}

// PUT - Mise à jour
export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const body = await request.json();
        const validation = FloorCeilingUpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.pricingFloorCeiling.update({
            where: { id: params.id },
            data: {
                ...(data.residenceId !== undefined && { residenceId: data.residenceId }),
                ...(data.typologyId !== undefined && { typologyId: data.typologyId }),
                ...(data.contractTypeId !== undefined && { contractTypeId: data.contractTypeId }),
                ...(data.priceFloor !== undefined && { priceFloor: data.priceFloor }),
                ...(data.priceCeiling !== undefined && { priceCeiling: data.priceCeiling }),
                ...(data.currency !== undefined && { currency: data.currency }),
                ...(data.validFrom !== undefined && { validFrom: data.validFrom ? new Date(data.validFrom) : null }),
                ...(data.validTo !== undefined && { validTo: data.validTo ? new Date(data.validTo) : null }),
            },
        });

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error updating floor ceiling:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la mise à jour' },
            { status: 500 }
        );
    }
}

// DELETE - Suppression
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        await prisma.pricingFloorCeiling.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting floor ceiling:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la suppression' },
            { status: 500 }
        );
    }
}
