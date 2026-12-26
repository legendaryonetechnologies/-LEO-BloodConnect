import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, Plus, Truck } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { formatDate, formatInr } from '../utils/format';
import type { RequestAllocationRecord, RequestStatus } from '../types/domain';

export const RequestsAllocationPage: React.FC = () => {
  const navigate = useNavigate();
  const requests = useBloodStore((s) => s.requests);
  const institutions = useBloodStore((s) => s.institutions);
  const units = useBloodStore((s) => s.units);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const createRequest = useBloodStore((s) => s.createRequest);
  const allocateUnitsToRequest = useBloodStore((s) => s.allocateUnitsToRequest);
  const pushToast = useBloodStore((s) => s.pushToast);

  const canCreate = hasPermission(activeRole, 'requests', 'create');
  const canAllocate = hasPermission(activeRole, 'requests', 'allocate');

  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [allocTarget, setAllocTarget] = useState<RequestAllocationRecord | null>(null);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [allocError, setAllocError] = useState('');

  const [form, setForm] = useState({
    requestId: '',
    institutionId: institutions[0]?.id || '',
    requiredGroupLabel: settings.dictionaries.groupLabels[4] || 'Group O+',
    requiredComponentLabel: settings.dictionaries.componentLabels[1] || 'PRBC (Label)',
    quantity: 1,
    requestedDate: new Date().toISOString().slice(0, 10),
    neededByDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    priority: 'Standard' as RequestAllocationRecord['priority'],
    status: 'under_review' as RequestStatus,
    notes: '',
  });

  const getInstAlias = (id: string) => institutions.find((i) => i.id === id)?.alias || '—';

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (r.archived) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [requests, statusFilter]);

  const openAlloc = (req: RequestAllocationRecord) => {
    setAllocTarget(req);
    setSelectedUnitIds([...req.approvedSelectedUnitIds]);
    setAllocError('');
  };

  const eligibleUnitsForAlloc = useMemo(() => {
    if (!allocTarget) return [];
    return units.filter(
      (u) =>
        !u.archived &&
        (u.status === 'available' || u.allocatedRequestId === allocTarget.id)
    );
  }, [units, allocTarget]);

  const handleAllocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocTarget) return;
    const res = allocateUnitsToRequest(allocTarget.id, selectedUnitIds);
    if (!res.ok) {
      setAllocError(res.error || 'Allocation failed.');
      return;
    }
    setAllocTarget(null);
    pushToast({
      title: 'Units allocated (Demo)',
      description: `${selectedUnitIds.length} unit(s) linked to ${allocTarget.referenceId}.`,
      variant: 'success',
    });
  };

  const columns: DataTableColumn<RequestAllocationRecord>[] = [
    {
      key: 'referenceId',
      label: 'Request Ref',
      sortable: true,
      sortValue: (r) => r.referenceId,
      render: (r) => (
        <div>
          <div className="font-mono-id text-[11px] font-semibold text-burgundy-700 dark:text-burgundy-400">
            {r.referenceId}
          </div>
          <div className="font-mono-id text-[10px] text-slate-400">{r.requestId}</div>
        </div>
      ),
    },
    {
      key: 'institutionId',
      label: 'Requesting Institution',
      sortable: true,
      sortValue: (r) => getInstAlias(r.institutionId),
      render: (r) => <span className="font-medium text-slate-900 dark:text-white">{getInstAlias(r.institutionId)}</span>,
    },
    {
      key: 'requiredGroupLabel',
      label: 'Requested Label',
      render: (r) => (
        <div>
          <div className="font-semibold text-burgundy-800 dark:text-burgundy-300">{r.requiredGroupLabel}</div>
          <div className="text-[10px] text-slate-500">{r.requiredComponentLabel}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty / Allocated',
      render: (r) => (
        <span className="font-mono-id font-medium">
          {r.approvedSelectedUnitIds.length} / {r.quantity}
        </span>
      ),
    },
    {
      key: 'requestedDate',
      label: 'Requested Date',
      sortable: true,
      sortValue: (r) => r.requestedDate,
      render: (r) => <span className="whitespace-nowrap">{formatDate(r.requestedDate, settings.businessProfile.dateFormat)}</span>,
    },
    {
      key: 'estimatedHandlingInr',
      label: 'Handling (INR)',
      defaultVisible: true,
      render: (r) => (
        <span className="font-mono-id text-[11px]">
          {formatInr(r.estimatedHandlingInr, settings.businessProfile.currencySymbol)}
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
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/requests/${r.id}`)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            title="View details"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {canAllocate && r.status !== 'released' && r.status !== 'cancelled' && r.status !== 'rejected' && (
            <button
              type="button"
              onClick={() => openAlloc(r)}
              className="inline-flex items-center gap-1 rounded bg-burgundy-50 px-2 py-1 text-[11px] font-medium text-burgundy-800 hover:bg-burgundy-100 dark:bg-burgundy-950/60 dark:text-burgundy-300"
            >
              <CheckCircle2 className="h-3 w-3" />
              Allocate
            </button>
          )}
          {r.status === 'allocated' && (
            <button
              type="button"
              onClick={() => navigate(`/distributions?releaseRequest=${r.id}`)}
              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Truck className="h-3 w-3" />
              Release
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
            Requests &amp; Documented Allocation
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Staff-selected units only from reviewed Available stock. No automated medical matching or real dispatch.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setForm({
                requestId: `HSP-DEMO-${Math.floor(810 + Math.random() * 180)}`,
                institutionId: institutions[0]?.id || '',
                requiredGroupLabel: settings.dictionaries.groupLabels[4] || 'Group O+',
                requiredComponentLabel: settings.dictionaries.componentLabels[1] || 'PRBC (Label)',
                quantity: 1,
                requestedDate: new Date().toISOString().slice(0, 10),
                neededByDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
                priority: 'Standard',
                status: 'under_review',
                notes: '',
              });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Hospital Request
          </button>
        )}
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search request ref, institution or group..."
        searchFilter={(r, q) =>
          r.referenceId.toLowerCase().includes(q) ||
          r.requestId.toLowerCase().includes(q) ||
          getInstAlias(r.institutionId).toLowerCase().includes(q) ||
          r.requiredGroupLabel.toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/requests/${r.id}`)}
        filterBar={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All statuses</option>
            {(['draft', 'under_review', 'approved', 'partially_allocated', 'allocated', 'released', 'rejected', 'cancelled'] as RequestStatus[]).map((st) => (
              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
            ))}
          </select>
        }
      />

      {/* New Request Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Create Fictional Hospital Request"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" form="req-form" className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white">
              Create Request
            </button>
          </>
        }
      >
        <form
          id="req-form"
          onSubmit={(e) => {
            e.preventDefault();
            const res = createRequest({
              ...form,
              reviewerId: null,
              estimatedHandlingInr: form.quantity * settings.dictionaries.defaultHandlingFeeInr,
            });
            if (!res.ok) {
              setFormError(res.error || 'Could not create request.');
              return;
            }
            setFormOpen(false);
            pushToast({ title: 'Request created (Demo)', variant: 'success' });
          }}
          className="space-y-3"
        >
          {formError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Request ID *</label>
              <input
                type="text"
                required
                value={form.requestId}
                onChange={(e) => setForm({ ...form, requestId: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Requesting Institution *</label>
              <select
                value={form.institutionId}
                onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>{i.alias}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Entered Group Label</label>
              <select
                value={form.requiredGroupLabel}
                onChange={(e) => setForm({ ...form, requiredGroupLabel: e.target.value })}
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
                value={form.requiredComponentLabel}
                onChange={(e) => setForm({ ...form, requiredComponentLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.componentLabels.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Quantity *</label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Priority Label</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as RequestAllocationRecord['priority'] })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Standard">Standard</option>
                <option value="Priority">Priority</option>
                <option value="Scheduled">Scheduled</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Requested Date</label>
              <input
                type="date"
                value={form.requestedDate}
                onChange={(e) => setForm({ ...form, requestedDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Needed By Date</label>
              <input
                type="date"
                value={form.neededByDate}
                onChange={(e) => setForm({ ...form, neededByDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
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

      {/* Allocate Units Modal */}
      <Modal
        open={Boolean(allocTarget)}
        onClose={() => setAllocTarget(null)}
        title={`Allocate Units — ${allocTarget?.referenceId}`}
        description={`Select up to ${allocTarget?.quantity || 0} available inventory unit(s) manually. Matching labels are shown first.`}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setAllocTarget(null)} className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" form="alloc-form" className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white">
              Save Allocation ({selectedUnitIds.length}/{allocTarget?.quantity || 0})
            </button>
          </>
        }
      >
        <form id="alloc-form" onSubmit={handleAllocSubmit} className="space-y-3">
          {allocError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{allocError}</div>}
          {eligibleUnitsForAlloc.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No reviewed Available units currently in inventory. Clear a held unit in Review &amp; Hold Log first.
            </div>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {eligibleUnitsForAlloc.map((u) => {
                const checked = selectedUnitIds.includes(u.id);
                const exactLabel =
                  allocTarget &&
                  u.groupLabel === allocTarget.requiredGroupLabel &&
                  u.componentLabel === allocTarget.requiredComponentLabel;
                return (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedUnitIds((prev) =>
                            checked ? prev.filter((x) => x !== u.id) : [...prev, u.id]
                          )
                        }
                        className="rounded border-slate-300 text-burgundy-700 focus:ring-burgundy-600"
                      />
                      <div>
                        <div className="font-mono-id font-bold text-slate-900 dark:text-white">
                          {u.unitId}{' '}
                          {exactLabel && (
                            <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 font-sans text-[9px] font-semibold text-emerald-800">
                              Exact label
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {u.groupLabel} • {u.componentLabel} • {u.location}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={u.status} />
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        Exp {formatDate(u.expiryDateEntered, 'dd MMM yyyy')}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};
