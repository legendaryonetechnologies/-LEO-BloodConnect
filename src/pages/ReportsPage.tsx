import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBloodStore } from '../store/useBloodStore';
import { selectDonationSiteChart, selectUnitsByStatusChart } from '../store/selectors';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintHeader } from '../components/common/DetailPanels';
import {
  cn,
  exportToCsv,
  exportToExcel,
  exportToPdf,
  formatDate,
  formatInr,
  getExpiryFlag,
} from '../utils/format';

type ReportTab = 'inventory' | 'donations' | 'requests' | 'audit';

export const ReportsPage: React.FC = () => {
  const store = useBloodStore();
  const { units, donations, requests, distributions, sites, institutions, settings, pushToast } = store;

  const [tab, setTab] = useState<ReportTab>('inventory');
  const [siteFilter, setSiteFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const warnDays = settings.businessProfile.expiryWarningDays;
  const symbol = settings.businessProfile.currencySymbol;
  const getSiteCity = (id: string) => sites.find((s) => s.id === id)?.city || '—';
  const getInstAlias = (id: string) => institutions.find((i) => i.id === id)?.alias || '—';

  const statusChart = useMemo(() => selectUnitsByStatusChart(store), [store]);
  const siteChart = useMemo(() => selectDonationSiteChart(store), [store]);

  const filteredUnits = useMemo(
    () =>
      units.filter((u) => {
        if (u.archived) return false;
        if (siteFilter !== 'all' && u.siteId !== siteFilter) return false;
        if (dateFrom && u.expiryDateEntered < dateFrom) return false;
        if (dateTo && u.expiryDateEntered > dateTo) return false;
        return true;
      }),
    [units, siteFilter, dateFrom, dateTo]
  );

  const filteredDonations = useMemo(
    () =>
      donations.filter((d) => {
        if (d.archived) return false;
        if (siteFilter !== 'all' && d.siteId !== siteFilter) return false;
        if (dateFrom && d.date < dateFrom) return false;
        if (dateTo && d.date > dateTo) return false;
        return true;
      }),
    [donations, siteFilter, dateFrom, dateTo]
  );

  const filteredRequests = useMemo(
    () =>
      requests.filter((r) => {
        if (r.archived) return false;
        if (dateFrom && r.requestedDate < dateFrom) return false;
        if (dateTo && r.requestedDate > dateTo) return false;
        return true;
      }),
    [requests, dateFrom, dateTo]
  );

  const filteredAudit = useMemo(
    () =>
      distributions.filter((d) => {
        if (d.archived) return false;
        const dDate = d.releaseTime.slice(0, 10);
        if (dateFrom && dDate < dateFrom) return false;
        if (dateTo && dDate > dateTo) return false;
        return true;
      }),
    [distributions, dateFrom, dateTo]
  );

  const getExportPayload = () => {
    if (tab === 'inventory') {
      return {
        name: 'leo-bloodconnect-inventory-report',
        title: 'Inventory & Expiry Status Report',
        headers: ['Unit ID', 'Ref ID', 'Group', 'Component', 'Expiry (Entered)', 'Flag', 'Location', 'Site', 'Status', 'Fee (INR)'],
        rows: filteredUnits.map((u) => [
          u.unitId,
          u.referenceId,
          u.groupLabel,
          u.componentLabel,
          u.expiryDateEntered,
          getExpiryFlag(u.expiryDateEntered, warnDays),
          u.location,
          getSiteCity(u.siteId),
          u.status,
          u.unitFeeInr,
        ]),
      };
    }
    if (tab === 'donations') {
      return {
        name: 'leo-bloodconnect-donations-report',
        title: 'Donation Events Summary Report',
        headers: ['Ref ID', 'Collection Ref', 'Date', 'Site', 'Group', 'Component', 'Volume (mL)', 'Review Status'],
        rows: filteredDonations.map((d) => [
          d.referenceId,
          d.donationReference,
          d.date,
          getSiteCity(d.siteId),
          d.groupLabel,
          d.componentReference,
          d.volumeMl,
          d.reviewStatus,
        ]),
      };
    }
    if (tab === 'requests') {
      return {
        name: 'leo-bloodconnect-requests-report',
        title: 'Hospital Requests & Allocation Report',
        headers: ['Ref ID', 'Request ID', 'Institution', 'Group', 'Component', 'Qty', 'Allocated', 'Date', 'Status', 'Est. Handling (INR)'],
        rows: filteredRequests.map((r) => [
          r.referenceId,
          r.requestId,
          getInstAlias(r.institutionId),
          r.requiredGroupLabel,
          r.requiredComponentLabel,
          r.quantity,
          r.approvedSelectedUnitIds.length,
          r.requestedDate,
          r.status,
          r.estimatedHandlingInr,
        ]),
      };
    }
    return {
      name: 'leo-bloodconnect-distribution-report',
      title: 'Distribution & Traceability Audit Report',
      headers: ['Audit Ref', 'Receipt', 'Receiver Alias', 'Release Time', 'Units', 'Disposition', 'Variance Count', 'Total (INR)'],
      rows: filteredAudit.map((d) => [
        d.referenceId,
        d.receiptRecord,
        d.receiverAlias,
        d.releaseTime,
        d.unitRecordIds.length,
        d.disposition,
        d.varianceCount,
        d.handlingTotalInr,
      ]),
    };
  };

  return (
    <div className="space-y-4">
      <PrintHeader title="Reports & Analytics Summary" subtitle={`Tab: ${tab.toUpperCase()} • Filtered DEMO data`} />

      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reports &amp; Analytics Centre
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Synchronized exports and summaries computed from the exact filtered dataset shown below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const p = getExportPayload();
              exportToCsv(p.name, p.headers, p.rows);
              pushToast({ title: 'CSV exported', variant: 'success' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => {
              const p = getExportPayload();
              exportToExcel(p.name, tab, p.headers, p.rows);
              pushToast({ title: 'Excel (.xlsx) exported', variant: 'success' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => {
              const p = getExportPayload();
              exportToPdf(p.name, p.title, 'Filtered Administrative Demo Report', p.headers, p.rows, settings.businessProfile);
              pushToast({ title: 'PDF downloaded', variant: 'success' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['inventory', 'Inventory & Expiry'],
              ['donations', 'Donations by Site'],
              ['requests', 'Requests & Allocation'],
              ['audit', 'Distribution & Handling'],
            ] as [ReportTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                tab === key
                  ? 'bg-burgundy-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All sites</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          {(siteFilter !== 'all' || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSiteFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-xs font-medium text-burgundy-700 hover:underline dark:text-burgundy-400"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Inventory Status Distribution
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart} margin={{ left: -18, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7A1C33" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Donations Logged by Site (Total Volume mL)
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={siteChart} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="site" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="volumeMl" name="Volume (mL)" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Report Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {tab === 'inventory' && (
          <>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold">Filtered Units: {filteredUnits.length}</span>
              <span className="font-mono-id font-semibold text-burgundy-700 dark:text-burgundy-400">
                Est. Handling Value: {formatInr(filteredUnits.reduce((s, u) => s + u.unitFeeInr, 0), symbol)}
              </span>
            </div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Unit ID</th>
                  <th className="py-2 pr-3">Group</th>
                  <th className="py-2 pr-3">Component</th>
                  <th className="py-2 pr-3">Expiry</th>
                  <th className="py-2 pr-3">Site</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Fee (Demo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUnits.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2 pr-3 font-mono-id font-semibold">{u.unitId}</td>
                    <td className="py-2 pr-3">{u.groupLabel}</td>
                    <td className="py-2 pr-3">{u.componentLabel}</td>
                    <td className="py-2 pr-3">{formatDate(u.expiryDateEntered, settings.businessProfile.dateFormat)}</td>
                    <td className="py-2 pr-3">{getSiteCity(u.siteId)}</td>
                    <td className="py-2 pr-3"><StatusBadge status={u.status} /></td>
                    <td className="py-2 text-right font-mono-id">{formatInr(u.unitFeeInr, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === 'donations' && (
          <>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold">Filtered Events: {filteredDonations.length}</span>
              <span className="font-mono-id font-semibold">
                Total Volume: {filteredDonations.reduce((s, d) => s + d.volumeMl, 0).toLocaleString('en-IN')} mL
              </span>
            </div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Event Ref</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Site</th>
                  <th className="py-2 pr-3">Group</th>
                  <th className="py-2 pr-3">Volume</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDonations.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 pr-3 font-mono-id font-semibold">{d.referenceId}</td>
                    <td className="py-2 pr-3">{formatDate(d.date, settings.businessProfile.dateFormat)}</td>
                    <td className="py-2 pr-3">{getSiteCity(d.siteId)}</td>
                    <td className="py-2 pr-3">{d.groupLabel}</td>
                    <td className="py-2 pr-3 font-mono-id">{d.volumeMl} mL</td>
                    <td className="py-2"><StatusBadge status={d.reviewStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === 'requests' && (
          <>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold">Filtered Requests: {filteredRequests.length}</span>
              <span className="font-mono-id font-semibold">
                Allocated Units: {filteredRequests.reduce((s, r) => s + r.approvedSelectedUnitIds.length, 0)}
              </span>
            </div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Request Ref</th>
                  <th className="py-2 pr-3">Institution</th>
                  <th className="py-2 pr-3">Group</th>
                  <th className="py-2 pr-3">Allocated / Req</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Est. Handling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRequests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-mono-id font-semibold">{r.referenceId}</td>
                    <td className="py-2 pr-3">{getInstAlias(r.institutionId)}</td>
                    <td className="py-2 pr-3">{r.requiredGroupLabel}</td>
                    <td className="py-2 pr-3 font-mono-id">{r.approvedSelectedUnitIds.length} / {r.quantity}</td>
                    <td className="py-2 pr-3"><StatusBadge status={r.status} /></td>
                    <td className="py-2 text-right font-mono-id">{formatInr(r.estimatedHandlingInr, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === 'audit' && (
          <>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold">Audit Entries: {filteredAudit.length}</span>
              <span className="font-mono-id font-semibold text-burgundy-700 dark:text-burgundy-400">
                Total Demo Handling: {formatInr(filteredAudit.reduce((s, d) => s + d.handlingTotalInr, 0), symbol)}
              </span>
            </div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Audit Ref</th>
                  <th className="py-2 pr-3">Receipt</th>
                  <th className="py-2 pr-3">Receiver</th>
                  <th className="py-2 pr-3">Disposition</th>
                  <th className="py-2 pr-3">Variance</th>
                  <th className="py-2 text-right">Total (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAudit.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 pr-3 font-mono-id font-semibold">{d.referenceId}</td>
                    <td className="py-2 pr-3 font-mono-id">{d.receiptRecord}</td>
                    <td className="py-2 pr-3">{d.receiverAlias}</td>
                    <td className="py-2 pr-3"><StatusBadge status={d.disposition} /></td>
                    <td className="py-2 pr-3">{d.variance}</td>
                    <td className="py-2 text-right font-mono-id">{formatInr(d.handlingTotalInr, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
};
