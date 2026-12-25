import firebaseAppletConfig from '../../firebase-applet-config.json';

export type SystemLicenseMode = 'trial' | 'permanent';
export type SystemLicenseWarningMode = 'interval' | 'specific_days' | 'both';

export interface SystemLicenseConfig {
  mode: SystemLicenseMode;
  startDate: string; // YYYY-MM-DD
  durationDays: number;
  warningMode: SystemLicenseWarningMode;
  warningIntervalDays: number;
  warningMaxCount: number;
  warningSpecificDays: number[];
  customMessage?: string;
  creatorContact?: string;
  creatorPasscodeHash?: string;
  installPasscodeHash?: string;
  authorizedProjectId?: string;
  requireInstallAuthorization?: boolean;
  updatedAtISO?: string;
  updatedByEmail?: string;
}

export interface LicenseEvaluation {
  mode: SystemLicenseMode;
  currentProjectId: string;
  authorizedProjectId: string;
  isInstallBlocked: boolean;
  isExpired: boolean;
  isLocked: boolean;
  lockReason: 'none' | 'expired' | 'unauthorized_install';
  startDate: string;
  expiresDate: string | null;
  durationDays: number;
  elapsedDays: number;
  remainingDays: number | null;
  scheduledWarningDays: number[];
  triggeredWarningDay: number | null;
  warningSequenceIndex: number | null;
  shouldShowWarning: boolean;
  warningMilestoneKey: string | null;
  clockTampered: boolean;
  effectiveConfig: SystemLicenseConfig;
}

export const DEFAULT_AUTHORIZED_PROJECT_ID = 'xayxana-hotel-sonelay-ltd';
const CREATOR_HASH_SALT = 'xayxana_creator_v1:';
const INSTALL_HASH_SALT = 'xayxana_install_v1:';

// Default salted SHA-256 hashes (plaintext codes are never stored in the app or Firestore)
export const DEFAULT_CREATOR_PASSCODE_HASH =
  '399b909af60db2892776bf9afadd4812daa03b0eb7990d92553aacf2d262770f';
export const DEFAULT_INSTALL_PASSCODE_HASH =
  '353f051581f0b28e3f7780f77c5f83c210a9d859b9e562572cd543d4b45b2b0b';

export function getCurrentProjectId(): string {
  return (firebaseAppletConfig.projectId || DEFAULT_AUTHORIZED_PROJECT_ID).trim();
}

function getLocalTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISODateUTC(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

export function addDaysToISODate(iso: string, days: number): string {
  const ms = parseISODateUTC(iso) ?? parseISODateUTC(getLocalTodayISO()) ?? Date.now();
  const d = new Date(ms + days * 86_400_000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffDaysISO(startISO: string, endISO: string): number {
  const s = parseISODateUTC(startISO);
  const e = parseISODateUTC(endISO);
  if (s === null || e === null) return 0;
  return Math.floor((e - s) / 86_400_000);
}

function pureSha256Hex(asciiText: string): string {
  const bytes = new TextEncoder().encode(asciiText);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(text: string): Promise<string> {
  try {
    if (typeof globalThis.crypto?.subtle?.digest === 'function') {
      const data = new TextEncoder().encode(text);
      const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
      const bytes = new Uint8Array(hashBuffer);
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback to pure-TS SHA-256 when subtle crypto is restricted
  }
  return pureSha256Hex(text);
}

export async function hashCreatorPasscode(code: string): Promise<string> {
  return sha256Hex(`${CREATOR_HASH_SALT}${code.trim()}`);
}

export async function hashInstallPasscode(code: string): Promise<string> {
  return sha256Hex(`${INSTALL_HASH_SALT}${code.trim()}`);
}

export async function verifyCreatorPasscode(
  inputCode: string,
  storedHash?: string
): Promise<boolean> {
  const clean = inputCode.trim();
  if (!clean) return false;
  const expected = /^[a-f0-9]{64}$/i.test(storedHash || '')
    ? (storedHash as string).toLowerCase()
    : DEFAULT_CREATOR_PASSCODE_HASH;
  const actual = await hashCreatorPasscode(clean);
  if (actual === expected) return true;
  if (expected === DEFAULT_CREATOR_PASSCODE_HASH) {
    const upperActual = await hashCreatorPasscode(clean.toUpperCase());
    if (upperActual === expected) return true;
  }
  return false;
}

export async function verifyInstallPasscode(
  inputCode: string,
  storedHash?: string
): Promise<boolean> {
  const clean = inputCode.trim();
  if (!clean) return false;
  const expected = /^[a-f0-9]{64}$/i.test(storedHash || '')
    ? (storedHash as string).toLowerCase()
    : DEFAULT_INSTALL_PASSCODE_HASH;
  const actual = await hashInstallPasscode(clean);
  if (actual === expected) return true;
  if (expected === DEFAULT_INSTALL_PASSCODE_HASH) {
    const upperActual = await hashInstallPasscode(clean.toUpperCase());
    if (upperActual === expected) return true;
  }
  return false;
}

export function normalizeSpecificDays(input: number[] | string): number[] {
  const rawList = Array.isArray(input)
    ? input
    : String(input)
        .split(/[\s,;]+/)
        .map((s) => Number(s.trim()));
  return Array.from(
    new Set(
      rawList
        .map((n) => Math.floor(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 3650)
    )
  ).sort((a, b) => a - b);
}

export function buildScheduledWarningDays(config: {
  durationDays: number;
  warningMode: SystemLicenseWarningMode;
  warningIntervalDays: number;
  warningMaxCount: number;
  warningSpecificDays: number[];
}): number[] {
  const duration = Math.max(1, Math.min(3650, Math.floor(config.durationDays || 30)));
  const set = new Set<number>();

  if (config.warningMode === 'interval' || config.warningMode === 'both') {
    const interval = Math.max(1, Math.min(3650, Math.floor(config.warningIntervalDays || 10)));
    const maxCount = Math.max(0, Math.min(365, Math.floor(config.warningMaxCount ?? 3)));
    for (let i = 1; i <= maxCount; i++) {
      const day = i * interval;
      if (day >= 1 && day < duration) {
        set.add(day);
      }
    }
  }

  if (config.warningMode === 'specific_days' || config.warningMode === 'both') {
    for (const d of normalizeSpecificDays(config.warningSpecificDays || [])) {
      if (d >= 1 && d < duration) {
        set.add(d);
      }
    }
  }

  return Array.from(set).sort((a, b) => a - b);
}

export function sanitizeSystemLicenseConfig(
  raw?: Partial<SystemLicenseConfig> | null,
  fallbackProjectId = getCurrentProjectId()
): SystemLicenseConfig {
  const today = getLocalTodayISO();
  const mode: SystemLicenseMode = raw?.mode === 'trial' ? 'trial' : 'permanent';
  const startDate =
    typeof raw?.startDate === 'string' && parseISODateUTC(raw.startDate) !== null
      ? raw.startDate
      : today;
  const durationDays = Math.max(1, Math.min(3650, Math.floor(Number(raw?.durationDays) || 30)));
  const warningMode: SystemLicenseWarningMode =
    raw?.warningMode === 'specific_days' || raw?.warningMode === 'both'
      ? raw.warningMode
      : 'interval';
  const warningIntervalDays = Math.max(
    1,
    Math.min(3650, Math.floor(Number(raw?.warningIntervalDays) || 10))
  );
  const warningMaxCount = Math.max(
    0,
    Math.min(100, Math.floor(raw?.warningMaxCount !== undefined ? Number(raw.warningMaxCount) : 3))
  );
  const warningSpecificDays = normalizeSpecificDays(raw?.warningSpecificDays ?? [20, 25]);
  const authorizedProjectId =
    typeof raw?.authorizedProjectId === 'string' && raw.authorizedProjectId.trim().length > 0
      ? raw.authorizedProjectId.trim().slice(0, 128)
      : fallbackProjectId || DEFAULT_AUTHORIZED_PROJECT_ID;

  const updatedAtISO =
    typeof raw?.updatedAtISO === 'string' && raw.updatedAtISO.trim().length > 0
      ? raw.updatedAtISO.trim().slice(0, 40)
      : null;
  const updatedByEmail =
    typeof raw?.updatedByEmail === 'string' && raw.updatedByEmail.trim().length > 0
      ? raw.updatedByEmail.trim().slice(0, 160)
      : null;

  return {
    mode,
    startDate,
    durationDays,
    warningMode,
    warningIntervalDays,
    warningMaxCount,
    warningSpecificDays,
    customMessage: typeof raw?.customMessage === 'string' ? raw.customMessage.trim().slice(0, 400) : '',
    creatorContact:
      typeof raw?.creatorContact === 'string' ? raw.creatorContact.trim().slice(0, 120) : '',
    creatorPasscodeHash: /^[a-f0-9]{64}$/i.test(raw?.creatorPasscodeHash || '')
      ? raw!.creatorPasscodeHash!.toLowerCase()
      : DEFAULT_CREATOR_PASSCODE_HASH,
    installPasscodeHash: /^[a-f0-9]{64}$/i.test(raw?.installPasscodeHash || '')
      ? raw!.installPasscodeHash!.toLowerCase()
      : DEFAULT_INSTALL_PASSCODE_HASH,
    authorizedProjectId,
    requireInstallAuthorization: raw?.requireInstallAuthorization === true,
    ...(updatedAtISO ? { updatedAtISO } : {}),
    ...(updatedByEmail ? { updatedByEmail } : {}),
  };
}

function getLastSeenDate(projectId: string, todayISO: string): {
  effectiveTodayISO: string;
  clockTampered: boolean;
} {
  if (typeof window === 'undefined') {
    return { effectiveTodayISO: todayISO, clockTampered: false };
  }
  const key = `xayxana_license_clock_${projectId}`;
  try {
    const prev = window.localStorage.getItem(key) || '';
    if (parseISODateUTC(prev) !== null && prev > todayISO) {
      return { effectiveTodayISO: prev, clockTampered: true };
    }
    window.localStorage.setItem(key, todayISO);
    return { effectiveTodayISO: todayISO, clockTampered: false };
  } catch {
    return { effectiveTodayISO: todayISO, clockTampered: false };
  }
}

export function readCachedSystemLicense(
  projectId = getCurrentProjectId()
): SystemLicenseConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`xayxana_license_cache_${projectId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SystemLicenseConfig>;
    return sanitizeSystemLicenseConfig(parsed, projectId);
  } catch {
    return null;
  }
}

export function writeCachedSystemLicense(
  config: SystemLicenseConfig | undefined | null,
  projectId = getCurrentProjectId()
): void {
  if (typeof window === 'undefined' || !config) return;
  try {
    window.localStorage.setItem(
      `xayxana_license_cache_${projectId}`,
      JSON.stringify(sanitizeSystemLicenseConfig(config, projectId))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function isWarningAcknowledged(
  milestoneKey: string | null,
  projectId = getCurrentProjectId()
): boolean {
  if (!milestoneKey || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`xayxana_license_ack_${projectId}`) === milestoneKey;
  } catch {
    return false;
  }
}

export function acknowledgeWarningMilestone(
  milestoneKey: string | null,
  projectId = getCurrentProjectId()
): void {
  if (!milestoneKey || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`xayxana_license_ack_${projectId}`, milestoneKey);
  } catch {
    // ignore storage errors
  }
}

export function evaluateSystemLicense(
  rawConfig?: SystemLicenseConfig | null,
  projectId = getCurrentProjectId(),
  todayISO = getLocalTodayISO()
): LicenseEvaluation {
  const effectiveConfig = sanitizeSystemLicenseConfig(rawConfig, projectId);

  const expectedProjectId = effectiveConfig.authorizedProjectId || projectId || DEFAULT_AUTHORIZED_PROJECT_ID;
  const requireInstallAuth =
    effectiveConfig.mode === 'trial' && effectiveConfig.requireInstallAuthorization === true;
  const isInstallBlocked = requireInstallAuth && projectId !== expectedProjectId;

  const { effectiveTodayISO, clockTampered } = getLastSeenDate(projectId, todayISO);

  // Permanent mode ("ໃຊ້ຖາວອນ / ບໍ່ກຳນົດເວລາ") must always stay unlocked and usable everywhere
  if (effectiveConfig.mode === 'permanent') {
    return {
      mode: 'permanent',
      currentProjectId: projectId,
      authorizedProjectId: projectId || expectedProjectId,
      isInstallBlocked: false,
      isExpired: false,
      isLocked: false,
      lockReason: 'none',
      startDate: effectiveConfig.startDate,
      expiresDate: null,
      durationDays: effectiveConfig.durationDays,
      elapsedDays: Math.max(0, diffDaysISO(effectiveConfig.startDate, effectiveTodayISO)),
      remainingDays: null,
      scheduledWarningDays: [],
      triggeredWarningDay: null,
      warningSequenceIndex: null,
      shouldShowWarning: false,
      warningMilestoneKey: null,
      clockTampered: false,
      effectiveConfig,
    };
  }

  const elapsedDays = Math.max(0, diffDaysISO(effectiveConfig.startDate, effectiveTodayISO));
  const durationDays = effectiveConfig.durationDays;
  const expiresDate = addDaysToISODate(effectiveConfig.startDate, durationDays);
  const remainingDays = Math.max(0, durationDays - elapsedDays);
  const isExpired = elapsedDays >= durationDays;
  const isLocked = isInstallBlocked || isExpired;
  const lockReason: LicenseEvaluation['lockReason'] = isInstallBlocked
    ? 'unauthorized_install'
    : isExpired
    ? 'expired'
    : 'none';

  const scheduledWarningDays = buildScheduledWarningDays(effectiveConfig);
  let triggeredWarningDay: number | null = null;
  let warningSequenceIndex: number | null = null;

  if (!isLocked) {
    for (let i = scheduledWarningDays.length - 1; i >= 0; i--) {
      if (elapsedDays >= scheduledWarningDays[i]) {
        triggeredWarningDay = scheduledWarningDays[i];
        warningSequenceIndex = i + 1;
        break;
      }
    }
  }

  const warningMilestoneKey =
    triggeredWarningDay !== null
      ? `${effectiveConfig.startDate}:${durationDays}:${triggeredWarningDay}:${effectiveConfig.updatedAtISO || ''}`
      : null;

  const shouldShowWarning =
    Boolean(warningMilestoneKey) && !isWarningAcknowledged(warningMilestoneKey, projectId);

  return {
    mode: 'trial',
    currentProjectId: projectId,
    authorizedProjectId: expectedProjectId,
    isInstallBlocked,
    isExpired,
    isLocked,
    lockReason,
    startDate: effectiveConfig.startDate,
    expiresDate,
    durationDays,
    elapsedDays,
    remainingDays,
    scheduledWarningDays,
    triggeredWarningDay,
    warningSequenceIndex,
    shouldShowWarning,
    warningMilestoneKey,
    clockTampered,
    effectiveConfig,
  };
}
