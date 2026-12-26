import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Droplets, Plus, Printer } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDate, formatDateTime } from '../utils/format';

export const DonorDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const donor = useBloodStore((s) => s.donors.find((d) => d.id === id));
  const donations = useBloodStore((s) => s.donations.filter((e) => e.donorId === id));
  const units = useBloodStore((s) => s.units);
  const sites = useBloodStore((s) => s.sites);
  const staff = useBloodStore((s) => s.staff);
  const dateFormat = useBloodStore((s) => s.settings.businessProfile.dateFormat);

  if (!donor) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Donor record not found</h2>
        <button
          type="button"
          onClick={() => navigate('/donors')}
          className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          Back to Donor Directory
        </button>
      </div>
    );
  }

  const site = sites.find((s) => s.id === donor.siteId);
  const reviewer = staff.find((m) => m.id === donor.reviewerId);
  const linkedDonationIds = new Set(donations.map((d) => d.id));
  const linkedUnits = units.filter((u) => linkedDonationIds.has(u.donationEventId));

  return (
    <div className="space-y-4">
      <PrintHeader title={`Donor Record: ${donor.referenceId}`} subtitle={donor.donorAlias} />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/donors"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">{donor.donorAlias}</h1>
              <StatusBadge status={donor.eligibilityStatus} />
            </div>
            <div className="font-mono-id text-xs text-slate-500">
              {donor.referenceId} • {donor.donorReference}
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
            Print DEMO Summary
          </button>
          <button
            type="button"
            onClick={() => navigate(`/donations?newForDonor=${donor.id}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Donation Event
          </button>
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Synthetic Donor Profile Details
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-slate-400">Age Band</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{donor.ageBand}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Contact Label</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{donor.contactLabel}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Site</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{site?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Previous Record Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">
                {formatDate(donor.previousRecordDate, dateFormat)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Recorded Reviewer</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{reviewer?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Last Updated</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{formatDateTime(donor.updatedAt)}</dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-400">Administrative Note</div>
            <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
              {donor.note || 'No additional notes recorded.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Linked Traceability Summary
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-[11px] text-slate-500">Donation Events</div>
              <div className="mt-1 text-2xl font-bold text-burgundy-700 dark:text-burgundy-400">
                {donations.length}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-[11px] text-slate-500">Labelled Units</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {linkedUnits.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Linked Donation Events */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <Droplets className="h-3.5 w-3.5 text-burgundy-700 dark:text-burgundy-400" />
          Linked Donation Events ({donations.length})
        </div>
        {donations.length === 0 ? (
          <p className="text-xs text-slate-400">No donation events logged for this synthetic donor yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-400 dark:border-slate-800">
                  <th className="py-2 pr-3">Event Ref</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Group Label</th>
                  <th className="py-2 pr-3">Component</th>
                  <th className="py-2 pr-3">Volume</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {donations.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => navigate(`/donations/${ev.id}`)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2 pr-3 font-mono-id font-semibold text-burgundy-700 dark:text-burgundy-400">
                      {ev.referenceId}
                    </td>
                    <td className="py-2 pr-3">{formatDate(ev.date, dateFormat)}</td>
                    <td className="py-2 pr-3 font-medium">{ev.groupLabel}</td>
                    <td className="py-2 pr-3">{ev.componentReference}</td>
                    <td className="py-2 pr-3 font-mono-id">{ev.volumeMl} mL</td>
                    <td className="py-2"><StatusBadge status={ev.reviewStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RevisionCommentsPanel
        module="donors"
        recordId={donor.id}
        revisions={donor.revisions}
        comments={donor.comments}
      />
    </div>
  );
};
