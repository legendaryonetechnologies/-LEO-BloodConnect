import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Eye, Pencil, Plus } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { exportToCsv, formatDate } from '../utils/format';
import type { DonationEventRecord, DonationReviewStatus } from '../types/domain';

const REVIEW_STATUSES: DonationReviewStatus[] = [
  'Logged',
  'Pending Review',
  'Verified Record',
  'Flagged Exception',
  'Voided',
];

export const DonationEventsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const donations = useBloodStore((s) => s.donations);
  const donors = useBloodStore((s) => s.donors);
  const sites = useBloodStore((s) => s.sites);
  const staff = useBloodStore((s) => s.staff);
  const units = useBloodStore((s) => s.units);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const createDonation = useBloodStore((s) => s.createDonation);
  const updateDonation = useBloodStore((s) => s.updateDonation);
  const pushToast = useBloodStore((s) => s.pushToast);

  const canCreate = hasPermission(activeRole, 'donations', 'create');
  const canUpdate = hasPermission(activeRole, 'donations', 'update');

  const [statusFilter, setStatusFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DonationEventRecord | null>(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    donationReference: '',
    donorId: donors.find((d) => !d.archived)?.id || '',
    date: new Date().toISOString().slice(0, 10),
    siteId: sites[0]?.id || '',
    groupLabel: settings.dictionaries.groupLabels[4] || 'Group O+',
    volumeMl: 450,
    componentReference: settings.dictionaries.componentLabels[1] || 'PRBC (Label)',
    reviewStatus: 'Pending Review' as DonationReviewStatus,
    loggedById: staff[0]?.id || '',
    notes: '',
    autoCreateUnit: true,
    unitLocation: settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
    expiryDateEntered: '',
  });

  useEffect(() => {
    const newForDonor = searchParams.get('newForDonor');
    if (newForDonor && canCreate) {
      const defExp = new Date();
      defExp.setDate(defExp.getDate() + 35);
      setEditing(null);
      setFormError('');
      setForm((prev) => ({
        ...prev,
        donationReference: `COL-DEMO-${Math.floor(200 + Math.random() * 790)}`,
        donorId: newForDonor,
        date: new Date().toISOString().slice(0, 10),
        autoCreateUnit: true,
        expiryDateEntered: defExp.toISOString().slice(0, 10),
      }));
      setFormOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, canCreate]);

  const getDonorAlias = (id: string) => donors.find((d) => d.id === id)?.donorAlias || '—';
  const getSiteCity = (id: string) => sites.find((s) => s.id === id)?.city || '—';

  const filtered = useMemo(() => {
    return donations.filter((d) => {
      if (d.archived) return false;
      if (statusFilter !== 'all' && d.reviewStatus !== statusFilter) return false;
      if (groupFilter !== 'all' && d.groupLabel !== groupFilter) return false;
      return true;
    });
  }, [donations, statusFilter, groupFilter]);

  const openCreate = () => {
    const defExp = new Date();
    defExp.setDate(defExp.getDate() + 35);
    setEditing(null);
    setFormError('');
    setForm({
      donationReference: `COL-${Math.floor(200 + Math.random() * 790)}`,
      donorId: donors.find((d) => !d.archived)?.id || '',
      date: new Date().toISOString().slice(0, 10),
      siteId: sites[0]?.id || '',
      groupLabel: settings.dictionaries.groupLabels[4] || 'Group O+',
      volumeMl: 450,
      componentReference: settings.dictionaries.componentLabels[1] || 'PRBC (Label)',
      reviewStatus: 'Pending Review',
      loggedById: staff[0]?.id || '',
      notes: '',
      autoCreateUnit: true,
      unitLocation: settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
      expiryDateEntered: defExp.toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEdit = (row: DonationEventRecord) => {
    setEditing(row);
    setFormError('');
    setForm({
      donationReference: row.donationReference,
      donorId: row.donorId,
      date: row.date,
      siteId: row.siteId,
      groupLabel: row.groupLabel,
      volumeMl: row.volumeMl,
      componentReference: row.componentReference,
      reviewStatus: row.reviewStatus,
      loggedById: row.loggedById,
      notes: row.notes,
      autoCreateUnit: false,
      unitLocation: settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
      expiryDateEntered: '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = {
      donationReference: form.donationReference,
      donorId: form.donorId,
      date: form.date,
      siteId: form.siteId,
      groupLabel: form.groupLabel,
      volumeMl: Number(form.volumeMl),
      componentReference: form.componentReference,
      reviewStatus: form.reviewStatus,
      loggedById: form.loggedById,
      notes: form.notes,
    };
    const res = editing
      ? updateDonation(editing.id, payload, 'Edited donation event record.')
      : createDonation(payload, {
          createUnit: form.autoCreateUnit,
          unitLocation: form.unitLocation,
          expiryDateEntered: form.expiryDateEntered,
        });

    if (!res.ok) {
      setFormError(res.error || 'Could not save donation event.');
      return;
    }
    setFormOpen(false);
    pushToast({
      title: editing ? 'Event updated' : 'Donation event logged',
      description: !editing && form.autoCreateUnit
        ? 'Linked inventory unit & pending review created automatically.'
        : 'Saved to local demo registry.',
      variant: 'success',
    });
  };

  const columns: DataTableColumn<DonationEventRecord>[] = [
    {
      key: 'referenceId',
      label: 'Event Ref',
      sortable: true,
      sortValue: (r) => r.referenceId,
      render: (r) => (
        <div>
          <div className="font-mono-id text-[11px] font-semibold text-burgundy-700 dark:text-burgundy-400">
            {r.referenceId}
          </div>
          <div className="font-mono-id text-[10px] text-slate-400">{r.donationReference}</div>
        </div>
      ),
    },
    {
      key: 'donorId',
      label: 'Donor Alias',
      sortable: true,
      sortValue: (r) => getDonorAlias(r.donorId),
      render: (r) => <span className="font-medium text-slate-900 dark:text-white">{getDonorAlias(r.donorId)}</span>,
    },
    {
      key: 'date',
      label: 'Event Date',
      sortable: true,
      sortValue: (r) => r.date,
      render: (r) => <span className="whitespace-nowrap">{formatDate(r.date, settings.businessProfile.dateFormat)}</span>,
    },
    {
      key: 'siteId',
      label: 'Collection Site',
      sortable: true,
      sortValue: (r) => getSiteCity(r.siteId),
      render: (r) => <span>{getSiteCity(r.siteId)}</span>,
    },
    {
      key: 'groupLabel',
      label: 'Group Label',
      sortable: true,
      sortValue: (r) => r.groupLabel,
      render: (r) => (
        <span className="rounded bg-burgundy-50 px-2 py-0.5 text-[11px] font-semibold text-burgundy-800 dark:bg-burgundy-950/60 dark:text-burgundy-300">
          {r.groupLabel}
        </span>
      ),
    },
    {
      key: 'componentReference',
      label: 'Component',
      render: (r) => <span>{r.componentReference}</span>,
    },
    {
      key: 'volumeMl',
      label: 'Volume',
      sortable: true,
      sortValue: (r) => r.volumeMl,
      render: (r) => <span className="font-mono-id">{r.volumeMl} mL</span>,
    },
    {
      key: 'units',
      label: 'Units',
      render: (r) => (
        <span className="font-mono-id font-medium">
          {units.filter((u) => u.donationEventId === r.id && !u.archived).length}
        </span>
      ),
    },
    {
      key: 'reviewStatus',
      label: 'Review Status',
      sortable: true,
      sortValue: (r) => r.reviewStatus,
      render: (r) => <StatusBadge status={r.reviewStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/donations/${r.id}`)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            title="View details"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {canUpdate && (
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
              title="Edit event"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Donation Event Records
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Record-only collection logs. Group labels and volumes are manually supplied; no clinical screening logic.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportToCsv(
                'leo-bloodconnect-donations',
                ['Ref ID', 'Collection Ref', 'Donor Alias', 'Date', 'Site', 'Group Label', 'Component', 'Volume (mL)', 'Review Status'],
                filtered.map((d) => [
                  d.referenceId,
                  d.donationReference,
                  getDonorAlias(d.donorId),
                  d.date,
                  getSiteCity(d.siteId),
                  d.groupLabel,
                  d.componentReference,
                  d.volumeMl,
                  d.reviewStatus,
                ])
              );
              pushToast({ title: 'Donations CSV exported', variant: 'success' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Donation Event
            </button>
          )}
        </div>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search event ref, donor alias or group..."
        searchFilter={(r, q) =>
          r.referenceId.toLowerCase().includes(q) ||
          r.donationReference.toLowerCase().includes(q) ||
          getDonorAlias(r.donorId).toLowerCase().includes(q) ||
          r.groupLabel.toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/donations/${r.id}`)}
        filterBar={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All statuses</option>
              {REVIEW_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All group labels</option>
              {settings.dictionaries.groupLabels.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </>
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Event — ${editing.referenceId}` : 'Log Donation Event (Record-Only)'}
        description="Optionally generate a linked inventory unit on administrative hold with a pending review entry."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="donation-form"
              className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              {editing ? 'Save Changes' : 'Save Donation Event'}
            </button>
          </>
        }
      >
        <form id="donation-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Donation Reference *</label>
              <input
                type="text"
                required
                value={form.donationReference}
                onChange={(e) => setForm({ ...form, donationReference: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Linked Donor Record *</label>
              <select
                required
                value={form.donorId}
                onChange={(e) => setForm({ ...form, donorId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {donors.filter((d) => !d.archived).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.referenceId} — {d.donorAlias}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Event Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Collection Site</label>
              <select
                value={form.siteId}
                onChange={(e) => setForm({ ...form, siteId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Manually Entered Group Label</label>
              <select
                value={form.groupLabel}
                onChange={(e) => setForm({ ...form, groupLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.groupLabels.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Component Reference</label>
              <select
                value={form.componentReference}
                onChange={(e) => setForm({ ...form, componentReference: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.componentLabels.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Volume (mL) *</label>
              <input
                type="number"
                min={50}
                max={1000}
                required
                value={form.volumeMl}
                onChange={(e) => setForm({ ...form, volumeMl: Number(e.target.value) })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Review Status</label>
              <select
                value={form.reviewStatus}
                onChange={(e) => setForm({ ...form, reviewStatus: e.target.value as DonationReviewStatus })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {REVIEW_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>

          {!editing && (
            <div className="rounded-lg border border-burgundy-200 bg-burgundy-50/50 p-3 dark:border-burgundy-900 dark:bg-burgundy-950/20">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-burgundy-900 dark:text-burgundy-200">
                <input
                  type="checkbox"
                  checked={form.autoCreateUnit}
                  onChange={(e) => setForm({ ...form, autoCreateUnit: e.target.checked })}
                  className="rounded border-slate-300 text-burgundy-700 focus:ring-burgundy-600"
                />
                Automatically create linked inventory unit on Hold + Pending Review entry
              </label>
              {form.autoCreateUnit && (
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Initial Hold Location
                    </label>
                    <select
                      value={form.unitLocation}
                      onChange={(e) => setForm({ ...form, unitLocation: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {settings.dictionaries.storageLocations.map((loc) => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Entered Expiry Date
                    </label>
                    <input
                      type="date"
                      value={form.expiryDateEntered}
                      onChange={(e) => setForm({ ...form, expiryDateEntered: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
