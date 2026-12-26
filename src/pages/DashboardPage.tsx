import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  Database,
  Droplets,
  Plus,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBloodStore } from '../store/useBloodStore';
import {
  selectDashboardMetrics,
  selectGroupDistributionChart,
  selectUnitStatusMatrix,
  selectUnitsByStatusChart,
} from '../store/selectors';
import { StatusBadge } from '../components/common/StatusBadge';
import { cn, formatDate, formatDateTime, getExpiryFlag } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const store = useBloodStore();
  const { units, reviews, requests, activityLog, settings } = store;

  const metrics = useMemo(() => selectDashboardMetrics(store), [store]);
  const matrixData = useMemo(() => selectUnitStatusMatrix(store), [store]);
  const statusChart = useMemo(() => selectUnitsByStatusChart(store), [store]);
  const groupChart = useMemo(() => selectGroupDistributionChart(store), [store]);

  const warnDays = settings.businessProfile.expiryWarningDays;

  const expiryWatchUnits = useMemo(
    () =>
      units
        .filter((u) => {
          if (u.archived || u.status === 'released' || u.status === 'disposed') return false;
          const flag = getExpiryFlag(u.expiryDateEntered, warnDays);
          return flag === 'expired' || flag === 'expiring_soon';
        })
        .sort((a, b) => a.expiryDateEntered.localeCompare(b.expiryDateEntered))
        .slice(0, 6),
    [units, warnDays]
  );

  const pendingReviewQueue = useMemo(
    () =>
      reviews
        .filter((r) => !r.archived && (r.recordedReviewStatus === 'pending' || r.recordedReviewStatus === 'hold'))
        .slice(0, 5),
    [reviews]
  );

  const kpis = [
    {
      label: 'Donations Logged',
      value: metrics.donationsLogged,
      sub: `${metrics.activeDonors} synthetic donor profiles`,
      icon: Droplets,
      to: '/donations',
      accent: 'text-burgundy-700 bg-burgundy-50 dark:bg-burgundy-950/50 dark:text-burgundy-300',
    },
    {
      label: 'Available Units',
      value: metrics.availableUnits,
      sub: `${metrics.totalUnits} total active units`,
      icon: Database,
      to: '/units?status=available',
      accent: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    {
      label: 'Held Stock',
      value: metrics.heldUnits,
      sub: `${metrics.pendingReviews} awaiting review decision`,
      icon: ShieldAlert,
      to: '/reviews',
      accent: 'text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300',
    },
    {
      label: 'Expiry Watch',
      value: metrics.expiringSoonUnits + metrics.expiredUnits,
      sub: `${metrics.expiredUnits} elapsed • ${metrics.expiringSoonUnits} ≤${warnDays}d`,
      icon: CalendarClock,
      to: '/units?expiry=expiring_soon',
      accent: 'text-red-700 bg-red-50 dark:bg-red-950/50 dark:text-red-300',
    },
    {
      label: 'Requests in Review',
      value: metrics.requestsUnderReview,
      sub: `${requests.filter((r) => r.status === 'allocated').length} allocated ready to release`,
      icon: ClipboardCheck,
      to: '/requests',
      accent: 'text-sky-700 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-300',
    },
    {
      label: 'Traceability Exceptions',
      value: metrics.traceabilityExceptions,
      sub: 'Flags, variances & expired',
      icon: AlertTriangle,
      to: '/distributions',
      accent: 'text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Operations &amp; Traceability Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {settings.businessProfile.organizationName} • Live metrics derived from local synthetic records
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/donors"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Users className="h-3.5 w-3.5" />
            Donor Directory
          </Link>
          <Link
            to="/donations"
            className="inline-flex items-center gap-1.5 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-xs font-semibold text-burgundy-800 hover:bg-burgundy-100 dark:border-burgundy-800 dark:bg-burgundy-950/50 dark:text-burgundy-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Donation
          </Link>
          <Link
            to="/requests"
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-burgundy-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Request
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-burgundy-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-burgundy-700"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span className={cn('rounded-lg p-1.5', kpi.accent)}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 font-mono-id text-2xl font-bold text-slate-900 dark:text-white">
                {kpi.value}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                {kpi.sub}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Signature Inventory Status Grid Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Inventory Status Grid — Component × Recorded Group Label
            </h2>
            <p className="text-[11px] text-slate-500">
              Primary number shows <strong>Available</strong> units; sub-badges show Hold (H) and Allocated (A). Click any cell to inspect units.
            </p>
          </div>
          <Link
            to="/units"
            className="inline-flex items-center gap-1 text-xs font-medium text-burgundy-700 hover:underline dark:text-burgundy-400"
          >
            Open Full Inventory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Component Label
                </th>
                {matrixData.groups.map((g) => (
                  <th
                    key={g}
                    className="px-1.5 py-2 text-center text-[11px] font-bold text-burgundy-800 dark:text-burgundy-300"
                  >
                    {g.replace('Group ', '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {matrixData.matrix.map((row) => (
                <tr key={row.component}>
                  <td className="py-2 pr-3 font-medium text-slate-800 dark:text-slate-200">
                    {row.component}
                  </td>
                  {matrixData.groups.map((g) => {
                    const c = row.counts[g];
                    const hasData = c.available > 0 || c.hold > 0 || c.allocated > 0;
                    return (
                      <td key={g} className="p-1 text-center">
                        <button
                          type="button"
                          onClick={() => navigate(`/units?group=${encodeURIComponent(g)}`)}
                          className={cn(
                            'w-full rounded-lg border px-1.5 py-1.5 transition-colors',
                            c.available > 0
                              ? 'border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40'
                              : c.hold > 0
                                ? 'border-amber-200 bg-amber-50/80 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40'
                                : c.allocated > 0
                                  ? 'border-sky-200 bg-sky-50/80 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/40'
                                  : 'border-slate-100 bg-slate-50/50 text-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-600'
                          )}
                        >
                          <div className={cn('font-mono-id text-xs font-bold', hasData ? 'text-slate-900 dark:text-white' : '')}>
                            {c.available}
                          </div>
                          {hasData && (
                            <div className="mt-0.5 flex items-center justify-center gap-1 font-mono-id text-[9px]">
                              {c.hold > 0 && <span className="text-amber-700 dark:text-amber-400">{c.hold}H</span>}
                              {c.allocated > 0 && <span className="text-sky-700 dark:text-sky-400">{c.allocated}A</span>}
                            </div>
                          )}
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

      {/* Charts + Action Queues */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Units by Status Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Units by Status
          </h2>
          <p className="mb-3 text-[11px] text-slate-500">Click any bar to filter Inventory by status.</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(data) => {
                    const st = (data?.payload as { status?: string } | undefined)?.status;
                    if (st) navigate(`/units?status=${st}`);
                  }}
                >
                  {statusChart.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Group Distribution Stacked Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Units by Recorded Group Label
          </h2>
          <p className="mb-3 text-[11px] text-slate-500">Breakdown of Available, On Hold and Other active records.</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={groupChart} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="available" name="Available" stackId="a" fill="#059669" />
                <Bar dataKey="hold" name="Hold" stackId="a" fill="#D97706" />
                <Bar dataKey="other" name="Allocated/Released" stackId="a" fill="#7A1C33" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Working Queues */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Pending Review Queue */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Pending Review &amp; Hold Queue
            </h2>
            <Link to="/reviews" className="text-[11px] font-medium text-burgundy-700 hover:underline dark:text-burgundy-400">
              View all
            </Link>
          </div>
          {pendingReviewQueue.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">No pending reviews.</p>
          ) : (
            <div className="space-y-2">
              {pendingReviewQueue.map((r) => {
                const u = units.find((x) => x.id === r.unitRecordId);
                return (
                  <Link
                    key={r.id}
                    to={`/reviews/${r.id}`}
                    className="block rounded-lg border border-slate-100 p-2.5 transition-colors hover:border-burgundy-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-id text-xs font-bold text-slate-900 dark:text-white">
                        {u?.unitId || r.referenceId}
                      </span>
                      <StatusBadge status={r.recordedReviewStatus} />
                    </div>
                    <div className="mt-1 truncate text-[11px] text-slate-500">{r.holdReason}</div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Expiry Watchlist */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Expiry Watch (Entered Dates)
            </h2>
            <Link to="/units?expiry=expiring_soon" className="text-[11px] font-medium text-burgundy-700 hover:underline dark:text-burgundy-400">
              View all
            </Link>
          </div>
          {expiryWatchUnits.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">No units flagged for expiry.</p>
          ) : (
            <div className="space-y-2">
              {expiryWatchUnits.map((u) => {
                const flag = getExpiryFlag(u.expiryDateEntered, warnDays);
                return (
                  <Link
                    key={u.id}
                    to={`/units/${u.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 hover:border-burgundy-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  >
                    <div>
                      <div className="font-mono-id text-xs font-bold text-slate-900 dark:text-white">
                        {u.unitId}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {u.groupLabel} • {formatDate(u.expiryDateEntered, settings.businessProfile.dateFormat)}
                      </div>
                    </div>
                    <StatusBadge status={flag === 'expired' ? 'expired' : 'expiring_soon'} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Recent Activity Log
          </h2>
          <div className="space-y-2.5">
            {activityLog.slice(0, 5).map((act) => (
              <div key={act.id} className="border-l-2 border-burgundy-600/60 pl-2.5">
                <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  {act.action}
                  {act.entityRef && (
                    <span className="ml-1 font-mono-id text-[10px] text-burgundy-700 dark:text-burgundy-400">
                      {act.entityRef}
                    </span>
                  )}
                </div>
                <div className="line-clamp-1 text-[11px] text-slate-500">{act.details}</div>
                <div className="text-[10px] text-slate-400">
                  {act.actorName} • {formatDateTime(act.timestamp)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
