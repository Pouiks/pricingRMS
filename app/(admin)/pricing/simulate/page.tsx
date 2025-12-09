'use client';

import { useEffect, useState, useCallback } from 'react';
import clsx from 'clsx';

interface ContractType {
  id: string;
  code: string;
  label: string;
}

interface AttributeType {
  id: string;
  code: string;
  label: string;
}

interface ReferralProgram {
  id: string;
  code: string;
  name: string;
}

interface BreakdownLine {
  label: string;
  type: string;
  amount: number;
  details?: string;
}

interface PricingResult {
  finalPrice: number;
  currency: string;
  request: {
    residenceId: string;
    typologyId: string;
    contractTypeId: string;
    bookingDate: string;
    stayStart?: string;
    stayEnd?: string;
  };
  breakdown: BreakdownLine[];
  warnings?: string[];
  appliedPromoCode?: string;
  appliedRules: {
    floorCeiling?: { priceFloor?: number; priceCeiling?: number };
    attributes: string[];
    campaign?: string;
    referralProgram?: string;
  };
}

const breakdownTypeLabels: Record<string, { label: string; color: string }> = {
  BASE: { label: 'Base', color: 'bg-surface-100 text-surface-700' },
  ATTRIBUTE: { label: 'Attribut', color: 'bg-emerald-100 text-emerald-800' },
  CAMPAIGN: { label: 'Campagne', color: 'bg-amber-100 text-amber-800' },
  PROMO: { label: 'Promo', color: 'bg-rose-100 text-rose-800' },
  REFERRAL: { label: 'Parrainage', color: 'bg-violet-100 text-violet-800' },
  FLOOR_CEILING: { label: 'Limite', color: 'bg-blue-100 text-blue-800' },
  OTHER: { label: 'Autre', color: 'bg-surface-100 text-surface-700' },
};

export default function SimulatePage() {
  const [contractTypes, setContractTypes] = useState<ContractType[]>([]);
  const [attributeTypes, setAttributeTypes] = useState<AttributeType[]>([]);
  const [referralPrograms, setReferralPrograms] = useState<ReferralProgram[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PricingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    residenceId: '',
    typologyId: '',
    contractTypeId: '',
    baseRent: '',
    currency: 'EUR',
    stayStart: '',
    stayEnd: '',
    bookingDate: new Date().toISOString().split('T')[0],
    channel: '',
    attributeIds: [] as string[],
    promoCode: '',
    referralProgramCode: '',
    isFilleul: false,
    isParrain: false,
  });

  const fetchInitialData = useCallback(async () => {
    try {
      const [contractTypesRes, attributeTypesRes, referralsRes] = await Promise.all([
        fetch('/api/pricing/contract-types'),
        fetch('/api/pricing/attribute-types'),
        fetch('/api/pricing/referrals'),
      ]);
      
      if (contractTypesRes.ok) {
        const data = await contractTypesRes.json();
        setContractTypes(data);
        // Set first contract type as default
        if (data.length > 0 && !formData.contractTypeId) {
          setFormData(prev => ({ ...prev, contractTypeId: data[0].id }));
        }
      }
      
      if (attributeTypesRes.ok) {
        setAttributeTypes(await attributeTypesRes.json());
      }
      
      if (referralsRes.ok) {
        setReferralPrograms(await referralsRes.json());
      }
    } catch (err) {
      console.error('Error fetching initial data:', err);
    }
  }, [formData.contractTypeId]);

  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAttributeToggle = (id: string) => {
    const current = formData.attributeIds;
    const updated = current.includes(id)
      ? current.filter((c) => c !== id)
      : [...current, id];
    setFormData({ ...formData, attributeIds: updated });
    setResult(null);
  };

  const handleSimulate = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    const payload = {
      residenceId: formData.residenceId,
      typologyId: formData.typologyId,
      contractTypeId: formData.contractTypeId,
      baseRent: parseFloat(formData.baseRent),
      currency: formData.currency,
      bookingDate: formData.bookingDate ? new Date(formData.bookingDate).toISOString() : new Date().toISOString(),
      stayStart: formData.stayStart ? new Date(formData.stayStart).toISOString() : null,
      stayEnd: formData.stayEnd ? new Date(formData.stayEnd).toISOString() : null,
      channel: formData.channel || null,
      attributeIds: formData.attributeIds.length > 0 ? formData.attributeIds : undefined,
      promoCode: formData.promoCode || null,
      referralProgramCode: formData.referralProgramCode || null,
      isFilleul: formData.isFilleul,
      isParrain: formData.isParrain,
    };

    try {
      const res = await fetch('/api/pricing/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur lors de la simulation');
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid = formData.residenceId && formData.typologyId && formData.contractTypeId && formData.baseRent;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Simulateur de prix</h1>
        <p className="page-subtitle">
          Testez vos règles de tarification et visualisez le détail du calcul
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 mb-4">Paramètres</h2>
          
          <div className="space-y-4">
            {/* IDs Résidence & Typologie */}
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">ID Résidence *</label>
                <input
                  type="text"
                  className="input font-mono"
                  value={formData.residenceId}
                  onChange={(e) => {
                    setFormData({ ...formData, residenceId: e.target.value });
                    setResult(null);
                  }}
                  placeholder="RES-PARIS-01"
                />
                <p className="text-xs text-surface-400 mt-1">ID fourni par le PIM</p>
              </div>
              <div className="form-group">
                <label className="label">ID Typologie *</label>
                <input
                  type="text"
                  className="input font-mono"
                  value={formData.typologyId}
                  onChange={(e) => {
                    setFormData({ ...formData, typologyId: e.target.value });
                    setResult(null);
                  }}
                  placeholder="TYP-STUDIO-01"
                />
                <p className="text-xs text-surface-400 mt-1">ID fourni par le PIM</p>
              </div>
            </div>

            {/* Contract Type & Base Rent */}
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Type de contrat *</label>
                {contractTypes.length > 0 ? (
                  <div className="flex gap-2">
                    {contractTypes.map((ct) => (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, contractTypeId: ct.id })}
                        className={clsx(
                          'flex-1 py-2.5 px-3 rounded-lg text-sm font-medium transition-all border',
                          formData.contractTypeId === ct.id
                            ? 'bg-primary-600 text-white border-primary-600'
                            : 'bg-white text-surface-600 border-surface-200 hover:border-primary-300'
                        )}
                      >
                        {ct.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    className="input font-mono"
                    value={formData.contractTypeId}
                    onChange={(e) => setFormData({ ...formData, contractTypeId: e.target.value })}
                    placeholder="CT-LONG"
                  />
                )}
              </div>
              <div className="form-group">
                <label className="label">Loyer de base *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input pr-12"
                    value={formData.baseRent}
                    onChange={(e) => {
                      setFormData({ ...formData, baseRent: e.target.value });
                      setResult(null);
                    }}
                    placeholder="800.00"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400">
                    {formData.currency}
                  </span>
                </div>
                <p className="text-xs text-surface-400 mt-1">Prix de base fourni par le PIM</p>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-3 gap-4">
              <div className="form-group">
                <label className="label">Date de réservation *</label>
                <input
                  type="date"
                  className="input"
                  value={formData.bookingDate}
                  onChange={(e) => {
                    setFormData({ ...formData, bookingDate: e.target.value });
                    setResult(null);
                  }}
                />
              </div>
              <div className="form-group">
                <label className="label">Début séjour</label>
                <input
                  type="date"
                  className="input"
                  value={formData.stayStart}
                  onChange={(e) => {
                    setFormData({ ...formData, stayStart: e.target.value });
                    setResult(null);
                  }}
                />
              </div>
              <div className="form-group">
                <label className="label">Fin séjour</label>
                <input
                  type="date"
                  className="input"
                  value={formData.stayEnd}
                  onChange={(e) => {
                    setFormData({ ...formData, stayEnd: e.target.value });
                    setResult(null);
                  }}
                />
              </div>
            </div>

            {/* Attributs */}
            {attributeTypes.length > 0 && (
              <div className="form-group">
                <label className="label">Attributs du logement</label>
                <p className="text-xs text-surface-400 mb-2">Caractéristiques envoyées par le PIM</p>
                <div className="flex flex-wrap gap-2">
                  {attributeTypes.map((attr) => (
                    <button
                      key={attr.id}
                      type="button"
                      onClick={() => handleAttributeToggle(attr.id)}
                      className={clsx(
                        'px-3 py-1.5 rounded-full text-xs font-medium transition-all border',
                        formData.attributeIds.includes(attr.id)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-surface-600 border-surface-200 hover:border-emerald-300'
                      )}
                    >
                      {attr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Canal */}
            <div className="form-group">
              <label className="label">Canal de distribution</label>
              <input
                type="text"
                className="input"
                value={formData.channel}
                onChange={(e) => {
                  setFormData({ ...formData, channel: e.target.value });
                  setResult(null);
                }}
                placeholder="DIRECT_WEB, PARTNER..."
              />
            </div>

            {/* Code Promo */}
            <div className="form-group">
              <label className="label">Code promotionnel</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.promoCode}
                onChange={(e) => {
                  setFormData({ ...formData, promoCode: e.target.value.toUpperCase() });
                  setResult(null);
                }}
                placeholder="ECLA150"
              />
            </div>

            {/* Parrainage */}
            <div className="form-group">
              <label className="label">Programme de parrainage</label>
              <select
                className="select"
                value={formData.referralProgramCode}
                onChange={(e) => {
                  setFormData({ ...formData, referralProgramCode: e.target.value });
                  setResult(null);
                }}
              >
                <option value="">Aucun</option>
                {referralPrograms.map((r) => (
                  <option key={r.id} value={r.code}>{r.name}</option>
                ))}
              </select>
              {formData.referralProgramCode && (
                <div className="flex gap-4 mt-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.isFilleul}
                      onChange={(e) => {
                        setFormData({ 
                          ...formData, 
                          isFilleul: e.target.checked,
                          isParrain: e.target.checked ? false : formData.isParrain
                        });
                        setResult(null);
                      }}
                      className="w-4 h-4 text-emerald-600 rounded border-surface-300 focus:ring-emerald-500"
                    />
                    <span className="text-emerald-700">Filleul</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.isParrain}
                      onChange={(e) => {
                        setFormData({ 
                          ...formData, 
                          isParrain: e.target.checked,
                          isFilleul: e.target.checked ? false : formData.isFilleul
                        });
                        setResult(null);
                      }}
                      className="w-4 h-4 text-violet-600 rounded border-surface-300 focus:ring-violet-500"
                    />
                    <span className="text-violet-700">Parrain</span>
                  </label>
                </div>
              )}
            </div>

            <button
              onClick={handleSimulate}
              disabled={!isFormValid || isLoading}
              className="btn-primary w-full"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Calcul en cours...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Calculer le prix
                </>
              )}
            </button>
          </div>
        </div>

        {/* Résultats */}
        <div className="space-y-6">
          {/* Erreur */}
          {error && (
            <div className="card bg-red-50 border-red-200 p-4">
              <div className="flex items-center gap-3 text-red-800">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Prix final */}
          {result && (
            <>
              <div className="card bg-gradient-to-br from-primary-600 to-accent-600 p-6 text-white animate-slide-up">
                <p className="text-sm text-primary-100 mb-1">Prix final calculé</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold tracking-tight">
                    {result.finalPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-2xl text-primary-100">{result.currency}</span>
                </div>
                
                {result.appliedRules.campaign && (
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <span className="px-2 py-0.5 bg-white/20 rounded text-xs">Campagne: {result.appliedRules.campaign}</span>
                  </div>
                )}
              </div>

              {/* Warnings */}
              {result.warnings && result.warnings.length > 0 && (
                <div className="card bg-amber-50 border-amber-200 p-4 animate-slide-up" style={{ animationDelay: '50ms' }}>
                  <h3 className="font-medium text-amber-800 mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Avertissements
                  </h3>
                  <ul className="text-sm text-amber-700 space-y-1">
                    {result.warnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Breakdown */}
              <div className="card p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
                <h3 className="font-semibold text-surface-900 mb-4">Détail du calcul</h3>
                <div className="space-y-2">
                  {result.breakdown.map((line, idx) => (
                    <div
                      key={idx}
                      className={clsx(
                        'flex items-center justify-between py-2 px-3 rounded-lg',
                        idx === 0 ? 'bg-surface-50' : ''
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className={clsx(
                          'px-2 py-0.5 rounded text-xs font-medium',
                          breakdownTypeLabels[line.type]?.color || 'bg-surface-100 text-surface-700'
                        )}>
                          {breakdownTypeLabels[line.type]?.label || line.type}
                        </span>
                        <span className="text-sm text-surface-700">{line.label}</span>
                        {line.details && (
                          <span className="text-xs text-surface-400">({line.details})</span>
                        )}
                      </div>
                      <span className={clsx(
                        'font-mono font-medium',
                        line.amount >= 0 ? 'text-surface-900' : 'text-emerald-600'
                      )}>
                        {line.amount >= 0 ? '+' : ''}{line.amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {result.currency}
                      </span>
                    </div>
                  ))}
                  
                  {/* Total */}
                  <div className="flex items-center justify-between py-3 px-3 rounded-lg bg-surface-900 text-white mt-3">
                    <span className="font-semibold">TOTAL</span>
                    <span className="font-mono font-bold text-lg">
                      {result.finalPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {result.currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* Règles appliquées */}
              <div className="card p-6 animate-slide-up" style={{ animationDelay: '150ms' }}>
                <h3 className="font-semibold text-surface-900 mb-4">Règles appliquées</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-surface-500 mb-1">Plancher/Plafond</p>
                    {result.appliedRules.floorCeiling ? (
                      <div>
                        {result.appliedRules.floorCeiling.priceFloor && (
                          <span className="badge-neutral mr-2">Min: {result.appliedRules.floorCeiling.priceFloor}€</span>
                        )}
                        {result.appliedRules.floorCeiling.priceCeiling && (
                          <span className="badge-neutral">Max: {result.appliedRules.floorCeiling.priceCeiling}€</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-surface-400">Aucun</span>
                    )}
                  </div>
                  <div>
                    <p className="text-surface-500 mb-1">Attributs</p>
                    {result.appliedRules.attributes.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {result.appliedRules.attributes.map((a) => (
                          <span key={a} className="badge-success text-xs">{a}</span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-surface-400">Aucun</span>
                    )}
                  </div>
                  <div>
                    <p className="text-surface-500 mb-1">Campagne</p>
                    {result.appliedRules.campaign ? (
                      <span className="badge-warning">{result.appliedRules.campaign}</span>
                    ) : (
                      <span className="text-surface-400">Aucune</span>
                    )}
                  </div>
                  <div>
                    <p className="text-surface-500 mb-1">Code promo</p>
                    {result.appliedPromoCode ? (
                      <span className="badge-danger">{result.appliedPromoCode}</span>
                    ) : (
                      <span className="text-surface-400">Aucun</span>
                    )}
                  </div>
                  <div className="col-span-2">
                    <p className="text-surface-500 mb-1">Parrainage</p>
                    {result.appliedRules.referralProgram ? (
                      <span className="badge-primary">{result.appliedRules.referralProgram}</span>
                    ) : (
                      <span className="text-surface-400">Aucun</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contexte de la requête */}
              <div className="card p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
                <h3 className="font-semibold text-surface-900 mb-4">Contexte de la requête</h3>
                <div className="bg-surface-50 rounded-lg p-4 font-mono text-xs overflow-auto">
                  <pre>{JSON.stringify(result.request, null, 2)}</pre>
                </div>
              </div>
            </>
          )}

          {/* État initial */}
          {!result && !error && (
            <div className="card p-12 text-center animate-fade-in">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface-100 mb-4">
                <svg className="w-8 h-8 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-surface-900 mb-2">
                Prêt à simuler
              </h3>
              <p className="text-surface-500 max-w-sm mx-auto">
                Entrez les IDs de résidence et typologie (fournis par le PIM), sélectionnez le type de contrat, 
                et cliquez sur &quot;Calculer le prix&quot; pour voir le résultat détaillé.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
