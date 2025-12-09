'use client';

import { useEffect, useState, useCallback } from 'react';
import { DataTable, Modal } from '@/components/ui';

interface Campaign {
  id: string;
  code: string;
  name: string;
}

interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  campaignId: string | null;
  discountType: string;
  discountValue: number;
  applyOn: string;
  maxGlobalUsage: number | null;
  maxUsagePerUser: number | null;
  currentUsage: number;
  validFrom: string | null;
  validTo: string | null;
  isCombinable: boolean;
  isActive: boolean;
  campaign: Campaign | null;
}

const applyOnLabels: Record<string, string> = {
  RENT: 'Loyer',
  FEES: 'Frais',
  DEPOSIT: 'Dépôt',
  TOTAL: 'Total',
};

export default function PromosPage() {
  const [items, setItems] = useState<PromoCode[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PromoCode | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    campaignId: '',
    discountType: 'PERCENT',
    discountValue: '',
    applyOn: 'RENT',
    maxGlobalUsage: '',
    maxUsagePerUser: '',
    validFrom: '',
    validTo: '',
    isCombinable: false,
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [itemsRes, campaignsRes] = await Promise.all([
        fetch('/api/pricing/promocodes'),
        fetch('/api/pricing/campaigns'),
      ]);
      setItems(await itemsRes.json());
      setCampaigns(await campaignsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      code: formData.code,
      description: formData.description || null,
      campaignId: formData.campaignId || null,
      discountType: formData.discountType,
      discountValue: parseFloat(formData.discountValue),
      applyOn: formData.applyOn,
      maxGlobalUsage: formData.maxGlobalUsage ? parseInt(formData.maxGlobalUsage) : null,
      maxUsagePerUser: formData.maxUsagePerUser ? parseInt(formData.maxUsagePerUser) : null,
      validFrom: formData.validFrom || null,
      validTo: formData.validTo || null,
      isCombinable: formData.isCombinable,
      isActive: formData.isActive,
    };

    try {
      const url = editingItem
        ? `/api/pricing/promocodes/${editingItem.id}`
        : '/api/pricing/promocodes';
      
      const res = await fetch(url, {
        method: editingItem ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        resetForm();
        fetchData();
      } else {
        const error = await res.json();
        alert(error.error || 'Erreur lors de la sauvegarde');
      }
    } catch (error) {
      console.error('Error saving:', error);
    }
  };

  const handleEdit = (item: PromoCode) => {
    setEditingItem(item);
    setFormData({
      code: item.code,
      description: item.description || '',
      campaignId: item.campaignId || '',
      discountType: item.discountType,
      discountValue: item.discountValue.toString(),
      applyOn: item.applyOn,
      maxGlobalUsage: item.maxGlobalUsage?.toString() || '',
      maxUsagePerUser: item.maxUsagePerUser?.toString() || '',
      validFrom: item.validFrom ? item.validFrom.split('T')[0] : '',
      validTo: item.validTo ? item.validTo.split('T')[0] : '',
      isCombinable: item.isCombinable,
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce code promo ?')) return;
    
    try {
      const res = await fetch(`/api/pricing/promocodes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleToggleActive = async (item: PromoCode) => {
    try {
      await fetch(`/api/pricing/promocodes/${item.id}`, {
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
      code: '',
      description: '',
      campaignId: '',
      discountType: 'PERCENT',
      discountValue: '',
      applyOn: 'RENT',
      maxGlobalUsage: '',
      maxUsagePerUser: '',
      validFrom: '',
      validTo: '',
      isCombinable: false,
      isActive: true,
    });
  };

  const formatDate = (date: string | null) =>
    date ? new Date(date).toLocaleDateString('fr-FR') : '-';

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (item: PromoCode) => (
        <div>
          <div className="font-mono font-bold text-surface-900">{item.code}</div>
          {item.description && (
            <div className="text-xs text-surface-500 max-w-xs truncate">{item.description}</div>
          )}
        </div>
      ),
    },
    {
      key: 'campaign',
      header: 'Campagne',
      render: (item: PromoCode) =>
        item.campaign ? (
          <span className="badge-primary">{item.campaign.name}</span>
        ) : (
          <span className="text-surface-400">-</span>
        ),
    },
    {
      key: 'discount',
      header: 'Réduction',
      render: (item: PromoCode) => {
        const display = item.discountType === 'FIXED'
          ? `-${item.discountValue} €`
          : `-${item.discountValue}%`;
        return (
          <div>
            <span className="text-emerald-600 font-medium">{display}</span>
            <div className="text-xs text-surface-500">sur {applyOnLabels[item.applyOn]}</div>
          </div>
        );
      },
    },
    {
      key: 'validity',
      header: 'Validité',
      render: (item: PromoCode) => (
        <div className="text-sm">
          {formatDate(item.validFrom)} → {formatDate(item.validTo)}
        </div>
      ),
    },
    {
      key: 'usage',
      header: 'Utilisation',
      render: (item: PromoCode) => {
        const max = item.maxGlobalUsage;
        if (max) {
          const percent = Math.round((item.currentUsage / max) * 100);
          return (
            <div>
              <div className="text-sm">{item.currentUsage} / {max}</div>
              <div className="w-20 h-1.5 bg-surface-200 rounded-full mt-1">
                <div
                  className="h-full bg-primary-500 rounded-full"
                  style={{ width: `${Math.min(percent, 100)}%` }}
                />
              </div>
            </div>
          );
        }
        return <span className="text-surface-500">{item.currentUsage} (illimité)</span>;
      },
    },
    {
      key: 'flags',
      header: 'Options',
      render: (item: PromoCode) => (
        <div className="flex gap-1">
          {item.isCombinable && (
            <span className="badge-neutral text-xs">Cumulable</span>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Statut',
      render: (item: PromoCode) => (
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
          <h1 className="page-title">Codes promotionnels</h1>
          <p className="page-subtitle">
            Gérez vos codes promo et suivez leur utilisation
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
          Nouveau code
        </button>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="Aucun code promo défini"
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
        title={editingItem ? 'Modifier le code promo' : 'Nouveau code promo'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Code *</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="ECLA150"
                required
                disabled={!!editingItem}
              />
            </div>
            <div className="form-group">
              <label className="label">Campagne associée</label>
              <select
                className="select"
                value={formData.campaignId}
                onChange={(e) => setFormData({ ...formData, campaignId: e.target.value })}
              >
                <option value="">Aucune</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="label">Description</label>
            <input
              type="text"
              className="input"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Offre spéciale rentrée..."
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="form-group">
              <label className="label">Type de réduction *</label>
              <select
                className="select"
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
              >
                <option value="PERCENT">Pourcentage (%)</option>
                <option value="FIXED">Montant fixe (€)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Valeur *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={formData.discountValue}
                onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="label">S&apos;applique sur *</label>
              <select
                className="select"
                value={formData.applyOn}
                onChange={(e) => setFormData({ ...formData, applyOn: e.target.value })}
              >
                <option value="RENT">Loyer</option>
                <option value="FEES">Frais</option>
                <option value="DEPOSIT">Dépôt</option>
                <option value="TOTAL">Total</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Usage max global</label>
              <input
                type="number"
                min="1"
                className="input"
                value={formData.maxGlobalUsage}
                onChange={(e) => setFormData({ ...formData, maxGlobalUsage: e.target.value })}
                placeholder="Illimité"
              />
            </div>
            <div className="form-group">
              <label className="label">Usage max par utilisateur</label>
              <input
                type="number"
                min="1"
                className="input"
                value={formData.maxUsagePerUser}
                onChange={(e) => setFormData({ ...formData, maxUsagePerUser: e.target.value })}
                placeholder="Illimité"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Valide à partir de</label>
              <input
                type="date"
                className="input"
                value={formData.validFrom}
                onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">Valide jusqu&apos;au</label>
              <input
                type="date"
                className="input"
                value={formData.validTo}
                onChange={(e) => setFormData({ ...formData, validTo: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isCombinable"
                checked={formData.isCombinable}
                onChange={(e) => setFormData({ ...formData, isCombinable: e.target.checked })}
                className="w-4 h-4 text-primary-600 rounded border-surface-300 focus:ring-primary-500"
              />
              <label htmlFor="isCombinable" className="text-sm text-surface-700">
                Cumulable avec les campagnes
              </label>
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
                Code actif
              </label>
            </div>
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

