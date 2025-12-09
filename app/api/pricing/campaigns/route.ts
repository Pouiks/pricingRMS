import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PricingCampaignCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des campagnes
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const residenceId = searchParams.get('residenceId');
        const typologyId = searchParams.get('typologyId');
        const campaignTypeId = searchParams.get('campaignTypeId');
        const isActive = searchParams.get('isActive');

        const where: Record<string, unknown> = {};
        if (residenceId) where.residenceId = residenceId;
        if (typologyId) where.typologyId = typologyId;
        if (campaignTypeId) where.campaignTypeId = campaignTypeId;
        if (isActive !== null) where.isActive = isActive === 'true';

        const items = await prisma.pricingCampaign.findMany({
            where,
            include: {
                _count: { select: { promoCodes: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(items);
    } catch (error) {
        console.error('Error fetching campaigns:', error);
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
        const validation = PricingCampaignCreateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Données invalides', details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const data = validation.data;

        // Vérifier l'unicité du code
        const existing = await prisma.pricingCampaign.findUnique({
            where: { code: data.code },
        });

        if (existing) {
            return NextResponse.json(
                { error: 'Ce code de campagne existe déjà' },
                { status: 409 }
            );
        }

        const item = await prisma.pricingCampaign.create({
            data: {
                code: data.code,
                name: data.name,
                description: data.description,
                campaignTypeId: data.campaignTypeId,
                stayStart: data.stayStart ? new Date(data.stayStart) : null,
                stayEnd: data.stayEnd ? new Date(data.stayEnd) : null,
                bookingStart: data.bookingStart ? new Date(data.bookingStart) : null,
                bookingEnd: data.bookingEnd ? new Date(data.bookingEnd) : null,
                discountType: data.discountType,
                discountValue: data.discountValue,
                applyOn: data.applyOn,
                residenceId: data.residenceId,
                typologyId: data.typologyId,
                channels: data.channels,
                isActive: data.isActive,
            },
        });

        return NextResponse.json(item, { status: 201 });
    } catch (error) {
        console.error('Error creating campaign:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la création' },
            { status: 500 }
        );
    }
}
