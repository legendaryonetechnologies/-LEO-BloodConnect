import type { ModuleKey, PermissionAction, RoleDefinition, RoleId } from '../types/domain';

export const ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    label: 'Blood Bank Administrator',
    shortLabel: 'Administrator',
    description: 'Full demo access across all modules, approvals, configuration, backup and reset.',
    badgeColor: 'bg-burgundy-700 text-white',
  },
  {
    id: 'donor_staff',
    label: 'Donor Registration Staff (Demo)',
    shortLabel: 'Donor Staff',
    description: 'Manage synthetic donor directory records and log supplied donation events.',
    badgeColor: 'bg-slate-700 text-white',
  },
  {
    id: 'inventory_clerk',
    label: 'Inventory Clerk',
    shortLabel: 'Inventory Clerk',
    description: 'Maintain labelled inventory units, storage locations, requests and dispatch logs.',
    badgeColor: 'bg-sky-700 text-white',
  },
  {
    id: 'reviewer',
    label: 'Authorised Reviewer',
    shortLabel: 'Reviewer',
    description: 'Review holds, record approvals/rejections and verify distribution audit records.',
    badgeColor: 'bg-amber-700 text-white',
  },
  {
    id: 'reports_user',
    label: 'Accounts / Report User',
    shortLabel: 'Reports User',
    description: 'Read-only access to dashboards, traceability records, reports and exports.',
    badgeColor: 'bg-emerald-700 text-white',
  },
];

export const PERMISSION_MATRIX: Record<RoleId, Record<ModuleKey, PermissionAction[]>> = {
  admin: {
    dashboard: ['read', 'export'],
    donors: ['read', 'create', 'update', 'archive', 'export'],
    donations: ['read', 'create', 'update', 'archive', 'review', 'export'],
    units: ['read', 'create', 'update', 'archive', 'review', 'export'],
    reviews: ['read', 'create', 'update', 'archive', 'review', 'release', 'export'],
    requests: ['read', 'create', 'update', 'archive', 'review', 'allocate', 'release', 'export'],
    distributions: ['read', 'create', 'update', 'archive', 'review', 'release', 'export'],
    reports: ['read', 'export'],
    settings: ['read', 'create', 'update', 'configure', 'export'],
  },
  donor_staff: {
    dashboard: ['read'],
    donors: ['read', 'create', 'update', 'export'],
    donations: ['read', 'create', 'update', 'export'],
    units: ['read'],
    reviews: ['read'],
    requests: ['read'],
    distributions: ['read'],
    reports: ['read'],
    settings: [],
  },
  inventory_clerk: {
    dashboard: ['read'],
    donors: ['read'],
    donations: ['read', 'create'],
    units: ['read', 'create', 'update', 'archive', 'export'],
    reviews: ['read', 'create'],
    requests: ['read', 'create', 'update', 'allocate', 'export'],
    distributions: ['read', 'create', 'update', 'export'],
    reports: ['read', 'export'],
    settings: [],
  },
  reviewer: {
    dashboard: ['read'],
    donors: ['read'],
    donations: ['read', 'review'],
    units: ['read', 'update', 'review'],
    reviews: ['read', 'create', 'update', 'review', 'release', 'export'],
    requests: ['read', 'review', 'allocate', 'release', 'export'],
    distributions: ['read', 'review', 'release', 'export'],
    reports: ['read', 'export'],
    settings: ['read'],
  },
  reports_user: {
    dashboard: ['read', 'export'],
    donors: ['read', 'export'],
    donations: ['read', 'export'],
    units: ['read', 'export'],
    reviews: ['read', 'export'],
    requests: ['read', 'export'],
    distributions: ['read', 'export'],
    reports: ['read', 'export'],
    settings: [],
  },
};

export function hasPermission(
  role: RoleId,
  module: ModuleKey,
  action: PermissionAction
): boolean {
  return PERMISSION_MATRIX[role]?.[module]?.includes(action) ?? false;
}

export function getRoleDefinition(role: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === role) ?? ROLES[0];
}
