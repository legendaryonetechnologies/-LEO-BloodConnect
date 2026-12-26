import React, { useState } from 'react';
import { Download, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import { useBloodStore } from '../store/useBloodStore';
import { hasPermission, PERMISSION_MATRIX, ROLES } from '../store/permissions';
import { validateStoreData } from '../store/storage';
import { ConfirmDialog } from '../components/common/ToastAndConfirm';
import { cn, formatDateTime } from '../utils/format';
import type { ModuleKey } from '../types/domain';

type SettingsTab = 'profile' | 'sites' | 'roles' | 'numbering' | 'backup';

export const SettingsPage: React.FC = () => {
  const store = useBloodStore();
  const {
    settings,
    sites,
    institutions,
    activeRole,
    activityLog,
    updateSettings,
    addSite,
    addInstitution,
    setActiveRole,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
    pushToast,
  } = store;

  const canConfigure = hasPermission(activeRole, 'settings', 'configure');
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [profileForm, setProfileForm] = useState(settings.businessProfile);
  const [numForm, setNumForm] = useState(settings.numbering);
  const [resetOpen, setResetOpen] = useState(false);

  const [newSite, setNewSite] = useState({ code: '', name: '', city: '', addressLabel: '' });
  const [newInst, setNewInst] = useState({ code: '', alias: '', city: '', contactLabel: '' });

  const [restorePreview, setRestorePreview] = useState<{
    raw: string;
    summary?: { donors: number; donations: number; units: number; reviews: number; requests: number; distributions: number };
    errors: string[];
  } | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ businessProfile: profileForm });
    pushToast({ title: 'Business profile saved', description: 'Updates reflect in printouts and expiry alerts.', variant: 'success' });
  };

  const handleSaveNumbering = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ numbering: numForm });
    pushToast({ title: 'Numbering formats saved', variant: 'success' });
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-bloodconnect-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'JSON backup exported', variant: 'success' });
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      try {
        const parsed = JSON.parse(text);
        const check = validateStoreData(parsed);
        setRestorePreview({ raw: text, summary: check.summary, errors: check.errors });
      } catch {
        setRestorePreview({ raw: text, errors: ['Selected file is not valid JSON.'] });
      }
    };
    reader.readAsText(file);
  };

  const moduleList: ModuleKey[] = ['donors', 'donations', 'units', 'reviews', 'requests', 'distributions', 'reports', 'settings'];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Local Data Management
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          All settings, role controls and data backups are frontend-only demonstration features stored in your browser.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            ['profile', 'Organization & Rules'],
            ['sites', 'Sites & Institutions'],
            ['roles', 'Roles & Permissions'],
            ['numbering', 'Numbering Formats'],
            ['backup', 'Backup, Restore & Reset'],
          ] as [SettingsTab, string][]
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

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Organization Name (Demo)</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.organizationName}
                onChange={(e) => setProfileForm({ ...profileForm, organizationName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Registration Label</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.registrationLabel}
                onChange={(e) => setProfileForm({ ...profileForm, registrationLabel: e.target.value })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Address (Fictional)</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">City &amp; State</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.cityState}
                onChange={(e) => setProfileForm({ ...profileForm, cityState: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Expiry Warning Threshold (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                disabled={!canConfigure}
                value={profileForm.expiryWarningDays}
                onChange={(e) => setProfileForm({ ...profileForm, expiryWarningDays: Number(e.target.value) })}
                className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Date Format</label>
              <select
                disabled={!canConfigure}
                value={profileForm.dateFormat}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    dateFormat: e.target.value as typeof profileForm.dateFormat,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="dd MMM yyyy">26 Dec 2026</option>
                <option value="dd/MM/yyyy">26/12/2026</option>
                <option value="yyyy-MM-dd">2026-12-26</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  disabled={!canConfigure}
                  checked={profileForm.requireReviewBeforeRelease}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, requireReviewBeforeRelease: e.target.checked })
                  }
                  className="rounded border-slate-300 text-burgundy-700 focus:ring-burgundy-600"
                />
                Require manual Review &amp; Hold approval before setting inventory units to Available
              </label>
            </div>
          </div>
          {canConfigure && (
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-burgundy-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save Organization Settings
            </button>
          )}
        </form>
      )}

      {tab === 'sites' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-semibold">Collection Sites ({sites.length})</h2>
            <ul className="mb-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {sites.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-[11px] text-slate-500">{s.city} • {s.addressLabel}</div>
                  </div>
                  <span className="font-mono-id rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">{s.code}</span>
                </li>
              ))}
            </ul>
            {canConfigure && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = addSite({ ...newSite, active: true });
                  if (res.ok) {
                    setNewSite({ code: '', name: '', city: '', addressLabel: '' });
                    pushToast({ title: 'Site added', variant: 'success' });
                  } else pushToast({ title: 'Error', description: res.error, variant: 'error' });
                }}
                className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
              >
                <input required placeholder="Code (e.g. SLM-05)" value={newSite.code} onChange={(e) => setNewSite({ ...newSite, code: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="Site Name" value={newSite.name} onChange={(e) => setNewSite({ ...newSite, name: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="City" value={newSite.city} onChange={(e) => setNewSite({ ...newSite, city: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="Address Label" value={newSite.addressLabel} onChange={(e) => setNewSite({ ...newSite, addressLabel: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <button type="submit" className="col-span-2 rounded-lg bg-burgundy-700 py-1.5 text-xs font-semibold text-white">Add Site</button>
              </form>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-semibold">Requesting Institutions ({institutions.length})</h2>
            <ul className="mb-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {institutions.map((i) => (
                <li key={i.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{i.alias}</div>
                    <div className="text-[11px] text-slate-500">{i.city} • {i.contactLabel}</div>
                  </div>
                  <span className="font-mono-id rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">{i.code}</span>
                </li>
              ))}
            </ul>
            {canConfigure && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = addInstitution({ ...newInst, active: true });
                  if (res.ok) {
                    setNewInst({ code: '', alias: '', city: '', contactLabel: '' });
                    pushToast({ title: 'Institution added', variant: 'success' });
                  } else pushToast({ title: 'Error', description: res.error, variant: 'error' });
                }}
                className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
              >
                <input required placeholder="Code (e.g. HSP-SLM)" value={newInst.code} onChange={(e) => setNewInst({ ...newInst, code: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="Institution Alias" value={newInst.alias} onChange={(e) => setNewInst({ ...newInst, alias: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="City" value={newInst.city} onChange={(e) => setNewInst({ ...newInst, city: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input required placeholder="Contact Label" value={newInst.contactLabel} onChange={(e) => setNewInst({ ...newInst, contactLabel: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <button type="submit" className="col-span-2 rounded-lg bg-burgundy-700 py-1.5 text-xs font-semibold text-white">Add Institution</button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4" />
              Simulated frontend-only permissions — not production authentication or security.
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Demo Role</th>
                  {moduleList.map((m) => (
                    <th key={m} className="px-2 py-2">{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ROLES.map((role) => (
                  <tr key={role.id} className={cn(role.id === activeRole && 'bg-burgundy-50/40 dark:bg-burgundy-950/20')}>
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRole(role.id);
                          pushToast({ title: `Active role: ${role.shortLabel}`, variant: 'info' });
                        }}
                        className="text-left font-semibold text-burgundy-700 hover:underline dark:text-burgundy-400"
                      >
                        {role.shortLabel}
                        {role.id === activeRole && ' (Active)'}
                      </button>
                    </td>
                    {moduleList.map((m) => {
                      const perms = PERMISSION_MATRIX[role.id][m];
                      return (
                        <td key={m} className="px-2 py-2.5 text-[10px] text-slate-600 dark:text-slate-300">
                          {perms.length === 0 ? '—' : perms.join(', ')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'numbering' && (
        <form
          onSubmit={handleSaveNumbering}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {(
              [
                ['donorPrefix', 'Donor Prefix'],
                ['donationPrefix', 'Donation Event Prefix'],
                ['unitPrefix', 'Inventory Unit Prefix'],
                ['reviewPrefix', 'Review & Hold Prefix'],
                ['requestPrefix', 'Request Prefix'],
                ['distributionPrefix', 'Distribution Audit Prefix'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium">{label}</label>
                <input
                  type="text"
                  disabled={!canConfigure}
                  value={numForm[key]}
                  onChange={(e) => setNumForm({ ...numForm, [key]: e.target.value.toUpperCase() })}
                  className="font-mono-id w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ))}
          </div>
          {canConfigure && (
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-4 py-2 text-xs font-semibold text-white">
              <Save className="h-3.5 w-3.5" />
              Save Prefixes
            </button>
          )}
        </form>
      )}

      {tab === 'backup' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold">Export JSON Backup</h2>
              <p className="mt-1 text-xs text-slate-500">
                Download the entire local demonstration workspace (all records, revisions, settings and logs).
              </p>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-burgundy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download Backup (.json)
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold">Restore from Backup</h2>
              <p className="mt-1 text-xs text-slate-500">
                Validates schema version and referential links before overwriting existing browser data.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Upload className="h-3.5 w-3.5" />
                Choose JSON File
                <input type="file" accept=".json,application/json" onChange={handleFileSelected} className="hidden" />
              </label>
              {restorePreview && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                  {restorePreview.errors.length > 0 ? (
                    <div className="text-red-700 dark:text-red-400">
                      <div className="font-semibold">Validation Failed (No changes applied):</div>
                      <ul className="mt-1 list-disc pl-4 text-[11px]">
                        {restorePreview.errors.map((err, i) => <li key={i}>{err}</li>)}
                      </ul>
                    </div>
                  ) : (
                    <div>
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">Backup Validated!</div>
                      <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                        Donors: {restorePreview.summary?.donors}, Donations: {restorePreview.summary?.donations}, Units: {restorePreview.summary?.units}, Reviews: {restorePreview.summary?.reviews}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = importBackupJson(restorePreview.raw);
                          if (res.ok) {
                            setRestorePreview(null);
                            pushToast({ title: 'Backup restored successfully', variant: 'success' });
                          }
                        }}
                        className="mt-2 rounded-md bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        Confirm Restore
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 dark:border-red-900 dark:bg-red-950/20">
              <h2 className="text-sm font-semibold text-red-900 dark:text-red-300">Reset Demo Data</h2>
              <p className="mt-1 text-xs text-red-700/80 dark:text-red-300/80">
                Permanently replaces all edits in this browser with the original synthetic seed dataset.
              </p>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Workspace Activity Log ({activityLog.length})
            </h2>
            <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto text-xs dark:divide-slate-800">
              {activityLog.slice(0, 20).map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <span className="font-semibold">{a.action}</span> — <span className="text-slate-600 dark:text-slate-300">{a.details}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {a.actorName} • {formatDateTime(a.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all demo data?"
        message="This will clear every local edit and restore the initial synthetic dataset for LEO BloodConnect. Export a JSON backup first if you want to save your changes."
        confirmLabel="Yes, Reset Data"
        danger
        onConfirm={() => {
          resetDemoData();
          pushToast({ title: 'Demo data reset to defaults', variant: 'info' });
        }}
      />
    </div>
  );
};
