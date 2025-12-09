import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PromoCodeCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des codes promo
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get('campaignId');
    const isActive = searchParams.get('isActive');
    const code = searchParams.get('code');

    const where: Record<string, unknown> = {};
    if (campaignId) where.campaignId = campaignId;
    if (isActive !== null) where.isActive = isActive === 'true';
    if (code) where.code = { contains: code, mode: 'insensitive' };

    const items = await prisma.promoCode.findMany({
      where,
      include: {
        campaign: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching promo codes:', error);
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
    const validation = PromoCodeCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Vérifier l'unicité du code
    const existing = await prisma.promoCode.findUnique({
      where: { code: data.code },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Ce code promo existe déjà' },
        { status: 409 }
      );
    }

    const item = await prisma.promoCode.create({
      data: {
        code: data.code,
        description: data.description,
        campaignId: data.campaignId,
        discountType: data.discountType,
        discountValue: data.discountValue,
        applyOn: data.applyOn,
        maxGlobalUsage: data.maxGlobalUsage,
        maxUsagePerUser: data.maxUsagePerUser,
        validFrom: data.validFrom ? new Date(data.validFrom) : null,
        validTo: data.validTo ? new Date(data.validTo) : null,
        isCombinable: data.isCombinable,
        isActive: data.isActive,
      },
      include: {
        campaign: { select: { id: true, code: true, name: true } },
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating promo code:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}

