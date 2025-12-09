'use client';

import { useEffect, useState, useCallback } from 'react';
import { DataTable, Modal } from '@/components/ui';

interface ReferralProgram {
  id: string;
  code: string;
  name: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  residenceCode: string | null;
  typologyCode: string | null;
  rewardFilleulType: string;
  rewardFilleulValue: number;
  rewardFilleulMonths: number | null;
  rewardParrainType: string;
  rewardParrainValue: number;
  rewardParrainOccurrences: number | null;
  isActive: boolean;
}

export default function ReferralsPage() {
  const [items, setItems] = useState<ReferralProgram[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReferralProgram | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    residenceCode: '',
    typologyCode: '',
    rewardFilleulType: 'FIXED',
    rewardFilleulValue: '',
    rewardFilleulMonths: '',
    rewardParrainType: 'FIXED',
    rewardParrainValue: '',
    rewardParrainOccurrences: '',
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/pricing/referrals');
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
      startDate: formData.startDate || null,
      endDate: formData.endDate || null,
      residenceCode: formData.residenceCode || null,
      typologyCode: formData.typologyCode || null,
      rewardFilleulType: formData.rewardFilleulType,
      rewardFilleulValue: parseFloat(formData.rewardFilleulValue) || 0,
      rewardFilleulMonths: formData.rewardFilleulMonths ? parseInt(formData.rewardFilleulMonths) : null,
      rewardParrainType: formData.rewardParrainType,
      rewardParrainValue: parseFloat(formData.rewardParrainValue) || 0,
      rewardParrainOccurrences: formData.rewardParrainOccurrences ? parseInt(formData.rewardParrainOccurrences) : null,
      isActive: formData.isActive,
    };

    try {
      const url = editingItem
        ? `/api/pricing/referrals/${editingItem.id}`
        : '/api/pricing/referrals';
      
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

  const handleEdit = (item: ReferralProgram) => {
    setEditingItem(item);
    setFormData({
      code: item.code,
      name: item.name,
      description: item.description || '',
      startDate: item.startDate ? item.startDate.split('T')[0] : '',
      endDate: item.endDate ? item.endDate.split('T')[0] : '',
      residenceCode: item.residenceCode || '',
      typologyCode: item.typologyCode || '',
      rewardFilleulType: item.rewardFilleulType,
      rewardFilleulValue: item.rewardFilleulValue.toString(),
      rewardFilleulMonths: item.rewardFilleulMonths?.toString() || '',
      rewardParrainType: item.rewardParrainType,
      rewardParrainValue: item.rewardParrainValue.toString(),
      rewardParrainOccurrences: item.rewardParrainOccurrences?.toString() || '',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce programme ?')) return;
    
    try {
      const res = await fetch(`/api/pricing/referrals/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleToggleActive = async (item: ReferralProgram) => {
    try {
      await fetch(`/api/pricing/referrals/${item.id}`, {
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
      startDate: '',
      endDate: '',
      residenceCode: '',
      typologyCode: '',
      rewardFilleulType: 'FIXED',
      rewardFilleulValue: '',
      rewardFilleulMonths: '',
      rewardParrainType: 'FIXED',
      rewardParrainValue: '',
      rewardParrainOccurrences: '',
      isActive: true,
    });
  };

  const formatDate = (date: string | null) =>
    date ? new Date(date).toLocaleDateString('fr-FR') : '-';

  const formatReward = (type: string, value: number) => {
    return type === 'FIXED' ? `-${value} €` : `-${value}%`;
  };

  const columns = [
    {
      key: 'program',
      header: 'Programme',
      render: (item: ReferralProgram) => (
        <div>
          <div className="font-medium text-surface-900">{item.name}</div>
          <div className="text-xs text-surface-500 font-mono">{item.code}</div>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (item: ReferralProgram) => {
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
      key: 'rewardFilleul',
      header: 'Filleul',
      render: (item: ReferralProgram) => (
        <div>
          <span className="text-emerald-600 font-medium">
            {formatReward(item.rewardFilleulType, item.rewardFilleulValue)}
          </span>
          {item.rewardFilleulMonths && (
            <div className="text-xs text-surface-500">sur {item.rewardFilleulMonths} mois</div>
          )}
        </div>
      ),
    },
    {
      key: 'rewardParrain',
      header: 'Parrain',
      render: (item: ReferralProgram) => (
        <div>
          <span className="text-violet-600 font-medium">
            {formatReward(item.rewardParrainType, item.rewardParrainValue)}
          </span>
          {item.rewardParrainOccurrences && (
            <div className="text-xs text-surface-500">sur {item.rewardParrainOccurrences} loyer(s)</div>
          )}
        </div>
      ),
    },
    {
      key: 'validity',
      header: 'Validité',
      render: (item: ReferralProgram) => (
        <div className="text-sm">
          {formatDate(item.startDate)} → {formatDate(item.endDate)}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Statut',
      render: (item: ReferralProgram) => (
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
          <h1 className="page-title">Programmes de parrainage</h1>
          <p className="page-subtitle">
            Configurez les récompenses pour parrains et filleuls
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
          Nouveau programme
        </button>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="Aucun programme de parrainage défini"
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
        title={editingItem ? 'Modifier le programme' : 'Nouveau programme de parrainage'}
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
                placeholder="PARRAINAGE_2025"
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
                placeholder="Programme Parrainage 2025"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="label">Description</label>
            <textarea
              className="input min-h-[60px]"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Description du programme..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Date de début</label>
              <input
                type="date"
                className="input"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label">Date de fin</label>
              <input
                type="date"
                className="input"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Récompense Filleul
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="form-group">
                <label className="label">Type *</label>
                <select
                  className="select"
                  value={formData.rewardFilleulType}
                  onChange={(e) => setFormData({ ...formData, rewardFilleulType: e.target.value })}
                >
                  <option value="FIXED">Montant fixe (€)</option>
                  <option value="PERCENT">Pourcentage (%)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Valeur *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={formData.rewardFilleulValue}
                  onChange={(e) => setFormData({ ...formData, rewardFilleulValue: e.target.value })}
                  placeholder="50"
                  required
                />
              </div>
              <div className="form-group">
                <label className="label">Nb mois</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={formData.rewardFilleulMonths}
                  onChange={(e) => setFormData({ ...formData, rewardFilleulMonths: e.target.value })}
                  placeholder="3"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-surface-200 pt-4">
            <p className="text-sm font-semibold text-violet-700 mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Récompense Parrain
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="form-group">
                <label className="label">Type *</label>
                <select
                  className="select"
                  value={formData.rewardParrainType}
                  onChange={(e) => setFormData({ ...formData, rewardParrainType: e.target.value })}
                >
                  <option value="FIXED">Montant fixe (€)</option>
                  <option value="PERCENT">Pourcentage (%)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Valeur *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={formData.rewardParrainValue}
                  onChange={(e) => setFormData({ ...formData, rewardParrainValue: e.target.value })}
                  placeholder="100"
                  required
                />
              </div>
              <div className="form-group">
                <label className="label">Nb loyers</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={formData.rewardParrainOccurrences}
                  onChange={(e) => setFormData({ ...formData, rewardParrainOccurrences: e.target.value })}
                  placeholder="1"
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

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 text-primary-600 rounded border-surface-300 focus:ring-primary-500"
            />
            <label htmlFor="isActive" className="text-sm text-surface-700">
              Programme actif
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
