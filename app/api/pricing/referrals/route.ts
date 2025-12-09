import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ReferralProgramCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des programmes de parrainage
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const residenceId = searchParams.get('residenceId');
        const typologyId = searchParams.get('typologyId');
        const isActive = searchParams.get('isActive');

        const where: Record<string, unknown> = {};
        if (residenceId) where.residenceId = residenceId;
        if (typologyId) where.typologyId = typologyId;
        if (isActive !== null) where.isActive = isActive === 'true';

        const items = await prisma.referralProgram.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(items);
    } catch (error) {
        console.error('Error fetching referral programs:', error);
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
        const validation = ReferralProgramCreateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        // Vérifier l'unicité du code
        const existing = await prisma.referralProgram.findUnique({
            where: { code: data.code },
        });

        if (existing) {
            return NextResponse.json(
                { error: 'Ce code de programme existe déjà' },
                { status: 409 }
            );
        }

        const item = await prisma.referralProgram.create({
            data: {
                code: data.code,
                name: data.name,
                description: data.description,
                startDate: data.startDate ? new Date(data.startDate) : null,
                endDate: data.endDate ? new Date(data.endDate) : null,
                residenceId: data.residenceId,
                typologyId: data.typologyId,
                rewardFilleulType: data.rewardFilleulType,
                rewardFilleulValue: data.rewardFilleulValue,
                rewardFilleulMonths: data.rewardFilleulMonths,
                rewardParrainType: data.rewardParrainType,
                rewardParrainValue: data.rewardParrainValue,
                rewardParrainOccurrences: data.rewardParrainOccurrences,
                isActive: data.isActive,
            },
        });

        return NextResponse.json(item, { status: 201 });
    } catch (error) {
        console.error('Error creating referral program:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la création' },
            { status: 500 }
        );
    }
}
