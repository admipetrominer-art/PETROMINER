const STORAGE_KEY = 'petrominer.state.v1';
const WALLETS_KEY = 'petrominer_wallets_v1';
const SESSION_KEY = 'petrominer_session_v1';
const USERS_KEY = 'petrominer_users_v1';
const GUEST_STORAGE_KEY = `${STORAGE_KEY}.guest`;

export const ADMIN_EMAIL = 'petrominer@gmail.com';
export const CYCLE_SECONDS = 28 * 24 * 3600;
export const DECAY_SECONDS = 84 * 24 * 3600;
export const WITHDRAWAL_LOCK_DAYS = 16;
export const decayPerSec = 100 / DECAY_SECONDS;
export const OIL_FIXED_PRICE = 78.4;
export const DEVELOPMENT_REFINERIES = Object.freeze({
  refinery_1: Object.freeze({
    id: 'refinery_1',
    name: 'Refinería Uno',
    cost: 1500,
    status: 'EN DESARROLLO',
    locked: true,
    efficiency: 100,
    health: 100,
    cycleMargin: 0.33,
    cycleDays: CYCLE_SECONDS / (24 * 3600),
    wearDays: DECAY_SECONDS / (24 * 3600),
  }),
  refinery_2: Object.freeze({
    id: 'refinery_2',
    name: 'Refinería Dos',
    cost: 2000,
    status: 'EN DESARROLLO',
    locked: true,
    efficiency: 100,
    health: 100,
    cycleMargin: 0.36,
    cycleDays: CYCLE_SECONDS / (24 * 3600),
    wearDays: DECAY_SECONDS / (24 * 3600),
  }),
});
export const RIG_MODEL_MAP = Object.freeze({
  onshore: 'onshore',
  offshore: 'offshore',
  deep_drill: 'deepDrill',
  fpso: 'fpso',
});

export const DEFAULT_STATE = Object.freeze({
  tosAccepted: false,
  operator: 'OPERADOR',
  operatorCode: 'OP',
  wallet: 0,
  netRate: 0,
  grid: 94,
  activeTab: 'dashboard',
  producing: false,
  ownedRigs: [],
  rigs: {
    onshore: {
      id: 'onshore-01',
      name: 'Balancín en Tierra #01',
      shortLabel: 'ONSHORE #01',
      image: 'assets/onshore-pump.jpg',
      video: 'assets/onshore-pump.mp4',
      cost: 30,
      cycleMargin: 0.18,
      baseFlow: 185,
      owned: false,
      producing: false,
      efficiency: 100,
      flow: 0,
      health: 100,
      principal: 0,
      cycleStartAt: null,
      rate: 0,
      accumulatedProfit: 0,
      history: [152, 168, 160, 178, 174, 185],
    },
    offshore: {
      id: 'offshore-02',
      name: 'Plataforma Marítima #02',
      shortLabel: 'OFFSHORE #02',
      image: 'assets/offshore-rig.jpg',
      video: 'assets/offshore-rig.mp4',
      cost: 50,
      cycleMargin: 0.22,
      baseFlow: 320,
      owned: false,
      producing: false,
      efficiency: 100,
      flow: 0,
      output: 0,
      health: 100,
      principal: 0,
      cycleStartAt: null,
      rate: 0,
      accumulatedProfit: 0,
      history: [275, 290, 286, 305, 312, 320],
    },
    deepDrill: {
      id: 'deep-drill-03',
      name: 'Perforación Profunda #03',
      shortLabel: 'Deep Drill #03',
      image: 'assets/deep-drill.jpg',
      video: 'assets/deep-drill.mp4',
      cost: 120,
      cycleMargin: 0.27,
      baseFlow: 410,
      owned: false,
      producing: false,
      efficiency: 100,
      flow: 0,
      output: 0,
      health: 100,
      principal: 0,
      cycleStartAt: null,
      rate: 0,
      accumulatedProfit: 0,
      history: [352, 378, 369, 395, 402, 410],
    },
    fpso: {
      id: 'fpso-04',
      name: 'FPSO #04',
      shortLabel: 'FPSO #04',
      image: 'assets/fpso-vessel.jpg',
      video: 'assets/fpso-vessel.mp4',
      cost: 300,
      cycleMargin: 0.32,
      baseFlow: 560,
      owned: false,
      producing: false,
      efficiency: 100,
      flow: 0,
      output: 0,
      health: 100,
      principal: 0,
      cycleStartAt: null,
      rate: 0,
      accumulatedProfit: 0,
      history: [498, 520, 514, 542, 551, 560],
    },
  },
  maintenanceHealth: 88,
  storageUsed: 45200,
  storageMax: 50000,
  oilReserve: 0,
  oilPrice: OIL_FIXED_PRICE,
  marketHistory: [],
});

function cloneDefault() {
  return structuredClone(DEFAULT_STATE);
}

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function getElapsedDays(startedAt, now = Date.now()) {
  return Number.isFinite(startedAt) && startedAt > 0
    ? Math.floor((now - startedAt) / 86400000)
    : 0;
}

function normalizeRig(parsedRig, defaults) {
  const parsed = parsedRig && typeof parsedRig === 'object' ? parsedRig : {};
  const owned = parsed.owned === true;
  const health = owned ? clampNumber(parsed.health, 0, 100, defaults.health) : 100;
  const producing = owned && parsed.producing === true && health > 0;
  const parsedStart = [parsed.startedAt, parsed.productionStartedAt, parsed.cycleStartAt]
    .find((value) => Number.isFinite(value) && value > 0);
  const startedAt = owned
    ? (parsedStart || (producing ? Date.now() : null))
    : null;
  return {
    ...defaults,
    id: defaults.id,
    name: defaults.name,
    shortLabel: defaults.shortLabel,
    image: typeof parsed.image === 'string' ? parsed.image : defaults.image,
    cost: defaults.cost,
    cycleMargin: defaults.cycleMargin,
    baseFlow: defaults.baseFlow,
    owned,
    producing,
    efficiency: owned ? clampNumber(parsed.efficiency, 0, 100, defaults.efficiency) : 100,
    flow: producing ? clampNumber(parsed.flow, 0, 100000, defaults.flow || 0) : 0,
    output: producing ? clampNumber(parsed.output, 0, 100000, defaults.output || 0) : 0,
    health,
    principal: owned ? clampNumber(parsed.principal, 0, 999999999, 0) : 0,
    cycleStartAt: owned && Number.isFinite(parsed.cycleStartAt) && parsed.cycleStartAt > 0
      ? parsed.cycleStartAt
      : null,
    startedAt,
    productionStartedAt: startedAt,
    elapsedDays: getElapsedDays(startedAt),
    rate: producing ? clampNumber(parsed.rate, 0, 999999999, 0) : 0,
    accumulatedProfit: owned ? clampNumber(parsed.accumulatedProfit, 0, 999999999, 0) : 0,
    history: Array.isArray(parsed.history) && parsed.history.length
      ? parsed.history.slice(-12).map((value) => clampNumber(value, 0, 100000, 0))
      : defaults.history,
    ...(parsed.strokeRate !== undefined ? { strokeRate: clampNumber(parsed.strokeRate, 0, 60, 0) } : {}),
    ...(typeof parsed.depth === 'string' ? { depth: parsed.depth.trim() } : {}),
  };
}

function normalizeOwnedRig(parsedRig, modelKey, defaults, index) {
  const parsed = parsedRig && typeof parsedRig === 'object' ? parsedRig : {};
  const id = typeof parsed.id === 'string' && parsed.id.trim()
    ? parsed.id.trim()
    : `${modelKey}-${index + 1}`;
  const rig = normalizeRig({ ...parsed, owned: true }, { ...defaults, id });
  return { ...rig, id, modelKey };
}

function normalizeState(raw) {
  const base = cloneDefault();
  const parsed = raw && typeof raw === 'object' ? raw : {};
  const rigs = parsed.rigs && typeof parsed.rigs === 'object' ? parsed.rigs : {};
  const savedRigs = {
    onshore: normalizeRig(rigs.onshore, base.rigs.onshore),
    offshore: normalizeRig(rigs.offshore, base.rigs.offshore),
    deepDrill: normalizeRig(rigs.deepDrill, base.rigs.deepDrill),
    fpso: normalizeRig(rigs.fpso, base.rigs.fpso),
  };
  const ownedRigs = Array.isArray(parsed.ownedRigs)
    ? parsed.ownedRigs.reduce((instances, rig, index) => {
      if (!rig || !Object.prototype.hasOwnProperty.call(RIG_MODEL_MAP, rig.modelKey)) return instances;
      const defaults = base.rigs[RIG_MODEL_MAP[rig.modelKey]];
      instances.push(normalizeOwnedRig(rig, rig.modelKey, defaults, index));
      return instances;
    }, [])
    : Object.entries(RIG_MODEL_MAP).reduce((instances, [modelKey, rigKey]) => {
      const rig = savedRigs[rigKey];
      if (rig.owned) instances.push(normalizeOwnedRig(rig, modelKey, base.rigs[rigKey], instances.length));
      return instances;
    }, []);
  const normalizedRigs = {
    onshore: normalizeRig(null, base.rigs.onshore),
    offshore: normalizeRig(null, base.rigs.offshore),
    deepDrill: normalizeRig(null, base.rigs.deepDrill),
    fpso: normalizeRig(null, base.rigs.fpso),
  };

  return {
    ...base,
    tosAccepted: Boolean(parsed.tosAccepted),
    operator: typeof parsed.operator === 'string' && parsed.operator.trim() ? parsed.operator.trim() : base.operator,
    operatorCode: typeof parsed.operatorCode === 'string' && parsed.operatorCode.trim() ? parsed.operatorCode.trim().slice(0, 3) : base.operatorCode,
    wallet: typeof parsed.wallet === 'number' && Number.isFinite(parsed.wallet) && parsed.wallet >= 0
      ? Math.min(parsed.wallet, Number.MAX_SAFE_INTEGER)
      : 0,
    netRate: clampNumber(parsed.netRate, 0, 999999, base.netRate),
    grid: clampNumber(parsed.grid, 0, 100, base.grid),
    activeTab: ['dashboard', 'pumps', 'market', 'tech'].includes(parsed.activeTab) ? parsed.activeTab : base.activeTab,
    producing: ownedRigs.some((rig) => rig.producing && rig.health > 0),
    ownedRigs,
    rigs: normalizedRigs,
    maintenanceHealth: clampNumber(parsed.maintenanceHealth, 0, 100, base.maintenanceHealth),
    storageUsed: clampNumber(parsed.storageUsed, 0, 10000000, base.storageUsed),
    storageMax: clampNumber(parsed.storageMax, 1000, 10000000, base.storageMax),
    oilReserve: clampNumber(parsed.oilReserve, 0, Number.MAX_SAFE_INTEGER, base.oilReserve),
    oilPrice: OIL_FIXED_PRICE,
    marketHistory: Array.isArray(parsed.marketHistory)
      ? parsed.marketHistory.slice(-50).filter((sale) => (
        sale && Number.isFinite(sale.soldAt)
        && Number.isFinite(sale.amount) && sale.amount > 0
        && Number.isFinite(sale.unitPrice) && Number.isFinite(sale.total)
      )).map((sale) => ({
        ...(typeof sale.type === 'string' ? { type: sale.type } : {}),
        ...(typeof sale.sourceEmail === 'string' ? { sourceEmail: sale.sourceEmail } : {}),
        ...(typeof sale.targetEmail === 'string' ? { targetEmail: sale.targetEmail } : {}),
        soldAt: sale.soldAt,
        amount: sale.amount,
        unitPrice: OIL_FIXED_PRICE,
        total: typeof sale.type === 'string' ? sale.total : sale.amount * OIL_FIXED_PRICE,
      }))
      : base.marketHistory,
  };
}

function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    return session && typeof session === 'object' && !Array.isArray(session) ? session : null;
  } catch {
    return null;
  }
}

export function isSuperAdmin(sessionOrEmail = getSession()) {
  const email = typeof sessionOrEmail === 'string'
    ? sessionOrEmail
    : sessionOrEmail && typeof sessionOrEmail === 'object'
      ? sessionOrEmail.email || sessionOrEmail.correo
      : '';
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

function getActiveUserId() {
  const session = getSession();
  if (!session) return '';

  let users = [];
  try {
    const parsedUsers = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    if (Array.isArray(parsedUsers)) users = parsedUsers;
  } catch {
    users = [];
  }

  const sessionEmail = String(session.email || session.correo || '').trim().toLowerCase();
  const sessionIds = [session.id, session.operatorId, session.operatorCode]
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean);
  const user = users.find((record) => (
    record && typeof record === 'object'
    && sessionEmail
    && String(record.email || record.correo || '').trim().toLowerCase() === sessionEmail
  )) || users.find((record) => (
    record && typeof record === 'object'
    && [record.id, record.operatorId, record.operatorCode]
      .some((value) => sessionIds.includes(String(value || '').trim().toLowerCase()))
  ));
  const candidates = user
    ? [user.id, user.operatorId, user.operatorCode]
    : [session.id, session.operatorId, session.operatorCode];
  const userId = candidates.find((value) => (
    (typeof value === 'string' || typeof value === 'number')
    && String(value).trim()
  ));
  if (userId !== undefined) return String(userId).trim();
  const sessionIdentity = session.email || session.correo;
  return typeof sessionIdentity === 'string' && sessionIdentity.trim()
    ? sessionIdentity.trim()
    : '';
}

function normalizeUserId(userId) {
  return String(userId ?? '').toLowerCase().replace(/\s+/g, '');
}

export function getUserStorageKey(userId) {
  const normalizedUserId = normalizeUserId(userId);
  return normalizedUserId
    ? `${STORAGE_KEY}.user.${encodeURIComponent(normalizedUserId)}`
    : GUEST_STORAGE_KEY;
}

export function loadWallet(userId = getActiveUserId()) {
  const normalizedUserId = normalizeUserId(userId);
  if (!normalizedUserId) return 0;
  let wallets;
  try {
    wallets = JSON.parse(localStorage.getItem(WALLETS_KEY) || '{}');
  } catch {
    return 0;
  }
  if (!wallets || typeof wallets !== 'object' || Array.isArray(wallets)) return 0;
  const wallet = wallets[normalizedUserId];
  return typeof wallet === 'number' && Number.isFinite(wallet) && wallet >= 0
    ? Math.min(wallet, Number.MAX_SAFE_INTEGER)
    : 0;
}

export function saveWallet(userId, wallet) {
  const normalizedUserId = normalizeUserId(userId);
  if (!normalizedUserId) return;
  let wallets = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(WALLETS_KEY) || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) wallets = parsed;
  } catch {
    wallets = {};
  }
  const balance = typeof wallet === 'number' && Number.isFinite(wallet) && wallet >= 0
    ? Math.min(wallet, Number.MAX_SAFE_INTEGER)
    : 0;
  wallets[normalizedUserId] = balance;
  localStorage.setItem(WALLETS_KEY, JSON.stringify(wallets));
}

function applyActiveWallet(state) {
  state.wallet = loadWallet();
  return state;
}

export function loadState() {
  const userId = getActiveUserId();
  const storageKey = getUserStorageKey(userId);
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
    if (raw === null) {
      const session = getSession();
      const users = readStoredUsers();
      const normalizedUserId = normalizeUserId(userId);
      const user = normalizedUserId && users.find((record) => (
        record && typeof record === 'object'
        && normalizeUserId(getUserId(record)) === normalizedUserId
      ));
      const legacyKeys = [
        typeof user?.stateKey === 'string' ? user.stateKey : '',
        userId ? `petrominer_state_${userId}` : '',
        isSuperAdmin(session) ? STORAGE_KEY : '',
      ].filter((key) => (
        key && key !== storageKey && (key !== STORAGE_KEY || isSuperAdmin(session))
      ));
      const legacyKey = legacyKeys.find((key) => localStorage.getItem(key) !== null);
      if (legacyKey) {
        raw = localStorage.getItem(legacyKey);
        if (raw !== null) localStorage.setItem(storageKey, raw);
      }
    }
  } catch {
    return applyActiveWallet(cloneDefault());
  }
  if (!raw) return applyActiveWallet(cloneDefault());

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return applyActiveWallet(cloneDefault());
  }

  const state = applyActiveWallet(normalizeState(parsed));
  const rigs = parsed && typeof parsed === 'object' && parsed.rigs ? parsed.rigs : {};
  const namesChanged = Object.entries(state.rigs).some(([key, rig]) => {
    const savedRig = rigs[key];
    return savedRig?.id !== rig.id
      || savedRig?.name !== rig.name
      || savedRig?.shortLabel !== rig.shortLabel
      || savedRig?.cycleMargin !== rig.cycleMargin;
  });
  const ownedMarginsChanged = Array.isArray(parsed?.ownedRigs) && parsed.ownedRigs.some((rig) => (
    rig && Object.prototype.hasOwnProperty.call(RIG_MODEL_MAP, rig.modelKey)
    && rig.cycleMargin !== state.rigs[RIG_MODEL_MAP[rig.modelKey]].cycleMargin
  ));
  const productionStartsChanged = Array.isArray(parsed?.ownedRigs) && state.ownedRigs.some((rig) => {
    const savedRig = parsed.ownedRigs.find((candidate) => candidate?.id === rig.id);
    return savedRig && (
      savedRig.startedAt !== rig.startedAt
      || savedRig.productionStartedAt !== rig.productionStartedAt
    );
  });
  if (namesChanged || ownedMarginsChanged || productionStartsChanged || !Array.isArray(parsed?.ownedRigs)) {
    saveState(state);
  }
  return state;
}

export function saveState(state) {
  const normalized = normalizeState(state);
  const userId = getActiveUserId();
  saveWallet(userId, normalized.wallet);
  localStorage.setItem(getUserStorageKey(userId), JSON.stringify(normalized));
}

function readStoredUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function getUserId(user) {
  const userId = [user?.id, user?.operatorId, user?.operatorCode].find((value) => (
    (typeof value === 'string' || typeof value === 'number') && String(value).trim()
  ));
  return userId === undefined ? '' : String(userId).trim();
}

function getStoredUserStateKey(user, userId) {
  const candidates = [
    getUserStorageKey(userId),
    typeof user?.stateKey === 'string' ? user.stateKey : '',
    `petrominer_state_${userId}`,
  ].filter((key) => key && key !== STORAGE_KEY);
  return candidates.find((key) => localStorage.getItem(key) !== null)
    || getUserStorageKey(userId);
}

function getStoredUserWallet(userId, user) {
  try {
    const wallets = JSON.parse(localStorage.getItem(WALLETS_KEY) || '{}');
    const key = normalizeUserId(userId);
    if (wallets && typeof wallets === 'object' && !Array.isArray(wallets)
      && Object.prototype.hasOwnProperty.call(wallets, key)) {
      const wallet = wallets[key];
      return typeof wallet === 'number' && Number.isFinite(wallet) && wallet >= 0
        ? Math.min(wallet, Number.MAX_SAFE_INTEGER)
        : 0;
    }
  } catch {
    return typeof user.wallet === 'number' && Number.isFinite(user.wallet) && user.wallet >= 0
      ? user.wallet
      : 0;
  }
  return typeof user.wallet === 'number' && Number.isFinite(user.wallet) && user.wallet >= 0
    ? Math.min(user.wallet, Number.MAX_SAFE_INTEGER)
    : 0;
}

function createCreditMovement(type, amount, details = {}) {
  return {
    type,
    soldAt: Date.now(),
    amount: amount / OIL_FIXED_PRICE,
    unitPrice: OIL_FIXED_PRICE,
    total: amount,
    ...details,
  };
}

function isValidCreditAmount(amount) {
  return Number.isFinite(amount) && amount > 0;
}

export function adminCreditSelf(amount) {
  if (!isSuperAdmin()) return { ok: false, error: 'UNAUTHORIZED' };
  if (!isValidCreditAmount(amount)) return { ok: false, error: 'INVALID_AMOUNT' };

  const session = getSession();
  const users = readStoredUsers();
  const email = String(session?.email || session?.correo || '').trim().toLowerCase();
  const user = users.find((record) => (
    record && typeof record === 'object'
    && String(record.email || record.correo || '').trim().toLowerCase() === email
  ));
  const userId = user ? getUserId(user) : '';
  if (!user || !userId) return { ok: false, error: 'ACCOUNT_NOT_FOUND' };

  const currentState = loadState();
  const wallet = currentState.wallet + amount;
  if (!Number.isFinite(wallet) || wallet > Number.MAX_SAFE_INTEGER) {
    return { ok: false, error: 'INVALID_AMOUNT' };
  }

  currentState.wallet = wallet;
  const movement = createCreditMovement('admin_self_credit', amount, {
    sourceEmail: email,
    targetEmail: email,
  });
  currentState.marketHistory.push(movement);
  user.wallet = wallet;
  user.marketHistory = Array.isArray(user.marketHistory) ? user.marketHistory : [];
  user.marketHistory.push(movement);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  saveState(currentState);
  return { ok: true };
}

export function adminTransferCredit(targetEmail, amount) {
  if (!isSuperAdmin()) return { ok: false, error: 'UNAUTHORIZED' };
  if (!isValidCreditAmount(amount)) return { ok: false, error: 'INVALID_AMOUNT' };

  const normalizedEmail = String(targetEmail || '').trim().toLowerCase();
  if (!normalizedEmail) return { ok: false, error: 'ACCOUNT_NOT_FOUND' };

  const users = readStoredUsers();
  const user = users.find((record) => (
    record && typeof record === 'object'
    && String(record.email || record.correo || '').trim().toLowerCase() === normalizedEmail
  ));
  if (!user) return { ok: false, error: 'ACCOUNT_NOT_FOUND' };

  const userId = getUserId(user);
  if (!userId) return { ok: false, error: 'ACCOUNT_NOT_FOUND' };

  const baseWallet = getStoredUserWallet(userId, user);
  const wallet = baseWallet + amount;
  if (!Number.isFinite(wallet) || wallet > Number.MAX_SAFE_INTEGER) {
    return { ok: false, error: 'INVALID_AMOUNT' };
  }

  const adminEmail = String(getSession()?.email || getSession()?.correo || '').trim().toLowerCase();
  const movement = createCreditMovement('admin_transfer_credit', amount, {
    sourceEmail: adminEmail,
    targetEmail: normalizedEmail,
  });
  user.wallet = wallet;
  user.marketHistory = Array.isArray(user.marketHistory) ? user.marketHistory : [];
  user.marketHistory.push(movement);
  const adminUser = users.find((record) => (
    record && typeof record === 'object'
    && String(record.email || record.correo || '').trim().toLowerCase() === adminEmail
  ));
  if (adminUser && adminUser !== user) {
    adminUser.marketHistory = Array.isArray(adminUser.marketHistory) ? adminUser.marketHistory : [];
    adminUser.marketHistory.push(movement);
  }

  const userStateKey = getStoredUserStateKey(user, userId);
  if (userStateKey) {
    const rawState = localStorage.getItem(userStateKey);
    if (rawState) {
      try {
        const userState = normalizeState(JSON.parse(rawState));
        userState.wallet = wallet;
        userState.marketHistory.push(movement);
        localStorage.setItem(userStateKey, JSON.stringify(userState));
      } catch {
        return { ok: false, error: 'INVALID_USER_STATE' };
      }
    }
  }

  const adminState = loadState();
  adminState.marketHistory.push(movement);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  saveWallet(userId, wallet);
  saveState(adminState);
  return { ok: true };
}

export function creditDemoBalanceForOwner(amount = 5000, currentState = loadState()) {
  if (!isSuperAdmin() || !Number.isFinite(amount) || amount <= 0) return false;

  const session = getSession();
  const sessionEmail = String(session?.email || session?.correo || '').trim().toLowerCase();
  const users = readStoredUsers();
  const user = users.find((record) => (
    record && typeof record === 'object'
    && String(record.email || record.correo || '').trim().toLowerCase() === sessionEmail
  ));
  const userId = user && [user.id, user.operatorId, user.operatorCode]
    .find((value) => (
      (typeof value === 'string' || typeof value === 'number')
      && String(value).trim()
    ));
  if (!userId) return false;
  if (!currentState || typeof currentState !== 'object'
    || !Number.isFinite(currentState.wallet) || !Array.isArray(currentState.marketHistory)) return false;

  const wallet = currentState.wallet + amount;
  const saleAmount = amount / OIL_FIXED_PRICE;
  if (!Number.isFinite(wallet) || wallet > Number.MAX_SAFE_INTEGER
    || !Number.isFinite(saleAmount) || saleAmount <= 0) return false;

  currentState.wallet = wallet;
  currentState.marketHistory.push({
    soldAt: Date.now(),
    amount: saleAmount,
    unitPrice: OIL_FIXED_PRICE,
    total: amount,
  });
  user.wallet = wallet;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  saveState(currentState);
  return true;
}

export function exportBackupCode(state) {
  const json = JSON.stringify(normalizeState(state));
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function importBackupCode(code) {
  const clean = String(code || '').trim();
  if (!clean) throw new Error('EMPTY_BACKUP');
  const bin = atob(clean);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object' || !parsed.rigs) {
    throw new Error('INVALID_BACKUP');
  }
  const next = normalizeState(parsed);
  saveState(next);
  return next;
}

export function deleteAccount() {
  const userId = getActiveUserId();
  const session = getSession();
  const users = readStoredUsers();
  const normalizedUserId = normalizeUserId(userId);
  const user = normalizedUserId && users.find((record) => (
    record && typeof record === 'object'
    && normalizeUserId(getUserId(record)) === normalizedUserId
  ));
  const storageKeys = [
    getUserStorageKey(userId),
    typeof user?.stateKey === 'string' ? user.stateKey : '',
    userId ? `petrominer_state_${userId}` : '',
    isSuperAdmin(session) ? STORAGE_KEY : '',
  ];
  storageKeys.filter((key) => key && key !== getUserStorageKey(userId))
    .forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem(getUserStorageKey(userId));
  if (userId) {
    let wallets = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(WALLETS_KEY) || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) wallets = parsed;
    } catch {
      wallets = {};
    }
    delete wallets[normalizedUserId];
    delete wallets[String(userId)];
    localStorage.setItem(WALLETS_KEY, JSON.stringify(wallets));
  }
  return cloneDefault();
}