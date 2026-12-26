import type { BloodConnectStoreData, UnitStatus } from '../types/domain';
import { getExpiryFlag } from '../utils/format';

export interface DashboardMetrics {
  activeDonors: number;
  donationsLogged: number;
  totalUnits: number;
  availableUnits: number;
  heldUnits: number;
  allocatedUnits: number;
  releasedUnits: number;
  expiredUnits: number;
  expiringSoonUnits: number;
  requestsUnderReview: number;
  traceabilityExceptions: number;
  pendingReviews: number;
  totalHandlingValueInr: number;
}

export function selectDashboardMetrics(data: BloodConnectStoreData): DashboardMetrics {
  const warnDays = data.settings.businessProfile.expiryWarningDays;
  const activeDonors = data.donors.filter((d) => !d.archived).length;
  const donationsLogged = data.donations.filter((d) => !d.archived).length;
  const units = data.units.filter((u) => !u.archived);

  const availableUnits = units.filter((u) => u.status === 'available').length;
  const heldUnits = units.filter((u) => u.status === 'hold').length;
  const allocatedUnits = units.filter((u) => u.status === 'allocated').length;
  const releasedUnits = units.filter((u) => u.status === 'released').length;
  const expiredUnits = units.filter(
    (u) => u.status === 'expired' || (u.status !== 'released' && u.status !== 'disposed' && getExpiryFlag(u.expiryDateEntered, warnDays) === 'expired')
  ).length;
  const expiringSoonUnits = units.filter(
    (u) =>
      (u.status === 'available' || u.status === 'hold' || u.status === 'allocated') &&
      getExpiryFlag(u.expiryDateEntered, warnDays) === 'expiring_soon'
  ).length;

  const requestsUnderReview = data.requests.filter(
    (r) => !r.archived && (r.status === 'under_review' || r.status === 'draft' || r.status === 'approved')
  ).length;

  const pendingReviews = data.reviews.filter(
    (r) => !r.archived && (r.recordedReviewStatus === 'pending' || r.recordedReviewStatus === 'hold')
  ).length;

  const donationExceptions = data.donations.filter(
    (d) => !d.archived && d.reviewStatus === 'Flagged Exception'
  ).length;
  const distributionVariances = data.distributions.filter(
    (d) => !d.archived && (d.varianceCount > 0 || d.disposition === 'variance_flagged')
  ).length;
  const traceabilityExceptions = donationExceptions + distributionVariances + expiredUnits;

  const totalHandlingValueInr = data.distributions
    .filter((d) => !d.archived)
    .reduce((sum, d) => sum + (d.handlingTotalInr || 0), 0);

  return {
    activeDonors,
    donationsLogged,
    totalUnits: units.length,
    availableUnits,
    heldUnits,
    allocatedUnits,
    releasedUnits,
    expiredUnits,
    expiringSoonUnits,
    requestsUnderReview,
    traceabilityExceptions,
    pendingReviews,
    totalHandlingValueInr,
  };
}

export function selectUnitStatusMatrix(data: BloodConnectStoreData) {
  const groups = data.settings.dictionaries.groupLabels.filter((g) => g !== 'Unassigned');
  const components = data.settings.dictionaries.componentLabels;
  const units = data.units.filter((u) => !u.archived);

  const matrix = components.map((component) => {
    const counts: Record<string, { available: number; hold: number; allocated: number; total: number }> = {};
    for (const grp of groups) {
      const matching = units.filter((u) => u.componentLabel === component && u.groupLabel === grp);
      counts[grp] = {
        available: matching.filter((u) => u.status === 'available').length,
        hold: matching.filter((u) => u.status === 'hold').length,
        allocated: matching.filter((u) => u.status === 'allocated').length,
        total: matching.filter((u) => u.status !== 'released' && u.status !== 'disposed').length,
      };
    }
    return { component, counts };
  });

  return { groups, components, matrix };
}

export function selectUnitsByStatusChart(data: BloodConnectStoreData) {
  const statuses: { key: UnitStatus; label: string; color: string }[] = [
    { key: 'available', label: 'Available', color: '#059669' },
    { key: 'hold', label: 'On Hold', color: '#D97706' },
    { key: 'allocated', label: 'Allocated', color: '#2563EB' },
    { key: 'released', label: 'Released', color: '#7A1C33' },
    { key: 'expired', label: 'Expired', color: '#DC2626' },
    { key: 'disposed', label: 'Disposed', color: '#64748B' },
  ];
  const units = data.units.filter((u) => !u.archived);
  return statuses.map((s) => ({
    status: s.key,
    name: s.label,
    count: units.filter((u) => u.status === s.key).length,
    fill: s.color,
  }));
}

export function selectGroupDistributionChart(data: BloodConnectStoreData) {
  const units = data.units.filter((u) => !u.archived && u.status !== 'disposed');
  const map = new Map<string, { group: string; available: number; hold: number; other: number }>();
  for (const u of units) {
    const label = u.groupLabel.replace('Group ', '');
    const entry = map.get(label) ?? { group: label, available: 0, hold: 0, other: 0 };
    if (u.status === 'available') entry.available += 1;
    else if (u.status === 'hold') entry.hold += 1;
    else entry.other += 1;
    map.set(label, entry);
  }
  return Array.from(map.values()).sort((a, b) => a.group.localeCompare(b.group));
}

export function selectDonationSiteChart(data: BloodConnectStoreData) {
  const donations = data.donations.filter((d) => !d.archived);
  return data.sites.map((site) => ({
    site: site.city,
    events: donations.filter((d) => d.siteId === site.id).length,
    volumeMl: donations
      .filter((d) => d.siteId === site.id)
      .reduce((sum, d) => sum + d.volumeMl, 0),
  }));
}
