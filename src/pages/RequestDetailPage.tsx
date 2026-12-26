import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Truck, XCircle } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ToastAndConfirm';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDate, formatInr } from '../utils/format';

export const RequestDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const req = useBloodStore((s) => s.requests.find((r) => r.id === id));
  const inst = useBloodStore((s) => s.institutions.find((i) => i.id === req?.institutionId));
  const units = useBloodStore((s) => s.units);
  const distributions = useBloodStore((s) => s.distributions.filter((d) => d.requestRecordId === id));
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const cancelRequestAllocation = useBloodStore((s) => s.cancelRequestAllocation);
  const pushToast = useBloodStore((s) => s.pushToast);

  const [cancelOpen, setCancelOpen] = useState(false);
  const canRelease = hasPermission(activeRole, 'requests', 'release');

  if (!req) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Request not found</h2>
        <button type="button" onClick={() => navigate('/requests')} className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white">
          Back to Requests
        </button>
      </div>
    );
  }

  const allocatedUnits = units.filter((u) => req.approvedSelectedUnitIds.includes(u.id));

  return (
    <div className="space-y-4">
      <PrintHeader title={`Request Record: ${req.referenceId}`} subtitle={inst?.alias} />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/requests" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono-id text-lg font-bold text-slate-900 dark:text-white">{req.referenceId}</h1>
              <StatusBadge status={req.status} />
            </div>
            <div className="text-xs text-slate-500">
              {req.requestId} • {inst?.alias || '—'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          {canRelease && req.status === 'allocated' && (
            <button
              type="button"
              onClick={() => navigate(`/distributions?releaseRequest=${req.id}`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              <Truck className="h-3.5 w-3.5" />
              Release to Distribution Audit
            </button>
          )}
          {canRelease && req.status !== 'released' && req.status !== 'cancelled' && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel &amp; Unallocate
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-slate-400">Institution</dt>
            <dd className="mt-0.5 font-medium">{inst?.alias || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Requested Group</dt>
            <dd className="mt-0.5 font-semibold text-burgundy-800 dark:text-burgundy-300">{req.requiredGroupLabel}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Component</dt>
            <dd className="mt-0.5 font-medium">{req.requiredComponentLabel}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Quantity</dt>
            <dd className="mt-0.5 font-mono-id font-medium">{allocatedUnits.length} / {req.quantity}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Needed By</dt>
            <dd className="mt-0.5 font-medium">{formatDate(req.neededByDate, settings.businessProfile.dateFormat)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Handling Est. (Demo)</dt>
            <dd className="mt-0.5 font-mono-id font-medium">{formatInr(req.estimatedHandlingInr, settings.businessProfile.currencySymbol)}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Allocated Units ({allocatedUnits.length})
        </h2>
        {allocatedUnits.length === 0 ? (
          <p className="text-xs text-slate-400">No inventory units allocated to this request yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allocatedUnits.map((u) => (
              <Link key={u.id} to={`/units/${u.id}`} className="rounded-lg border border-slate-200 p-3 hover:border-burgundy-400 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="font-mono-id text-xs font-bold">{u.unitId}</span>
                  <StatusBadge status={u.status} />
                </div>
                <div className="mt-1 text-xs text-slate-500">{u.groupLabel} • {u.componentLabel}</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {distributions.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Linked Distribution Audit Records
          </h2>
          <div className="space-y-2">
            {distributions.map((d) => (
              <Link key={d.id} to={`/distributions/${d.id}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs hover:bg-slate-50 dark:border-slate-800">
                <span className="font-mono-id font-semibold text-burgundy-700 dark:text-burgundy-400">{d.referenceId} • {d.receiptRecord}</span>
                <StatusBadge status={d.disposition} />
              </Link>
            ))}
          </div>
        </div>
      )}

      <RevisionCommentsPanel module="requests" recordId={req.id} revisions={req.revisions} comments={req.comments} />

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel request & release units?"
        message={`This will cancel ${req.referenceId} and return all allocated units back to Available status.`}
        confirmLabel="Cancel Request"
        danger
        onConfirm={() => {
          const res = cancelRequestAllocation(req.id, 'Cancelled by staff via detail page.');
          if (res.ok) pushToast({ title: 'Request cancelled', description: 'Allocated units returned to Available.', variant: 'warning' });
        }}
      />
    </div>
  );
};
