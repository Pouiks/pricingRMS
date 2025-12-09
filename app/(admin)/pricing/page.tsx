import Link from 'next/link';
import prisma from '@/lib/prisma';

async function getStats() {
  const [
    floorCeilingCount,
    attributeRulesCount,
    campaignsCount,
    promoCodesCount,
    referralProgramsCount,
  ] = await Promise.all([
    prisma.pricingFloorCeiling.count(),
    prisma.attributePremiumRule.count({ where: { isActive: true } }),
    prisma.pricingCampaign.count({ where: { isActive: true } }),
    prisma.promoCode.count({ where: { isActive: true } }),
    prisma.referralProgram.count({ where: { isActive: true } }),
  ]);

  return {
    floorCeilingCount,
    attributeRulesCount,
    campaignsCount,
    promoCodesCount,
    referralProgramsCount,
  };
}

const statCards = [
  {
    name: 'Planchers / Plafonds',
    href: '/pricing/floor-ceiling',
    key: 'floorCeilingCount' as const,
    color: 'bg-gradient-to-br from-blue-500 to-blue-600',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7l4-4m0 0l4 4m-4-4v18m5-5l4-4m0 0l-4-4m4 4H3" />
      </svg>
    ),
  },
  {
    name: 'Règles Attributs',
    href: '/pricing/attribute-premiums',
    key: 'attributeRulesCount' as const,
    color: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
      </svg>
    ),
  },
  {
    name: 'Campagnes Actives',
    href: '/pricing/campaigns',
    key: 'campaignsCount' as const,
    color: 'bg-gradient-to-br from-amber-500 to-amber-600',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    name: 'Codes Promo Actifs',
    href: '/pricing/promos',
    key: 'promoCodesCount' as const,
    color: 'bg-gradient-to-br from-rose-500 to-rose-600',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
      </svg>
    ),
  },
  {
    name: 'Programmes Parrainage',
    href: '/pricing/referrals',
    key: 'referralProgramsCount' as const,
    color: 'bg-gradient-to-br from-violet-500 to-violet-600',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
];

export default async function PricingDashboard() {
  const stats = await getStats();

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Pricing Center</h1>
        <p className="page-subtitle">
          Gérez vos règles de tarification, promotions et campagnes
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statCards.map((card, idx) => (
          <Link
            key={card.key}
            href={card.href}
            className="card-hover p-6 animate-slide-up"
            style={{ animationDelay: `${idx * 50}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-surface-500">{card.name}</p>
                <p className="mt-2 text-3xl font-bold text-surface-900">
                  {stats[card.key]}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${card.color} flex items-center justify-center text-white shadow-lg`}>
                {card.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-surface-900 mb-4">Actions rapides</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/pricing/floor-ceiling?action=new" className="btn-secondary justify-start">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nouveau plancher/plafond
          </Link>
          <Link href="/pricing/attribute-premiums?action=new" className="btn-secondary justify-start">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nouvelle prime/malus
          </Link>
          <Link href="/pricing/campaigns?action=new" className="btn-secondary justify-start">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nouvelle campagne
          </Link>
          <Link href="/pricing/promos?action=new" className="btn-secondary justify-start">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nouveau code promo
          </Link>
        </div>
      </div>

      {/* Simulation CTA */}
      <div className="mt-6 card bg-gradient-to-br from-primary-600 to-accent-600 p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold mb-2">Simuler un prix</h2>
            <p className="text-primary-100 max-w-md">
              Testez vos règles de tarification en simulant le prix final pour une résidence, typologie et période donnée.
            </p>
          </div>
          <Link
            href="/pricing/simulate"
            className="btn bg-white text-primary-700 hover:bg-primary-50 shadow-lg"
          >
            Accéder au simulateur
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

