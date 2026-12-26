import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Eye, Grid3X3, KanbanSquare, List, Plus } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { selectUnitStatusMatrix } from '../store/selectors';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { cn, exportToCsv, formatDate, formatInr, getExpiryFlag } from '../utils/format';
import type { InventoryUnitRecord, UnitStatus } from '../types/domain';

const UNIT_STATUSES: UnitStatus[] = ['hold', 'available', 'allocated', 'released', 'expired', 'disposed'];

export const UnitInventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const store = useBloodStore();
  const { units, donations, sites, settings, activeRole, createUnit, pushToast } = store;

  const canCreate = hasPermission(activeRole, 'units', 'create');

  const [viewMode, setViewMode] = useState<'table' | 'matrix' | 'kanban'>('table');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'all');
  const [groupFilter, setGroupFilter] = useState<string>(searchParams.get('group') || 'all');
  const [expiryFilter, setExpiryFilter] = useState<string>(searchParams.get('expiry') || 'all');
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    unitId: '',
    donationEventId: donations.find((d) => !d.archived)?.id || '',
    groupLabel: settings.dictionaries.groupLabels[4] || 'Group O+',
    componentLabel: settings.dictionaries.componentLabels[1] || 'PRBC (Label)',
    expiryDateEntered: new Date(Date.now() + 35 * 86400000).toISOString().slice(0, 10),
    location: settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
    siteId: sites[0]?.id || '',
    status: 'hold' as UnitStatus,
    quantity: 1,
    unitFeeInr: settings.dictionaries.defaultHandlingFeeInr,
    chainOfRecordNotes: '',
    createPendingReview: true,
  });

  const warnDays = settings.businessProfile.expiryWarningDays;
  const matrixData = useMemo(() => selectUnitStatusMatrix(store), [store]);

  const filtered = useMemo(() => {
    return units.filter((u) => {
      if (u.archived) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (groupFilter !== 'all' && u.groupLabel !== groupFilter) return false;
      if (expiryFilter !== 'all') {
        const flag = getExpiryFlag(u.expiryDateEntered, warnDays);
        if (expiryFilter === 'expired' && flag !== 'expired' && u.status !== 'expired') return false;
        if (expiryFilter === 'expiring_soon' && flag !== 'expiring_soon') return false;
      }
      return true;
    });
  }, [units, statusFilter, groupFilter, expiryFilter, warnDays]);

  const getDonationRef = (id: string) => donations.find((d) => d.id === id)?.referenceId || '—';
  const getSiteCity = (id: string) => sites.find((s) => s.id === id)?.city || '—';

  const openCreate = () => {
    setFormError('');
    const firstDonation = donations.find((d) => !d.archived);
    setForm({
      unitId: `BLD-NEW-${String(units.length + 1).padStart(3, '0')}`,
      donationEventId: firstDonation?.id || '',
      groupLabel: firstDonation?.groupLabel || 'Group O+',
      componentLabel: firstDonation?.componentReference || 'PRBC (Label)',
      expiryDateEntered: new Date(Date.now() + 35 * 86400000).toISOString().slice(0, 10),
      location: settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
      siteId: firstDonation?.siteId || sites[0]?.id || '',
      status: 'hold',
      quantity: 1,
      unitFeeInr: settings.dictionaries.defaultHandlingFeeInr,
      chainOfRecordNotes: '',
      createPendingReview: true,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = createUnit(
      {
        unitId: form.unitId,
        donationEventId: form.donationEventId,
        groupLabel: form.groupLabel,
        componentLabel: form.componentLabel,
        expiryDateEntered: form.expiryDateEntered,
        location: form.location,
        siteId: form.siteId,
        status: form.status,
        quantity: Number(form.quantity),
        unitFeeInr: Number(form.unitFeeInr),
        chainOfRecordNotes: form.chainOfRecordNotes,
      },
      { createPendingReview: form.createPendingReview }
    );
    if (!res.ok) {
      setFormError(res.error || 'Could not create inventory unit.');
      return;
    }
    setFormOpen(false);
    pushToast({
      title: 'Inventory unit created',
      description: form.createPendingReview ? 'Linked pending review logged automatically.' : undefined,
      variant: 'success',
    });
  };

  const columns: DataTableColumn<InventoryUnitRecord>[] = [
    {
      key: 'unitId',
      label: 'Unit ID',
      sortable: true,
      sortValue: (r) => r.unitId,
      render: (r) => (
        <div>
          <div className="font-mono-id text-xs font-bold text-burgundy-700 dark:text-burgundy-400">
            {r.unitId}
          </div>
          <div className="font-mono-id text-[10px] text-slate-400">{r.referenceId}</div>
        </div>
      ),
    },
    {
      key: 'donationEventId',
      label: 'Collection Ref',
      render: (r) => <span className="font-mono-id text-[11px]">{getDonationRef(r.donationEventId)}</span>,
    },
    {
      key: 'groupLabel',
      label: 'Group / Component',
      sortable: true,
      sortValue: (r) => `${r.groupLabel} ${r.componentLabel}`,
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{r.groupLabel}</div>
          <div className="text-[11px] text-slate-500">{r.componentLabel}</div>
        </div>
      ),
    },
    {
      key: 'expiryDateEntered',
      label: 'Expiry (As Entered)',
      sortable: true,
      sortValue: (r) => r.expiryDateEntered,
      render: (r) => {
        const flag = getExpiryFlag(r.expiryDateEntered, warnDays);
        const showAlert = (r.status === 'available' || r.status === 'hold') && (flag === 'expired' || flag === 'expiring_soon');
        return (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span>{formatDate(r.expiryDateEntered, settings.businessProfile.dateFormat)}</span>
            {showAlert && <StatusBadge status={flag === 'expired' ? 'expired' : 'expiring_soon'} />}
          </div>
        );
      },
    },
    {
      key: 'location',
      label: 'Location & Site',
      render: (r) => (
        <div>
          <div className="text-slate-800 dark:text-slate-200">{r.location}</div>
          <div className="text-[10px] text-slate-400">{getSiteCity(r.siteId)}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty / Fee',
      defaultVisible: false,
      render: (r) => (
        <span className="font-mono-id text-[11px]">
          {r.quantity} × {formatInr(r.unitFeeInr, settings.businessProfile.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/units/${r.id}`);
          }}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-burgundy-700 hover:bg-burgundy-50 dark:text-burgundy-400 dark:hover:bg-burgundy-950/50"
        >
          <Eye className="h-3.5 w-3.5" />
          Trace
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Unit Inventory &amp; Traceability
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Track fictional units through hold, available, allocated, released, expired and disposed states. No compatibility logic.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switcher */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium',
                viewMode === 'table'
                  ? 'bg-burgundy-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              )}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium',
                viewMode === 'matrix'
                  ? 'bg-burgundy-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              )}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Status Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium',
                viewMode === 'kanban'
                  ? 'bg-burgundy-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              )}
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              exportToCsv(
                'leo-bloodconnect-units',
                ['Unit ID', 'Ref ID', 'Collection Ref', 'Group', 'Component', 'Expiry (Entered)', 'Location', 'Site', 'Status', 'Qty'],
                filtered.map((u) => [
                  u.unitId,
                  u.referenceId,
                  getDonationRef(u.donationEventId),
                  u.groupLabel,
                  u.componentLabel,
                  u.expiryDateEntered,
                  u.location,
                  getSiteCity(u.siteId),
                  u.status,
                  u.quantity,
                ])
              );
              pushToast({ title: 'Inventory CSV exported', variant: 'success' });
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
              Add Labelled Unit
            </button>
          )}
        </div>
      </div>

      {viewMode === 'table' && (
        <DataTable
          rows={filtered}
          columns={columns}
          searchPlaceholder="Search unit ID, ref, group or location..."
          searchFilter={(r, q) =>
            r.unitId.toLowerCase().includes(q) ||
            r.referenceId.toLowerCase().includes(q) ||
            r.groupLabel.toLowerCase().includes(q) ||
            r.componentLabel.toLowerCase().includes(q) ||
            r.location.toLowerCase().includes(q)
          }
          onRowClick={(r) => navigate(`/units/${r.id}`)}
          filterBar={
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All statuses</option>
                {UNIT_STATUSES.map((st) => (
                  <option key={st} value={st} className="capitalize">
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All groups</option>
                {settings.dictionaries.groupLabels.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select
                value={expiryFilter}
                onChange={(e) => setExpiryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All expiry states</option>
                <option value="expiring_soon">Expiring soon (≤{warnDays}d)</option>
                <option value="expired">Expired date elapsed</option>
              </select>
            </>
          }
        />
      )}

      {viewMode === 'matrix' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Component × Group Label Status Grid
              </h2>
              <p className="text-[11px] text-slate-500">
                Displays Available / Hold / Allocated counts from active inventory. Click any cell to filter.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Available</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Hold</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Allocated</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-3 text-left text-[11px] font-semibold uppercase text-slate-500">
                    Component Label
                  </th>
                  {matrixData.groups.map((g) => (
                    <th key={g} className="px-2 py-2 text-center text-[11px] font-bold text-burgundy-800 dark:text-burgundy-300">
                      {g.replace('Group ', '')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {matrixData.matrix.map((row) => (
                  <tr key={row.component}>
                    <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                      {row.component}
                    </td>
                    {matrixData.groups.map((g) => {
                      const c = row.counts[g];
                      return (
                        <td key={g} className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setGroupFilter(g);
                              setStatusFilter('all');
                              setViewMode('table');
                            }}
                            className={cn(
                              'w-full rounded-lg border px-2 py-2 transition-colors',
                              c.available > 0
                                ? 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40'
                                : c.hold > 0
                                  ? 'border-amber-200 bg-amber-50/70 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40'
                                  : 'border-slate-100 bg-slate-50/50 text-slate-400 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40'
                            )}
                          >
                            <div className="font-mono-id text-xs font-bold text-slate-900 dark:text-white">
                              {c.available}
                            </div>
                            <div className="mt-0.5 flex items-center justify-center gap-1.5 font-mono-id text-[10px]">
                              <span className="text-amber-700 dark:text-amber-400">{c.hold}H</span>
                              <span className="text-sky-700 dark:text-sky-400">{c.allocated}A</span>
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {(['hold', 'available', 'allocated', 'released', 'expired'] as UnitStatus[]).map((st) => {
            const colUnits = filtered.filter((u) => u.status === st);
            return (
              <div
                key={st}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <StatusBadge status={st} />
                  <span className="font-mono-id text-[11px] font-semibold text-slate-500">
                    {colUnits.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colUnits.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-400 dark:border-slate-700">
                      No units
                    </div>
                  ) : (
                    colUnits.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => navigate(`/units/${u.id}`)}
                        className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-left shadow-xs transition-colors hover:border-burgundy-400 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-id text-[11px] font-bold text-burgundy-700 dark:text-burgundy-400">
                            {u.unitId}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            {u.groupLabel.replace('Group ', '')}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-[11px] text-slate-600 dark:text-slate-300">
                          {u.componentLabel}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate">{u.location}</span>
                          <span>Exp {formatDate(u.expiryDateEntered, 'dd MMM')}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add Labelled Inventory Unit"
        description="Units start on administrative hold when the review-before-release rule is enabled."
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
              form="unit-form"
              className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              Create Unit
            </button>
          </>
        }
      >
        <form id="unit-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Unit ID *</label>
              <input
                type="text"
                required
                value={form.unitId}
                onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Linked Donation Event *</label>
              <select
                required
                value={form.donationEventId}
                onChange={(e) => setForm({ ...form, donationEventId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {donations.filter((d) => !d.archived).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.referenceId} ({d.groupLabel} • {d.componentReference})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Recorded Group Label</label>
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
              <label className="mb-1 block text-xs font-medium">Component Label</label>
              <select
                value={form.componentLabel}
                onChange={(e) => setForm({ ...form, componentLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.componentLabels.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Expiry Date (As Entered) *</label>
              <input
                type="date"
                required
                value={form.expiryDateEntered}
                onChange={(e) => setForm({ ...form, expiryDateEntered: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Storage Location</label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.storageLocations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Site</label>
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
              <label className="mb-1 block text-xs font-medium">Handling Fee (INR Demo)</label>
              <input
                type="number"
                min={0}
                value={form.unitFeeInr}
                onChange={(e) => setForm({ ...form, unitFeeInr: Number(e.target.value) })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.createPendingReview}
              onChange={(e) => setForm({ ...form, createPendingReview: e.target.checked })}
              className="rounded border-slate-300 text-burgundy-700 focus:ring-burgundy-600"
            />
            Create linked pending Review &amp; Hold entry automatically
          </label>
          <div>
            <label className="mb-1 block text-xs font-medium">Chain-of-Record Notes</label>
            <textarea
              rows={2}
              value={form.chainOfRecordNotes}
              onChange={(e) => setForm({ ...form, chainOfRecordNotes: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
