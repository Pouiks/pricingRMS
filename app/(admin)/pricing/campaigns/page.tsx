'use client';

import { useEffect, useState, useCallback } from 'react';
import { DataTable, Modal } from '@/components/ui';

interface Campaign {
  id: string;
  code: string;
  name: string;
  description: string | null;
  campaignType: string;
  stayStart: string | null;
  stayEnd: string | null;
  bookingStart: string | null;
  bookingEnd: string | null;
  discountType: string;
  discountValue: number;
  applyOn: string;
  residenceCode: string | null;
  typologyCode: string | null;
  channels: string | null;
  isActive: boolean;
  _count: { promoCodes: number };
}

const campaignTypeLabels: Record<string, string> = {
  EARLY_BIRD: 'Early Bird',
  SEASONAL: 'Saisonnière',
  FLASH: 'Flash',
  OTHER: 'Autre',
};

const applyOnLabels: Record<string, string> = {
  RENT: 'Loyer',
  FEES: 'Frais',
  DEPOSIT: 'Dépôt',
  TOTAL: 'Total',
};

export default function CampaignsPage() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Campaign | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    campaignType: 'EARLY_BIRD',
    stayStart: '',
    stayEnd: '',
    bookingStart: '',
    bookingEnd: '',
    discountType: 'PERCENT',
    discountValue: '',
    applyOn: 'RENT',
    residenceCode: '',
    typologyCode: '',
    channels: '',
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/pricing/campaigns');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      code: formData.code,
      name: formData.name,
      description: formData.description || null,
      campaignType: formData.campaignType,
      stayStart: formData.stayStart || null,
      stayEnd: formData.stayEnd || null,
      bookingStart: formData.bookingStart || null,
      bookingEnd: formData.bookingEnd || null,
      discountType: formData.discountType,
      discountValue: parseFloat(formData.discountValue),
      applyOn: formData.applyOn,
      residenceCode: formData.residenceCode || null,
      typologyCode: formData.typologyCode || null,
      channels: formData.channels || null,
      isActive: formData.isActive,
    };

    try {
      const url = editingItem
        ? `/api/pricing/campaigns/${editingItem.id}`
        : '/api/pricing/campaigns';
      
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

  const handleEdit = (item: Campaign) => {
    setEditingItem(item);
    setFormData({
      code: item.code,
      name: item.name,
      description: item.description || '',
      campaignType: item.campaignType,
      stayStart: item.stayStart ? item.stayStart.split('T')[0] : '',
      stayEnd: item.stayEnd ? item.stayEnd.split('T')[0] : '',
      bookingStart: item.bookingStart ? item.bookingStart.split('T')[0] : '',
      bookingEnd: item.bookingEnd ? item.bookingEnd.split('T')[0] : '',
      discountType: item.discountType,
      discountValue: item.discountValue.toString(),
      applyOn: item.applyOn,
      residenceCode: item.residenceCode || '',
      typologyCode: item.typologyCode || '',
      channels: item.channels || '',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette campagne ?')) return;
    
    try {
      const res = await fetch(`/api/pricing/campaigns/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleToggleActive = async (item: Campaign) => {
    try {
      await fetch(`/api/pricing/campaigns/${item.id}`, {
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
      name: '',
      description: '',
      campaignType: 'EARLY_BIRD',
      stayStart: '',
      stayEnd: '',
      bookingStart: '',
      bookingEnd: '',
      discountType: 'PERCENT',
      discountValue: '',
      applyOn: 'RENT',
      residenceCode: '',
      typologyCode: '',
      channels: '',
      isActive: true,
    });
  };

  const formatDate = (date: string | null) =>
    date ? new Date(date).toLocaleDateString('fr-FR') : '-';

  const columns = [
    {
      key: 'campaign',
      header: 'Campagne',
      render: (item: Campaign) => (
        <div>
          <div className="font-medium text-surface-900">{item.name}</div>
          <div className="text-xs text-surface-500 font-mono">{item.code}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (item: Campaign) => {
        const colors: Record<string, string> = {
          EARLY_BIRD: 'badge-primary',
          SEASONAL: 'badge-success',
          FLASH: 'badge-warning',
          OTHER: 'badge-neutral',
        };
        return (
          <span className={colors[item.campaignType] || 'badge-neutral'}>
            {campaignTypeLabels[item.campaignType]}
          </span>
        );
      },
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (item: Campaign) => {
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
      key: 'discount',
      header: 'Réduction',
      render: (item: Campaign) => {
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
      key: 'bookingWindow',
      header: 'Fenêtre réservation',
      render: (item: Campaign) => (
        <div className="text-sm">
          {formatDate(item.bookingStart)} → {formatDate(item.bookingEnd)}
        </div>
      ),
    },
    {
      key: 'promoCodes',
      header: 'Codes',
      render: (item: Campaign) => (
        <span className="badge-neutral">{item._count.promoCodes}</span>
      ),
    },
    {
      key: 'isActive',
      header: 'Statut',
      render: (item: Campaign) => (
        <button
          onClick={() => handleToggleActive(item)}
          className={item.isActive ? 'badge-success' : 'badge-neutral'}
        >
          {item.isActive ? 'Active' : 'Inactive'}
        </button>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Campagnes tarifaires</h1>
          <p className="page-subtitle">
            Gérez vos campagnes promotionnelles et offres saisonnières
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
          Nouvelle campagne
        </button>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="Aucune campagne définie"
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
        title={editingItem ? 'Modifier la campagne' : 'Nouvelle campagne'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Code *</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/\s/g, '_') })}
                placeholder="EARLY_BIRD_2025"
                required
                disabled={!!editingItem}
              />
            </div>
            <div className="form-group">
              <label className="label">Nom *</label>
              <input
                type="text"
                className="input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Early Bird Rentrée 2025"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="label">Description</label>
            <textarea
              className="input min-h-[80px]"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Description de la campagne..."
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="form-group">
              <label className="label">Type de campagne *</label>
              <select
                className="select"
                value={formData.campaignType}
                onChange={(e) => setFormData({ ...formData, campaignType: e.target.value })}
              >
                <option value="EARLY_BIRD">Early Bird</option>
                <option value="SEASONAL">Saisonnière</option>
                <option value="FLASH">Flash (durée limitée)</option>
                <option value="OTHER">Autre</option>
              </select>
            </div>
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
                placeholder={formData.discountType === 'PERCENT' ? '10' : '100'}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="label">S&apos;applique sur *</label>
            <select
              className="select"
              value={formData.applyOn}
              onChange={(e) => setFormData({ ...formData, applyOn: e.target.value })}
            >
              <option value="RENT">Loyer mensuel</option>
              <option value="FEES">Frais de dossier</option>
              <option value="DEPOSIT">Dépôt de garantie</option>
              <option value="TOTAL">Total (loyer + frais)</option>
            </select>
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-medium text-surface-700 mb-3">Fenêtre de réservation</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Du</label>
                <input
                  type="date"
                  className="input"
                  value={formData.bookingStart}
                  onChange={(e) => setFormData({ ...formData, bookingStart: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="label">Au</label>
                <input
                  type="date"
                  className="input"
                  value={formData.bookingEnd}
                  onChange={(e) => setFormData({ ...formData, bookingEnd: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-medium text-surface-700 mb-3">Fenêtre de séjour</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Du</label>
                <input
                  type="date"
                  className="input"
                  value={formData.stayStart}
                  onChange={(e) => setFormData({ ...formData, stayStart: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="label">Au</label>
                <input
                  type="date"
                  className="input"
                  value={formData.stayEnd}
                  onChange={(e) => setFormData({ ...formData, stayEnd: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-medium text-surface-700 mb-3">Scope (optionnel)</p>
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

          <div className="form-group">
            <label className="label">Canaux (séparés par virgule)</label>
            <input
              type="text"
              className="input"
              value={formData.channels}
              onChange={(e) => setFormData({ ...formData, channels: e.target.value })}
              placeholder="DIRECT_WEB, PARTNER, AGENCY"
            />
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
              Campagne active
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
