import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AttributeTypeCreateSchema } from '@/lib/validations/pricing';

// GET - Liste des types d'attributs
export async function GET() {
  try {
    const items = await prisma.attributeType.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching attribute types:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération' },
      { status: 500 }
    );
  }
}

// POST - Création d'un type d'attribut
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

    const item = await prisma.attributeType.upsert({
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
    console.error('Error creating attribute type:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}

// POST /api/pricing/reference/attribute-types/bulk - Import en masse
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    if (!Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Un tableau est attendu' },
        { status: 400 }
      );
    }

    const results = [];
    for (const item of body) {
      const validation = AttributeTypeCreateSchema.safeParse(item);
      if (validation.success) {
        const created = await prisma.attributeType.upsert({
          where: { id: validation.data.id },
          update: validation.data,
          create: validation.data,
        });
        results.push(created);
      }
    }

    return NextResponse.json({ created: results.length, items: results });
  } catch (error) {
    console.error('Error bulk creating attribute types:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'import' },
      { status: 500 }
    );
  }
}

