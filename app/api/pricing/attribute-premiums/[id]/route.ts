import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AttributePremiumRuleUpdateSchema } from '@/lib/validations/pricing';

// GET - Récupérer une règle par ID
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const item = await prisma.attributePremiumRule.findUnique({
            where: { id: params.id },
        });

        if (!item) {
            return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
        }

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error fetching attribute premium rule:', error);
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
        const validation = AttributePremiumRuleUpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.attributePremiumRule.update({
            where: { id: params.id },
            data: {
                ...(data.label !== undefined && { label: data.label }),
                ...(data.attributeTypeId !== undefined && { attributeTypeId: data.attributeTypeId }),
                ...(data.contractTypeId !== undefined && { contractTypeId: data.contractTypeId }),
                ...(data.deltaType !== undefined && { deltaType: data.deltaType }),
                ...(data.deltaValue !== undefined && { deltaValue: data.deltaValue }),
                ...(data.currency !== undefined && { currency: data.currency }),
                ...(data.residenceId !== undefined && { residenceId: data.residenceId }),
                ...(data.typologyId !== undefined && { typologyId: data.typologyId }),
                ...(data.isActive !== undefined && { isActive: data.isActive }),
            },
        });

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error updating attribute premium rule:', error);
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
        await prisma.attributePremiumRule.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting attribute premium rule:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la suppression' },
            { status: 500 }
        );
    }
}
