import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { CampaignTypeCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des types de campagne
export async function GET() {
  try {
    const items = await prisma.campaignType.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching campaign types:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération' },
      { status: 500 }
    );
  }
}

// POST - Création d'un type de campagne
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = CampaignTypeCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const data = validation.data;

    const item = await prisma.campaignType.upsert({
      where: { id: data.id },
      update: {
        code: data.code,
        label: data.label,
        description: data.description,
        isActive: data.isActive,
      },
      create: {
        id: data.id,
        code: data.code,
        label: data.label,
        description: data.description,
        isActive: data.isActive,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating campaign type:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}

