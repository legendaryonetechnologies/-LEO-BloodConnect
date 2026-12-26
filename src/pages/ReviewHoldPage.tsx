import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, PauseCircle, Plus, XCircle } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { formatDate } from '../utils/format';
import type { ReviewDecisionStatus, ReviewHoldRecord } from '../types/domain';

export const ReviewHoldPage: React.FC = () => {
  const navigate = useNavigate();
  const reviews = useBloodStore((s) => s.reviews);
  const units = useBloodStore((s) => s.units);
  const staff = useBloodStore((s) => s.staff);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const createReview = useBloodStore((s) => s.createReview);
  const decideReview = useBloodStore((s) => s.decideReview);
  const pushToast = useBloodStore((s) => s.pushToast);

  const canCreate = hasPermission(activeRole, 'reviews', 'create');
  const canReview = hasPermission(activeRole, 'reviews', 'release');

  const [statusFilter, setStatusFilter] = useState('all');
  const [decisionTarget, setDecisionTarget] = useState<ReviewHoldRecord | null>(null);
  const [decisionType, setDecisionType] = useState<'approved_release' | 'hold' | 'rejected'>('approved_release');
  const [resolutionNote, setResolutionNote] = useState('');
  const [releaseApproval, setReleaseApproval] = useState('');
  const [decisionError, setDecisionError] = useState('');

  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    unitRecordId: units.find((u) => !u.archived)?.id || '',
    recordedReviewStatus: 'hold' as ReviewDecisionStatus,
    reviewerId: staff.find((m) => m.roleId === 'reviewer')?.id || staff[0]?.id || '',
    reviewDate: new Date().toISOString().slice(0, 10),
    holdReason: settings.dictionaries.holdReasons[0] || '',
    resolutionNote: '',
    releaseApproval: '',
  });

  const getUnit = (id: string) => units.find((u) => u.id === id);
  const getStaffName = (id: string) => staff.find((m) => m.id === id)?.name || '—';

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (r.archived) return false;
      if (statusFilter !== 'all' && r.recordedReviewStatus !== statusFilter) return false;
      return true;
    });
  }, [reviews, statusFilter]);

  const openDecision = (r: ReviewHoldRecord, type: 'approved_release' | 'hold' | 'rejected') => {
    setDecisionTarget(r);
    setDecisionType(type);
    setResolutionNote(r.resolutionNote || '');
    setReleaseApproval(
      type === 'approved_release'
        ? `APPROVED — DEMO-${r.referenceId.slice(-4)}`
        : type === 'rejected'
          ? `REJECTED — DEMO-${r.referenceId.slice(-4)}`
          : ''
    );
    setDecisionError('');
  };

  const submitDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    const res = decideReview(decisionTarget.id, decisionType, resolutionNote, releaseApproval);
    if (!res.ok) {
      setDecisionError(res.error || 'Decision failed.');
      return;
    }
    setDecisionTarget(null);
    pushToast({
      title: decisionType === 'approved_release' ? 'Unit released to Available' : `Review marked ${decisionType}`,
      description: `${decisionTarget.referenceId} updated atomically.`,
      variant: decisionType === 'approved_release' ? 'success' : 'warning',
    });
  };

  const columns: DataTableColumn<ReviewHoldRecord>[] = [
    {
      key: 'referenceId',
      label: 'Review Ref',
      sortable: true,
      sortValue: (r) => r.referenceId,
      render: (r) => (
        <span className="font-mono-id text-[11px] font-semibold text-burgundy-700 dark:text-burgundy-400">
          {r.referenceId}
        </span>
      ),
    },
    {
      key: 'unit',
      label: 'Unit ID & Label',
      sortable: true,
      sortValue: (r) => getUnit(r.unitRecordId)?.unitId || '',
      render: (r) => {
        const u = getUnit(r.unitRecordId);
        return (
          <div>
            <div className="font-mono-id font-bold text-slate-900 dark:text-white">{u?.unitId || '—'}</div>
            <div className="text-[10px] text-slate-500">
              {u ? `${u.groupLabel} • ${u.componentLabel}` : '—'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'recordedReviewStatus',
      label: 'Review Status',
      sortable: true,
      sortValue: (r) => r.recordedReviewStatus,
      render: (r) => <StatusBadge status={r.recordedReviewStatus} />,
    },
    {
      key: 'reviewerId',
      label: 'Reviewer',
      render: (r) => <span>{getStaffName(r.reviewerId)}</span>,
    },
    {
      key: 'reviewDate',
      label: 'Review Date',
      sortable: true,
      sortValue: (r) => r.reviewDate,
      render: (r) => <span className="whitespace-nowrap">{formatDate(r.reviewDate, settings.businessProfile.dateFormat)}</span>,
    },
    {
      key: 'holdReason',
      label: 'Hold Reason',
      render: (r) => <span className="line-clamp-2 max-w-[240px]">{r.holdReason}</span>,
    },
    {
      key: 'releaseApproval',
      label: 'Approval Ref',
      defaultVisible: false,
      render: (r) => <span className="font-mono-id text-[11px]">{r.releaseApproval || '—'}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="View review"
            onClick={() => navigate(`/reviews/${r.id}`)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {canReview && r.recordedReviewStatus !== 'approved_release' && (
            <>
              <button
                type="button"
                title="Approve & release unit to Available"
                onClick={() => openDecision(r, 'approved_release')}
                className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Keep on hold"
                onClick={() => openDecision(r, 'hold')}
                className="rounded p-1 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
              >
                <PauseCircle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Reject release"
                onClick={() => openDecision(r, 'rejected')}
                className="rounded p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <XCircle className="h-3.5 w-3.5" />
              </button>
            </>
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
            Review &amp; Hold Log
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Manual administrative release authorisation only. No automated medical interpretation or safety certification.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setNewForm({
                unitRecordId: units.find((u) => !u.archived)?.id || '',
                recordedReviewStatus: 'hold',
                reviewerId: staff.find((m) => m.roleId === 'reviewer')?.id || staff[0]?.id || '',
                reviewDate: new Date().toISOString().slice(0, 10),
                holdReason: settings.dictionaries.holdReasons[0] || '',
                resolutionNote: '',
                releaseApproval: '',
              });
              setNewOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Review / Hold
          </button>
        )}
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search review ref, unit ID or reason..."
        searchFilter={(r, q) =>
          r.referenceId.toLowerCase().includes(q) ||
          r.holdReason.toLowerCase().includes(q) ||
          (getUnit(r.unitRecordId)?.unitId.toLowerCase().includes(q) ?? false)
        }
        onRowClick={(r) => navigate(`/reviews/${r.id}`)}
        filterBar={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All review statuses</option>
            <option value="pending">Pending</option>
            <option value="hold">On Hold</option>
            <option value="approved_release">Approved Release</option>
            <option value="rejected">Rejected</option>
          </select>
        }
      />

      {/* Decision Modal */}
      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={
          decisionType === 'approved_release'
            ? `Approve Release — ${decisionTarget?.referenceId}`
            : decisionType === 'hold'
              ? `Keep on Hold — ${decisionTarget?.referenceId}`
              : `Reject Release — ${decisionTarget?.referenceId}`
        }
        description="This action atomically updates the linked inventory unit status and appends a revision snapshot."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDecisionTarget(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="decision-form"
              className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              Record Decision
            </button>
          </>
        }
      >
        <form id="decision-form" onSubmit={submitDecision} className="space-y-3">
          {decisionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {decisionError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium">Release Approval / Reference *</label>
            <input
              type="text"
              value={releaseApproval}
              onChange={(e) => setReleaseApproval(e.target.value)}
              placeholder="e.g., APPROVED — DEMO-REV-012"
              className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Resolution Note</label>
            <textarea
              rows={3}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Record administrative review observations..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>

      {/* Create Review Modal */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Log New Review / Hold Entry"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="new-review-form"
              className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white"
            >
              Create Log
            </button>
          </>
        }
      >
        <form
          id="new-review-form"
          onSubmit={(e) => {
            e.preventDefault();
            const res = createReview(newForm);
            if (res.ok) {
              setNewOpen(false);
              pushToast({ title: 'Review log created', variant: 'success' });
            } else {
              pushToast({ title: 'Error', description: res.error, variant: 'error' });
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium">Inventory Unit *</label>
            <select
              value={newForm.unitRecordId}
              onChange={(e) => setNewForm({ ...newForm, unitRecordId: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {units.filter((u) => !u.archived).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.unitId} — {u.groupLabel} ({u.status})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Reviewer</label>
              <select
                value={newForm.reviewerId}
                onChange={(e) => setNewForm({ ...newForm, reviewerId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {staff.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Review Date</label>
              <input
                type="date"
                value={newForm.reviewDate}
                onChange={(e) => setNewForm({ ...newForm, reviewDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Hold Reason</label>
            <select
              value={newForm.holdReason}
              onChange={(e) => setNewForm({ ...newForm, holdReason: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {settings.dictionaries.holdReasons.map((reason) => (
                <option key={reason} value={reason}>{reason}</option>
              ))}
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};
