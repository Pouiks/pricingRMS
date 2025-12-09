import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AttributeTypeCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des types d'attributs
export async function GET() {
  try {
    const items = await prisma.attributeType.findMany({
      where: { isActive: true },
      orderBy: { label: 'asc' },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching attribute types:', error);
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
    const validation = AttributeTypeCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Vérifier l'unicité
    const existing = await prisma.attributeType.findFirst({
      where: { OR: [{ id: data.id }, { code: data.code }] },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Ce type d\'attribut existe déjà' },
        { status: 409 }
      );
    }

    const item = await prisma.attributeType.create({ data });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating attribute type:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}

