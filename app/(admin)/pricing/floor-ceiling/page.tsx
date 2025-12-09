'use client';

import { useEffect, useState, useCallback } from 'react';
import { DataTable, Modal } from '@/components/ui';

interface FloorCeiling {
  id: string;
  residenceCode: string;
  typologyCode: string;
  contractType: string;
  priceFloor: number | null;
  priceCeiling: number | null;
  currency: string;
  validFrom: string | null;
  validTo: string | null;
}

const contractTypeLabels: Record<string, string> = {
  LONG_STAY: 'Long séjour',
  SHORT_STAY: 'Court séjour',
  BOTH: 'Tous',
};

export default function FloorCeilingPage() {
  const [items, setItems] = useState<FloorCeiling[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FloorCeiling | null>(null);
  const [formData, setFormData] = useState({
    residenceCode: '',
    typologyCode: '',
    contractType: 'BOTH',
    priceFloor: '',
    priceCeiling: '',
    currency: 'EUR',
    validFrom: '',
    validTo: '',
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/pricing/floor-ceiling');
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
      residenceCode: formData.residenceCode,
      typologyCode: formData.typologyCode,
      contractType: formData.contractType,
      priceFloor: formData.priceFloor ? parseFloat(formData.priceFloor) : null,
      priceCeiling: formData.priceCeiling ? parseFloat(formData.priceCeiling) : null,
      currency: formData.currency,
      validFrom: formData.validFrom || null,
      validTo: formData.validTo || null,
    };

    try {
      const url = editingItem
        ? `/api/pricing/floor-ceiling/${editingItem.id}`
        : '/api/pricing/floor-ceiling';
      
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

  const handleEdit = (item: FloorCeiling) => {
    setEditingItem(item);
    setFormData({
      residenceCode: item.residenceCode,
      typologyCode: item.typologyCode,
      contractType: item.contractType,
      priceFloor: item.priceFloor?.toString() || '',
      priceCeiling: item.priceCeiling?.toString() || '',
      currency: item.currency,
      validFrom: item.validFrom ? item.validFrom.split('T')[0] : '',
      validTo: item.validTo ? item.validTo.split('T')[0] : '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) return;
    
    try {
      const res = await fetch(`/api/pricing/floor-ceiling/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const resetForm = () => {
    setEditingItem(null);
    setFormData({
      residenceCode: '',
      typologyCode: '',
      contractType: 'BOTH',
      priceFloor: '',
      priceCeiling: '',
      currency: 'EUR',
      validFrom: '',
      validTo: '',
    });
  };

  const columns = [
    {
      key: 'residenceCode',
      header: 'Résidence',
      render: (item: FloorCeiling) => (
        <span className="font-mono text-sm bg-surface-100 px-2 py-0.5 rounded">
          {item.residenceCode}
        </span>
      ),
    },
    {
      key: 'typologyCode',
      header: 'Typologie',
      render: (item: FloorCeiling) => (
        <span className="font-mono text-sm bg-surface-100 px-2 py-0.5 rounded">
          {item.typologyCode}
        </span>
      ),
    },
    {
      key: 'contractType',
      header: 'Contrat',
      render: (item: FloorCeiling) => (
        <span className="badge-neutral">{contractTypeLabels[item.contractType]}</span>
      ),
    },
    {
      key: 'priceFloor',
      header: 'Plancher',
      render: (item: FloorCeiling) =>
        item.priceFloor ? `${item.priceFloor} ${item.currency}` : '-',
    },
    {
      key: 'priceCeiling',
      header: 'Plafond',
      render: (item: FloorCeiling) =>
        item.priceCeiling ? `${item.priceCeiling} ${item.currency}` : '-',
    },
    {
      key: 'validity',
      header: 'Validité',
      render: (item: FloorCeiling) => {
        if (!item.validFrom && !item.validTo) return 'Permanent';
        const from = item.validFrom ? new Date(item.validFrom).toLocaleDateString('fr-FR') : '...';
        const to = item.validTo ? new Date(item.validTo).toLocaleDateString('fr-FR') : '...';
        return `${from} → ${to}`;
      },
    },
  ];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Planchers / Plafonds</h1>
          <p className="page-subtitle">
            Définissez les limites de prix par code résidence et typologie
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
          Nouveau
        </button>
      </div>

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="Aucun plancher/plafond défini"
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
        title={editingItem ? 'Modifier le plancher/plafond' : 'Nouveau plancher/plafond'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">Code Résidence *</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.residenceCode}
                onChange={(e) => setFormData({ ...formData, residenceCode: e.target.value.toUpperCase() })}
                placeholder="ECLA-PARIS-13"
                required
              />
              <p className="text-xs text-surface-400 mt-1">Code de la résidence ciblée</p>
            </div>
            <div className="form-group">
              <label className="label">Code Typologie *</label>
              <input
                type="text"
                className="input font-mono"
                value={formData.typologyCode}
                onChange={(e) => setFormData({ ...formData, typologyCode: e.target.value.toUpperCase() })}
                placeholder="STUDIO"
                required
              />
              <p className="text-xs text-surface-400 mt-1">Code de la typologie ciblée</p>
            </div>
          </div>

          <div className="form-group">
            <label className="label">Type de contrat *</label>
            <select
              className="select"
              value={formData.contractType}
              onChange={(e) => setFormData({ ...formData, contractType: e.target.value })}
              required
            >
              <option value="BOTH">Tous les contrats</option>
              <option value="LONG_STAY">Long séjour uniquement</option>
              <option value="SHORT_STAY">Court séjour uniquement</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="form-group">
              <label className="label">Prix plancher</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.priceFloor}
                onChange={(e) => setFormData({ ...formData, priceFloor: e.target.value })}
                placeholder="Min"
              />
            </div>
            <div className="form-group">
              <label className="label">Prix plafond</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.priceCeiling}
                onChange={(e) => setFormData({ ...formData, priceCeiling: e.target.value })}
                placeholder="Max"
              />
            </div>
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
