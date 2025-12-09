import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PricingCampaignUpdateSchema } from '@/lib/validations/pricing';

// GET - Récupérer une campagne par ID
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const item = await prisma.pricingCampaign.findUnique({
            where: { id: params.id },
            include: {
                promoCodes: true,
            },
        });

        if (!item) {
            return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
        }

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error fetching campaign:', error);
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
        const validation = PricingCampaignUpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.pricingCampaign.update({
            where: { id: params.id },
            data: {
                ...(data.name !== undefined && { name: data.name }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.campaignTypeId !== undefined && { campaignTypeId: data.campaignTypeId }),
                ...(data.stayStart !== undefined && { stayStart: data.stayStart ? new Date(data.stayStart) : null }),
                ...(data.stayEnd !== undefined && { stayEnd: data.stayEnd ? new Date(data.stayEnd) : null }),
                ...(data.bookingStart !== undefined && { bookingStart: data.bookingStart ? new Date(data.bookingStart) : null }),
                ...(data.bookingEnd !== undefined && { bookingEnd: data.bookingEnd ? new Date(data.bookingEnd) : null }),
                ...(data.discountType !== undefined && { discountType: data.discountType }),
                ...(data.discountValue !== undefined && { discountValue: data.discountValue }),
                ...(data.applyOn !== undefined && { applyOn: data.applyOn }),
                ...(data.residenceId !== undefined && { residenceId: data.residenceId }),
                ...(data.typologyId !== undefined && { typologyId: data.typologyId }),
                ...(data.channels !== undefined && { channels: data.channels }),
                ...(data.isActive !== undefined && { isActive: data.isActive }),
            },
        });

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error updating campaign:', error);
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
        await prisma.pricingCampaign.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting campaign:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la suppression' },
            { status: 500 }
        );
    }
}
