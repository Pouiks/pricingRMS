# Pricing Center - Documentation

## Vue d'ensemble

Le **Pricing Center** est une brique du PIM permettant de gérer la tarification dynamique des logements. Il offre :

- **Planchers / Plafonds** : limites min/max par résidence, typologie et type de contrat
- **Primes / Malus** : ajustements de prix basés sur les attributs du logement
- **Campagnes tarifaires** : offres promotionnelles (early bird, saisonnier, flash...)
- **Codes promotionnels** : codes de réduction avec limites d'utilisation
- **Programme de parrainage** : récompenses pour parrains et filleuls
- **Simulateur de prix** : outil de test des règles de tarification

---

## Architecture

```
app/
├── (admin)/pricing/           # Pages UI admin
│   ├── layout.tsx             # Layout avec navigation
│   ├── page.tsx               # Dashboard
│   ├── floor-ceiling/         # Gestion planchers/plafonds
│   ├── attribute-premiums/    # Gestion primes/malus
│   ├── campaigns/             # Gestion campagnes
│   ├── promos/                # Gestion codes promo
│   ├── referrals/             # Gestion parrainage
│   └── simulate/              # Simulateur de prix
│
├── api/pricing/               # API Routes
│   ├── floor-ceiling/
│   ├── attribute-premiums/
│   ├── campaigns/
│   ├── promocodes/
│   ├── referrals/
│   ├── simulate/
│   ├── residences/
│   └── typologies/

lib/
├── pricingEngine/             # Moteur de calcul
│   ├── types.ts               # Types TypeScript
│   ├── computePrice.ts        # Fonction principale
│   └── index.ts
│
├── validations/
│   └── pricing.ts             # Schémas Zod
│
└── prisma.ts                  # Client Prisma singleton

prisma/
├── schema.prisma              # Modèles de données
└── seed.ts                    # Données de test
```

---

## Modèles de données

### PricingFloorCeiling
Définit les limites de prix (min/max) pour une combinaison résidence + typologie + type de contrat.

| Champ | Type | Description |
|-------|------|-------------|
| residenceId | String | ID de la résidence |
| typologyId | String | ID de la typologie |
| contractType | Enum | LONG_STAY, SHORT_STAY, BOTH |
| priceFloor | Decimal? | Prix minimum (plancher) |
| priceCeiling | Decimal? | Prix maximum (plafond) |
| validFrom | DateTime? | Date de début de validité |
| validTo | DateTime? | Date de fin de validité |

### AttributePremiumRule
Ajustements de prix basés sur les caractéristiques du logement.

| Champ | Type | Description |
|-------|------|-------------|
| label | String | Libellé de la règle |
| attributeCode | String | Code de l'attribut (ex: BALCONY) |
| appliesToContract | Enum | Type de contrat concerné |
| deltaType | Enum | FIXED ou PERCENT |
| deltaValue | Decimal | Valeur (+50 ou +5%) |
| residenceId | String? | Scope optionnel |
| typologyId | String? | Scope optionnel |

### PricingCampaign
Campagnes promotionnelles avec fenêtres de réservation et séjour.

| Champ | Type | Description |
|-------|------|-------------|
| code | String | Code unique (EARLY_BIRD_2025) |
| campaignType | Enum | EARLY_BIRD, SEASONAL, FLASH, OTHER |
| bookingStart/End | DateTime? | Fenêtre de réservation |
| stayStart/End | DateTime? | Fenêtre de séjour |
| discountType | Enum | FIXED ou PERCENT |
| discountValue | Decimal | Valeur de réduction |
| applyOn | Enum | RENT, FEES, DEPOSIT, TOTAL |

### PromoCode
Codes promotionnels avec limites d'utilisation.

| Champ | Type | Description |
|-------|------|-------------|
| code | String | Code unique (ECLA150) |
| campaignId | String? | Lien vers campagne (optionnel) |
| maxGlobalUsage | Int? | Limite globale |
| maxUsagePerUser | Int? | Limite par utilisateur |
| currentUsage | Int | Compteur d'utilisation |
| isCombinable | Boolean | Cumulable avec campagnes |

### ReferralProgram
Programme de parrainage avec récompenses pour parrain et filleul.

| Champ | Type | Description |
|-------|------|-------------|
| code | String | Code du programme |
| rewardFilleulType | Enum | FIXED ou PERCENT |
| rewardFilleulValue | Decimal | Récompense filleul |
| rewardFilleulMonths | Int? | Nombre de mois |
| rewardParrainType | Enum | FIXED ou PERCENT |
| rewardParrainValue | Decimal | Récompense parrain |
| rewardParrainOccurrences | Int? | Nombre de loyers |

---

## Moteur de calcul

### Ordre d'application des règles

Le moteur `computePrice` applique les règles dans cet ordre :

1. **Prix de base** (baseRent)
2. **Primes / Malus** (AttributePremiumRule) - additifs ou multiplicatifs
3. **Campagnes** (PricingCampaign) - première campagne valide
4. **Code promo** (PromoCode) - si valide et non déjà appliqué
5. **Parrainage** (ReferralProgram) - si contexte filleul/parrain
6. **Plancher / Plafond** (PricingFloorCeiling) - clamp final

### Utilisation

```typescript
import { computePrice } from '@/lib/pricingEngine';

const result = await computePrice({
  residenceId: 'xxx',
  typologyId: 'yyy',
  contractType: 'LONG_STAY',
  baseRent: 800,
  currency: 'EUR',
  stayStart: new Date('2025-09-01'),
  bookingDate: new Date(),
  attributeCodes: ['BALCONY', 'FLOOR_HIGH'],
  promoCode: 'ECLA150',
});

// Résultat
{
  finalPrice: 720,
  currency: 'EUR',
  breakdown: [
    { label: 'Prix de base', type: 'BASE', amount: 800 },
    { label: 'Balcon', type: 'ATTRIBUTE', amount: 50 },
    { label: 'Étage élevé', type: 'ATTRIBUTE', amount: 30 },
    { label: 'Code promo: ECLA150', type: 'PROMO', amount: -150 },
    { label: 'Ajustement plancher', type: 'FLOOR_CEILING', amount: -10 }
  ],
  appliedRules: {
    attributes: ['BALCONY', 'FLOOR_HIGH'],
    promoCode: 'ECLA150',
    floorCeiling: { priceFloor: 720, priceCeiling: 960 }
  }
}
```

---

## API Routes

### Floor/Ceiling
```
GET    /api/pricing/floor-ceiling
POST   /api/pricing/floor-ceiling
GET    /api/pricing/floor-ceiling/:id
PUT    /api/pricing/floor-ceiling/:id
DELETE /api/pricing/floor-ceiling/:id
```

### Attribute Premiums
```
GET    /api/pricing/attribute-premiums
POST   /api/pricing/attribute-premiums
GET    /api/pricing/attribute-premiums/:id
PUT    /api/pricing/attribute-premiums/:id
DELETE /api/pricing/attribute-premiums/:id
GET    /api/pricing/attribute-premiums/codes  # Liste codes uniques
```

### Campaigns
```
GET    /api/pricing/campaigns
POST   /api/pricing/campaigns
GET    /api/pricing/campaigns/:id
PUT    /api/pricing/campaigns/:id
DELETE /api/pricing/campaigns/:id
```

### Promo Codes
```
GET    /api/pricing/promocodes
POST   /api/pricing/promocodes
GET    /api/pricing/promocodes/:id
PUT    /api/pricing/promocodes/:id
DELETE /api/pricing/promocodes/:id
```

### Referrals
```
GET    /api/pricing/referrals
POST   /api/pricing/referrals
GET    /api/pricing/referrals/:id
PUT    /api/pricing/referrals/:id
DELETE /api/pricing/referrals/:id
```

### Simulation
```
POST   /api/pricing/simulate
```

### Données de référence
```
GET    /api/pricing/residences
GET    /api/pricing/typologies?residenceId=xxx
```

---

## Installation et démarrage

### 1. Variables d'environnement

Créer un fichier `.env` :

```env
DATABASE_URL="postgresql://user:password@localhost:5432/pim_pricing?schema=public"
```

### 2. Installation des dépendances

```bash
npm install
```

### 3. Configuration de la base de données

```bash
# Générer le client Prisma
npx prisma generate

# Appliquer les migrations
npx prisma migrate dev --name init

# Charger les données de test
npx prisma db seed
```

### 4. Lancer le serveur de développement

```bash
npm run dev
```

L'application sera disponible sur `http://localhost:3000`

---

## Ajouter une nouvelle règle

### Nouvelle règle de prime/malus

1. Aller dans **Pricing > Primes / Malus**
2. Cliquer sur **Nouvelle règle**
3. Remplir :
   - Code attribut (existant ou personnalisé)
   - Libellé
   - Type de contrat concerné
   - Type d'ajustement (fixe ou %)
   - Valeur (positive = prime, négative = malus)
   - Scope optionnel (résidence/typologie)
4. Sauvegarder

### Nouvelle campagne

1. Aller dans **Pricing > Campagnes**
2. Cliquer sur **Nouvelle campagne**
3. Remplir :
   - Code unique et nom
   - Type (Early Bird, Saisonnière, Flash...)
   - Fenêtres de réservation et/ou séjour
   - Type et valeur de réduction
   - Scope optionnel

---

## Évolutions futures

- [ ] Support multi-devises avec conversion
- [ ] Règles combinables (plusieurs campagnes)
- [ ] Historique des prix calculés
- [ ] Export/Import des règles (CSV/JSON)
- [ ] Intégration IA pour suggestions de prix
- [ ] Yield management dynamique
- [ ] Tests A/B sur les promotions

