# PIM Pricing Center

Brique de tarification dynamique pour PIM (Product Information Management) permettant de gérer les prix, promotions et campagnes tarifaires pour des résidences.

## Fonctionnalités

- 📊 **Planchers / Plafonds** - Définir des limites min/max de prix par résidence, typologie et type de contrat
- ⚖️ **Primes / Malus** - Ajustements de prix basés sur les caractéristiques du logement (balcon, étage, vue...)
- 🎯 **Campagnes tarifaires** - Early Bird, offres saisonnières, flash sales
- 🏷️ **Codes promotionnels** - Codes de réduction avec limites d'utilisation
- 👥 **Programme de parrainage** - Récompenses pour parrains et filleuls
- 🧮 **Simulateur de prix** - Tester les règles en temps réel

## Stack technique

- **Framework** : Next.js 14 (App Router)
- **Language** : TypeScript
- **ORM** : Prisma
- **Base de données** : PostgreSQL
- **UI** : Tailwind CSS
- **Validation** : Zod
- **Tests** : Vitest

## Installation

### Prérequis

- Node.js 18+
- PostgreSQL 14+

### 1. Cloner et installer

```bash
git clone <repo>
cd pricing
npm install
```

### 2. Configuration

Créer un fichier `.env` à la racine :

```env
DATABASE_URL="postgresql://user:password@localhost:5432/pim_pricing?schema=public"
```

### 3. Base de données

```bash
# Générer le client Prisma
npm run db:generate

# Appliquer les migrations
npm run db:migrate

# (Optionnel) Charger les données de test
npm run db:seed

# (Optionnel) Ouvrir Prisma Studio
npm run db:studio
```

### 4. Lancer le serveur

```bash
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000)

## Structure du projet

```
├── app/
│   ├── (admin)/pricing/      # Pages du Pricing Center
│   │   ├── floor-ceiling/    # Planchers / Plafonds
│   │   ├── attribute-premiums/ # Primes / Malus
│   │   ├── campaigns/        # Campagnes
│   │   ├── promos/           # Codes promo
│   │   ├── referrals/        # Parrainage
│   │   └── simulate/         # Simulateur
│   └── api/pricing/          # API Routes
│
├── components/ui/            # Composants réutilisables
├── lib/
│   ├── pricingEngine/        # Moteur de calcul
│   ├── validations/          # Schémas Zod
│   └── prisma.ts             # Client Prisma
│
├── prisma/
│   ├── schema.prisma         # Modèles de données
│   └── seed.ts               # Données de test
│
└── docs/
    └── pricing-center.md     # Documentation détaillée
```

## Scripts disponibles

| Script | Description |
|--------|-------------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production |
| `npm run lint` | Linter ESLint |
| `npm run db:generate` | Générer le client Prisma |
| `npm run db:migrate` | Appliquer les migrations |
| `npm run db:push` | Push sans migration |
| `npm run db:seed` | Charger les données de test |
| `npm run db:studio` | Ouvrir Prisma Studio |
| `npm run test` | Lancer les tests |

## API Endpoints

### Pricing Center

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET/POST | `/api/pricing/floor-ceiling` | Planchers/Plafonds |
| GET/POST | `/api/pricing/attribute-premiums` | Primes/Malus |
| GET/POST | `/api/pricing/campaigns` | Campagnes |
| GET/POST | `/api/pricing/promocodes` | Codes promo |
| GET/POST | `/api/pricing/referrals` | Parrainage |
| POST | `/api/pricing/simulate` | Simulation de prix |

### Données de référence

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/pricing/residences` | Liste des résidences |
| GET | `/api/pricing/typologies` | Liste des typologies |

## Utilisation du moteur de calcul

```typescript
import { computePrice } from '@/lib/pricingEngine';

const result = await computePrice({
  residenceId: 'xxx',
  typologyId: 'yyy',
  contractType: 'LONG_STAY',
  baseRent: 800,
  currency: 'EUR',
  attributeCodes: ['BALCONY', 'FLOOR_HIGH'],
  promoCode: 'ECLA150',
});

console.log(result.finalPrice); // Prix final calculé
console.log(result.breakdown);  // Détail du calcul
```

## Documentation complète

Voir [docs/pricing-center.md](./docs/pricing-center.md) pour la documentation détaillée.

## Licence

MIT

