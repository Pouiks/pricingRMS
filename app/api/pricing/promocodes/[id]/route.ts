import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PromoCodeUpdateSchema } from '@/lib/validations/pricing';

// GET - Récupérer un code promo par ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const item = await prisma.promoCode.findUnique({
      where: { id: params.id },
      include: {
        campaign: { select: { id: true, code: true, name: true } },
      },
    });

    if (!item) {
      return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error('Error fetching promo code:', error);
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
    const validation = PromoCodeUpdateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const data = validation.data;

    const item = await prisma.promoCode.update({
      where: { id: params.id },
      data: {
        ...(data.description !== undefined && { description: data.description }),
        ...(data.campaignId !== undefined && { campaignId: data.campaignId }),
        ...(data.discountType !== undefined && { discountType: data.discountType }),
        ...(data.discountValue !== undefined && { discountValue: data.discountValue }),
        ...(data.applyOn !== undefined && { applyOn: data.applyOn }),
        ...(data.maxGlobalUsage !== undefined && { maxGlobalUsage: data.maxGlobalUsage }),
        ...(data.maxUsagePerUser !== undefined && { maxUsagePerUser: data.maxUsagePerUser }),
        ...(data.validFrom !== undefined && { validFrom: data.validFrom ? new Date(data.validFrom) : null }),
        ...(data.validTo !== undefined && { validTo: data.validTo ? new Date(data.validTo) : null }),
        ...(data.isCombinable !== undefined && { isCombinable: data.isCombinable }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        campaign: { select: { id: true, code: true, name: true } },
      },
    });

    return NextResponse.json(item);
  } catch (error) {
    console.error('Error updating promo code:', error);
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
    await prisma.promoCode.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting promo code:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression' },
      { status: 500 }
    );
  }
}

