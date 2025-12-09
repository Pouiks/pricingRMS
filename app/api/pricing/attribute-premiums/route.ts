import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AttributePremiumRuleCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des règles de prime/malus
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const residenceId = searchParams.get('residenceId');
        const typologyId = searchParams.get('typologyId');
        const attributeTypeId = searchParams.get('attributeTypeId');
        const isActive = searchParams.get('isActive');

        const where: Record<string, unknown> = {};
        if (residenceId) where.residenceId = residenceId;
        if (typologyId) where.typologyId = typologyId;
        if (attributeTypeId) where.attributeTypeId = attributeTypeId;
        if (isActive !== null) where.isActive = isActive === 'true';

        const items = await prisma.attributePremiumRule.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(items);
    } catch (error) {
        console.error('Error fetching attribute premium rules:', error);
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
        const validation = AttributePremiumRuleCreateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        const item = await prisma.attributePremiumRule.create({
            data: {
                label: data.label,
                attributeTypeId: data.attributeTypeId,
                contractTypeId: data.contractTypeId,
                deltaType: data.deltaType,
                deltaValue: data.deltaValue,
                currency: data.currency,
                residenceId: data.residenceId,
                typologyId: data.typologyId,
                isActive: data.isActive,
            },
        });

        return NextResponse.json(item, { status: 201 });
    } catch (error) {
        console.error('Error creating attribute premium rule:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la création' },
            { status: 500 }
        );
    }
}
