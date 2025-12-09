import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - Liste des types d'attributs actifs (pour le simulateur)
export async function GET() {
    try {
        // Retourner les types d'attributs de la table de référence
        const attributeTypes = await prisma.attributeType.findMany({
            where: { isActive: true },
            select: {
                id: true,
                code: true,
                label: true,
            },
            orderBy: { label: 'asc' },
        });

        // Mapper pour compatibilité avec le simulateur
        const result = attributeTypes.map(at => ({
            attributeTypeId: at.id,
            code: at.code,
            label: at.label,
        }));

        return NextResponse.json(result);
    } catch (error) {
        console.error('Error fetching attribute types:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la récupération' },
            { status: 500 }
        );
    }
}
