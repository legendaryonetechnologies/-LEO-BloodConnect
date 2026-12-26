import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDateTime, formatInr } from '../utils/format';

export const DistributionDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const record = useBloodStore((s) => s.distributions.find((d) => d.id === id));
  const req = useBloodStore((s) => s.requests.find((r) => r.id === record?.requestRecordId));
  const inst = useBloodStore((s) => s.institutions.find((i) => i.id === req?.institutionId));
  const units = useBloodStore((s) => s.units.filter((u) => record?.unitRecordIds.includes(u.id)));
  const staff = useBloodStore((s) => s.staff);
  const symbol = useBloodStore((s) => s.settings.businessProfile.currencySymbol);

  if (!record) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Distribution audit record not found</h2>
        <button type="button" onClick={() => navigate('/distributions')} className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white">
          Back to Distribution Audit
        </button>
      </div>
    );
  }

  const reviewer = staff.find((m) => m.id === record.reviewerId);

  return (
    <div className="space-y-4">
      <PrintHeader
        title={`Distribution Traceability Summary: ${record.referenceId}`}
        subtitle={`${record.receiptRecord} • DEMO ONLY`}
      />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/distributions" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono-id text-lg font-bold text-slate-900 dark:text-white">{record.referenceId}</h1>
              <StatusBadge status={record.disposition} />
            </div>
            <div className="text-xs text-slate-500">
              Receipt: <span className="font-mono-id">{record.receiptRecord}</span> • {inst?.alias || '—'}
            </div>
          </div>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800">
          <Printer className="h-3.5 w-3.5" />
          Print DEMO Traceability Summary
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-slate-400">Request</dt>
            <dd className="mt-0.5 font-mono-id font-semibold">
              {req ? (
                <Link to={`/requests/${req.id}`} className="text-burgundy-700 hover:underline dark:text-burgundy-400">
                  {req.referenceId}
                </Link>
              ) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Release Timestamp</dt>
            <dd className="mt-0.5 font-medium">{formatDateTime(record.releaseTime)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Receiver Alias</dt>
            <dd className="mt-0.5 font-medium">{record.receiverAlias}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Reviewer</dt>
            <dd className="mt-0.5 font-medium">{reviewer?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Handling Total (Demo)</dt>
            <dd className="mt-0.5 font-mono-id font-semibold">{formatInr(record.handlingTotalInr, symbol)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Variance</dt>
            <dd className="mt-0.5 font-medium">{record.variance}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Released Unit Records ({units.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {units.map((u) => (
            <Link key={u.id} to={`/units/${u.id}`} className="rounded-lg border border-slate-200 p-3 hover:border-burgundy-400 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="font-mono-id text-xs font-bold">{u.unitId}</span>
                <StatusBadge status={u.status} />
              </div>
              <div className="mt-1 text-xs text-slate-500">{u.groupLabel} • {u.componentLabel}</div>
            </Link>
          ))}
        </div>
      </div>

      <RevisionCommentsPanel module="distributions" recordId={record.id} revisions={record.revisions} comments={record.comments} />
    </div>
  );
};
