import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Eye, Plus, Printer } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { exportToCsv, formatDateTime, formatInr } from '../utils/format';
import type { DispositionStatus, DistributionAuditRecord } from '../types/domain';

export const DistributionAuditPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const distributions = useBloodStore((s) => s.distributions);
  const requests = useBloodStore((s) => s.requests);
  const units = useBloodStore((s) => s.units);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const createDistributionFromRequest = useBloodStore((s) => s.createDistributionFromRequest);
  const pushToast = useBloodStore((s) => s.pushToast);

  const canCreate = hasPermission(activeRole, 'distributions', 'create');
  const allocatedRequests = useMemo(
    () => requests.filter((r) => !r.archived && (r.status === 'allocated' || r.status === 'partially_allocated')),
    [requests]
  );

  const [dispFilter, setDispFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    requestRecordId: '',
    receiverAlias: '',
    receiptRecord: '',
    disposition: 'dispatched_demo' as DispositionStatus,
    variance: 'None — quantities matched',
    varianceCount: 0,
    notes: '',
  });

  useEffect(() => {
    const rel = searchParams.get('releaseRequest');
    if (rel && canCreate) {
      setFormError('');
      setForm({
        requestRecordId: rel,
        receiverAlias: 'Store Desk Representative (Demo)',
        receiptRecord: `RCP-DEMO-${Math.floor(4500 + Math.random() * 500)}`,
        disposition: 'dispatched_demo',
        variance: 'None — quantities matched',
        varianceCount: 0,
        notes: 'Logged via documented demo release workflow.',
      });
      setFormOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, canCreate]);

  const getReqRef = (id: string) => requests.find((r) => r.id === id)?.referenceId || '—';
  const getUnitLabels = (ids: string[]) =>
    ids.map((id) => units.find((u) => u.id === id)?.unitId || id).join(', ');

  const filtered = useMemo(() => {
    return distributions.filter((d) => {
      if (d.archived) return false;
      if (dispFilter !== 'all' && d.disposition !== dispFilter) return false;
      return true;
    });
  }, [distributions, dispFilter]);

  const columns: DataTableColumn<DistributionAuditRecord>[] = [
    {
      key: 'referenceId',
      label: 'Audit Ref',
      sortable: true,
      sortValue: (r) => r.referenceId,
      render: (r) => (
        <span className="font-mono-id text-[11px] font-semibold text-burgundy-700 dark:text-burgundy-400">
          {r.referenceId}
        </span>
      ),
    },
    {
      key: 'requestRecordId',
      label: 'Request',
      render: (r) => <span className="font-mono-id text-[11px]">{getReqRef(r.requestRecordId)}</span>,
    },
    {
      key: 'units',
      label: 'Unit IDs',
      render: (r) => <span className="font-mono-id text-[11px] font-medium">{getUnitLabels(r.unitRecordIds)}</span>,
    },
    {
      key: 'releaseTime',
      label: 'Release Time',
      sortable: true,
      sortValue: (r) => r.releaseTime,
      render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.releaseTime)}</span>,
    },
    {
      key: 'receiverAlias',
      label: 'Receiver Alias',
      render: (r) => <span>{r.receiverAlias}</span>,
    },
    {
      key: 'receiptRecord',
      label: 'Receipt Record',
      render: (r) => <span className="font-mono-id text-[11px]">{r.receiptRecord}</span>,
    },
    {
      key: 'handlingTotalInr',
      label: 'Total (INR)',
      defaultVisible: true,
      render: (r) => <span className="font-mono-id">{formatInr(r.handlingTotalInr, settings.businessProfile.currencySymbol)}</span>,
    },
    {
      key: 'disposition',
      label: 'Disposition',
      sortable: true,
      sortValue: (r) => r.disposition,
      render: (r) => <StatusBadge status={r.disposition} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/distributions/${r.id}`);
          }}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-burgundy-700 hover:bg-burgundy-50 dark:text-burgundy-400"
        >
          <Eye className="h-3.5 w-3.5" />
          Summary
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Distribution &amp; Inventory Audit
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Printable fictional traceability summaries and variance logs. No real blood dispatch or external connections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={() => {
              exportToCsv(
                'leo-bloodconnect-distribution-audit',
                ['Audit Ref', 'Request', 'Unit IDs', 'Release Time', 'Receiver Alias', 'Receipt Record', 'Disposition', 'Variance', 'Total INR'],
                filtered.map((d) => [
                  d.referenceId,
                  getReqRef(d.requestRecordId),
                  getUnitLabels(d.unitRecordIds),
                  d.releaseTime,
                  d.receiverAlias,
                  d.receiptRecord,
                  d.disposition,
                  d.variance,
                  d.handlingTotalInr,
                ])
              );
              pushToast({ title: 'Audit CSV exported', variant: 'success' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setForm({
                  requestRecordId: allocatedRequests[0]?.id || '',
                  receiverAlias: 'Store Desk Representative (Demo)',
                  receiptRecord: `RCP-DEMO-${Math.floor(4500 + Math.random() * 500)}`,
                  disposition: 'dispatched_demo',
                  variance: 'None — quantities matched',
                  varianceCount: 0,
                  notes: '',
                });
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Release Audit
            </button>
          )}
        </div>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search audit ref, receipt or receiver alias..."
        searchFilter={(r, q) =>
          r.referenceId.toLowerCase().includes(q) ||
          r.receiverAlias.toLowerCase().includes(q) ||
          r.receiptRecord.toLowerCase().includes(q) ||
          getReqRef(r.requestRecordId).toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/distributions/${r.id}`)}
        filterBar={
          <select
            value={dispFilter}
            onChange={(e) => setDispFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All dispositions</option>
            <option value="dispatched_demo">Dispatched (Demo)</option>
            <option value="received_logged">Receipt Logged</option>
            <option value="variance_flagged">Variance Flagged</option>
            <option value="returned_logged">Returned Logged</option>
            <option value="closed_reconciled">Reconciled</option>
          </select>
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Log Documented Release (DEMO)"
        description="Atomically marks the linked request and allocated units as Released."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" form="dist-form" className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white">
              Create Release Audit
            </button>
          </>
        }
      >
        <form
          id="dist-form"
          onSubmit={(e) => {
            e.preventDefault();
            const res = createDistributionFromRequest(form);
            if (!res.ok) {
              setFormError(res.error || 'Could not log distribution audit.');
              return;
            }
            setFormOpen(false);
            pushToast({ title: 'Release audit logged (DEMO)', variant: 'success' });
          }}
          className="space-y-3"
        >
          {formError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</div>}
          <div>
            <label className="mb-1 block text-xs font-medium">Allocated Request *</label>
            <select
              required
              value={form.requestRecordId}
              onChange={(e) => setForm({ ...form, requestRecordId: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {allocatedRequests.length === 0 && <option value="">No allocated requests ready</option>}
              {allocatedRequests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.referenceId} ({r.approvedSelectedUnitIds.length} unit(s))
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Receiver Alias *</label>
              <input
                type="text"
                required
                value={form.receiverAlias}
                onChange={(e) => setForm({ ...form, receiverAlias: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Receipt Record Ref *</label>
              <input
                type="text"
                required
                value={form.receiptRecord}
                onChange={(e) => setForm({ ...form, receiptRecord: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Disposition</label>
              <select
                value={form.disposition}
                onChange={(e) => setForm({ ...form, disposition: e.target.value as DispositionStatus })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="dispatched_demo">Dispatched (Demo)</option>
                <option value="received_logged">Receipt Logged</option>
                <option value="variance_flagged">Variance Flagged</option>
                <option value="closed_reconciled">Reconciled</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Variance Count</label>
              <input
                type="number"
                min={0}
                value={form.varianceCount}
                onChange={(e) => setForm({ ...form, varianceCount: Number(e.target.value) })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Variance Note</label>
            <input
              type="text"
              value={form.variance}
              onChange={(e) => setForm({ ...form, variance: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Audit Notes</label>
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
