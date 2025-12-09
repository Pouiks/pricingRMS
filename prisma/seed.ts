import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Pricing Center (système basé sur IDs)...');

  // ==========================================================================
  // TABLES DE CORRESPONDANCE
  // ==========================================================================

  // Types de contrats
  console.log('📝 Création des types de contrats...');
  const contractTypes = [
    { id: 'CT-LONG', code: 'LONG_STAY', label: 'Long séjour', description: 'Location de 12 mois ou plus' },
    { id: 'CT-SHORT', code: 'SHORT_STAY', label: 'Court séjour', description: 'Location de moins de 12 mois' },
  ];

  for (const ct of contractTypes) {
    await prisma.contractType.upsert({
      where: { id: ct.id },
      update: {},
      create: ct,
    });
  }
  console.log('✅ Types de contrats créés');

  // Types de campagnes
  console.log('📝 Création des types de campagnes...');
  const campaignTypes = [
    { id: 'CAMP-EB', code: 'EARLY_BIRD', label: 'Early Bird', description: 'Réservation anticipée' },
    { id: 'CAMP-SEAS', code: 'SEASONAL', label: 'Saisonnière', description: 'Offre saisonnière' },
    { id: 'CAMP-FLASH', code: 'FLASH', label: 'Flash', description: 'Offre limitée dans le temps' },
    { id: 'CAMP-OTHER', code: 'OTHER', label: 'Autre', description: 'Autre type de campagne' },
  ];

  for (const camp of campaignTypes) {
    await prisma.campaignType.upsert({
      where: { id: camp.id },
      update: {},
      create: camp,
    });
  }
  console.log('✅ Types de campagnes créés');

  // Types d'attributs (caractéristiques logements)
  console.log('📝 Création des types d\'attributs...');
  const attributeTypes = [
    { id: 'ATTR-FLOOR-HIGH', code: 'FLOOR_HIGH', label: 'Étage élevé (+5ème)', description: 'Appartement en étage élevé' },
    { id: 'ATTR-FLOOR-LOW', code: 'FLOOR_LOW', label: 'Rez-de-chaussée', description: 'Appartement en RDC' },
    { id: 'ATTR-VIEW-SEA', code: 'VIEW_SEA', label: 'Vue mer', description: 'Vue sur la mer' },
    { id: 'ATTR-VIEW-CITY', code: 'VIEW_CITY', label: 'Vue ville', description: 'Vue sur la ville' },
    { id: 'ATTR-VIEW-GARDEN', code: 'VIEW_GARDEN', label: 'Vue jardin', description: 'Vue sur jardin/verdure' },
    { id: 'ATTR-BALCONY', code: 'BALCONY', label: 'Balcon', description: 'Appartement avec balcon' },
    { id: 'ATTR-TERRACE', code: 'TERRACE', label: 'Terrasse', description: 'Appartement avec terrasse' },
    { id: 'ATTR-PARKING', code: 'PARKING', label: 'Parking', description: 'Place de parking incluse' },
    { id: 'ATTR-CLIM', code: 'CLIMATISATION', label: 'Climatisation', description: 'Climatisation incluse' },
    { id: 'ATTR-PREMIUM', code: 'FURNISHED_PREMIUM', label: 'Mobilier premium', description: 'Mobilier haut de gamme' },
    { id: 'ATTR-QUIET', code: 'QUIET', label: 'Calme', description: 'Appartement côté cour' },
    { id: 'ATTR-PMR', code: 'ACCESSIBILITY', label: 'Accessibilité PMR', description: 'Accessible PMR' },
  ];

  for (const attr of attributeTypes) {
    await prisma.attributeType.upsert({
      where: { id: attr.id },
      update: {},
      create: attr,
    });
  }
  console.log('✅ Types d\'attributs créés');

  // ==========================================================================
  // RÈGLES DE TARIFICATION
  // ==========================================================================

  // IDs fictifs de résidences/typologies (comme si ils venaient du PIM)
  const RES_PARIS = 'RES-PARIS-01';
  const RES_LYON = 'RES-LYON-01';
  const TYP_STUDIO_PARIS = 'TYP-STUDIO-PARIS-01';
  const TYP_T2_PARIS = 'TYP-T2-PARIS-01';
  const TYP_STUDIO_LYON = 'TYP-STUDIO-LYON-01';

  // Planchers / Plafonds
  console.log('📝 Création des règles plancher/plafond...');
  await prisma.pricingFloorCeiling.upsert({
    where: { id: 'FLOOR-PARIS-STUDIO' },
    update: {},
    create: {
      id: 'FLOOR-PARIS-STUDIO',
      residenceId: RES_PARIS,
      typologyId: TYP_STUDIO_PARIS,
      contractTypeId: 'CT-LONG',
      priceFloor: 600,
      priceCeiling: 900,
      currency: 'EUR',
    },
  });

  await prisma.pricingFloorCeiling.upsert({
    where: { id: 'FLOOR-PARIS-T2' },
    update: {},
    create: {
      id: 'FLOOR-PARIS-T2',
      residenceId: RES_PARIS,
      typologyId: TYP_T2_PARIS,
      contractTypeId: 'CT-LONG',
      priceFloor: 850,
      priceCeiling: 1200,
      currency: 'EUR',
    },
  });

  await prisma.pricingFloorCeiling.upsert({
    where: { id: 'FLOOR-LYON-STUDIO' },
    update: {},
    create: {
      id: 'FLOOR-LYON-STUDIO',
      residenceId: RES_LYON,
      typologyId: TYP_STUDIO_LYON,
      contractTypeId: 'CT-LONG',
      priceFloor: 500,
      priceCeiling: 750,
      currency: 'EUR',
    },
  });
  console.log('✅ Règles plancher/plafond créées');

  // Primes / Malus par attributs
  console.log('📝 Création des règles de prime/malus par attribut...');
  const attributeRules = [
    // Règles globales (tous contrats, toutes résidences)
    { id: 'RULE-BALCONY', label: 'Prime balcon', attributeTypeId: 'ATTR-BALCONY', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 30, currency: 'EUR' },
    { id: 'RULE-TERRACE', label: 'Prime terrasse', attributeTypeId: 'ATTR-TERRACE', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 50, currency: 'EUR' },
    { id: 'RULE-FLOOR-HIGH', label: 'Prime étage élevé', attributeTypeId: 'ATTR-FLOOR-HIGH', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 40, currency: 'EUR' },
    { id: 'RULE-FLOOR-LOW', label: 'Malus RDC', attributeTypeId: 'ATTR-FLOOR-LOW', contractTypeId: '*', deltaType: 'FIXED', deltaValue: -25, currency: 'EUR' },
    { id: 'RULE-VIEW-SEA', label: 'Prime vue mer', attributeTypeId: 'ATTR-VIEW-SEA', contractTypeId: '*', deltaType: 'PERCENT', deltaValue: 8, currency: null },
    { id: 'RULE-VIEW-CITY', label: 'Prime vue ville', attributeTypeId: 'ATTR-VIEW-CITY', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 20, currency: 'EUR' },
    { id: 'RULE-VIEW-GARDEN', label: 'Prime vue jardin', attributeTypeId: 'ATTR-VIEW-GARDEN', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 15, currency: 'EUR' },
    { id: 'RULE-PARKING', label: 'Prime parking', attributeTypeId: 'ATTR-PARKING', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 60, currency: 'EUR' },
    { id: 'RULE-CLIM', label: 'Prime climatisation', attributeTypeId: 'ATTR-CLIM', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 25, currency: 'EUR' },
    { id: 'RULE-PREMIUM', label: 'Prime mobilier premium', attributeTypeId: 'ATTR-PREMIUM', contractTypeId: '*', deltaType: 'PERCENT', deltaValue: 5, currency: null },
    { id: 'RULE-QUIET', label: 'Prime calme', attributeTypeId: 'ATTR-QUIET', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 20, currency: 'EUR' },
    { id: 'RULE-PMR', label: 'Neutralité PMR', attributeTypeId: 'ATTR-PMR', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 0, currency: 'EUR' },
    
    // Règle spécifique à une résidence
    { id: 'RULE-BALCONY-PARIS', label: 'Prime balcon (Paris)', attributeTypeId: 'ATTR-BALCONY', contractTypeId: '*', deltaType: 'FIXED', deltaValue: 45, currency: 'EUR', residenceId: RES_PARIS },
  ];

  for (const rule of attributeRules) {
    await prisma.attributePremiumRule.upsert({
      where: { id: rule.id },
      update: {},
      create: {
        id: rule.id,
        label: rule.label,
        attributeTypeId: rule.attributeTypeId,
        contractTypeId: rule.contractTypeId,
        deltaType: rule.deltaType,
        deltaValue: rule.deltaValue,
        currency: rule.currency,
        residenceId: rule.residenceId || null,
        typologyId: null,
        isActive: true,
      },
    });
  }
  console.log('✅ Règles de prime/malus créées');

  // Campagnes tarifaires
  console.log('📝 Création des campagnes tarifaires...');
  
  const now = new Date();
  const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const threeMonthsFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const sixMonthsFromNow = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
  const nextYear = new Date(now.getFullYear() + 1, 0, 1);

  await prisma.pricingCampaign.upsert({
    where: { code: 'EARLY-BIRD-2025' },
    update: {},
    create: {
      code: 'EARLY-BIRD-2025',
      name: 'Early Bird Rentrée 2025',
      description: 'Réservez tôt pour la rentrée 2025 et bénéficiez de -10%',
      campaignTypeId: 'CAMP-EB',
      stayStart: new Date('2025-09-01'),
      stayEnd: new Date('2026-08-31'),
      bookingStart: oneMonthAgo,
      bookingEnd: threeMonthsFromNow,
      discountType: 'PERCENT',
      discountValue: 10,
      applyOn: 'RENT',
      isActive: true,
    },
  });

  await prisma.pricingCampaign.upsert({
    where: { code: 'SUMMER-2025' },
    update: {},
    create: {
      code: 'SUMMER-2025',
      name: 'Offre été 2025',
      description: 'Location courte durée été 2025',
      campaignTypeId: 'CAMP-SEAS',
      stayStart: new Date('2025-06-01'),
      stayEnd: new Date('2025-08-31'),
      bookingStart: now,
      bookingEnd: sixMonthsFromNow,
      discountType: 'FIXED',
      discountValue: 100,
      applyOn: 'RENT',
      isActive: true,
    },
  });

  await prisma.pricingCampaign.upsert({
    where: { code: 'FLASH-DEC' },
    update: {},
    create: {
      code: 'FLASH-DEC',
      name: 'Flash Décembre',
      description: 'Offre flash du mois de décembre',
      campaignTypeId: 'CAMP-FLASH',
      bookingStart: new Date('2024-12-01'),
      bookingEnd: new Date('2024-12-31'),
      discountType: 'PERCENT',
      discountValue: 15,
      applyOn: 'RENT',
      isActive: true,
    },
  });
  console.log('✅ Campagnes tarifaires créées');

  // Codes promos
  console.log('📝 Création des codes promos...');
  await prisma.promoCode.upsert({
    where: { code: 'ECLA150' },
    update: {},
    create: {
      code: 'ECLA150',
      description: 'Code promo 150€ offerts',
      discountType: 'FIXED',
      discountValue: 150,
      applyOn: 'RENT',
      maxGlobalUsage: 100,
      maxUsagePerUser: 1,
      validFrom: now,
      validTo: nextYear,
      isCombinable: false,
      isActive: true,
    },
  });

  await prisma.promoCode.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      description: 'Bienvenue - 10% de réduction',
      discountType: 'PERCENT',
      discountValue: 10,
      applyOn: 'RENT',
      maxGlobalUsage: null,
      maxUsagePerUser: 1,
      validFrom: now,
      validTo: nextYear,
      isCombinable: true,
      isActive: true,
    },
  });

  await prisma.promoCode.upsert({
    where: { code: 'VIP50' },
    update: {},
    create: {
      code: 'VIP50',
      description: 'Code VIP - 50€ offerts',
      discountType: 'FIXED',
      discountValue: 50,
      applyOn: 'RENT',
      maxGlobalUsage: 10,
      maxUsagePerUser: 1,
      isCombinable: true,
      isActive: true,
    },
  });
  console.log('✅ Codes promos créés');

  // Programmes de parrainage
  console.log('📝 Création des programmes de parrainage...');
  await prisma.referralProgram.upsert({
    where: { code: 'PARRAIN-2025' },
    update: {},
    create: {
      code: 'PARRAIN-2025',
      name: 'Programme Parrainage 2025',
      description: 'Parrainez un ami et recevez tous les deux une réduction',
      startDate: now,
      endDate: nextYear,
      rewardFilleulType: 'FIXED',
      rewardFilleulValue: 100,
      rewardFilleulMonths: 1,
      rewardParrainType: 'FIXED',
      rewardParrainValue: 100,
      rewardParrainOccurrences: 1,
      isActive: true,
    },
  });

  await prisma.referralProgram.upsert({
    where: { code: 'PARRAIN-PREMIUM' },
    update: {},
    create: {
      code: 'PARRAIN-PREMIUM',
      name: 'Parrainage Premium',
      description: 'Programme de parrainage premium avec réductions plus élevées',
      startDate: now,
      endDate: nextYear,
      residenceId: RES_PARIS,
      rewardFilleulType: 'PERCENT',
      rewardFilleulValue: 5,
      rewardFilleulMonths: 3,
      rewardParrainType: 'FIXED',
      rewardParrainValue: 150,
      rewardParrainOccurrences: 2,
      isActive: true,
    },
  });
  console.log('✅ Programmes de parrainage créés');

  console.log('');
  console.log('🎉 Seeding terminé avec succès !');
  console.log('');
  console.log('📋 Résumé des IDs à utiliser pour les tests :');
  console.log('   Résidences:');
  console.log('   - RES-PARIS-01 (Paris)');
  console.log('   - RES-LYON-01 (Lyon)');
  console.log('');
  console.log('   Typologies:');
  console.log('   - TYP-STUDIO-PARIS-01 (Studio Paris)');
  console.log('   - TYP-T2-PARIS-01 (T2 Paris)');
  console.log('   - TYP-STUDIO-LYON-01 (Studio Lyon)');
  console.log('');
  console.log('   Types de contrat:');
  console.log('   - CT-LONG (Long séjour)');
  console.log('   - CT-SHORT (Court séjour)');
  console.log('');
  console.log('   Attributs (IDs):');
  console.log('   - ATTR-BALCONY, ATTR-TERRACE, ATTR-FLOOR-HIGH, ATTR-FLOOR-LOW');
  console.log('   - ATTR-VIEW-SEA, ATTR-VIEW-CITY, ATTR-VIEW-GARDEN');
  console.log('   - ATTR-PARKING, ATTR-CLIM, ATTR-PREMIUM, ATTR-QUIET, ATTR-PMR');
  console.log('');
  console.log('   Codes promo:');
  console.log('   - ECLA150 (150€ offerts)');
  console.log('   - WELCOME10 (10% de réduction)');
  console.log('   - VIP50 (50€ offerts)');
  console.log('');
  console.log('   Programmes parrainage:');
  console.log('   - PARRAIN-2025');
  console.log('   - PARRAIN-PREMIUM (Paris uniquement)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
