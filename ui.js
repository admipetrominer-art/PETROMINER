import {
  CYCLE_SECONDS,
  DEVELOPMENT_REFINERIES,
  OIL_FIXED_PRICE,
  RIG_MODEL_MAP,
  WITHDRAWAL_LOCK_DAYS,
  adminCreditSelf,
  adminTransferCredit,
  creditDemoBalanceForOwner as creditStoredDemoBalance,
  decayPerSec,
  getElapsedDays,
  isSuperAdmin,
  loadState,
  saveState,
} from './state.js';
import {
  cloudGetSession,
  cloudLoadUserData,
  cloudOnAuthStateChange,
  cloudSignIn,
  cloudSignOut,
  cloudSignUp,
} from './cloud.js';

const TABS = [
  { id: 'dashboard', label: 'TABLERO' },
  { id: 'pumps', label: 'PLATAFORMAS' },
  { id: 'market', label: 'MERCADO' },
  { id: 'tech', label: 'TECNOLOGÍA' },
];

let state = loadState();
let profileRecords = [];
let walletIntervalId = null;
let lastWalletTick = 0;
let rigVideoObserver = null;
let cloudProfileLoadVersion = 0;

const app = document.getElementById('app');
const adminConsole = document.getElementById('admin-console');
const adminSelfAmount = document.getElementById('admin-self-amount');
const adminTargetEmail = document.getElementById('admin-target-email');
const adminTransferAmount = document.getElementById('admin-transfer-amount');
const adminFeedback = document.getElementById('admin-feedback');
const coverScreen = document.getElementById('cover-screen');
const loginForm = document.getElementById('login-form');
const loginUser = document.getElementById('login-user');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const togglePassBtn = document.getElementById('toggle-pass-btn');
const registerBtn = document.getElementById('register-btn');
const registerModal = document.getElementById('register-modal');
const registerModalClose = document.getElementById('register-modal-close');
const registerForm = document.getElementById('register-form');
const registerName = document.getElementById('register-name');
const registerLastname = document.getElementById('register-lastname');
const registerCountry = document.getElementById('register-country');
const registerEmail = document.getElementById('register-email');
const registerPassword = document.getElementById('register-password');
const registerConfirmPassword = document.getElementById('register-confirm-password');
const registerError = document.getElementById('register-error');
const registerSubmitBtn = document.getElementById('register-submit-btn');
const tosModal = document.getElementById('tos-modal');
const tosCheckbox = document.getElementById('tos-checkbox');
const tosAcceptBtn = document.getElementById('tos-accept-btn');
const profileModal = document.getElementById('profile-modal');
const profileRecordsContainer = document.getElementById('profile-records');
const profileOperatorIdentity = document.getElementById('profile-operator-identity');
const settingsInfoModal = document.getElementById('settings-info-modal');
const settingsInfoTitle = document.getElementById('settings-info-title');
const settingsInfoMessage = document.getElementById('settings-info-message');
const TOS_KEY = 'petrominer_tos_accepted_v1';
const SESSION_KEY = 'petrominer_session_v1';
const USERS_KEY = 'petrominer_users_v1';
const ABOUT_CONTENT = `
  <section class="about-section">
    <h4>Quiénes somos</h4>
    <p>PetroMiner nació como un consorcio operativo independiente de simulación y telemetría energética: un colectivo de ingenieros, analistas de datos y diseñadores de sistemas que tradujeron la logística de campos petroleros a una interfaz móvil de operación en tiempo real. Cada usuario es un Operador con matrícula propia que administra pozos, vigila eficiencia y salud de equipo, y toma decisiones de liquidez.</p>
  </section>
  <section class="about-section">
    <h4>De dónde sale el rendimiento</h4>
    <ul>
      <li><strong>Extracción y reserva:</strong> Las plataformas activas (Balancín en Tierra #01, Plataforma Marítima #02, Perforación Profunda #03, Terminal Flotante #04) convierten capacidad operativa y tiempo activo en reserva de crudo (barriles/litros acumulados), modulada por eficiencia, salud y desgaste.</li>
      <li><strong>Liquidación en Mercado:</strong> El saldo en billetera se materializa cuando el operador vende ese crudo acumulado en el apartado Mercado a precio fijo de referencia.</li>
      <li><strong>Mesa de compensación:</strong> Esa compra de crudo opera como una mesa de compensación y suministro (contratos a plazo, refinerías asociadas y arbitraje logístico) que absorbe el volumen extraído y lo convierte en unidad de cuenta.</li>
    </ul>
  </section>
  <section class="about-section">
    <h4>A dónde va el capital asignado</h4>
    <ol>
      <li><strong>Inversión de capital en campo:</strong> adquisición y sostenimiento de infraestructura de extracción, líneas de flujo, telemetría y mantenimiento preventivo.</li>
      <li><strong>Reserva de refinación y expansión (I+D):</strong> plan tecnológico del consorcio, incluyendo las futuras Refinería Uno y Refinería Dos.</li>
      <li><strong>Fondo de liquidez y estabilización:</strong> colchón operativo para sostener el precio fijo en Mercado y absorber variaciones entre ciclos de 28 días.</li>
    </ol>
  </section>
  <hr class="about-divider" />
  <section class="about-section">
    <h4>La red de cómputo energético</h4>
    <p>PetroMiner opera como una red de cómputo energético que traduce el cálculo matemático de criptoactivos indexados al sector petrolero a una interfaz de telemetría en tiempo real. En lugar de barras vacías, cada usuario gestiona nodos con identidad de campo (Balancín en Tierra #01, Plataforma Marítima #02, Perforación Profunda #03, Terminal Flotante #04).</p>
  </section>
  <section class="about-section">
    <h4>Mecánica de minería en tiempo real</h4>
    <ul>
      <li><strong>Cómputo en tiempo real:</strong> Al estar activa, cada plataforma participa en la resolución de bloques y fórmulas matemáticas vinculadas a activos de referencia energética, apoyándose en el procesador y la memoria disponibles del dispositivo para sostener la telemetría y el ritmo de cálculo.</li>
      <li><strong>Conversión a reserva:</strong> Ese trabajo se registra como crudo acumulado (ciclo nominal de 28 días y desgaste progresivo en 84 días) que luego se liquida en el Mercado a precio fijo.</li>
      <li><strong>Diferencia por nodo:</strong> Cada modelo rinde distinto según su capacidad de carga, eficiencia térmica/operativa y frecuencia de mantenimiento.</li>
    </ul>
  </section>
  <section class="about-section">
    <h4>Destino del capital en la flota</h4>
    <ol>
      <li><strong>Despliegue y capacidad de nodos:</strong> habilita nuevas instancias en tu flota (desde el Balancín en Tierra #01 hasta la Terminal Flotante #04) y su margen operativo.</li>
      <li><strong>Optimización y continuidad:</strong> sostiene el equilibrio entre eficiencia, flujo y salud para evitar paradas por desgaste.</li>
      <li><strong>Reserva de liquidez y reinversión:</strong> permite decidir en cada ciclo si apartas saldo o reinviertes en ampliar tu capacidad instalada.</li>
    </ol>
  </section>
`;

app.hidden = true;
coverScreen.hidden = false;

function formatEs(num, decimals = 0) {
  return Number(num).toLocaleString('es-VE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function readSession() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function creditDemoBalance(amount) {
  const credited = creditStoredDemoBalance(amount, state);
  if (credited) render();
  return credited;
}

window.petrominerCredit5000 = () => creditDemoBalance(5000);

function getNumericOperatorId(...values) {
  for (const value of values) {
    const digits = String(value || '').trim().replace(/^OP-?/i, '');
    if (/^\d{5}$/.test(digits)) return digits;
  }
  return '';
}

function generateUniqueUserId(users) {
  const existingIds = new Set();
  users.forEach((user) => {
    [user.operatorId, user.operatorCode, user.id].forEach((value) => {
      const id = getNumericOperatorId(value);
      if (id) existingIds.add(id);
    });
  });
  const sessionId = getNumericOperatorId(readSession()?.operatorId, readSession()?.operatorCode, readSession()?.id);
  if (sessionId) existingIds.add(sessionId);

  let id;
  do {
    id = String(Math.floor(Math.random() * 90000) + 10000);
  } while (existingIds.has(id));
  return id;
}

function getOperatorIdentity() {
  const session = readSession();
  if (!session) {
    const lastName = String(state.operator || 'OPERADOR').split('#')[0].trim().toLocaleUpperCase('es-VE');
    return { lastName, id: '' };
  }

  if (session.authProvider === 'supabase') {
    const lastName = [
      session.lastName,
      session.user?.user_metadata?.last_name,
      session.operator,
      'OPERADOR',
    ]
      .map((value) => String(value || '').trim())
      .find(Boolean)
      .split('#')[0].trim().toLocaleUpperCase('es-VE');
    return {
      lastName,
      id: String(
        session.operatorCode || session.user?.user_metadata?.operator_code || session.id || ''
      ),
    };
  }

  const users = readUsers();
  const sessionEmail = String(session.email || session.correo || '').trim().toLowerCase();
  const registeredUser = users.find((user) => {
    const email = String(user.email || user.correo || '').trim().toLowerCase();
    return sessionEmail && email === sessionEmail;
  }) || users.find((user) => {
    const sessionIds = [session.operatorId, session.operatorCode, session.id]
      .map((value) => String(value || '').trim().toUpperCase())
      .filter(Boolean);
    return [user.operatorId, user.operatorCode, user.id]
      .some((value) => sessionIds.includes(String(value || '').trim().toUpperCase()));
  });
  const operatorSurname = String(session.operator || '').split('#')[0].trim();
  const lastName = String(
    session.lastName || session.lastname || session.apellido
    || registeredUser?.lastName || registeredUser?.lastname || registeredUser?.apellido
    || operatorSurname
  ).trim();
  let id = getNumericOperatorId(
    registeredUser?.operatorId,
    session.operatorId,
    session.operatorCode,
    session.id,
    registeredUser?.operatorCode,
    registeredUser?.id
  );
  let usersChanged = false;

  if (!id) {
    id = generateUniqueUserId(users);
    if (registeredUser) {
      registeredUser.operatorId = id;
      usersChanged = true;
    }
  } else if (registeredUser && registeredUser.operatorId !== id) {
    registeredUser.operatorId = id;
    usersChanged = true;
  }

  const updatedSession = {
    ...session,
    operator: lastName.toLocaleUpperCase('es-VE'),
    lastName,
    operatorId: id,
    operatorCode: id,
    id,
  };
  if (usersChanged) localStorage.setItem(USERS_KEY, JSON.stringify(users));
  if (JSON.stringify(updatedSession) !== JSON.stringify(session)) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));
  }
  return { lastName: lastName.toLocaleUpperCase('es-VE') || 'OPERADOR', id };
}

state.operator = getOperatorIdentity().lastName;

function sparkline(values) {
  const safe = values.length ? values : [0, 1];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = Math.max(max - min, 1);
  const pts = safe
    .map((v, i) => {
      const x = (i / Math.max(safe.length - 1, 1)) * 100;
      const y = 26 - ((v - min) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `<svg class="spark-svg" viewBox="0 0 100 28" aria-hidden="true"><polyline fill="none" stroke="#38e8ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts}" /></svg>`;
}

function syncProductionAnim() {
  const isProducing = state.ownedRigs.some((rig) => rig.producing && rig.health > 0);
  document.body.dataset.producing = String(isProducing);
  document.querySelectorAll('.flow-svg').forEach((svg) => {
    if (isProducing) svg.unpauseAnimations?.();
    else svg.pauseAnimations?.();
  });
}

function getRigInstances(modelKey) {
  return state.ownedRigs.filter((rig) => rig.modelKey === modelKey);
}

function getRigGroup(modelKey) {
  const instances = getRigInstances(modelKey);
  const modelRig = state.rigs[RIG_MODEL_MAP[modelKey]];
  const activeInstances = instances.filter((rig) => rig.producing && rig.health > 0);
  const count = instances.length;
  const average = (property) => count
    ? instances.reduce((total, rig) => total + rig[property], 0) / count
    : 100;
  return {
    count,
    activeCount: activeInstances.length,
    efficiency: average('efficiency'),
    health: average('health'),
    cycleMargin: count ? average('cycleMargin') : modelRig.cycleMargin,
    estimatedCycleProfit: count
      ? instances.reduce((total, rig) => total + rig.principal * rig.cycleMargin, 0)
      : modelRig.cost * modelRig.cycleMargin,
    flow: activeInstances.reduce((total, rig) => total + rig.flow, 0),
    rate: activeInstances.reduce((total, rig) => total + rig.rate, 0),
    accumulatedProfit: instances.reduce((total, rig) => total + rig.accumulatedProfit, 0),
    hasHealthy: instances.some((rig) => rig.health > 0),
  };
}

function getRigStatus(group) {
  if (!group.count) return 'NO COMPRADA';
  if (group.activeCount) return `${group.activeCount} ACTIVAS • PRODUCIENDO`;
  if (!group.hasHealthy) return 'SIN SALUD';
  return 'PAUSADA';
}

function getActiveRigCount() {
  return state.ownedRigs.filter((rig) => rig.producing && rig.health > 0).length;
}

function getWithdrawalStatus() {
  const activeRigs = state.ownedRigs.filter((rig) => rig.producing && rig.health > 0);
  if (!activeRigs.length) {
    return {
      enabled: false,
      message: 'Activa una plataforma para habilitar las ventas.',
    };
  }

  const latestRig = activeRigs.reduce((latest, rig) => (
    !latest || (rig.startedAt || 0) > (latest.startedAt || 0) ? rig : latest
  ), null);
  const elapsedDays = getElapsedDays(latestRig.startedAt);
  const remainingDays = Math.max(0, WITHDRAWAL_LOCK_DAYS - elapsedDays);
  return {
    enabled: remainingDays === 0,
    message: remainingDays > 0
      ? `Disponible en ${remainingDays} ${remainingDays === 1 ? 'día' : 'días'} · ${latestRig.shortLabel} es la última plataforma en cumplir los ${WITHDRAWAL_LOCK_DAYS} días.`
      : `Habilitado (${WITHDRAWAL_LOCK_DAYS}/${WITHDRAWAL_LOCK_DAYS} días).`,
  };
}

function updateLiveMetrics() {
  const walletBalance = document.getElementById('wallet-balance');
  if (walletBalance) walletBalance.textContent = `$${formatEs(state.wallet, 2)}`;
  const activeCount = document.getElementById('active-rig-count');
  if (activeCount) activeCount.textContent = `${getActiveRigCount()} / ${state.ownedRigs.length}`;

  Object.entries(RIG_MODEL_MAP).forEach(([modelKey, rigKey]) => {
    const rig = state.rigs[rigKey];
    const group = getRigGroup(modelKey);
    const card = document.querySelector(`[data-rig-key="${modelKey}"]`);
    if (!card) return;
    const status = card.querySelector('[data-rig-status]');
    const efficiency = card.querySelector('[data-rig-efficiency]');
    const flow = card.querySelector('[data-rig-flow]');
    const health = card.querySelector('[data-rig-health]');
    const accumulated = card.querySelector('[data-rig-accumulated]');
    const count = card.querySelector('[data-rig-count]');
    const rate = card.querySelector('[data-rig-rate]');
    const action = card.querySelector('[data-rig-action="toggle"]');
    const buyAction = card.querySelector('[data-rig-action="buy"]');
    const notice = card.querySelector('[data-rig-notice]');
    if (status) status.textContent = getRigStatus(group);
    if (efficiency) efficiency.textContent = `${formatEs(group.efficiency, 1)}%`;
    if (flow) flow.textContent = `${formatEs(group.flow)} bbl/min`;
    if (health) health.textContent = `${formatEs(group.health)}%`;
    if (accumulated) accumulated.textContent = `$${formatEs(group.accumulatedProfit, 2)}`;
    if (count) count.textContent = `${group.count} ${group.count === 1 ? 'UNIDAD' : 'UNIDADES'}`;
    if (rate) rate.textContent = `$${formatEs(group.rate, 6)}/s`;
    if (action) {
      action.hidden = !group.count;
      action.textContent = group.activeCount ? 'Pausar grupo' : 'Reanudar grupo';
      action.disabled = !group.hasHealthy;
    }
    if (buyAction) {
      buyAction.disabled = state.wallet < rig.cost;
      buyAction.textContent = group.count
        ? `Comprar otra ($${formatEs(rig.cost, 2)})`
        : `Comprar ($${formatEs(rig.cost, 2)})`;
    }
    if (notice) {
      notice.textContent = buyAction?.disabled
        ? `Saldo insuficiente: necesitas $${formatEs(rig.cost, 2)}.`
        : group.count && !group.hasHealthy ? 'Generación detenida: todas las unidades agotaron su salud.' : '';
    }
  });
}

function updateWallet() {
  const now = Date.now();
  const elapsedSeconds = lastWalletTick ? (now - lastWalletTick) / 1000 : 0;
  lastWalletTick = now;

  if (elapsedSeconds > 0) {
    state.ownedRigs.forEach((rig) => {
      if (!(rig.producing === true && rig.health > 0)) {
        rig.flow = 0;
        rig.output = 0;
        rig.rate = 0;
        return;
      }

      rig.efficiency = Math.max(0, Math.min(100, rig.efficiency - decayPerSec * elapsedSeconds));
      rig.health = Math.max(0, Math.min(100, rig.health - decayPerSec * elapsedSeconds));
      const factor = (rig.efficiency / 100) * (0.65 + 0.35 * (rig.health / 100));
      const ratePerSec = (rig.principal * rig.cycleMargin) / CYCLE_SECONDS;
      const effectiveRate = ratePerSec * factor;
      const profitDelta = effectiveRate * elapsedSeconds;
      rig.rate = effectiveRate;
      rig.accumulatedProfit = Math.min(999999999, rig.accumulatedProfit + profitDelta);
      state.wallet = Math.min(Number.MAX_SAFE_INTEGER, state.wallet + profitDelta);
      state.oilReserve = Math.min(
        Number.MAX_SAFE_INTEGER,
        state.oilReserve + (rig.baseFlow * factor * elapsedSeconds) / 60
      );
      const visualVariation = 1 + (Math.random() * 0.03 - 0.015);
      rig.flow = rig.health > 0 ? rig.baseFlow * factor * visualVariation : 0;
      rig.output = rig.flow;

      if (rig.health <= 0) {
        rig.producing = false;
        rig.rate = 0;
        rig.flow = 0;
        rig.output = 0;
      }
    });
  }

  state.producing = getActiveRigCount() > 0;
  updateLiveMetrics();
  updateMarketMetrics();
  saveState(state);
}

function startWalletTicker() {
  if (walletIntervalId !== null) return;
  lastWalletTick = Date.now();
  state.ownedRigs.forEach((rig) => {
    if (rig.producing && rig.health > 0) {
      const factor = (rig.efficiency / 100) * (0.65 + 0.35 * (rig.health / 100));
      rig.rate = (rig.principal * rig.cycleMargin / CYCLE_SECONDS) * factor;
    } else {
      rig.flow = 0;
      rig.output = 0;
      rig.rate = 0;
    }
  });
  updateLiveMetrics();
  walletIntervalId = window.setInterval(updateWallet, 1000);
}

function stopWalletTicker() {
  if (walletIntervalId === null) return;
  window.clearInterval(walletIntervalId);
  walletIntervalId = null;
  saveState(state);
}

function renderTopbar() {
  const identity = getOperatorIdentity();
  const totalRigs = state.ownedRigs.length;
  const activeRigs = getActiveRigCount();
  return `
    <header class="topbar glass">
      <div class="operator-row">
        <div class="settings-menu">
          <button id="settings-menu-toggle" class="icon-btn" type="button" aria-label="Abrir menú"
            aria-haspopup="menu" aria-expanded="false" aria-controls="settings-dropdown">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
          <div id="settings-dropdown" class="settings-dropdown" role="menu" aria-label="Ajustes" hidden>
            <button type="button" role="menuitem" data-menu-action="profile">Perfil</button>
            <button type="button" role="menuitem" data-menu-action="about">Acerca de</button>
            <button type="button" role="menuitem" data-menu-action="contact">Contáctanos</button>
            <button class="settings-logout" type="button" role="menuitem" data-menu-action="logout">Cerrar sesión</button>
          </div>
        </div>
        <div class="operator-avatar" aria-hidden="true">${identity.lastName.trim().charAt(0).toUpperCase() || 'O'}</div>
        <div class="operator-titles">
          <div class="operator-name-line">
            <span class="operator-name">${escapeHtml(identity.lastName)}</span>
          </div>
          <span class="operator-sub">Operador ID: ${escapeHtml(identity.id)}</span>
        </div>
        <div class="status-pill" title="${state.producing ? 'En línea' : 'En pausa'}">
          <span class="status-dot"></span>
          <span>ONLINE</span>
        </div>
      </div>

      <div class="metrics-3">
        <div class="metric-cell metric-cell--wallet">
          <svg class="metric-icon metric-icon--emerald metric-icon--svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="6" width="18" height="13" rx="2" stroke="currentColor" stroke-width="1.7" />
            <path d="M3 10h18M7 14h3m4 0h3m-10 3h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
          <div class="metric-text">
            <span>Billetera</span>
            <strong id="wallet-balance" class="metric-wallet-balance">$${formatEs(state.wallet, 2)}</strong>
          </div>
        </div>
        <div class="metric-cell">
          <span class="metric-icon metric-icon--emerald" aria-hidden="true">↗</span>
          <div class="metric-text">
            <span>Ciclo nominal</span>
            <strong>${formatEs(CYCLE_SECONDS / (24 * 3600))} días</strong>
          </div>
        </div>
        <div class="metric-cell">
          <svg class="metric-icon metric-icon--svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 19h16M6 17V9l6-4 6 4v8M9 17v-5h6v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <div class="metric-text">
            <span>Activas</span>
            <strong id="active-rig-count">${activeRigs} / ${totalRigs}</strong>
          </div>
        </div>
      </div>
    </header>
  `;
}

function renderDashboard() {
  const ownedModels = Object.keys(RIG_MODEL_MAP).filter((modelKey) => getRigGroup(modelKey).count > 0);
  return `
    ${state.ownedRigs.length === 0
      ? `<section class="empty-rig">
          <img src="assets/empty-pumpjack.jpg" alt="Balancín oxidado en el desierto" class="empty-rig-avatar" onerror="this.style.display='none'" />
          <p class="muted">Aún no tienes unidades. Visita PLATAFORMAS para comprar tu primera.</p>
          <button class="btn btn-primary" type="button" data-tab="pumps">Ir a PLATAFORMAS</button>
        </section>`
      : `<div class="section-label">PLATAFORMAS POR MODELO</div>
        ${ownedModels.map((modelKey) => renderRigCard(modelKey, true)).join('')}`}
  `;
}

function renderRigCard(modelKey, dashboard = false) {
  const rig = state.rigs[RIG_MODEL_MAP[modelKey]];
  const group = getRigGroup(modelKey);
  const throughput = group.flow;
  const canBuy = state.wallet >= rig.cost;
  const isProducing = dashboard && state.producing && group.activeCount > 0;
  const media = isProducing
    ? `<video class="rig-media rig-video" src="${escapeHtml(rig.video)}" poster="${escapeHtml(rig.image)}" autoplay loop muted playsinline preload="metadata" data-rig-alt="${escapeHtml(rig.name)}"></video>`
    : `<img class="rig-media rig-image" src="${escapeHtml(rig.image)}" alt="${escapeHtml(rig.name)}" loading="lazy">`;

  return `
    <section class="rig-card glass" data-rig-id="${escapeHtml(rig.id)}" data-rig-key="${modelKey}">
      <div class="rig-head">
        <h2>${escapeHtml(rig.name)}</h2>
        <span class="badge-live" data-rig-status>${getRigStatus(group)}</span>
        <span class="badge-live" data-rig-count>${group.count} ${group.count === 1 ? 'UNIDAD' : 'UNIDADES'}</span>
      </div>
      <div class="rig-scene" aria-hidden="true">
        ${media}
      </div>
      <div class="rig-stats">
        <div class="stat-box"><span>Eficiencia promedio</span><strong data-rig-efficiency>${formatEs(group.efficiency, 1)}%</strong></div>
        <div class="stat-box"><span>Flujo</span><strong data-rig-flow>${formatEs(throughput)} bbl/min</strong></div>
        <div class="stat-box"><span>Salud promedio</span><strong data-rig-health>${formatEs(group.health)}%</strong></div>
        <div class="stat-box"><span>Margen por ciclo</span><strong>${formatEs(group.cycleMargin * 100)}% / ${formatEs(CYCLE_SECONDS / (24 * 3600))} días</strong></div>
      </div>
      <p class="muted">Tasa neta del grupo: <strong data-rig-rate>$${formatEs(group.rate, 6)}/s</strong></p>
      <p class="muted">Ganancia estimada por ciclo: <strong>$${formatEs(group.estimatedCycleProfit, 2)}</strong></p>
      <p class="muted">Ganancia acumulada: <strong data-rig-accumulated>$${formatEs(group.accumulatedProfit, 2)}</strong></p>
      <button class="btn btn-primary" type="button" data-rig-action="toggle" ${!group.count ? 'hidden' : ''}
        ${!group.hasHealthy ? 'disabled' : ''}>
        ${group.activeCount ? 'Pausar grupo' : 'Reanudar grupo'}
      </button>
      <button class="btn btn-buy" type="button" data-rig-action="buy" ${!canBuy ? 'disabled' : ''}>
        ${group.count ? `Comprar otra ($${formatEs(rig.cost, 2)})` : `Comprar ($${formatEs(rig.cost, 2)})`}
      </button>
      <p class="muted" data-rig-notice role="status">${!canBuy
        ? `Saldo insuficiente: necesitas $${formatEs(rig.cost, 2)}.`
        : group.count && !group.hasHealthy ? 'Generación detenida: todas las unidades agotaron su salud.' : ''}</p>
      <div class="spark-wrap">${sparkline(rig.history)}</div>
    </section>
  `;
}

function renderRigCatalog() {
  return Object.keys(RIG_MODEL_MAP).map((modelKey) => renderRigCard(modelKey)).join('');
}

function renderPumps() {
  return `
    <section class="rig-card rig-card--hero glass">
      <div class="rig-head">
        <h2>Control de Plataformas</h2>
        <span class="badge-live">${getActiveRigCount()} / ${state.ownedRigs.length} activas</span>
      </div>
      <p class="muted">Compra cada plataforma con tu saldo y controla su generación de forma independiente.</p>
    </section>
    <div class="section-label">ESTADO DE PLATAFORMAS</div>
    ${renderRigCatalog()}
  `;
}

function renderMarket() {
  const recentSales = state.marketHistory.slice(-5).reverse();
  const withdrawalStatus = getWithdrawalStatus();
  return `
    <section class="rig-card glass">
      <div class="rig-head">
        <h2>Mercado</h2>
        <span class="badge-live">$${formatEs(OIL_FIXED_PRICE, 2)}/bbl</span>
      </div>
      <p class="muted">Crudo disponible: <strong id="oil-reserve">${formatEs(state.oilReserve, 6)} bbl</strong></p>
      <p class="muted">Precio fijo: <strong>$${formatEs(OIL_FIXED_PRICE, 2)} por bbl</strong></p>
      <p class="muted">Total por vender todo: <strong id="oil-total-all">$${formatEs(state.oilReserve * OIL_FIXED_PRICE, 6)}</strong></p>
      <label class="field market-amount">
        <span>Cantidad parcial a vender (bbl)</span>
        <input id="oil-sell-amount" type="number" min="0" max="${state.oilReserve}" step="any" inputmode="decimal" placeholder="Ingresa la cantidad" />
      </label>
      <p class="muted" aria-live="polite">Total de la cantidad indicada: <strong id="oil-total-selected">$0,00</strong></p>
      <p class="muted market-lock-status" id="withdrawal-lock-status" aria-live="polite">${withdrawalStatus.message}</p>
      <button class="btn btn-primary" type="button" data-action="sell-oil-amount" disabled>Vender cantidad indicada</button>
      <button class="btn" type="button" data-action="sell-oil-all" ${!withdrawalStatus.enabled || state.oilReserve <= 0 ? 'disabled' : ''}>Vender todo el crudo</button>
      <div class="market-history">
        <h3>Ventas recientes</h3>
        ${recentSales.length
          ? `<ul>${recentSales.map((sale) => `<li>${sale.type
            ? `Crédito admin · $${formatEs(sale.total, 2)}${sale.targetEmail ? ` · ${escapeHtml(sale.targetEmail)}` : ''}`
            : `${formatEs(sale.amount, 6)} bbl · $${formatEs(sale.total, 6)}`}</li>`).join('')}</ul>`
          : '<p class="muted">Aún no hay ventas registradas.</p>'}
      </div>
    </section>
  `;
}

function updateMarketMetrics() {
  const reserve = document.getElementById('oil-reserve');
  if (!reserve) return;
  const totalAll = document.getElementById('oil-total-all');
  const amountInput = document.getElementById('oil-sell-amount');
  const totalSelected = document.getElementById('oil-total-selected');
  const sellAmountButton = document.querySelector('[data-action="sell-oil-amount"]');
  const sellAllButton = document.querySelector('[data-action="sell-oil-all"]');
  const withdrawalStatusElement = document.getElementById('withdrawal-lock-status');
  const withdrawalStatus = getWithdrawalStatus();
  const amount = Number(amountInput.value);
  const isValidAmount = amountInput.value.trim() !== ''
    && Number.isFinite(amount)
    && amount > 0
    && amount <= state.oilReserve;

  reserve.textContent = `${formatEs(state.oilReserve, 6)} bbl`;
  totalAll.textContent = `$${formatEs(state.oilReserve * OIL_FIXED_PRICE, 6)}`;
  amountInput.max = String(state.oilReserve);
  totalSelected.textContent = isValidAmount
    ? `$${formatEs(amount * OIL_FIXED_PRICE, 6)}`
    : '$0,00';
  sellAmountButton.disabled = !isValidAmount || !withdrawalStatus.enabled;
  sellAllButton.disabled = !withdrawalStatus.enabled || state.oilReserve <= 0;
  if (withdrawalStatusElement) withdrawalStatusElement.textContent = withdrawalStatus.message;
}

function renderTech() {
  return `
    <section class="rig-card glass">
      <div class="rig-head">
        <h2>Refinerías</h2>
        <p class="muted">Nuevas tecnologías disponibles próximamente.</p>
      </div>
    </section>
    ${Object.values(DEVELOPMENT_REFINERIES).map((refinery) => `
      <section class="refinery-card glass">
        <div class="refinery-head">
          <h2>${refinery.name}</h2>
          <span class="badge-development">${refinery.status}</span>
        </div>
        <p class="refinery-price">Precio <strong>$${refinery.cost.toLocaleString('en-US')}</strong></p>
        <div class="refinery-stats">
          <div class="stat-box"><span>Eficiencia</span><strong>${formatEs(refinery.efficiency)}%</strong></div>
          <div class="stat-box"><span>Salud</span><strong>${formatEs(refinery.health)}%</strong></div>
          <div class="stat-box"><span>Ciclo</span><strong>${formatEs(refinery.cycleMargin * 100)}% / ${refinery.cycleDays} días</strong></div>
          <div class="stat-box"><span>Ganancia estimada / ciclo</span><strong>$${formatEs(refinery.cost * refinery.cycleMargin, 2)}</strong></div>
          <div class="stat-box"><span>Desgaste</span><strong>${refinery.wearDays} días</strong></div>
        </div>
        <button class="btn btn-primary refinery-button" type="button" disabled>
          En desarrollo
        </button>
      </section>
    `).join('')}
  `;
}

function renderNav() {
  return `
    <nav class="bottom-nav" aria-label="Navegación principal">
      ${TABS.map(
        (t) => `
          <button class="nav-btn" type="button" data-tab="${t.id}" aria-selected="${state.activeTab === t.id}">
            <span>${t.label}</span>
          </button>
        `
      ).join('')}
    </nav>
  `;
}

function render() {
  let body = '';
  if (state.activeTab === 'dashboard') body = renderDashboard();
  else if (state.activeTab === 'pumps') body = renderPumps();
  else if (state.activeTab === 'market') body = renderMarket();
  else if (state.activeTab === 'tech') body = renderTech();
  else body = renderDashboard();

  if (rigVideoObserver) rigVideoObserver.disconnect();
  app.innerHTML = `${renderTopbar()}<main class="stack">${body}</main>${renderNav()}`;
  adminConsole.hidden = !isSuperAdmin();
  app.querySelector('main')?.after(adminConsole);
  syncRigVideos();
  syncProductionAnim();
}

function showAdminFeedback(message) {
  adminFeedback.textContent = message;
}

document.getElementById('admin-self-btn').addEventListener('click', () => {
  if (!isSuperAdmin()) return;
  const result = adminCreditSelf(Number(adminSelfAmount.value));
  if (!result.ok) {
    showAdminFeedback(result.error === 'INVALID_AMOUNT'
      ? 'Introduce un monto válido mayor que cero.'
      : 'No se pudo aplicar el crédito.');
    return;
  }
  state = loadState();
  showAdminFeedback('Crédito agregado a tu saldo.');
  render();
});

document.getElementById('admin-transfer-btn').addEventListener('click', () => {
  if (!isSuperAdmin()) return;
  const targetEmail = adminTargetEmail.value.trim().toLowerCase();
  const result = adminTransferCredit(targetEmail, Number(adminTransferAmount.value));
  if (!result.ok) {
    showAdminFeedback(result.error === 'ACCOUNT_NOT_FOUND'
      ? 'Cuenta no encontrada.'
      : result.error === 'INVALID_AMOUNT'
        ? 'Introduce un monto válido mayor que cero.'
        : 'No se pudo enviar el crédito.');
    return;
  }
  state = loadState();
  showAdminFeedback(`Crédito enviado a ${targetEmail}.`);
  render();
});

function updateRigVideoPlayback(video) {
  if (document.hidden || video.dataset.inViewport !== 'true') {
    video.pause();
    return;
  }
  video.play().catch(() => video.pause());
}

function syncRigVideos() {
  const videos = app.querySelectorAll('.rig-video');
  if (!videos.length) {
    rigVideoObserver = null;
    return;
  }

  videos.forEach((video) => {
    video.pause();
    video.addEventListener('error', () => {
      rigVideoObserver?.unobserve(video);
      const image = document.createElement('img');
      image.className = 'rig-media rig-image';
      image.src = video.poster;
      image.alt = video.dataset.rigAlt || '';
      video.replaceWith(image);
    }, { once: true });
  });

  if ('IntersectionObserver' in window) {
    rigVideoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        video.dataset.inViewport = String(entry.isIntersecting);
        updateRigVideoPlayback(video);
      });
    });
    videos.forEach((video) => rigVideoObserver.observe(video));
    return;
  }

  videos.forEach((video) => {
    video.dataset.inViewport = 'true';
    updateRigVideoPlayback(video);
  });
}

document.addEventListener('visibilitychange', () => {
  app.querySelectorAll('.rig-video').forEach(updateRigVideoPlayback);
});

function closeSettingsMenu() {
  const menu = document.getElementById('settings-dropdown');
  const toggle = document.getElementById('settings-menu-toggle');
  if (!menu || !toggle) return;
  menu.hidden = true;
  menu.style.left = '';
  menu.style.top = '';
  const menuContainer = document.querySelector('.settings-menu');
  if (menuContainer && menu.parentElement !== menuContainer) menuContainer.append(menu);
  toggle.setAttribute('aria-expanded', 'false');
}

function openSettingsMenu(toggle, menu) {
  const buttonRect = toggle.getBoundingClientRect();
  menu.hidden = false;
  app.append(menu);
  const menuRect = menu.getBoundingClientRect();
  const maxLeft = Math.max(12, window.innerWidth - menuRect.width - 12);
  const left = Math.min(Math.max(12, buttonRect.left), maxLeft);
  menu.style.left = `${left}px`;
  menu.style.top = `${buttonRect.bottom + 8}px`;
}

function getProfileRecords() {
  const session = readSession();
  const users = readUsers();
  const sessionEmail = String(session?.email || session?.correo || '').trim().toLowerCase();
  const registeredUser = sessionEmail
    ? users.find((user) => String(user.email || user.correo || '').trim().toLowerCase() === sessionEmail)
    : null;
  const sourceRecords = session ? [{ ...(registeredUser || {}), ...session }] : users;

  return sourceRecords.map((record) => ({
    nombre: String(record.nombre || record.name || ''),
    apellido: String(record.apellido || record.lastName || record.lastname || ''),
    pais: String(record.pais || record.country || ''),
    correo: String(record.correo || record.email || ''),
    id: String(record.operatorId || getNumericOperatorId(record.operatorCode, record.id) || ''),
  }));
}

function renderProfileRecords() {
  const identity = getOperatorIdentity();
  profileOperatorIdentity.replaceChildren();
  const surname = document.createElement('strong');
  surname.textContent = identity.lastName;
  const operatorId = document.createElement('span');
  operatorId.textContent = `Operador ID: ${identity.id}`;
  profileOperatorIdentity.append(surname, operatorId);

  profileRecordsContainer.replaceChildren();
  if (!profileRecords.length) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'muted';
    emptyMessage.textContent = 'No hay datos de registro guardados en este dispositivo.';
    profileRecordsContainer.append(emptyMessage);
    return;
  }

  profileRecords.forEach((record, index) => {
    const card = document.createElement('section');
    card.className = 'profile-record';
    const heading = document.createElement('h3');
    heading.textContent = profileRecords.length > 1 ? `Registro ${index + 1}` : 'Datos de registro';
    card.append(heading);

    const details = document.createElement('dl');
    [
      ['Nombre', record.nombre],
      ['Apellido', record.apellido],
      ['País', record.pais],
      ['Correo', record.correo],
      ['ID', record.id],
    ].forEach(([label, value]) => {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value || '—';
      details.append(term, description);
    });

    card.append(details);
    profileRecordsContainer.append(card);
  });
}

function openProfileModal() {
  getOperatorIdentity();
  profileRecords = getProfileRecords();
  renderProfileRecords();
  profileModal.hidden = false;
  closeSettingsMenu();
  document.getElementById('profile-modal-close').focus();
}

function showSettingsInfo(title, message) {
  settingsInfoTitle.textContent = title;
  settingsInfoMessage.textContent = message;
  settingsInfoModal.hidden = false;
  closeSettingsMenu();
  document.getElementById('settings-info-close').focus();
}

function showAboutInfo() {
  settingsInfoTitle.textContent = 'Acerca de PetroMiner';
  settingsInfoMessage.innerHTML = ABOUT_CONTENT;
  settingsInfoModal.hidden = false;
  closeSettingsMenu();
  document.getElementById('settings-info-close').focus();
}

function showApplication(sessionValue) {
  if (sessionValue !== undefined) {
    localStorage.setItem(SESSION_KEY, typeof sessionValue === 'string'
      ? sessionValue
      : JSON.stringify(sessionValue));
  }
  coverScreen.hidden = true;
  tosModal.hidden = true;
  app.hidden = false;
  render();
  startWalletTicker();
}

function requestAccess() {
  coverScreen.hidden = true;
  if (localStorage.getItem(TOS_KEY) === 'true') {
    showApplication();
    return;
  }
  tosCheckbox.checked = false;
  tosAcceptBtn.disabled = true;
  tosModal.hidden = false;
}

function openRegisterModal() {
  registerError.textContent = '';
  registerSubmitBtn.disabled = false;
  registerModal.hidden = false;
}

function closeRegisterModal() {
  registerModal.hidden = true;
  registerError.textContent = '';
  coverScreen.hidden = false;
  registerBtn.focus();
}

function readUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

registerBtn.addEventListener('click', openRegisterModal);
registerModalClose.addEventListener('click', closeRegisterModal);

registerModal.addEventListener('click', (event) => {
  if (event.target === registerModal) closeRegisterModal();
});

function getCloudModelKey(rig) {
  const rawModelKey = String(
    rig.model_key ?? rig.modelKey ?? rig.rig_type ?? rig.type ?? ''
  ).trim().toLowerCase();
  const modelKeys = {
    onshore: 'onshore',
    offshore: 'offshore',
    deep_drill: 'deep_drill',
    deepdrill: 'deep_drill',
    fpso: 'fpso',
  };
  return modelKeys[rawModelKey] || '';
}

function mapCloudRig(rig, index) {
  const modelKey = getCloudModelKey(rig);
  const rigKey = RIG_MODEL_MAP[modelKey];
  if (!rigKey) return null;

  const defaults = state.rigs[rigKey];
  return {
    ...defaults,
    id: String(rig.id || `${modelKey}-${index + 1}`),
    modelKey,
    owned: true,
    producing: rig.producing === true,
    efficiency: Number(rig.efficiency ?? defaults.efficiency),
    health: Number(rig.health ?? defaults.health),
    principal: Number(rig.principal ?? defaults.principal),
    cycleStartAt: Number(rig.cycle_start_at ?? rig.cycleStartAt) || null,
    startedAt: Number(rig.started_at ?? rig.startedAt) || null,
    productionStartedAt: Number(rig.started_at ?? rig.startedAt) || null,
    flow: Number(rig.flow ?? defaults.flow),
    output: Number(rig.output ?? rig.flow ?? defaults.output),
    rate: Number(rig.rate ?? defaults.rate),
    accumulatedProfit: Number(rig.accumulated_profit ?? rig.accumulatedProfit ?? 0),
    history: Array.isArray(rig.history) ? rig.history : [...defaults.history],
  };
}

async function loadCloudProfile(user, fallback = {}) {
  const loadVersion = ++cloudProfileLoadVersion;
  const result = await cloudLoadUserData(user.id);
  if (!result.ok) throw new Error(result.error || 'No se pudo cargar el perfil de la nube.');
  if (loadVersion !== cloudProfileLoadVersion) return;

  const profile = result.profile || {};
  const lastName = [
    profile.last_name,
    user.user_metadata?.last_name,
    fallback.lastName,
  ]
    .map((value) => String(value || '').trim())
    .find(Boolean) || '';
  const operatorCode = String(
    profile.operator_code || user.user_metadata?.operator_code || fallback.operatorCode || 'OP-001'
  ).trim();
  const cloudSession = {
    authProvider: 'supabase',
    id: user.id,
    email: user.email || profile.email || '',
    operator: lastName.toLocaleUpperCase('es-VE') || 'OPERADOR',
    lastName,
    operatorCode,
    operatorId: operatorCode,
    country: profile.country || '',
    ts: Date.now(),
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(cloudSession));
  state = loadState();
  state.operator = cloudSession.operator;
  state.operatorCode = operatorCode;
  if (result.profile) {
    state.wallet = Number(profile.wallet) || 0;
    state.oilReserve = Number(profile.oil_reserve) || 0;
  }
  state.ownedRigs = result.rigs
    .map((rig, index) => mapCloudRig(rig, index))
    .filter(Boolean);
  state.producing = state.ownedRigs.some((rig) => rig.producing && rig.health > 0);
  saveState(state);
  if (!app.hidden) render();
  return cloudSession;
}

function enterCloudSession(user, fallback = {}) {
  if (!user?.id) return;

  const lastName = [
    fallback.lastName,
    user.user_metadata?.last_name,
  ]
    .map((value) => String(value || '').trim())
    .find(Boolean) || '';
  const operatorCode = String(
    fallback.operatorCode || user.user_metadata?.operator_code || 'OP-001'
  ).trim();
  const operator = lastName.toLocaleUpperCase('es-VE') || 'OPERADOR';
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    authProvider: 'supabase',
    id: user.id,
    email: user.email || '',
    operator,
    lastName,
    operatorCode,
    operatorId: operatorCode,
    ts: Date.now(),
  }));
  state.operator = operator;
  state.operatorCode = operatorCode;
  saveState(state);
  registerModal.hidden = true;
  requestAccess();

  const profileLoad = loadCloudProfile(user, fallback);
  const loadVersion = cloudProfileLoadVersion;
  profileLoad.catch((error) => {
    if (loadVersion === cloudProfileLoadVersion) {
      showSettingsInfo('No se pudo sincronizar el perfil', error.message || 'Inténtalo de nuevo.');
    }
  });
}

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = registerName.value.trim();
  const lastname = registerLastname.value.trim();
  const country = registerCountry.value.trim();
  const email = registerEmail.value.trim();
  const password = registerPassword.value;
  const confirmation = registerConfirmPassword.value;

  if (!name || !lastname || !country || !email || !password || !confirmation) {
    registerError.textContent = 'Completa todos los campos.';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    registerError.textContent = 'Introduce un correo valido.';
    return;
  }

  if (password.length < 6) {
    registerError.textContent = 'La contraseña debe tener al menos 6 caracteres.';
    return;
  }

  if (password !== confirmation) {
    registerError.textContent = 'Las contraseñas no coinciden.';
    return;
  }

  registerSubmitBtn.disabled = true;
  try {
    const operatorCode = generateUniqueUserId(readUsers());
    const result = await cloudSignUp({
      email,
      password,
      lastName: lastname,
      operatorCode,
      country,
    });
    if (!result.ok) throw new Error(result.error || 'No se pudo crear la cuenta.');

    let user = result.session?.user || result.user;
    if (!result.session) {
      const signInResult = await cloudSignIn({ email, password });
      if (!signInResult.ok) {
        throw new Error(signInResult.error || 'La cuenta se creó, pero no se pudo iniciar sesión.');
      }
      user = signInResult.user;
    }

    enterCloudSession(user, { lastName: lastname, operatorCode });
  } catch (error) {
    registerError.textContent = error.message || 'No se pudo crear la cuenta.';
  } finally {
    if (!registerModal.hidden && !registerError.textContent.startsWith('Cuenta creada.')) {
      registerSubmitBtn.disabled = false;
    }
  }
});

function initTos() {
  tosModal.hidden = true;
  tosCheckbox.addEventListener('change', () => {
    tosAcceptBtn.disabled = !tosCheckbox.checked;
  });
  tosAcceptBtn.addEventListener('click', () => {
    if (!tosCheckbox.checked) return;
    state.tosAccepted = true;
    saveState(state);
    localStorage.setItem(TOS_KEY, 'true');
    showApplication();
  });
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  loginError.textContent = '';
  const email = loginUser.value.trim();
  const password = loginPassword.value;
  try {
    const result = await cloudSignIn({ email, password });
    if (!result.ok) throw new Error(result.error || 'No se pudo iniciar sesión.');
    enterCloudSession(result.user);
  } catch (error) {
    loginError.textContent = error.message || 'No se pudo iniciar sesión.';
  }
});

togglePassBtn.addEventListener('click', () => {
  const isVisible = loginPassword.type === 'text';
  loginPassword.type = isVisible ? 'password' : 'text';
  togglePassBtn.textContent = isVisible ? 'Mostrar' : 'Ocultar';
  togglePassBtn.setAttribute('aria-label', isVisible ? 'Mostrar contraseña' : 'Ocultar contraseña');
  togglePassBtn.setAttribute('aria-pressed', String(!isVisible));
});

document.getElementById('settings-info-close').addEventListener('click', () => {
  settingsInfoModal.hidden = true;
  document.getElementById('settings-menu-toggle')?.focus();
});

function closeProfileModal() {
  profileModal.hidden = true;
  document.getElementById('settings-menu-toggle')?.focus();
}

document.getElementById('profile-modal-close').addEventListener('click', closeProfileModal);

profileModal.addEventListener('click', (event) => {
  if (event.target === profileModal) closeProfileModal();
});

settingsInfoModal.addEventListener('click', (event) => {
  if (event.target === settingsInfoModal) {
    settingsInfoModal.hidden = true;
    document.getElementById('settings-menu-toggle')?.focus();
  }
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.settings-menu, #settings-dropdown')) closeSettingsMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closeSettingsMenu();
  if (!registerModal.hidden) closeRegisterModal();
  if (!profileModal.hidden) closeProfileModal();
  if (!settingsInfoModal.hidden) {
    settingsInfoModal.hidden = true;
    document.getElementById('settings-menu-toggle')?.focus();
  }
});

app.addEventListener('click', async (e) => {
  const settingsToggle = e.target.closest('#settings-menu-toggle');
  if (settingsToggle) {
    const menu = document.getElementById('settings-dropdown');
    if (menu.hidden) {
      openSettingsMenu(settingsToggle, menu);
      settingsToggle.setAttribute('aria-expanded', 'true');
    } else {
      closeSettingsMenu();
    }
    return;
  }

  const menuItem = e.target.closest('[data-menu-action]');
  if (menuItem) {
    const action = menuItem.dataset.menuAction;
    if (action === 'profile') {
      openProfileModal();
      return;
    }
    if (action === 'about') {
      showAboutInfo();
      return;
    }
    if (action === 'contact') {
      showSettingsInfo('Contáctanos', 'Esta versión local no tiene un canal de contacto configurado.');
      return;
    }
    if (action === 'logout') {
      try {
        const result = await cloudSignOut();
        if (result?.ok === false) throw new Error(result.error || 'No se pudo cerrar sesión.');
        stopWalletTicker();
        localStorage.removeItem(SESSION_KEY);
        settingsInfoModal.hidden = true;
        app.hidden = true;
        coverScreen.hidden = false;
        tosModal.hidden = true;
        state = loadState();
        loginForm.reset();
        loginError.textContent = '';
        loginForm.querySelector('input')?.focus();
      } catch (error) {
        showSettingsInfo('No se pudo cerrar sesión', error.message || 'Inténtalo de nuevo.');
      }
      return;
    }
  }

  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) {
    state.activeTab = tabBtn.dataset.tab;
    saveState(state);
    render();
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'sell-oil-all' || action === 'sell-oil-amount') {
      if (!getWithdrawalStatus().enabled) return;
      const amountInput = document.getElementById('oil-sell-amount');
      const amount = action === 'sell-oil-all' ? state.oilReserve : Number(amountInput?.value);
      if (!Number.isFinite(amount) || amount <= 0 || amount > state.oilReserve) return;

      const total = amount * OIL_FIXED_PRICE;
      state.oilReserve = amount === state.oilReserve ? 0 : state.oilReserve - amount;
      state.wallet += total;
      state.marketHistory.push({
        soldAt: Date.now(),
        amount,
        unitPrice: OIL_FIXED_PRICE,
        total,
      });
      saveState(state);
      render();
      return;
    }
  }

  const rigAction = e.target.closest('[data-rig-action]');
  if (rigAction) {
    const card = rigAction.closest('[data-rig-key]');
    const modelKey = card?.dataset.rigKey;
    const rigKey = RIG_MODEL_MAP[modelKey];
    const rig = rigKey ? state.rigs[rigKey] : null;
    if (!rig) return;

    if (rigAction.dataset.rigAction === 'buy') {
      if (state.wallet < rig.cost) {
        updateLiveMetrics();
        return;
      }
      state.wallet -= rig.cost;
      const startedAt = Date.now();
      state.ownedRigs.push({
        ...rig,
        id: `${modelKey}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        modelKey,
        owned: true,
        producing: true,
        startedAt,
        productionStartedAt: startedAt,
        efficiency: 100,
        health: 100,
        principal: rig.cost,
        cycleStartAt: Date.now(),
        rate: (rig.cost * rig.cycleMargin) / CYCLE_SECONDS,
        accumulatedProfit: 0,
        flow: rig.baseFlow,
        output: rig.baseFlow,
        history: [...rig.history],
      });
    } else if (rigAction.dataset.rigAction === 'toggle') {
      const instances = getRigInstances(modelKey);
      const shouldPause = instances.some((instance) => instance.producing && instance.health > 0);
      instances.forEach((instance) => {
        instance.producing = !shouldPause && instance.health > 0;
        if (instance.producing) {
          if (!Number.isFinite(instance.startedAt) || instance.startedAt <= 0) {
            instance.startedAt = Date.now();
            instance.productionStartedAt = instance.startedAt;
          }
          const factor = (instance.efficiency / 100) * (0.65 + 0.35 * (instance.health / 100));
          instance.rate = (instance.principal * instance.cycleMargin / CYCLE_SECONDS) * factor;
          instance.flow = instance.baseFlow * factor;
          instance.output = instance.flow;
        } else {
          instance.rate = 0;
          instance.flow = 0;
          instance.output = 0;
        }
      });
    }

    state.producing = getActiveRigCount() > 0;
    saveState(state);
    render();
    return;
  }
});

app.addEventListener('input', (event) => {
  if (event.target.id === 'oil-sell-amount') updateMarketMetrics();
});

initTos();
cloudOnAuthStateChange((event, session) => {
  if (event === 'SIGNED_IN' && session?.user?.id) {
    enterCloudSession(session.user);
  }
});

async function initializeCloudSession() {
  try {
    const session = await cloudGetSession();
    if (!session?.user?.id) {
      localStorage.removeItem(SESSION_KEY);
      coverScreen.hidden = false;
      app.hidden = true;
      return;
    }

    enterCloudSession(session.user);
  } catch (error) {
    coverScreen.hidden = false;
    app.hidden = true;
    loginError.textContent = error.message || 'No se pudo recuperar la sesión.';
  }
}

initializeCloudSession();
if (!localStorage.getItem(SESSION_KEY)) {
  coverScreen.hidden = false;
  app.hidden = true;
}