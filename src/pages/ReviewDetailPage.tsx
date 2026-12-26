import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader, RevisionCommentsPanel } from '../components/common/DetailPanels';
import { formatDate } from '../utils/format';

export const ReviewDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const review = useBloodStore((s) => s.reviews.find((r) => r.id === id));
  const unit = useBloodStore((s) => s.units.find((u) => u.id === review?.unitRecordId));
  const staff = useBloodStore((s) => s.staff);
  const dateFormat = useBloodStore((s) => s.settings.businessProfile.dateFormat);

  if (!review) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Review record not found</h2>
        <button
          type="button"
          onClick={() => navigate('/reviews')}
          className="mt-3 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          Back to Review &amp; Hold Log
        </button>
      </div>
    );
  }

  const reviewer = staff.find((m) => m.id === review.reviewerId);

  return (
    <div className="space-y-4">
      <PrintHeader title={`Review Record: ${review.referenceId}`} subtitle={unit ? `Unit ${unit.unitId}` : undefined} />
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/reviews"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono-id text-lg font-bold text-slate-900 dark:text-white">{review.referenceId}</h1>
              <StatusBadge status={review.recordedReviewStatus} />
            </div>
            <div className="text-xs text-slate-500">
              Linked unit:{' '}
              {unit ? (
                <Link to={`/units/${unit.id}`} className="font-mono-id font-semibold text-burgundy-700 hover:underline dark:text-burgundy-400">
                  {unit.unitId}
                </Link>
              ) : '—'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Printer className="h-3.5 w-3.5" />
          Print
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-slate-400">Reviewer</dt>
            <dd className="mt-0.5 font-medium">{reviewer?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Review Date</dt>
            <dd className="mt-0.5 font-medium">{formatDate(review.reviewDate, dateFormat)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Approval Reference</dt>
            <dd className="mt-0.5 font-mono-id font-medium">{review.releaseApproval || 'Pending'}</dd>
          </div>
          <div className="sm:col-span-3">
            <dt className="text-slate-400">Hold Reason</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{review.holdReason}</dd>
          </div>
          <div className="sm:col-span-3">
            <dt className="text-slate-400">Resolution Note</dt>
            <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
              {review.resolutionNote || 'No resolution note entered yet.'}
            </dd>
          </div>
        </dl>
      </div>

      <RevisionCommentsPanel
        module="reviews"
        recordId={review.id}
        revisions={review.revisions}
        comments={review.comments}
      />
    </div>
  );
};
