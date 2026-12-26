import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, Copy, Download, Eye, Pencil, Plus, RotateCcw } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission } from '../store/permissions';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ToastAndConfirm';
import { exportToCsv, exportToPdf, formatDate } from '../utils/format';
import type { DonorEligibilityLabel, DonorRecord } from '../types/domain';

const ELIGIBILITY_OPTIONS: DonorEligibilityLabel[] = [
  'Recorded — Standard',
  'Pending Admin Check',
  'Deferred (Staff Note)',
  'Inactive / Opted Out',
  'Archived',
];

export const DonorDirectoryPage: React.FC = () => {
  const navigate = useNavigate();
  const donors = useBloodStore((s) => s.donors);
  const sites = useBloodStore((s) => s.sites);
  const staff = useBloodStore((s) => s.staff);
  const donations = useBloodStore((s) => s.donations);
  const settings = useBloodStore((s) => s.settings);
  const activeRole = useBloodStore((s) => s.activeRole);
  const createDonor = useBloodStore((s) => s.createDonor);
  const updateDonor = useBloodStore((s) => s.updateDonor);
  const setDonorArchived = useBloodStore((s) => s.setDonorArchived);
  const duplicateDonor = useBloodStore((s) => s.duplicateDonor);
  const pushToast = useBloodStore((s) => s.pushToast);

  const canCreate = hasPermission(activeRole, 'donors', 'create');
  const canUpdate = hasPermission(activeRole, 'donors', 'update');
  const canArchive = hasPermission(activeRole, 'donors', 'archive');
  const canExport = hasPermission(activeRole, 'donors', 'export');

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DonorRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<DonorRecord | null>(null);

  const [form, setForm] = useState({
    donorAlias: '',
    donorReference: '',
    ageBand: settings.dictionaries.ageBands[1] || '26–35 yrs',
    contactLabel: settings.dictionaries.contactLabels[0] || 'Chennai — Central Demo Line',
    previousRecordDate: '',
    eligibilityStatus: 'Pending Admin Check' as DonorEligibilityLabel,
    reviewerId: staff.find((m) => m.roleId === 'reviewer')?.id || staff[0]?.id || '',
    siteId: sites[0]?.id || '',
    note: '',
  });
  const [formError, setFormError] = useState('');

  const filteredRows = useMemo(() => {
    return donors.filter((d) => {
      if (showArchived ? !d.archived : d.archived) return false;
      if (statusFilter !== 'all' && d.eligibilityStatus !== statusFilter) return false;
      if (siteFilter !== 'all' && d.siteId !== siteFilter) return false;
      return true;
    });
  }, [donors, showArchived, statusFilter, siteFilter]);

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setForm({
      donorAlias: '',
      donorReference: `REF-TN-${Math.floor(1100 + Math.random() * 8800)}`,
      ageBand: settings.dictionaries.ageBands[1] || '26–35 yrs',
      contactLabel: settings.dictionaries.contactLabels[0] || '',
      previousRecordDate: new Date().toISOString().slice(0, 10),
      eligibilityStatus: 'Pending Admin Check',
      reviewerId: staff.find((m) => m.roleId === 'reviewer')?.id || staff[0]?.id || '',
      siteId: sites[0]?.id || '',
      note: '',
    });
    setFormOpen(true);
  };

  const openEdit = (row: DonorRecord) => {
    setEditing(row);
    setFormError('');
    setForm({
      donorAlias: row.donorAlias,
      donorReference: row.donorReference,
      ageBand: row.ageBand,
      contactLabel: row.contactLabel,
      previousRecordDate: row.previousRecordDate || '',
      eligibilityStatus: row.eligibilityStatus,
      reviewerId: row.reviewerId,
      siteId: row.siteId,
      note: row.note,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = {
      ...form,
      previousRecordDate: form.previousRecordDate || null,
    };
    const res = editing
      ? updateDonor(editing.id, payload, 'Edited donor profile via Donor Directory.')
      : createDonor(payload);
    if (!res.ok) {
      setFormError(res.error || 'Could not save donor record.');
      return;
    }
    setFormOpen(false);
    pushToast({
      title: editing ? 'Donor updated' : 'Donor registered (Demo)',
      description: `${form.donorAlias} saved locally.`,
      variant: 'success',
    });
  };

  const getSiteName = (id: string) => sites.find((s) => s.id === id)?.city || '—';
  const getStaffName = (id: string) => staff.find((s) => s.id === id)?.name || '—';

  const columns: DataTableColumn<DonorRecord>[] = [
    {
      key: 'referenceId',
      label: 'Reference ID',
      sortable: true,
      sortValue: (r) => r.referenceId,
      render: (r) => (
        <span className="font-mono-id text-[11px] font-semibold text-burgundy-700 dark:text-burgundy-400">
          {r.referenceId}
        </span>
      ),
    },
    {
      key: 'donorAlias',
      label: 'Donor Alias',
      sortable: true,
      sortValue: (r) => r.donorAlias,
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{r.donorAlias}</div>
          <div className="font-mono-id text-[10px] text-slate-400">{r.donorReference}</div>
        </div>
      ),
    },
    {
      key: 'ageBand',
      label: 'Age Band',
      sortable: true,
      sortValue: (r) => r.ageBand,
      render: (r) => <span>{r.ageBand}</span>,
    },
    {
      key: 'contactLabel',
      label: 'Contact Label',
      defaultVisible: true,
      render: (r) => <span className="text-slate-600 dark:text-slate-300">{r.contactLabel}</span>,
    },
    {
      key: 'siteId',
      label: 'Site',
      sortable: true,
      sortValue: (r) => getSiteName(r.siteId),
      render: (r) => <span>{getSiteName(r.siteId)}</span>,
    },
    {
      key: 'previousRecordDate',
      label: 'Previous Record',
      sortable: true,
      sortValue: (r) => r.previousRecordDate || '',
      render: (r) => <span className="whitespace-nowrap">{formatDate(r.previousRecordDate, settings.businessProfile.dateFormat)}</span>,
    },
    {
      key: 'eligibilityStatus',
      label: 'Recorded Status',
      sortable: true,
      sortValue: (r) => r.eligibilityStatus,
      render: (r) => <StatusBadge status={r.eligibilityStatus} />,
    },
    {
      key: 'eventsCount',
      label: 'Events',
      defaultVisible: true,
      sortValue: (r) => donations.filter((d) => d.donorId === r.id && !d.archived).length,
      sortable: true,
      render: (r) => {
        const count = donations.filter((d) => d.donorId === r.id && !d.archived).length;
        return <span className="font-mono-id font-medium">{count}</span>;
      },
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      defaultVisible: false,
      sortable: true,
      sortValue: (r) => r.updatedAt,
      render: (r) => <span className="whitespace-nowrap text-[11px]">{formatDate(r.updatedAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="View details"
            onClick={() => navigate(`/donors/${r.id}`)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {canUpdate && !r.archived && (
            <button
              type="button"
              title="Edit donor"
              onClick={() => openEdit(r)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {canCreate && !r.archived && (
            <button
              type="button"
              title="Duplicate record"
              onClick={() => {
                const res = duplicateDonor(r.id);
                if (res.ok) pushToast({ title: 'Donor duplicated', variant: 'success' });
              }}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {canArchive && (
            <button
              type="button"
              title={r.archived ? 'Restore donor' : 'Archive donor'}
              onClick={() => setArchiveTarget(r)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-burgundy-700 dark:hover:bg-slate-800"
            >
              {r.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleExportCsv = () => {
    exportToCsv(
      'leo-bloodconnect-donors',
      ['Reference ID', 'Donor Alias', 'Donor Reference', 'Age Band', 'Contact Label', 'Site', 'Previous Record', 'Recorded Status', 'Reviewer'],
      filteredRows.map((d) => [
        d.referenceId,
        d.donorAlias,
        d.donorReference,
        d.ageBand,
        d.contactLabel,
        getSiteName(d.siteId),
        d.previousRecordDate || '',
        d.eligibilityStatus,
        getStaffName(d.reviewerId),
      ])
    );
    pushToast({ title: 'CSV exported', description: `${filteredRows.length} donor record(s).`, variant: 'success' });
  };

  const handleExportPdf = () => {
    exportToPdf(
      'leo-bloodconnect-donors',
      'Donor Directory Report (Synthetic Demo)',
      `Scope: ${showArchived ? 'Archived' : 'Active'} records • Total: ${filteredRows.length}`,
      ['Ref ID', 'Alias', 'Code', 'Age Band', 'Site', 'Prev. Date', 'Status'],
      filteredRows.map((d) => [
        d.referenceId,
        d.donorAlias,
        d.donorReference,
        d.ageBand,
        getSiteName(d.siteId),
        d.previousRecordDate || '—',
        d.eligibilityStatus,
      ]),
      settings.businessProfile
    );
    pushToast({ title: 'PDF generated', variant: 'success' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Donor Directory
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Synthetic fictional aliases only. No real donor data, clinical screening, or automated eligibility assessment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canExport && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </button>
            </>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-burgundy-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Fictional Donor
            </button>
          )}
        </div>
      </div>

      <DataTable
        rows={filteredRows}
        columns={columns}
        searchPlaceholder="Search alias, reference ID or code..."
        searchFilter={(r, q) =>
          r.donorAlias.toLowerCase().includes(q) ||
          r.referenceId.toLowerCase().includes(q) ||
          r.donorReference.toLowerCase().includes(q) ||
          r.contactLabel.toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/donors/${r.id}`)}
        filterBar={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All recorded statuses</option>
              {ELIGIBILITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-slate-300 text-burgundy-700 focus:ring-burgundy-600"
              />
              Show archived
            </label>
          </>
        }
        bulkActions={
          canArchive
            ? (ids, clear) => (
                <button
                  type="button"
                  onClick={() => {
                    ids.forEach((id) => setDonorArchived(id, !showArchived));
                    clear();
                    pushToast({
                      title: showArchived ? 'Restored selected donors' : 'Archived selected donors',
                      variant: 'success',
                    });
                  }}
                  className="rounded-md bg-burgundy-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-burgundy-800"
                >
                  {showArchived ? 'Restore Selected' : 'Archive Selected'}
                </button>
              )
            : undefined
        }
      />

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Donor — ${editing.referenceId}` : 'Register Fictional Donor'}
        description="Enter synthetic demonstration details only. Never enter real personal or medical information."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="donor-form"
              className="rounded-lg bg-burgundy-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              {editing ? 'Save Changes' : 'Create Donor Record'}
            </button>
          </>
        }
      >
        <form id="donor-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Donor Alias (Fictional) *
              </label>
              <input
                type="text"
                required
                value={form.donorAlias}
                onChange={(e) => setForm({ ...form, donorAlias: e.target.value })}
                placeholder="e.g.,Arjun K. (Demo)"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-burgundy-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Donor Reference Code *
              </label>
              <input
                type="text"
                required
                value={form.donorReference}
                onChange={(e) => setForm({ ...form, donorReference: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-burgundy-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Age Band
              </label>
              <select
                value={form.ageBand}
                onChange={(e) => setForm({ ...form, ageBand: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.ageBands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Label
              </label>
              <select
                value={form.contactLabel}
                onChange={(e) => setForm({ ...form, contactLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {settings.dictionaries.contactLabels.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Collection Site
              </label>
              <select
                value={form.siteId}
                onChange={(e) => setForm({ ...form, siteId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Previous Record Date
              </label>
              <input
                type="date"
                value={form.previousRecordDate}
                onChange={(e) => setForm({ ...form, previousRecordDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Eligibility Status (Manually Recorded)
              </label>
              <select
                value={form.eligibilityStatus}
                onChange={(e) => setForm({ ...form, eligibilityStatus: e.target.value as DonorEligibilityLabel })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {ELIGIBILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Assigned Reviewer
              </label>
              <select
                value={form.reviewerId}
                onChange={(e) => setForm({ ...form, reviewerId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {staff.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Administrative Note
            </label>
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Staff-entered fictional note..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-burgundy-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title={archiveTarget?.archived ? 'Restore donor record?' : 'Archive donor record?'}
        message={
          archiveTarget?.archived
            ? `Restore ${archiveTarget.referenceId} (${archiveTarget.donorAlias}) back to the active directory?`
            : `Archive ${archiveTarget?.referenceId} (${archiveTarget?.donorAlias})? Historical links remain intact.`
        }
        confirmLabel={archiveTarget?.archived ? 'Restore' : 'Archive'}
        danger={!archiveTarget?.archived}
        onConfirm={() => {
          if (!archiveTarget) return;
          setDonorArchived(archiveTarget.id, !archiveTarget.archived);
          pushToast({
            title: archiveTarget.archived ? 'Donor restored' : 'Donor archived',
            variant: 'success',
          });
        }}
      />
    </div>
  );
};
