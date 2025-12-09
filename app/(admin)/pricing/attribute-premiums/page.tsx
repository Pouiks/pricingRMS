'use client';

import { useEffect, useState, useCallback } from 'react';
import { DataTable, Modal } from '@/components/ui';

interface AttributeRule {
  id: string;
  label: string;
  attributeCode: string;
  appliesToContract: string;
  deltaType: string;
  deltaValue: number;
  currency: string | null;
  residenceCode: string | null;
  typologyCode: string | null;
  isActive: boolean;
}

const contractTypeLabels: Record<string, string> = {
  LONG_STAY: 'Long séjour',
  SHORT_STAY: 'Court séjour',
  BOTH: 'Tous',
};

const commonAttributeCodes = [
  { code: 'FLOOR_HIGH', label: 'Étage élevé' },
  { code: 'FLOOR_LOW', label: 'Étage bas (rez-de-chaussée)' },
  { code: 'VIEW_CITY', label: 'Vue ville' },
  { code: 'VIEW_GARDEN', label: 'Vue jardin' },
  { code: 'VIEW_SEA', label: 'Vue mer' },
  { code: 'BALCONY', label: 'Balcon' },
  { code: 'TERRACE', label: 'Terrasse' },
  { code: 'PARKING', label: 'Parking inclus' },
  { code: 'FURNISHED_PREMIUM', label: 'Mobilier premium' },
  { code: 'QUIET', label: 'Calme (côté cour)' },
  { code: 'ACCESSIBILITY', label: 'Accessibilité PMR' },
  { code: 'CLIMATISATION', label: 'Climatisation' },
];

export default function AttributePremiumsPage() {
  const [items, setItems] = useState<AttributeRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AttributeRule | null>(null);
  const [formData, setFormData] = useState({
    label: '',
    attributeCode: '',
    customAttributeCode: '',
    appliesToContract: 'BOTH',
    deltaType: 'FIXED',
    deltaValue: '',
    currency: 'EUR',
    residenceCode: '',
    typologyCode: '',
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/pricing/attribute-premiums');
      setItems(await res.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAttributeCodeChange = (code: string) => {
    const preset = commonAttributeCodes.find((c) => c.code === code);
    setFormData({
      ...formData,
      attributeCode: code,
      label: preset?.label || formData.label,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const attributeCode = formData.attributeCode === 'CUSTOM' 
      ? formData.customAttributeCode 
      : formData.attributeCode;

    const payload = {
      label: formData.label,
      attributeCode,
      appliesToContract: formData.appliesToContract,
      deltaType: formData.deltaType,
      deltaValue: parseFloat(formData.deltaValue),
      currency: formData.deltaType === 'FIXED' ? formData.currency : null,
      residenceCode: formData.residenceCode || null,
      typologyCode: formData.typologyCode || null,
      isActive: formData.isActive,
    };

    try {
      const url = editingItem
        ? `/api/pricing/attribute-premiums/${editingItem.id}`
        : '/api/pricing/attribute-premiums';
      
      const res = await fetch(url, {
        method: editingItem ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        resetForm();
        fetchData();
      }
    } catch (error) {
      console.error('Error saving:', error);
    }
  };

  const handleEdit = (item: AttributeRule) => {
    setEditingItem(item);
    const isPreset = commonAttributeCodes.some((c) => c.code === item.attributeCode);
    setFormData({
      label: item.label,
      attributeCode: isPreset ? item.attributeCode : 'CUSTOM',
      customAttributeCode: isPreset ? '' : item.attributeCode,
      appliesToContract: item.appliesToContract,
      deltaType: item.deltaType,
      deltaValue: item.deltaValue.toString(),
      currency: item.currency || 'EUR',
      residenceCode: item.residenceCode || '',
      typologyCode: item.typologyCode || '',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette règle ?')) return;
    
    try {
      const res = await fetch(`/api/pricing/attribute-premiums/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleToggleActive = async (item: AttributeRule) => {
    try {
      await fetch(`/api/pricing/attribute-premiums/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      fetchData();
    } catch (error) {
      console.error('Error toggling:', error);
    }
  };

  const resetForm = () => {
    setEditingItem(null);
    setFormData({
      label: '',
      attributeCode: '',
      customAttributeCode: '',
      appliesToContract: 'BOTH',
      deltaType: 'FIXED',
      deltaValue: '',
      currency: 'EUR',
      residenceCode: '',
      typologyCode: '',
      isActive: true,
    });
  };

  const columns = [
    {
      key: 'label',
      header: 'Règle',
      render: (item: AttributeRule) => (
        <div>
          <div className="font-medium text-surface-900">{item.label}</div>
          <div className="text-xs text-surface-500 font-mono">{item.attributeCode}</div>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (item: AttributeRule) => {
        if (!item.residenceCode && !item.typologyCode) return <span className="badge-primary">Global</span>;
        return (
          <div className="text-sm space-y-0.5">
            {item.residenceCode && (
              <span className="font-mono text-xs bg-surface-100 px-1.5 py-0.5 rounded mr-1">
                {item.residenceCode}
              </span>
            )}
            {item.typologyCode && (
              <span className="font-mono text-xs bg-surface-100 px-1.5 py-0.5 rounded">
                {item.typologyCode}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'contractType',
      header: 'Contrat',
      render: (item: AttributeRule) => (
        <span className="badge-neutral">{contractTypeLabels[item.appliesToContract]}</span>
      ),
    },
    {
      key: 'delta',
      header: 'Prime / Malus',
      render: (item: AttributeRule) => {
        const value = item.deltaValue;
        const isPositive = value >= 0;
        const display = item.deltaType === 'FIXED'
          ? `${isPositive ? '+' : ''}${value} ${item.currency || 'EUR'}`
          : `${isPositive ? '+' : ''}${value}%`;
        return (
          <span className={isPositive ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
            {display}
          </span>
        );
      },
    },
    {
      key: 'isActive',
      header: 'Statut',
      render: (item: AttributeRule) => (
        <button
          onClick={() => handleToggleActive(item)}
          className={item.isActive ? 'badge-success' : 'badge-neutral'}
        >
          {item.isActive ? 'Actif' : 'Inactif'}
        </button>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Primes / Malus par attributs</h1>
          <p className="page-subtitle">
            Ajustez les prix en fonction des caractéristiques du logement
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nouvelle règle
        </button>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="Aucune règle de prime/malus définie"
        actions={(item) => (
          <>
            <button onClick={() => handleEdit(item)} className="btn-ghost btn-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button onClick={() => handleDelete(item.id)} className="btn-ghost btn-sm text-red-600">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </>
        )}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Modifier la règle' : 'Nouvelle règle de prime/malus'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-group">
            <label className="label">Code attribut *</label>
            <select
              className="select"
              value={formData.attributeCode}
              onChange={(e) => handleAttributeCodeChange(e.target.value)}
              required
            >
              <option value="">Sélectionner un attribut...</option>
              {commonAttributeCodes.map((attr) => (
                <option key={attr.code} value={attr.code}>{attr.label} ({attr.code})</option>
              ))}
              <option value="CUSTOM">Autre (personnalisé)</option>
            </select>
          </div>

          {formData.attributeCode === 'CUSTOM' && (
            <div className="form-group">
              <label className="label">Code personnalisé *</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.customAttributeCode}
                onChange={(e) => setFormData({ ...formData, customAttributeCode: e.target.value.toUpperCase() })}
                placeholder="EX: MY_CUSTOM_ATTR"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="label">Libellé *</label>
            <input
              type="text"
              className="input"
              value={formData.label}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
              placeholder="Ex: Étage élevé (+5ème)"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Type de contrat *</label>
              <select
                className="select"
                value={formData.appliesToContract}
                onChange={(e) => setFormData({ ...formData, appliesToContract: e.target.value })}
              >
                <option value="BOTH">Tous les contrats</option>
                <option value="LONG_STAY">Long séjour uniquement</option>
                <option value="SHORT_STAY">Court séjour uniquement</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Type d&apos;ajustement *</label>
              <select
                className="select"
                value={formData.deltaType}
                onChange={(e) => setFormData({ ...formData, deltaType: e.target.value })}
              >
                <option value="FIXED">Montant fixe (€)</option>
                <option value="PERCENT">Pourcentage (%)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Valeur *</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.deltaValue}
                onChange={(e) => setFormData({ ...formData, deltaValue: e.target.value })}
                placeholder={formData.deltaType === 'FIXED' ? 'Ex: 50 ou -30' : 'Ex: 5 ou -10'}
                required
              />
              <p className="mt-1 text-xs text-surface-500">
                Valeur positive = prime, négative = malus
              </p>
            </div>
            {formData.deltaType === 'FIXED' && (
              <div className="form-group">
                <label className="label">Devise</label>
                <select
                  className="select"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                >
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            )}
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-medium text-surface-700 mb-3">
              Scope (optionnel) — Laisser vide pour une règle globale
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Code Résidence</label>
                <input
                  type="text"
                  className="input font-mono"
                  value={formData.residenceCode}
                  onChange={(e) => setFormData({ ...formData, residenceCode: e.target.value.toUpperCase() })}
                  placeholder="Ex: ECLA-PARIS-13"
                />
                <p className="text-xs text-surface-400 mt-1">Laisser vide = toutes</p>
              </div>
              <div className="form-group">
                <label className="label">Code Typologie</label>
                <input
                  type="text"
                  className="input font-mono"
                  value={formData.typologyCode}
                  onChange={(e) => setFormData({ ...formData, typologyCode: e.target.value.toUpperCase() })}
                  placeholder="Ex: STUDIO"
                />
                <p className="text-xs text-surface-400 mt-1">Laisser vide = toutes</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 text-primary-600 rounded border-surface-300 focus:ring-primary-500"
            />
            <label htmlFor="isActive" className="text-sm text-surface-700">
              Règle active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              {editingItem ? 'Enregistrer' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
