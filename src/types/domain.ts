export type RoleId =
  | 'admin'
  | 'donor_staff'
  | 'inventory_clerk'
  | 'reviewer'
  | 'reports_user';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
}

export type PermissionAction =
  | 'read'
  | 'create'
  | 'update'
  | 'archive'
  | 'review'
  | 'allocate'
  | 'release'
  | 'export'
  | 'configure';

export type ModuleKey =
  | 'dashboard'
  | 'donors'
  | 'donations'
  | 'units'
  | 'reviews'
  | 'requests'
  | 'distributions'
  | 'reports'
  | 'settings';

export type DonorEligibilityLabel =
  | 'Recorded — Standard'
  | 'Pending Admin Check'
  | 'Deferred (Staff Note)'
  | 'Inactive / Opted Out'
  | 'Archived';

export type DonationReviewStatus =
  | 'Logged'
  | 'Pending Review'
  | 'Verified Record'
  | 'Flagged Exception'
  | 'Voided';

export type UnitStatus =
  | 'hold'
  | 'available'
  | 'allocated'
  | 'released'
  | 'expired'
  | 'disposed';

export type ReviewDecisionStatus =
  | 'pending'
  | 'hold'
  | 'approved_release'
  | 'rejected';

export type RequestStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'partially_allocated'
  | 'allocated'
  | 'released'
  | 'rejected'
  | 'cancelled';

export type DispositionStatus =
  | 'dispatched_demo'
  | 'received_logged'
  | 'variance_flagged'
  | 'returned_logged'
  | 'closed_reconciled';

export interface CollectionSite {
  id: string;
  code: string;
  name: string;
  city: string;
  addressLabel: string;
  active: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  roleId: RoleId;
  siteId: string;
  designation: string;
  active: boolean;
}

export interface RequestingInstitution {
  id: string;
  code: string;
  alias: string;
  city: string;
  contactLabel: string;
  active: boolean;
}

export interface RevisionEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleId;
  summary: string;
  snapshot?: Record<string, unknown>;
}

export interface CommentEntry {
  id: string;
  timestamp: string;
  authorName: string;
  authorRole: RoleId;
  text: string;
}

export interface DonorRecord {
  id: string;
  referenceId: string;
  donorAlias: string;
  donorReference: string;
  ageBand: string;
  contactLabel: string;
  previousRecordDate: string | null;
  eligibilityStatus: DonorEligibilityLabel;
  reviewerId: string;
  siteId: string;
  note: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface DonationEventRecord {
  id: string;
  referenceId: string;
  donationReference: string;
  donorId: string;
  date: string;
  siteId: string;
  groupLabel: string;
  volumeMl: number;
  componentReference: string;
  reviewStatus: DonationReviewStatus;
  loggedById: string;
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface InventoryUnitRecord {
  id: string;
  referenceId: string;
  unitId: string;
  donationEventId: string;
  groupLabel: string;
  componentLabel: string;
  expiryDateEntered: string;
  location: string;
  siteId: string;
  status: UnitStatus;
  quantity: number;
  unitFeeInr: number;
  chainOfRecordNotes: string;
  allocatedRequestId: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface ReviewHoldRecord {
  id: string;
  referenceId: string;
  unitRecordId: string;
  recordedReviewStatus: ReviewDecisionStatus;
  reviewerId: string;
  reviewDate: string;
  holdReason: string;
  resolutionNote: string;
  releaseApproval: string;
  previousUnitStatus: UnitStatus;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface RequestAllocationRecord {
  id: string;
  referenceId: string;
  requestId: string;
  institutionId: string;
  requiredGroupLabel: string;
  requiredComponentLabel: string;
  quantity: number;
  requestedDate: string;
  neededByDate: string;
  priority: 'Standard' | 'Priority' | 'Scheduled';
  approvedSelectedUnitIds: string[]; // InventoryUnitRecord.id[]
  status: RequestStatus;
  reviewerId: string | null;
  estimatedHandlingInr: number;
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface DistributionAuditRecord {
  id: string;
  referenceId: string;
  requestRecordId: string;
  unitRecordIds: string[];
  releaseTime: string;
  receiverAlias: string;
  receiptRecord: string;
  disposition: DispositionStatus;
  variance: string;
  varianceCount: number;
  reviewerId: string;
  handlingTotalInr: number;
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleId;
  module: ModuleKey;
  action: string;
  entityType: string;
  entityId?: string;
  entityRef?: string;
  details: string;
}

export interface AppNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  module: ModuleKey;
  entityId?: string;
  read: boolean;
}

export interface DictionarySettings {
  groupLabels: string[];
  componentLabels: string[];
  ageBands: string[];
  contactLabels: string[];
  storageLocations: string[];
  holdReasons: string[];
  defaultHandlingFeeInr: number;
}

export interface NumberingSettings {
  donorPrefix: string;
  donationPrefix: string;
  unitPrefix: string;
  reviewPrefix: string;
  requestPrefix: string;
  distributionPrefix: string;
}

export interface BusinessProfileSettings {
  organizationName: string;
  tagline: string;
  registrationLabel: string;
  address: string;
  cityState: string;
  phoneLabel: string;
  emailLabel: string;
  demoWatermarkText: string;
  printFooterNote: string;
  expiryWarningDays: number;
  requireReviewBeforeRelease: boolean;
  currencySymbol: string;
  dateFormat: 'dd MMM yyyy' | 'yyyy-MM-dd' | 'dd/MM/yyyy';
}

export interface NotificationSettings {
  notifyExpiryWatch: boolean;
  notifyHoldQueue: boolean;
  notifyVarianceFlags: boolean;
  notifyWorkflowTransitions: boolean;
}

export interface AppSettings {
  businessProfile: BusinessProfileSettings;
  numbering: NumberingSettings;
  dictionaries: DictionarySettings;
  notifications: NotificationSettings;
  theme: 'light' | 'dark';
}

export interface BloodConnectStoreData {
  schemaVersion: number;
  lastSavedAt: string;
  activeRole: RoleId;
  activeStaffId: string;
  settings: AppSettings;
  sites: CollectionSite[];
  staff: StaffMember[];
  institutions: RequestingInstitution[];
  donors: DonorRecord[];
  donations: DonationEventRecord[];
  units: InventoryUnitRecord[];
  reviews: ReviewHoldRecord[];
  requests: RequestAllocationRecord[];
  distributions: DistributionAuditRecord[];
  activityLog: ActivityLogEntry[];
  notifications: AppNotification[];
}
