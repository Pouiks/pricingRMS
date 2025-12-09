import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ContractTypeCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des types de contrats
export async function GET() {
  try {
    const items = await prisma.contractType.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching contract types:', error);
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
    const validation = ContractTypeCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Vérifier l'unicité du code
    const existing = await prisma.contractType.findFirst({
      where: { OR: [{ id: data.id }, { code: data.code }] },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Ce type de contrat existe déjà' },
        { status: 409 }
      );
    }

    const item = await prisma.contractType.create({ data });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating contract type:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}

