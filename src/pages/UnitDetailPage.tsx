import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Printer, ShieldAlert } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDate, formatInr, getExpiryFlag } from '../utils/format';
import type { UnitStatus } from '../types/domain';

export const UnitDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const unit = useBloodStore((s) => s.units.find((u) => u.id === id));
  const donation = useBloodStore((s) => s.donations.find((d) => d.id === unit?.donationEventId));
  const donor = useBloodStore((s) => s.donors.find((d) => d.id === donation?.donorId));
  const reviews = useBloodStore((s) => s.reviews.filter((r) => r.unitRecordId === id));
  const request = useBloodStore((s) =>
    s.requests.find((r) => r.id === unit?.allocatedRequestId || r.approvedSelectedUnitIds.includes(id || ''))
  );
  const distributions = useBloodStore((s) =>
    s.distributions.filter((d) => d.unitRecordIds.includes(id || ''))
  );
  const sites = useBloodStore((s) => s.sites);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const transitionUnitStatus = useBloodStore((s) => s.transitionUnitStatus);
  const pushToast = useBloodStore((s) => s.pushToast);

  const [statusNote, setStatusNote] = useState('');
  const canUpdate = hasPermission(activeRole, 'units', 'review');

  if (!unit) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Inventory unit not found</h2>
        <button
          type="button"
          onClick={() => navigate('/units')}
          className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          Back to Unit Inventory
        </button>
      </div>
    );
  }

  const site = sites.find((s) => s.id === unit.siteId);
  const expiryFlag = getExpiryFlag(unit.expiryDateEntered, settings.businessProfile.expiryWarningDays);

  const handleTransition = (target: UnitStatus) => {
    const res = transitionUnitStatus(unit.id, target, statusNote || `Manual transition to ${target}.`);
    if (!res.ok) {
      pushToast({ title: 'Transition blocked', description: res.error, variant: 'error' });
      return;
    }
    setStatusNote('');
    pushToast({ title: `Unit marked ${target}`, variant: 'success' });
  };

  return (
    <div className="space-y-4">
      <PrintHeader title={`Traceability Summary: ${unit.unitId}`} subtitle={`${unit.referenceId} • ${unit.groupLabel} • ${unit.componentLabel}`} />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/units"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono-id text-lg font-bold text-slate-900 dark:text-white">{unit.unitId}</h1>
              <StatusBadge status={unit.status} />
              {(expiryFlag === 'expired' || expiryFlag === 'expiring_soon') &&
                unit.status !== 'released' &&
                unit.status !== 'disposed' && <StatusBadge status={expiryFlag} />}
            </div>
            <div className="font-mono-id text-xs text-slate-500">
              {unit.referenceId} • {unit.groupLabel} • {unit.componentLabel}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Traceability Sheet
          </button>
          <button
            type="button"
            onClick={() => navigate(`/reviews?unit=${unit.id}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Open Review Queue
          </button>
        </div>
      </div>

      {/* End-to-End Lineage Strip */}
      <div className="rounded-xl border border-burgundy-200 bg-burgundy-50/40 p-4 dark:border-burgundy-900 dark:bg-burgundy-950/20">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-800 dark:text-burgundy-300">
          End-to-End Record Lineage (Synthetic Demo)
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            to={donor ? `/donors/${donor.id}` : '#'}
            className="rounded-lg border border-white bg-white px-3 py-2 shadow-xs hover:border-burgundy-300 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="text-[10px] uppercase text-slate-400">1. Donor</div>
            <div className="font-semibold text-slate-900 dark:text-white">{donor?.donorAlias || '—'}</div>
          </Link>
          <ArrowRight className="h-4 w-4 text-burgundy-400" />
          <Link
            to={donation ? `/donations/${donation.id}` : '#'}
            className="rounded-lg border border-white bg-white px-3 py-2 shadow-xs hover:border-burgundy-300 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="text-[10px] uppercase text-slate-400">2. Donation</div>
            <div className="font-mono-id font-semibold text-slate-900 dark:text-white">{donation?.referenceId || '—'}</div>
          </Link>
          <ArrowRight className="h-4 w-4 text-burgundy-400" />
          <div className="rounded-lg border-2 border-burgundy-700 bg-white px-3 py-2 shadow-xs dark:bg-slate-900">
            <div className="text-[10px] uppercase text-burgundy-700 dark:text-burgundy-400">3. Unit</div>
            <div className="font-mono-id font-bold text-slate-900 dark:text-white">{unit.unitId}</div>
          </div>
          <ArrowRight className="h-4 w-4 text-burgundy-400" />
          <Link
            to={reviews[0] ? `/reviews/${reviews[0].id}` : '/reviews'}
            className="rounded-lg border border-white bg-white px-3 py-2 shadow-xs hover:border-burgundy-300 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="text-[10px] uppercase text-slate-400">4. Review</div>
            <div className="font-semibold text-slate-900 dark:text-white">
              {reviews[0] ? reviews[0].recordedReviewStatus.replace(/_/g, ' ') : 'None logged'}
            </div>
          </Link>
          <ArrowRight className="h-4 w-4 text-burgundy-400" />
          <Link
            to={request ? `/requests/${request.id}` : '/requests'}
            className="rounded-lg border border-white bg-white px-3 py-2 shadow-xs hover:border-burgundy-300 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="text-[10px] uppercase text-slate-400">5. Request</div>
            <div className="font-mono-id font-semibold text-slate-900 dark:text-white">
              {request ? request.referenceId : 'Unallocated'}
            </div>
          </Link>
          <ArrowRight className="h-4 w-4 text-burgundy-400" />
          <Link
            to={distributions[0] ? `/distributions/${distributions[0].id}` : '/distributions'}
            className="rounded-lg border border-white bg-white px-3 py-2 shadow-xs hover:border-burgundy-300 dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="text-[10px] uppercase text-slate-400">6. Distribution</div>
            <div className="font-mono-id font-semibold text-slate-900 dark:text-white">
              {distributions[0] ? distributions[0].referenceId : 'Pending'}
            </div>
          </Link>
        </div>
      </div>

      {/* Unit Details & Status Transitions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Unit Record &amp; Storage Metadata
          </h2>
          <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-slate-400">Site</dt>
              <dd className="mt-0.5 font-medium">{site?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Location</dt>
              <dd className="mt-0.5 font-medium">{unit.location}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Expiry (As Entered)</dt>
              <dd className="mt-0.5 font-medium">
                {formatDate(unit.expiryDateEntered, settings.businessProfile.dateFormat)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Quantity</dt>
              <dd className="mt-0.5 font-mono-id font-medium">{unit.quantity}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Handling Fee (Demo)</dt>
              <dd className="mt-0.5 font-mono-id font-medium">
                {formatInr(unit.unitFeeInr, settings.businessProfile.currencySymbol)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Linked Request</dt>
              <dd className="mt-0.5 font-mono-id font-medium">
                {request ? request.referenceId : '—'}
              </dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-400">Chain-of-Record Notes</div>
            <p className="mt-1 whitespace-pre-line text-xs text-slate-700 dark:text-slate-300">
              {unit.chainOfRecordNotes || 'No chain-of-record notes recorded.'}
            </p>
          </div>
        </div>

        <div className="no-print rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Manual Status Controls
          </h2>
          {canUpdate ? (
            <div className="space-y-2.5">
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Reason / chain-of-record note..."
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['hold', 'available', 'expired', 'disposed'] as UnitStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={unit.status === st}
                    onClick={() => handleTransition(st)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium capitalize text-slate-700 hover:bg-burgundy-50 hover:text-burgundy-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400">
                Transitioning to <strong>Available</strong> enforces the Review &amp; Hold approval gate.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Your active demo role ({activeRole}) cannot modify unit statuses directly.
            </p>
          )}
        </div>
      </div>

      <RevisionCommentsPanel
        module="units"
        recordId={unit.id}
        revisions={unit.revisions}
        comments={unit.comments}
      />
    </div>
  );
};
