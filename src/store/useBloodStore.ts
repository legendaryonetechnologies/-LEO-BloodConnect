import { create } from 'zustand';
import type {
  ActivityLogEntry,
  AppNotification,
  AppSettings,
  BloodConnectStoreData,
  CollectionSite,
  DistributionAuditRecord,
  DonationEventRecord,
  DonorRecord,
  InventoryUnitRecord,
  ModuleKey,
  RequestAllocationRecord,
  RequestingInstitution,
  ReviewHoldRecord,
  RevisionEntry,
  RoleId,
  StaffMember,
  UnitStatus,
} from '../types/domain';
import { createSeedData } from './seed';
import { loadPersistedStore, savePersistedStore, validateStoreData } from './storage';
import { generateId, nextReferenceCode } from '../utils/format';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

interface BloodConnectStore extends BloodConnectStoreData {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Role & theme
  setActiveRole: (role: RoleId) => void;
  toggleTheme: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Reference dictionaries
  addSite: (site: Omit<CollectionSite, 'id'>) => ActionResult;
  updateSite: (id: string, patch: Partial<CollectionSite>) => ActionResult;
  addInstitution: (inst: Omit<RequestingInstitution, 'id'>) => ActionResult;
  updateInstitution: (id: string, patch: Partial<RequestingInstitution>) => ActionResult;
  addStaffMember: (member: Omit<StaffMember, 'id'>) => ActionResult;

  // Donors
  createDonor: (input: Omit<DonorRecord, 'id' | 'referenceId' | 'archived' | 'createdAt' | 'updatedAt' | 'revisions' | 'comments'>) => ActionResult;
  updateDonor: (id: string, patch: Partial<DonorRecord>, summary?: string) => ActionResult;
  setDonorArchived: (id: string, archived: boolean) => ActionResult;
  duplicateDonor: (id: string) => ActionResult;

  // Donations
  createDonation: (
    input: Omit<DonationEventRecord, 'id' | 'referenceId' | 'archived' | 'createdAt' | 'updatedAt' | 'revisions' | 'comments'>,
    options?: { createUnit?: boolean; unitLocation?: string; expiryDateEntered?: string }
  ) => ActionResult;
  updateDonation: (id: string, patch: Partial<DonationEventRecord>, summary?: string) => ActionResult;
  setDonationArchived: (id: string, archived: boolean) => ActionResult;

  // Inventory Units
  createUnit: (
    input: Omit<InventoryUnitRecord, 'id' | 'referenceId' | 'archived' | 'createdAt' | 'updatedAt' | 'revisions' | 'comments' | 'allocatedRequestId'>,
    options?: { createPendingReview?: boolean; reviewerId?: string }
  ) => ActionResult;
  updateUnit: (id: string, patch: Partial<InventoryUnitRecord>, summary?: string) => ActionResult;
  transitionUnitStatus: (id: string, newStatus: UnitStatus, note: string) => ActionResult;
  setUnitArchived: (id: string, archived: boolean) => ActionResult;

  // Reviews & Hold
  createReview: (input: Omit<ReviewHoldRecord, 'id' | 'referenceId' | 'archived' | 'createdAt' | 'updatedAt' | 'revisions' | 'comments' | 'previousUnitStatus'>) => ActionResult;
  decideReview: (
    id: string,
    decision: 'approved_release' | 'hold' | 'rejected',
    resolutionNote: string,
    releaseApproval: string
  ) => ActionResult;
  setReviewArchived: (id: string, archived: boolean) => ActionResult;

  // Requests & Allocation
  createRequest: (input: Omit<RequestAllocationRecord, 'id' | 'referenceId' | 'archived' | 'createdAt' | 'updatedAt' | 'revisions' | 'comments' | 'approvedSelectedUnitIds'>) => ActionResult;
  updateRequest: (id: string, patch: Partial<RequestAllocationRecord>, summary?: string) => ActionResult;
  allocateUnitsToRequest: (requestId: string, unitIds: string[]) => ActionResult;
  cancelRequestAllocation: (requestId: string, reason: string) => ActionResult;
  setRequestArchived: (id: string, archived: boolean) => ActionResult;

  // Distributions & Audit
  createDistributionFromRequest: (input: {
    requestRecordId: string;
    receiverAlias: string;
    receiptRecord: string;
    disposition: DistributionAuditRecord['disposition'];
    variance: string;
    varianceCount: number;
    notes: string;
  }) => ActionResult;
  updateDistribution: (id: string, patch: Partial<DistributionAuditRecord>, summary?: string) => ActionResult;
  setDistributionArchived: (id: string, archived: boolean) => ActionResult;

  // Comments
  addComment: (module: ModuleKey, recordId: string, text: string) => ActionResult;

  // Data management
  importBackupJson: (jsonText: string) => ActionResult;
  resetDemoData: () => void;
  exportBackupJson: () => string;
}

function getActor(state: BloodConnectStoreData): { name: string; role: RoleId } {
  const byRole = state.staff.find((s) => s.roleId === state.activeRole);
  const byId = state.staff.find((s) => s.id === state.activeStaffId);
  const chosen = byRole ?? byId ?? state.staff[0];
  return {
    name: chosen ? chosen.name : 'Demo User',
    role: state.activeRole,
  };
}

function makeRevision(state: BloodConnectStoreData, summary: string, snapshot?: Record<string, unknown>): RevisionEntry {
  const actor = getActor(state);
  return {
    id: generateId('rev'),
    timestamp: new Date().toISOString(),
    actorName: actor.name,
    actorRole: actor.role,
    summary,
    snapshot,
  };
}

function makeActivity(
  state: BloodConnectStoreData,
  module: ModuleKey,
  action: string,
  entityType: string,
  details: string,
  entityId?: string,
  entityRef?: string
): ActivityLogEntry {
  const actor = getActor(state);
  return {
    id: generateId('act'),
    timestamp: new Date().toISOString(),
    actorName: actor.name,
    actorRole: actor.role,
    module,
    action,
    entityType,
    entityId,
    entityRef,
    details,
  };
}

function makeNotification(
  title: string,
  message: string,
  severity: AppNotification['severity'],
  module: ModuleKey,
  entityId?: string
): AppNotification {
  return {
    id: generateId('ntf'),
    timestamp: new Date().toISOString(),
    title,
    message,
    severity,
    module,
    entityId,
    read: false,
  };
}

function extractPersistable(state: BloodConnectStore): BloodConnectStoreData {
  return {
    schemaVersion: state.schemaVersion,
    lastSavedAt: new Date().toISOString(),
    activeRole: state.activeRole,
    activeStaffId: state.activeStaffId,
    settings: state.settings,
    sites: state.sites,
    staff: state.staff,
    institutions: state.institutions,
    donors: state.donors,
    donations: state.donations,
    units: state.units,
    reviews: state.reviews,
    requests: state.requests,
    distributions: state.distributions,
    activityLog: state.activityLog,
    notifications: state.notifications,
  };
}

function persist(get: () => BloodConnectStore) {
  savePersistedStore(extractPersistable(get()));
}

const initialData = loadPersistedStore();

export const useBloodStore = create<BloodConnectStore>((set, get) => ({
  ...initialData,
  toasts: [],

  pushToast: (toast) => {
    const id = generateId('tst');
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setActiveRole: (role) => {
    set((s) => {
      const match = s.staff.find((m) => m.roleId === role);
      return {
        activeRole: role,
        activeStaffId: match ? match.id : s.activeStaffId,
        activityLog: [
          makeActivity(s, 'settings', 'Switched demo role', 'Session', `Active demo role changed to ${role}.`),
          ...s.activityLog,
        ].slice(0, 200),
      };
    });
    persist(get);
  },

  toggleTheme: () => {
    set((s) => ({
      settings: {
        ...s.settings,
        theme: s.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
    persist(get);
  },

  updateSettings: (partial) => {
    set((s) => ({
      settings: {
        ...s.settings,
        ...partial,
        businessProfile: {
          ...s.settings.businessProfile,
          ...(partial.businessProfile ?? {}),
        },
        numbering: {
          ...s.settings.numbering,
          ...(partial.numbering ?? {}),
        },
        dictionaries: {
          ...s.settings.dictionaries,
          ...(partial.dictionaries ?? {}),
        },
        notifications: {
          ...s.settings.notifications,
          ...(partial.notifications ?? {}),
        },
      },
      activityLog: [
        makeActivity(s, 'settings', 'Updated settings', 'Configuration', 'Workspace configuration saved locally.'),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
  },

  markNotificationRead: (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    persist(get);
  },

  markAllNotificationsRead: () => {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
    persist(get);
  },

  addSite: (site) => {
    const state = get();
    if (state.sites.some((x) => x.code.toLowerCase() === site.code.toLowerCase())) {
      return { ok: false, error: `Site code "${site.code}" already exists.` };
    }
    const id = generateId('site');
    set((s) => ({
      sites: [...s.sites, { ...site, id }],
      activityLog: [makeActivity(s, 'settings', 'Added site', 'Site', `Added collection site ${site.name} (${site.code}).`, id, site.code), ...s.activityLog].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  updateSite: (id, patch) => {
    set((s) => ({
      sites: s.sites.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
    persist(get);
    return { ok: true, id };
  },

  addInstitution: (inst) => {
    const state = get();
    if (state.institutions.some((x) => x.code.toLowerCase() === inst.code.toLowerCase())) {
      return { ok: false, error: `Institution code "${inst.code}" already exists.` };
    }
    const id = generateId('inst');
    set((s) => ({
      institutions: [...s.institutions, { ...inst, id }],
      activityLog: [makeActivity(s, 'settings', 'Added institution', 'Institution', `Added requesting institution ${inst.alias}.`, id, inst.code), ...s.activityLog].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  updateInstitution: (id, patch) => {
    set((s) => ({
      institutions: s.institutions.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
    persist(get);
    return { ok: true, id };
  },

  addStaffMember: (member) => {
    const id = generateId('stf');
    set((s) => ({
      staff: [...s.staff, { ...member, id }],
      activityLog: [makeActivity(s, 'settings', 'Added staff profile', 'Staff', `Added demo staff profile ${member.name}.`, id), ...s.activityLog].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- DONORS ---
  createDonor: (input) => {
    const state = get();
    if (!input.donorAlias.trim() || !input.donorReference.trim()) {
      return { ok: false, error: 'Donor alias and donor reference are required.' };
    }
    if (
      state.donors.some(
        (d) => !d.archived && d.donorReference.toLowerCase() === input.donorReference.trim().toLowerCase()
      )
    ) {
      return { ok: false, error: `Donor reference "${input.donorReference}" already exists.` };
    }
    const id = generateId('dnr');
    const referenceId = nextReferenceCode(
      state.settings.numbering.donorPrefix,
      state.donors.map((d) => d.referenceId)
    );
    const now = new Date().toISOString();
    const record: DonorRecord = {
      ...input,
      id,
      referenceId,
      donorAlias: input.donorAlias.trim(),
      donorReference: input.donorReference.trim(),
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [makeRevision(state, `Created synthetic donor record ${referenceId}.`)],
      comments: [],
    };
    set((s) => ({
      donors: [record, ...s.donors],
      activityLog: [
        makeActivity(s, 'donors', 'Created donor', 'Donor', `Registered fictional donor ${record.donorAlias} (${record.donorReference}).`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  updateDonor: (id, patch, summary = 'Updated donor record details.') => {
    const state = get();
    const existing = state.donors.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Donor record not found.' };
    if (
      patch.donorReference &&
      state.donors.some(
        (d) =>
          d.id !== id &&
          !d.archived &&
          d.donorReference.toLowerCase() === patch.donorReference!.trim().toLowerCase()
      )
    ) {
      return { ok: false, error: `Donor reference "${patch.donorReference}" is already in use.` };
    }
    const now = new Date().toISOString();
    set((s) => ({
      donors: s.donors.map((d) =>
        d.id === id
          ? {
              ...d,
              ...patch,
              updatedAt: now,
              revisions: [makeRevision(s, summary, { eligibilityStatus: d.eligibilityStatus, note: d.note }), ...d.revisions],
            }
          : d
      ),
      activityLog: [
        makeActivity(s, 'donors', 'Updated donor', 'Donor', `${existing.referenceId}: ${summary}`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  setDonorArchived: (id, archived) => {
    const state = get();
    const existing = state.donors.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Donor record not found.' };
    set((s) => ({
      donors: s.donors.map((d) =>
        d.id === id
          ? {
              ...d,
              archived,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, archived ? 'Archived donor record.' : 'Restored donor record.'), ...d.revisions],
            }
          : d
      ),
      activityLog: [
        makeActivity(s, 'donors', archived ? 'Archived donor' : 'Restored donor', 'Donor', `${existing.referenceId} (${existing.donorAlias}).`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  duplicateDonor: (id) => {
    const state = get();
    const existing = state.donors.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Donor record not found.' };
    return get().createDonor({
      donorAlias: `${existing.donorAlias} (Copy)`,
      donorReference: `${existing.donorReference}-C${Math.floor(Math.random() * 90 + 10)}`,
      ageBand: existing.ageBand,
      contactLabel: existing.contactLabel,
      previousRecordDate: existing.previousRecordDate,
      eligibilityStatus: 'Pending Admin Check',
      reviewerId: existing.reviewerId,
      siteId: existing.siteId,
      note: existing.note,
    });
  },

  // --- DONATIONS ---
  createDonation: (input, options) => {
    const state = get();
    if (!input.donationReference.trim()) {
      return { ok: false, error: 'Donation reference is required.' };
    }
    if (!state.donors.some((d) => d.id === input.donorId)) {
      return { ok: false, error: 'Please select a valid linked donor record.' };
    }
    if (input.volumeMl <= 0 || input.volumeMl > 1000) {
      return { ok: false, error: 'Volume (mL) must be between 1 and 1000.' };
    }
    if (
      state.donations.some(
        (d) => d.donationReference.toLowerCase() === input.donationReference.trim().toLowerCase()
      )
    ) {
      return { ok: false, error: `Donation reference "${input.donationReference}" already exists.` };
    }
    const id = generateId('dev');
    const referenceId = nextReferenceCode(
      state.settings.numbering.donationPrefix,
      state.donations.map((d) => d.referenceId)
    );
    const now = new Date().toISOString();
    const record: DonationEventRecord = {
      ...input,
      id,
      referenceId,
      donationReference: input.donationReference.trim(),
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [makeRevision(state, `Logged donation event ${referenceId} (${input.volumeMl} mL).`)],
      comments: [],
    };
    set((s) => ({
      donations: [record, ...s.donations],
      donors: s.donors.map((d) =>
        d.id === input.donorId
          ? {
              ...d,
              previousRecordDate:
                !d.previousRecordDate || input.date > d.previousRecordDate
                  ? input.date
                  : d.previousRecordDate,
              updatedAt: now,
            }
          : d
      ),
      activityLog: [
        makeActivity(s, 'donations', 'Logged donation event', 'Donation Event', `Logged ${record.donationReference} (${record.groupLabel}, ${record.volumeMl} mL).`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);

    if (options?.createUnit) {
      const updatedState = get();
      const shortGrp = input.groupLabel.replace('Group ', '').replace(/\s+/g, '');
      const unitCode = `BLD-${shortGrp}-${String(updatedState.units.length + 1).padStart(3, '0')}`;
      const defaultExpiry = new Date(input.date);
      defaultExpiry.setDate(defaultExpiry.getDate() + 35);
      const expiryStr = options.expiryDateEntered || defaultExpiry.toISOString().slice(0, 10);
      get().createUnit(
        {
          unitId: unitCode,
          donationEventId: id,
          groupLabel: input.groupLabel,
          componentLabel: input.componentReference,
          expiryDateEntered: expiryStr,
          location: options.unitLocation || updatedState.settings.dictionaries.storageLocations[3] || 'Hold Cabinet Q1',
          siteId: input.siteId,
          status: 'hold',
          quantity: 1,
          unitFeeInr: updatedState.settings.dictionaries.defaultHandlingFeeInr,
          chainOfRecordNotes: `Auto-generated on hold from donation event ${referenceId}.`,
        },
        { createPendingReview: true }
      );
    }

    return { ok: true, id };
  },

  updateDonation: (id, patch, summary = 'Updated donation event record.') => {
    const state = get();
    const existing = state.donations.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Donation event not found.' };
    if (patch.volumeMl !== undefined && (patch.volumeMl <= 0 || patch.volumeMl > 1000)) {
      return { ok: false, error: 'Volume (mL) must be between 1 and 1000.' };
    }
    set((s) => ({
      donations: s.donations.map((d) =>
        d.id === id
          ? {
              ...d,
              ...patch,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, summary, { reviewStatus: d.reviewStatus, volumeMl: d.volumeMl }), ...d.revisions],
            }
          : d
      ),
      activityLog: [
        makeActivity(s, 'donations', 'Updated donation event', 'Donation Event', `${existing.referenceId}: ${summary}`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  setDonationArchived: (id, archived) => {
    const state = get();
    const existing = state.donations.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Donation event not found.' };
    set((s) => ({
      donations: s.donations.map((d) => (d.id === id ? { ...d, archived, updatedAt: new Date().toISOString() } : d)),
      activityLog: [
        makeActivity(s, 'donations', archived ? 'Archived event' : 'Restored event', 'Donation Event', existing.referenceId, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- INVENTORY UNITS ---
  createUnit: (input, options) => {
    const state = get();
    if (!input.unitId.trim()) {
      return { ok: false, error: 'Unit ID is required.' };
    }
    if (!state.donations.some((d) => d.id === input.donationEventId)) {
      return { ok: false, error: 'Select a valid linked donation event.' };
    }
    if (input.quantity < 1) {
      return { ok: false, error: 'Quantity must be at least 1.' };
    }
    if (state.units.some((u) => u.unitId.toLowerCase() === input.unitId.trim().toLowerCase())) {
      return { ok: false, error: `Unit ID "${input.unitId}" already exists.` };
    }
    const id = generateId('unt');
    const referenceId = nextReferenceCode(
      state.settings.numbering.unitPrefix,
      state.units.map((u) => u.referenceId)
    );
    const now = new Date().toISOString();
    const initialStatus: UnitStatus =
      state.settings.businessProfile.requireReviewBeforeRelease && input.status === 'available'
        ? 'hold'
        : input.status;
    const record: InventoryUnitRecord = {
      ...input,
      id,
      referenceId,
      unitId: input.unitId.trim(),
      status: initialStatus,
      allocatedRequestId: null,
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [
        makeRevision(
          state,
          initialStatus !== input.status
            ? `Created unit ${input.unitId} (placed on hold per review-before-release rule).`
            : `Created unit ${input.unitId} with status "${initialStatus}".`
        ),
      ],
      comments: [],
    };
    set((s) => ({
      units: [record, ...s.units],
      activityLog: [
        makeActivity(s, 'units', 'Created inventory unit', 'Inventory Unit', `Created ${record.unitId} (${record.groupLabel} • ${record.componentLabel}) as ${record.status}.`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
      notifications:
        record.status === 'hold' && s.settings.notifications.notifyHoldQueue
          ? [makeNotification('New unit on hold', `${record.unitId} requires authorised demo review before release.`, 'warning', 'reviews', id), ...s.notifications]
          : s.notifications,
    }));
    persist(get);

    if (options?.createPendingReview) {
      const reviewerId =
        options.reviewerId ||
        get().staff.find((m) => m.roleId === 'reviewer')?.id ||
        get().staff[0]?.id ||
        'stf_04';
      get().createReview({
        unitRecordId: id,
        recordedReviewStatus: 'pending',
        reviewerId,
        reviewDate: new Date().toISOString().slice(0, 10),
        holdReason: 'Pending routine administrative review',
        resolutionNote: '',
        releaseApproval: '',
      });
    }

    return { ok: true, id };
  },

  updateUnit: (id, patch, summary = 'Updated inventory unit details.') => {
    const state = get();
    const existing = state.units.find((u) => u.id === id);
    if (!existing) return { ok: false, error: 'Inventory unit not found.' };
    if (patch.quantity !== undefined && patch.quantity < 0) {
      return { ok: false, error: 'Quantity cannot be negative.' };
    }
    set((s) => ({
      units: s.units.map((u) =>
        u.id === id
          ? {
              ...u,
              ...patch,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, summary, { status: u.status, location: u.location }), ...u.revisions],
            }
          : u
      ),
      activityLog: [
        makeActivity(s, 'units', 'Updated unit', 'Inventory Unit', `${existing.unitId}: ${summary}`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  transitionUnitStatus: (id, newStatus, note) => {
    const state = get();
    const unit = state.units.find((u) => u.id === id);
    if (!unit) return { ok: false, error: 'Inventory unit not found.' };
    if (unit.status === newStatus) return { ok: true, id };
    if (newStatus === 'available' && state.settings.businessProfile.requireReviewBeforeRelease) {
      const hasApproval = state.reviews.some(
        (r) => r.unitRecordId === id && r.recordedReviewStatus === 'approved_release'
      );
      if (!hasApproval) {
        return {
          ok: false,
          error: 'An authorised Review & Hold approval is required before setting this unit to Available.',
        };
      }
    }
    if (unit.status === 'released' && newStatus === 'available') {
      return { ok: false, error: 'Released units cannot return directly to Available. Log a variance/return audit first.' };
    }
    set((s) => ({
      units: s.units.map((u) =>
        u.id === id
          ? {
              ...u,
              status: newStatus,
              chainOfRecordNotes: note ? `${u.chainOfRecordNotes}\n[${new Date().toLocaleDateString('en-IN')}] ${note}` : u.chainOfRecordNotes,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, `Status changed: ${u.status} → ${newStatus}. ${note}`), ...u.revisions],
            }
          : u
      ),
      activityLog: [
        makeActivity(s, 'units', `Unit ${newStatus}`, 'Inventory Unit', `${unit.unitId}: ${unit.status} → ${newStatus}. ${note}`, id, unit.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  setUnitArchived: (id, archived) => {
    const state = get();
    const existing = state.units.find((u) => u.id === id);
    if (!existing) return { ok: false, error: 'Inventory unit not found.' };
    set((s) => ({
      units: s.units.map((u) => (u.id === id ? { ...u, archived, updatedAt: new Date().toISOString() } : u)),
      activityLog: [
        makeActivity(s, 'units', archived ? 'Archived unit' : 'Restored unit', 'Inventory Unit', existing.unitId, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- REVIEWS & HOLD ---
  createReview: (input) => {
    const state = get();
    const unit = state.units.find((u) => u.id === input.unitRecordId);
    if (!unit) return { ok: false, error: 'Select a valid inventory unit.' };
    const id = generateId('rev');
    const referenceId = nextReferenceCode(
      state.settings.numbering.reviewPrefix,
      state.reviews.map((r) => r.referenceId)
    );
    const now = new Date().toISOString();
    const record: ReviewHoldRecord = {
      ...input,
      id,
      referenceId,
      previousUnitStatus: unit.status,
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [makeRevision(state, `Created review log ${referenceId} for unit ${unit.unitId}.`)],
      comments: [],
    };
    set((s) => ({
      reviews: [record, ...s.reviews],
      units:
        input.recordedReviewStatus === 'hold' || input.recordedReviewStatus === 'pending'
          ? s.units.map((u) =>
              u.id === unit.id && u.status !== 'released' && u.status !== 'disposed'
                ? { ...u, status: 'hold', updatedAt: now }
                : u
            )
          : s.units,
      activityLog: [
        makeActivity(s, 'reviews', 'Logged review', 'Review & Hold', `Created ${referenceId} for ${unit.unitId} (${input.recordedReviewStatus}).`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  decideReview: (id, decision, resolutionNote, releaseApproval) => {
    const state = get();
    const review = state.reviews.find((r) => r.id === id);
    if (!review) return { ok: false, error: 'Review record not found.' };
    const unit = state.units.find((u) => u.id === review.unitRecordId);
    if (!unit) return { ok: false, error: 'Linked inventory unit not found.' };
    if (decision === 'approved_release' && !releaseApproval.trim()) {
      return { ok: false, error: 'Please enter a manual release approval reference or note.' };
    }
    const now = new Date().toISOString();
    const nextUnitStatus: UnitStatus =
      decision === 'approved_release'
        ? unit.status === 'expired' || unit.status === 'disposed' || unit.status === 'released'
          ? unit.status
          : 'available'
        : decision === 'hold'
          ? 'hold'
          : unit.status === 'expired'
            ? 'expired'
            : 'hold';

    set((s) => ({
      reviews: s.reviews.map((r) =>
        r.id === id
          ? {
              ...r,
              recordedReviewStatus: decision,
              resolutionNote: resolutionNote || r.resolutionNote,
              releaseApproval: releaseApproval || r.releaseApproval,
              reviewDate: now.slice(0, 10),
              updatedAt: now,
              revisions: [makeRevision(s, `Decision recorded: ${decision}. ${resolutionNote}`), ...r.revisions],
            }
          : r
      ),
      units: s.units.map((u) =>
        u.id === unit.id
          ? {
              ...u,
              status: nextUnitStatus,
              updatedAt: now,
              revisions: [makeRevision(s, `Review ${review.referenceId} decided as ${decision}; status set to ${nextUnitStatus}.`), ...u.revisions],
            }
          : u
      ),
      activityLog: [
        makeActivity(s, 'reviews', `Review ${decision}`, 'Review & Hold', `${review.referenceId} on ${unit.unitId} → ${decision} (unit: ${nextUnitStatus}).`, id, review.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
      notifications: s.settings.notifications.notifyWorkflowTransitions
        ? [
            makeNotification(
              decision === 'approved_release' ? 'Unit cleared for inventory' : `Review marked ${decision}`,
              `${unit.unitId} (${review.referenceId}) updated to ${nextUnitStatus}.`,
              decision === 'approved_release' ? 'success' : 'warning',
              'reviews',
              id
            ),
            ...s.notifications,
          ]
        : s.notifications,
    }));
    persist(get);
    return { ok: true, id };
  },

  setReviewArchived: (id, archived) => {
    const state = get();
    const existing = state.reviews.find((r) => r.id === id);
    if (!existing) return { ok: false, error: 'Review record not found.' };
    set((s) => ({
      reviews: s.reviews.map((r) => (r.id === id ? { ...r, archived, updatedAt: new Date().toISOString() } : r)),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- REQUESTS & ALLOCATION ---
  createRequest: (input) => {
    const state = get();
    if (!input.requestId.trim()) {
      return { ok: false, error: 'External/internal Request ID is required.' };
    }
    if (!state.institutions.some((i) => i.id === input.institutionId)) {
      return { ok: false, error: 'Please select a requesting institution.' };
    }
    if (input.quantity < 1) {
      return { ok: false, error: 'Quantity must be at least 1.' };
    }
    if (state.requests.some((r) => r.requestId.toLowerCase() === input.requestId.trim().toLowerCase())) {
      return { ok: false, error: `Request ID "${input.requestId}" already exists.` };
    }
    const id = generateId('req');
    const referenceId = nextReferenceCode(
      state.settings.numbering.requestPrefix,
      state.requests.map((r) => r.referenceId)
    );
    const now = new Date().toISOString();
    const record: RequestAllocationRecord = {
      ...input,
      id,
      referenceId,
      requestId: input.requestId.trim(),
      approvedSelectedUnitIds: [],
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [makeRevision(state, `Created fictional request ${referenceId} for ${input.quantity} unit(s).`)],
      comments: [],
    };
    set((s) => ({
      requests: [record, ...s.requests],
      activityLog: [
        makeActivity(s, 'requests', 'Created request', 'Request', `${referenceId} (${input.requiredGroupLabel} • ${input.requiredComponentLabel} × ${input.quantity}).`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  updateRequest: (id, patch, summary = 'Updated request record.') => {
    const state = get();
    const existing = state.requests.find((r) => r.id === id);
    if (!existing) return { ok: false, error: 'Request not found.' };
    set((s) => ({
      requests: s.requests.map((r) =>
        r.id === id
          ? {
              ...r,
              ...patch,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, summary, { status: r.status }), ...r.revisions],
            }
          : r
      ),
      activityLog: [
        makeActivity(s, 'requests', 'Updated request', 'Request', `${existing.referenceId}: ${summary}`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  allocateUnitsToRequest: (requestId, unitIds) => {
    const state = get();
    const req = state.requests.find((r) => r.id === requestId);
    if (!req) return { ok: false, error: 'Request not found.' };
    if (req.status === 'released' || req.status === 'cancelled' || req.status === 'rejected') {
      return { ok: false, error: `Cannot allocate units to a request in "${req.status}" status.` };
    }
    if (unitIds.length === 0) {
      return { ok: false, error: 'Select at least one available inventory unit to allocate.' };
    }
    if (unitIds.length > req.quantity) {
      return { ok: false, error: `Selected ${unitIds.length} unit(s), exceeding requested quantity (${req.quantity}).` };
    }
    for (const uid of unitIds) {
      const unit = state.units.find((u) => u.id === uid);
      if (!unit) return { ok: false, error: `Unit ID ${uid} not found.` };
      if (unit.status !== 'available' && unit.allocatedRequestId !== requestId) {
        return { ok: false, error: `Unit ${unit.unitId} is currently "${unit.status}" and cannot be allocated.` };
      }
    }
    const now = new Date().toISOString();
    const previousSet = new Set(req.approvedSelectedUnitIds);
    const nextSet = new Set(unitIds);
    const newStatus = unitIds.length === req.quantity ? 'allocated' : 'partially_allocated';
    const feeTotal = unitIds.reduce((sum, uid) => {
      const u = state.units.find((x) => x.id === uid);
      return sum + (u?.unitFeeInr ?? 0);
    }, 0);

    set((s) => ({
      requests: s.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              approvedSelectedUnitIds: unitIds,
              status: newStatus,
              estimatedHandlingInr: feeTotal,
              updatedAt: now,
              revisions: [makeRevision(s, `Staff allocated ${unitIds.length} unit(s) (status: ${newStatus}).`), ...r.revisions],
            }
          : r
      ),
      units: s.units.map((u) => {
        if (nextSet.has(u.id)) {
          return {
            ...u,
            status: 'allocated' as UnitStatus,
            allocatedRequestId: requestId,
            updatedAt: now,
            revisions: [makeRevision(s, `Allocated to request ${req.referenceId}.`), ...u.revisions],
          };
        }
        if (previousSet.has(u.id) && !nextSet.has(u.id)) {
          return {
            ...u,
            status: 'available' as UnitStatus,
            allocatedRequestId: null,
            updatedAt: now,
            revisions: [makeRevision(s, `Released allocation from ${req.referenceId}.`), ...u.revisions],
          };
        }
        return u;
      }),
      activityLog: [
        makeActivity(s, 'requests', 'Allocated units', 'Request', `Allocated ${unitIds.length} unit(s) to ${req.referenceId}.`, requestId, req.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id: requestId };
  },

  cancelRequestAllocation: (requestId, reason) => {
    const state = get();
    const req = state.requests.find((r) => r.id === requestId);
    if (!req) return { ok: false, error: 'Request not found.' };
    if (req.status === 'released') {
      return { ok: false, error: 'Released requests cannot be cancelled directly; log a return/variance in Distribution Audit.' };
    }
    const now = new Date().toISOString();
    const releasedUnits = new Set(req.approvedSelectedUnitIds);
    set((s) => ({
      requests: s.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'cancelled',
              approvedSelectedUnitIds: [],
              updatedAt: now,
              revisions: [makeRevision(s, `Cancelled request & returned ${releasedUnits.size} unit(s) to available. ${reason}`), ...r.revisions],
            }
          : r
      ),
      units: s.units.map((u) =>
        releasedUnits.has(u.id)
          ? {
              ...u,
              status: 'available' as UnitStatus,
              allocatedRequestId: null,
              updatedAt: now,
              revisions: [makeRevision(s, `Returned to available after ${req.referenceId} cancellation.`), ...u.revisions],
            }
          : u
      ),
      activityLog: [
        makeActivity(s, 'requests', 'Cancelled request', 'Request', `${req.referenceId} cancelled. ${reason}`, requestId, req.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id: requestId };
  },

  setRequestArchived: (id, archived) => {
    set((s) => ({
      requests: s.requests.map((r) => (r.id === id ? { ...r, archived, updatedAt: new Date().toISOString() } : r)),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- DISTRIBUTIONS & AUDIT ---
  createDistributionFromRequest: (input) => {
    const state = get();
    const req = state.requests.find((r) => r.id === input.requestRecordId);
    if (!req) return { ok: false, error: 'Select a valid request.' };
    if (req.approvedSelectedUnitIds.length === 0) {
      return { ok: false, error: 'This request has no allocated units to release.' };
    }
    const id = generateId('dst');
    const referenceId = nextReferenceCode(
      state.settings.numbering.distributionPrefix,
      state.distributions.map((d) => d.referenceId)
    );
    const now = new Date().toISOString();
    const actor = getActor(state);
    const reviewerId = state.staff.find((m) => m.name === actor.name)?.id ?? state.staff[0]?.id ?? 'stf_04';
    const unitIds = [...req.approvedSelectedUnitIds];
    const handlingTotalInr = unitIds.reduce((sum, uid) => {
      const u = state.units.find((x) => x.id === uid);
      return sum + (u?.unitFeeInr ?? 0);
    }, 0);

    const record: DistributionAuditRecord = {
      id,
      referenceId,
      requestRecordId: req.id,
      unitRecordIds: unitIds,
      releaseTime: now,
      receiverAlias: input.receiverAlias.trim(),
      receiptRecord: input.receiptRecord.trim(),
      disposition: input.disposition,
      variance: input.variance.trim() || 'None recorded',
      varianceCount: Math.max(0, input.varianceCount || 0),
      reviewerId,
      handlingTotalInr,
      notes: input.notes.trim(),
      archived: false,
      createdAt: now,
      updatedAt: now,
      revisions: [makeRevision(state, `Created distribution audit ${referenceId} releasing ${unitIds.length} unit(s).`)],
      comments: [],
    };

    const unitSet = new Set(unitIds);
    set((s) => ({
      distributions: [record, ...s.distributions],
      requests: s.requests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'released',
              updatedAt: now,
              revisions: [makeRevision(s, `Released via distribution audit ${referenceId}.`), ...r.revisions],
            }
          : r
      ),
      units: s.units.map((u) =>
        unitSet.has(u.id)
          ? {
              ...u,
              status: 'released' as UnitStatus,
              updatedAt: now,
              revisions: [makeRevision(s, `Released under ${referenceId} (DEMO).`), ...u.revisions],
            }
          : u
      ),
      activityLog: [
        makeActivity(s, 'distributions', 'Logged release audit', 'Distribution Audit', `${referenceId} released ${unitIds.length} unit(s) for ${req.referenceId}.`, id, referenceId),
        ...s.activityLog,
      ].slice(0, 200),
      notifications: [
        makeNotification(
          input.varianceCount > 0 ? 'Distribution variance flagged' : 'Release logged (DEMO)',
          `${referenceId} created for ${req.referenceId} (${unitIds.length} unit(s)).`,
          input.varianceCount > 0 ? 'warning' : 'success',
          'distributions',
          id
        ),
        ...s.notifications,
      ],
    }));
    persist(get);
    return { ok: true, id };
  },

  updateDistribution: (id, patch, summary = 'Updated distribution audit record.') => {
    const state = get();
    const existing = state.distributions.find((d) => d.id === id);
    if (!existing) return { ok: false, error: 'Distribution record not found.' };
    set((s) => ({
      distributions: s.distributions.map((d) =>
        d.id === id
          ? {
              ...d,
              ...patch,
              updatedAt: new Date().toISOString(),
              revisions: [makeRevision(s, summary, { disposition: d.disposition, variance: d.variance }), ...d.revisions],
            }
          : d
      ),
      activityLog: [
        makeActivity(s, 'distributions', 'Updated audit record', 'Distribution Audit', `${existing.referenceId}: ${summary}`, id, existing.referenceId),
        ...s.activityLog,
      ].slice(0, 200),
    }));
    persist(get);
    return { ok: true, id };
  },

  setDistributionArchived: (id, archived) => {
    set((s) => ({
      distributions: s.distributions.map((d) => (d.id === id ? { ...d, archived, updatedAt: new Date().toISOString() } : d)),
    }));
    persist(get);
    return { ok: true, id };
  },

  // --- COMMENTS ---
  addComment: (module, recordId, text) => {
    const clean = text.trim();
    if (!clean) return { ok: false, error: 'Comment cannot be empty.' };
    const state = get();
    const actor = getActor(state);
    const comment = {
      id: generateId('cmt'),
      timestamp: new Date().toISOString(),
      authorName: actor.name,
      authorRole: actor.role,
      text: clean,
    };
    const append = <T extends { id: string; comments: typeof comment[] }>(arr: T[]) =>
      arr.map((item) => (item.id === recordId ? { ...item, comments: [...item.comments, comment] } : item));

    if (module === 'donors') set((s) => ({ donors: append(s.donors) }));
    else if (module === 'donations') set((s) => ({ donations: append(s.donations) }));
    else if (module === 'units') set((s) => ({ units: append(s.units) }));
    else if (module === 'reviews') set((s) => ({ reviews: append(s.reviews) }));
    else if (module === 'requests') set((s) => ({ requests: append(s.requests) }));
    else if (module === 'distributions') set((s) => ({ distributions: append(s.distributions) }));
    persist(get);
    return { ok: true };
  },

  // --- DATA MANAGEMENT ---
  exportBackupJson: () => JSON.stringify(extractPersistable(get()), null, 2),

  importBackupJson: (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      const check = validateStoreData(parsed);
      if (!check.valid) {
        return { ok: false, error: `Invalid backup: ${check.errors.join(' ')}` };
      }
      const next = parsed as BloodConnectStoreData;
      savePersistedStore(next);
      set({
        ...next,
        toasts: get().toasts,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file. Please select a valid backup export.' };
    }
  },

  resetDemoData: () => {
    const seed = createSeedData();
    savePersistedStore(seed);
    set({
      ...seed,
      toasts: get().toasts,
    });
  },
}));
