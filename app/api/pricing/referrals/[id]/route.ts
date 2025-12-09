import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ReferralProgramUpdateSchema } from '@/lib/validations/pricing';

// GET - Récupérer un programme par ID
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const item = await prisma.referralProgram.findUnique({
            where: { id: params.id },
        });

        if (!item) {
            return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
        }

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error fetching referral program:', error);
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
        const validation = ReferralProgramUpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.referralProgram.update({
            where: { id: params.id },
            data: {
                ...(data.name !== undefined && { name: data.name }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.startDate !== undefined && { startDate: data.startDate ? new Date(data.startDate) : null }),
                ...(data.endDate !== undefined && { endDate: data.endDate ? new Date(data.endDate) : null }),
                ...(data.residenceId !== undefined && { residenceId: data.residenceId }),
                ...(data.typologyId !== undefined && { typologyId: data.typologyId }),
                ...(data.rewardFilleulType !== undefined && { rewardFilleulType: data.rewardFilleulType }),
                ...(data.rewardFilleulValue !== undefined && { rewardFilleulValue: data.rewardFilleulValue }),
                ...(data.rewardFilleulMonths !== undefined && { rewardFilleulMonths: data.rewardFilleulMonths }),
                ...(data.rewardParrainType !== undefined && { rewardParrainType: data.rewardParrainType }),
                ...(data.rewardParrainValue !== undefined && { rewardParrainValue: data.rewardParrainValue }),
                ...(data.rewardParrainOccurrences !== undefined && { rewardParrainOccurrences: data.rewardParrainOccurrences }),
                ...(data.isActive !== undefined && { isActive: data.isActive }),
            },
        });

        return NextResponse.json(item);
    } catch (error) {
        console.error('Error updating referral program:', error);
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
        await prisma.referralProgram.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting referral program:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la suppression' },
            { status: 500 }
        );
    }
}
