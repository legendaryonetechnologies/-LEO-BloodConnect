import type { BloodConnectStoreData } from '../types/domain';
import { createSeedData, SCHEMA_VERSION } from './seed';

const STORAGE_KEY = 'leo_bloodconnect_store_v1';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  summary?: {
    donors: number;
    donations: number;
    units: number;
    reviews: number;
    requests: number;
    distributions: number;
  };
}

export function validateStoreData(data: unknown): ValidationResult {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['File does not contain a valid JSON object.'] };
  }

  const d = data as Partial<BloodConnectStoreData>;
  if (typeof d.schemaVersion !== 'number' || d.schemaVersion !== SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion (${String(d.schemaVersion)}). Expected ${SCHEMA_VERSION}.`
    );
  }

  const requiredArrays: (keyof BloodConnectStoreData)[] = [
    'sites',
    'staff',
    'institutions',
    'donors',
    'donations',
    'units',
    'reviews',
    'requests',
    'distributions',
  ];

  for (const key of requiredArrays) {
    if (!Array.isArray(d[key])) {
      errors.push(`Missing or invalid collection: "${key}".`);
    }
  }

  if (!d.settings || typeof d.settings !== 'object') {
    errors.push('Missing settings configuration.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // Referential integrity checks
  const donorIds = new Set(d.donors!.map((x) => x.id));
  const donationIds = new Set(d.donations!.map((x) => x.id));
  const unitIds = new Set(d.units!.map((x) => x.id));
  const requestIds = new Set(d.requests!.map((x) => x.id));

  for (const dev of d.donations!) {
    if (!donorIds.has(dev.donorId)) {
      errors.push(`Donation ${dev.referenceId} links to missing donor ID "${dev.donorId}".`);
    }
  }
  for (const u of d.units!) {
    if (!donationIds.has(u.donationEventId)) {
      errors.push(`Unit ${u.referenceId} links to missing donation ID "${u.donationEventId}".`);
    }
  }
  for (const r of d.reviews!) {
    if (!unitIds.has(r.unitRecordId)) {
      errors.push(`Review ${r.referenceId} links to missing unit ID "${r.unitRecordId}".`);
    }
  }
  for (const dst of d.distributions!) {
    if (!requestIds.has(dst.requestRecordId)) {
      errors.push(
        `Distribution ${dst.referenceId} links to missing request ID "${dst.requestRecordId}".`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      donors: d.donors!.length,
      donations: d.donations!.length,
      units: d.units!.length,
      reviews: d.reviews!.length,
      requests: d.requests!.length,
      distributions: d.distributions!.length,
    },
  };
}

export function loadPersistedStore(): BloodConnectStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      savePersistedStore(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    const check = validateStoreData(parsed);
    if (!check.valid) {
      console.warn('Persisted store failed validation, reinitializing seed:', check.errors);
      const seed = createSeedData();
      savePersistedStore(seed);
      return seed;
    }
    return parsed as BloodConnectStoreData;
  } catch (err) {
    console.warn('Failed to load persisted store, using seed data:', err);
    const seed = createSeedData();
    savePersistedStore(seed);
    return seed;
  }
}

export function savePersistedStore(data: BloodConnectStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist store to localStorage:', err);
  }
}

export function clearPersistedStore(): void {
  localStorage.removeItem(STORAGE_KEY);
}
