import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Database, Printer } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDate } from '../utils/format';

export const DonationDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const event = useBloodStore((s) => s.donations.find((d) => d.id === id));
  const donor = useBloodStore((s) => s.donors.find((d) => d.id === event?.donorId));
  const units = useBloodStore((s) => s.units.filter((u) => u.donationEventId === id));
  const sites = useBloodStore((s) => s.sites);
  const staff = useBloodStore((s) => s.staff);
  const dateFormat = useBloodStore((s) => s.settings.businessProfile.dateFormat);

  if (!event) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Donation event not found</h2>
        <button
          type="button"
          onClick={() => navigate('/donations')}
          className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          Back to Donation Events
        </button>
      </div>
    );
  }

  const site = sites.find((s) => s.id === event.siteId);
  const clerk = staff.find((m) => m.id === event.loggedById);

  return (
    <div className="space-y-4">
      <PrintHeader title={`Donation Event: ${event.referenceId}`} subtitle={event.donationReference} />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/donations"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">{event.donationReference}</h1>
              <StatusBadge status={event.reviewStatus} />
            </div>
            <div className="font-mono-id text-xs text-slate-500">{event.referenceId}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Summary
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-slate-400">Linked Donor</dt>
            <dd className="mt-0.5 font-medium">
              {donor ? (
                <Link to={`/donors/${donor.id}`} className="text-burgundy-700 hover:underline dark:text-burgundy-400">
                  {donor.donorAlias}
                </Link>
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Event Date</dt>
            <dd className="mt-0.5 font-medium">{formatDate(event.date, dateFormat)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Collection Site</dt>
            <dd className="mt-0.5 font-medium">{site?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Group Label</dt>
            <dd className="mt-0.5 font-semibold text-burgundy-800 dark:text-burgundy-300">{event.groupLabel}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Component &amp; Volume</dt>
            <dd className="mt-0.5 font-medium">
              {event.componentReference} • {event.volumeMl} mL
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Logged By</dt>
            <dd className="mt-0.5 font-medium">{clerk?.name || '—'}</dd>
          </div>
        </dl>
        {event.notes && (
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            {event.notes}
          </p>
        )}
      </div>

      {/* Linked Units */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <Database className="h-3.5 w-3.5 text-burgundy-700 dark:text-burgundy-400" />
          Generated Inventory Units ({units.length})
        </div>
        {units.length === 0 ? (
          <p className="text-xs text-slate-400">No inventory units created from this event yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((u) => (
              <Link
                key={u.id}
                to={`/units/${u.id}`}
                className="rounded-lg border border-slate-200 p-3 transition-colors hover:border-burgundy-300 hover:bg-burgundy-50/30 dark:border-slate-700 dark:hover:border-burgundy-700"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-id text-xs font-bold text-slate-900 dark:text-white">
                    {u.unitId}
                  </span>
                  <StatusBadge status={u.status} />
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {u.groupLabel} • {u.componentLabel}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {u.location} • Expiry: {formatDate(u.expiryDateEntered, dateFormat)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <RevisionCommentsPanel
        module="donations"
        recordId={event.id}
        revisions={event.revisions}
        comments={event.comments}
      />
    </div>
  );
};
