/**
 * FlushTime Mobile BOT Overlay v1.0.0
 * Script autônomo em JavaScript puro (zero dependências externas)
 * Projetado para injeção via Bookmarklet no Chrome Mobile dentro da blitz4.casino / blaze
 */
(function () {
  'use strict';

  var ROOT_ID = 'flushtime-mobile-root';
  var PILL_ID = 'flushtime-mobile-pill';
  var STYLE_ID = 'flushtime-mobile-styles';

  if (window.__FLUSHTIME_MOBILE__ && typeof window.__FLUSHTIME_MOBILE__.expand === 'function') {
    window.__FLUSHTIME_MOBILE__.expand();
    return;
  }

  // =========================================================================
  // CONFIGURAÇÕES & CONSTANTES OFICIAIS DO PROJETO
  // =========================================================================
  var FIREBASE_API_KEY = 'AIzaSyBePVXH0XPpMva0kHiA5aB59G0jp3W3Xyw';
  var FIREBASE_PROJECT_ID = 'flushtime-oficial';
  var SUPABASE_URL = 'https://dyrwjpcyhnlyvbeeadju.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_DWBEGgVw6nho4jdysmxoPA_2y_pV3vV';

  var AUTH_STORAGE_KEY = 'flushtime_mobile_auth';
  var CFG_STORAGE_KEY = 'flushtime_mobile_cfg';

  var MASTER_ADMIN_EMAILS = [
    'rafaelcabral262@gmail.com',
    'rafaelcabraldeoli@gmail.com',
    'diegojunio2727@gmail.com'
  ];
  var ADMIN_ROLES = ['admin', 'finance_admin', 'chat_admin', 'adm'];

  var DOUBLE_MODULES = [
    { id: 'IA_REI', label: '👑 REI (Sequência)' },
    { id: 'IA_OMNI', label: '🧠 OMNI (Exaustão + RF-100)' },
    { id: 'IA_QUAD', label: '⚡ QUAD-4 (R10+Lazer+Fox)' },
    { id: 'IA_WHITE', label: '⚪ WHITE (Distâncias Branco)' },
    { id: 'IA_LAZER', label: '🔦 LAZER (Espelhos)' },
    { id: 'IA_TENDENCIA', label: '🌊 FLOW 10 (Tendência)' },
    { id: 'IA_COLUNA', label: '📊 COLUNA DJ-365' },
    { id: 'IA_ORBITAL', label: '🛰️ ORBITAL (Decaciclo)' },
    { id: 'IA_DYNAMIC', label: '⚙️ DYNAMIC (Alternância/Fixo)' },
    { id: 'IA_FOX', label: '🦊 FOX (Soma + Minuto)' },
    { id: 'IA_INVERTIDO', label: '🔄 GIRO (Hora Anterior Inv.)' },
    { id: 'IA_GIRO_15', label: '⏱️ GIRO 15 (15 Min Atrás)' },
    { id: 'IA_R10_FLUSH', label: '🎯 R10 FLUSH (Coluna A-D)' },
    { id: 'IA_BRANCO_SPACE', label: '🛸 BRANCO SPACE (2026)' }
  ];

  var CRASH_MODULES = [
    { id: 'crash-flow-10', label: '🌊 FLOW 10 (Rosa 10.00x)', targetCashout: 10.00 },
    { id: 'crash-fox', label: '🦊 FOX (Vácuo 10.00x)', targetCashout: 10.00 },
    { id: 'crash-apex-2x', label: '🛡️ APEX (Reversão 2.00x)', targetCashout: 2.00 },
    { id: 'crash-sniper-15x', label: '🎯 SNIPER (Scalper 1.50x)', targetCashout: 1.50 },
    { id: 'crash-rosa-hunter', label: '💎 ROSA HUNTER (10.00x)', targetCashout: 10.00 },
    { id: 'crash-fluxo-verde', label: '📈 FLUXO VERDE (2.50x)', targetCashout: 2.50 },
    { id: 'crash-reversao-rsi', label: '⚡ REVERSÃO RSI (2.00x)', targetCashout: 2.00 },
    { id: 'crash-chronos-minutos', label: '⏳ CHRONOS (Minutos 2.20x)', targetCashout: 2.20 }
  ];

  // =========================================================================
  // ESTADO GLOBAL DO ROBÔ MOBILE
  // =========================================================================
  var state = {
    minimized: false,
    user: null,
    auth: null,
    loginLoading: false,
    loginError: '',

    game: 'double', // 'double' | 'crash' | 'aviator'
    moduleId: 'IA_FOX',
    crashModuleId: 'crash-apex-2x',
    baseValue: 2.0,
    maxGales: 2,
    whiteProtection: 0.0,
    stopWin: 50.0,
    stopLoss: 100.0,

    isWorking: false,
    isBettingBusy: false,
    statusText: 'Pronto para iniciar',
    statusTone: 'neutral', // 'neutral' | 'info' | 'warn' | 'win' | 'loss'
    currentGale: 0,
    sessionProfit: 0.0,

    doubleHistory: [],
    crashHistory: [],
    lastEvaluatedRoundId: null,
    pendingBet: null, // { game, triggerRoundId, lastRoundId, targetColor, targetCashout, step, stake, whiteStake, sequence, moduleId, startedAt }

    // Estados auxiliares dos módulos
    lazerCycle: null,
    trendCycle: null,
    reiWaitingBreak: false,

    wakeLockSentinel: null,
    pollTimer: null,
    isPollInFlight: false
  };

  function loadSavedConfig() {
    try {
      var raw = localStorage.getItem(CFG_STORAGE_KEY);
      if (!raw) return;
      var cfg = JSON.parse(raw);
      if (cfg && typeof cfg === 'object') {
        if (cfg.game === 'double' || cfg.game === 'crash') state.game = cfg.game;
        if (typeof cfg.moduleId === 'string') state.moduleId = cfg.moduleId;
        if (typeof cfg.crashModuleId === 'string') state.crashModuleId = cfg.crashModuleId;
        if (typeof cfg.baseValue === 'number' && cfg.baseValue > 0) state.baseValue = cfg.baseValue;
        if (typeof cfg.maxGales === 'number' && cfg.maxGales >= 0 && cfg.maxGales <= 5) state.maxGales = cfg.maxGales;
        if (typeof cfg.whiteProtection === 'number' && cfg.whiteProtection >= 0) state.whiteProtection = cfg.whiteProtection;
        if (typeof cfg.stopWin === 'number' && cfg.stopWin >= 0) state.stopWin = cfg.stopWin;
        if (typeof cfg.stopLoss === 'number' && cfg.stopLoss >= 0) state.stopLoss = cfg.stopLoss;
      }
    } catch (e) {}
  }

  function saveConfig() {
    try {
      localStorage.setItem(CFG_STORAGE_KEY, JSON.stringify({
        game: state.game === 'aviator' ? 'double' : state.game,
        moduleId: state.moduleId,
        crashModuleId: state.crashModuleId,
        baseValue: state.baseValue,
        maxGales: state.maxGales,
        whiteProtection: state.whiteProtection,
        stopWin: state.stopWin,
        stopLoss: state.stopLoss
      }));
    } catch (e) {}
  }

  // =========================================================================
  // UTILITÁRIOS DE DATA, COR E FORMATAÇÃO
  // =========================================================================
  function parseSaoPauloDate(val) {
    if (!val) return new Date();
    if (val instanceof Date) return isNaN(val.getTime()) ? new Date() : val;
    if (typeof val === 'number') return new Date(val);

    if (typeof val === 'object') {
      var now = new Date();
      var y = now.getFullYear(), m = now.getMonth(), day = now.getDate();
      var baseDateStr = val.created_at || val.timestamp;
      if (baseDateStr) {
        var matchBase = String(baseDateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (matchBase) {
          y = parseInt(matchBase[1], 10);
          m = parseInt(matchBase[2], 10) - 1;
          day = parseInt(matchBase[3], 10);
        }
      }
      if (val.horario && typeof val.horario === 'string') {
        var timeMatch = val.horario.trim().match(/^(\d{2}):(\d{2}):(\d{2})/);
        if (timeMatch) {
          return new Date(y, m, day, parseInt(timeMatch[1], 10), parseInt(timeMatch[2], 10), parseInt(timeMatch[3], 10), 0);
        }
      }
      if (baseDateStr) return parseSaoPauloDate(baseDateStr);
      if (val.horario) return parseSaoPauloDate(val.horario);
      return new Date();
    }

    var str = String(val).trim();
    var match = str.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?/);
    if (match) {
      var msNum = parseInt((match[7] || '0').slice(0, 3).padEnd(3, '0'), 10);
      return new Date(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10), parseInt(match[4], 10), parseInt(match[5], 10), parseInt(match[6], 10), msNum);
    }
    var tMatch = str.match(/^(\d{2}):(\d{2}):(\d{2})/);
    if (tMatch) {
      var n = new Date();
      return new Date(n.getFullYear(), n.getMonth(), n.getDate(), parseInt(tMatch[1], 10), parseInt(tMatch[2], 10), parseInt(tMatch[3], 10));
    }
    var parsed = new Date(str);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function formatTimeHMS(d) {
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function formatBRL(v) {
    var num = Number(v || 0);
    var sign = num > 0 ? '+' : (num < 0 ? '-' : '');
    return sign + 'R$ ' + Math.abs(num).toFixed(2).replace('.', ',');
  }

  function mapDoubleColor(rawColor, num) {
    if (num === 0) return 'WHITE';
    var c = String(rawColor || '').toUpperCase().trim();
    if (c === 'WHITE' || c === 'BRANCO' || c === '0') return 'WHITE';
    if (c === 'RED' || c === 'VERMELHO' || c === 'YELLOW' || c === 'AMARELO' || c === '1') return 'RED';
    if (c === 'BLACK' || c === 'PRETO' || c === '2') return 'BLACK';
    if (num >= 1 && num <= 7) return 'RED';
    return 'BLACK';
  }

  function parseDoubleRow(item) {
    if (!item) return null;
    var rawGameType = item.game_type || item.gameType;
    var rawId = String(item.id || item.id_rodada || '');
    if (rawGameType === 'jonbet_double' || rawGameType === 'jonbet' || rawId.indexOf('jonbet') === 0) return null;

    var rawNumber = item.numero !== undefined ? item.numero : (item.number !== undefined ? item.number : (item.Number !== undefined ? item.Number : item.roll));
    var n = parseInt(String(rawNumber !== undefined && rawNumber !== null ? rawNumber : -1), 10);
    if (isNaN(n) || n < 0 || n > 14) return null;

    var d = parseSaoPauloDate(item);
    var ts = d.getTime();
    if (isNaN(ts)) return null;

    var id = String(item.id_rodada || item.id || ('ext-' + n + '-' + ts));
    return {
      id: id,
      number: n,
      timestamp: ts,
      color: mapDoubleColor(item.cor || item.color || item.result || item.Color, n),
      time: formatTimeHMS(d)
    };
  }

  function parseCrashRow(row) {
    if (!row) return null;
    var d = parseSaoPauloDate(row);
    var ts = d.getTime();
    if (isNaN(ts)) return null;

    var mult = NaN;
    var candidates = [row.multiplicador, row.multiplier, row.crash_point];
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] !== undefined && candidates[i] !== null) {
        var cp = typeof candidates[i] === 'number' ? candidates[i] : parseFloat(String(candidates[i]));
        if (!isNaN(cp) && cp > 0) {
          mult = cp;
          break;
        }
      }
    }
    if (isNaN(mult)) mult = 1.00;
    var id = String(row.id_rodada || row.id || ('crash-' + mult + '-' + ts));
    return {
      id: id,
      multiplier: mult,
      timestamp: ts,
      time: formatTimeHMS(d).slice(0, 5)
    };
  }

  // =========================================================================
  // FIREBASE AUTH + FIRESTORE REST
  // =========================================================================
  function parseFirestoreValue(valObj) {
    if (!valObj || typeof valObj !== 'object') return null;
    if ('stringValue' in valObj) return valObj.stringValue;
    if ('booleanValue' in valObj) return Boolean(valObj.booleanValue);
    if ('integerValue' in valObj) return parseInt(valObj.integerValue, 10);
    if ('doubleValue' in valObj) return parseFloat(valObj.doubleValue);
    if ('timestampValue' in valObj) return valObj.timestampValue;
    if ('nullValue' in valObj) return null;
    if ('arrayValue' in valObj) {
      var arr = (valObj.arrayValue && valObj.arrayValue.values) || [];
      return arr.map(parseFirestoreValue);
    }
    if ('mapValue' in valObj) {
      var out = {};
      var fields = (valObj.mapValue && valObj.mapValue.fields) || {};
      Object.keys(fields).forEach(function (k) {
        out[k] = parseFirestoreValue(fields[k]);
      });
      return out;
    }
    return null;
  }

  function parseFirestoreDoc(docJson) {
    var out = {};
    if (!docJson || !docJson.fields) return out;
    Object.keys(docJson.fields).forEach(function (k) {
      out[k] = parseFirestoreValue(docJson.fields[k]);
    });
    return out;
  }

  function isAdminUser(user) {
    if (!user) return false;
    var emailLower = String(user.email || '').trim().toLowerCase();
    var roleLower = String(user.role || '').trim().toLowerCase();
    return ADMIN_ROLES.indexOf(roleLower) !== -1 || MASTER_ADMIN_EMAILS.indexOf(emailLower) !== -1;
  }

  function isBasicRestrictedUser(user) {
    if (!user || isAdminUser(user)) return false;
    if (user.is_basic !== true) return false;
    if (!user.vip_expires_at) return true;
    var vipExp = new Date(user.vip_expires_at).getTime();
    return isNaN(vipExp) || vipExp <= Date.now();
  }

  function getAvailableDoubleModules() {
    if (isBasicRestrictedUser(state.user)) {
      return DOUBLE_MODULES.filter(function (m) {
        return m.id === 'IA_FOX' || m.id === 'IA_R10_FLUSH';
      });
    }
    return DOUBLE_MODULES;
  }

  function validateUserProfile(profile, email) {
    var merged = Object.assign({ email: email || '' }, profile || {});
    var admin = isAdminUser(merged);

    if (merged.is_banned === true) {
      return { ok: false, reason: 'Esta conta foi suspensa/banida.' };
    }
    if (!admin && merged.authorized !== true) {
      return { ok: false, reason: 'Conta aguardando autorização no painel FlushTime.' };
    }
    if (!admin && merged.is_lifetime !== true) {
      if (!merged.expires_at) {
        return { ok: false, reason: 'Assinatura expirada ou sem data de validade.' };
      }
      var expMs = new Date(merged.expires_at).getTime();
      if (isNaN(expMs) || expMs <= Date.now()) {
        return { ok: false, reason: 'Sua assinatura FlushTime expirou. Renove para usar o robô.' };
      }
    }
    if (!admin && merged.has_bot_access !== true) {
      return { ok: false, reason: 'Acesso ao Robô Operador (has_bot_access) não liberado nesta conta.' };
    }

    return { ok: true, user: merged };
  }

  async function fetchUserProfileFromFirestore(uid, idToken, email) {
    var url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT_ID + '/databases/(default)/documents/users/' + encodeURIComponent(uid);
    var res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + idToken
      }
    });
    if (!res.ok) {
      throw new Error('Falha ao consultar perfil no Firestore (' + res.status + ')');
    }
    var docJson = await res.json();
    var profile = parseFirestoreDoc(docJson);
    profile.id = uid;
    if (!profile.email && email) profile.email = email;
    return profile;
  }

  async function firebaseSignIn(email, password) {
    var url = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(FIREBASE_API_KEY);
    var res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: String(email || '').trim(),
        password: String(password || ''),
        returnSecureToken: true
      })
    });
    var data = await res.json();
    if (!res.ok || (data && data.error)) {
      var msg = (data && data.error && data.error.message) || 'AUTH_ERROR';
      if (msg.indexOf('INVALID_LOGIN_CREDENTIALS') !== -1 || msg.indexOf('INVALID_PASSWORD') !== -1 || msg.indexOf('EMAIL_NOT_FOUND') !== -1) {
        throw new Error('E-mail ou senha incorretos.');
      }
      if (msg.indexOf('TOO_MANY_ATTEMPTS') !== -1) {
        throw new Error('Muitas tentativas. Aguarde alguns minutos.');
      }
      throw new Error('Erro de autenticação: ' + msg);
    }

    var profile = await fetchUserProfileFromFirestore(data.localId, data.idToken, data.email);
    var check = validateUserProfile(profile, data.email);
    if (!check.ok) {
      throw new Error(check.reason);
    }

    var expiresSec = parseInt(data.expiresIn || '3600', 10);
    var authBundle = {
      uid: data.localId,
      email: data.email,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      tokenExpiresAt: Date.now() + (expiresSec - 120) * 1000,
      user: check.user
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authBundle));
    return authBundle;
  }

  async function refreshSessionIfNeeded() {
    try {
      var raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      if (!saved || !saved.uid || !saved.refreshToken) return null;

      var idToken = saved.idToken;
      var refreshToken = saved.refreshToken;
      var tokenExpiresAt = saved.tokenExpiresAt || 0;

      if (!idToken || Date.now() >= tokenExpiresAt) {
        var tokUrl = 'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(FIREBASE_API_KEY);
        var tokRes = await fetch(tokUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refreshToken)
        });
        if (!tokRes.ok) {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          return null;
        }
        var tokData = await tokRes.json();
        idToken = tokData.id_token;
        refreshToken = tokData.refresh_token || refreshToken;
        tokenExpiresAt = Date.now() + (parseInt(tokData.expires_in || '3600', 10) - 120) * 1000;
      }

      var profile = await fetchUserProfileFromFirestore(saved.uid, idToken, saved.email);
      var check = validateUserProfile(profile, saved.email);
      if (!check.ok) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        state.loginError = check.reason;
        return null;
      }

      var updated = {
        uid: saved.uid,
        email: saved.email,
        idToken: idToken,
        refreshToken: refreshToken,
        tokenExpiresAt: tokenExpiresAt,
        user: check.user
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch (e) {
      return null;
    }
  }

  function logoutUser() {
    stopBot('Sessão encerrada', 'neutral');
    state.auth = null;
    state.user = null;
    state.loginError = '';
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) {}
    render();
  }

  // =========================================================================
  // WAKE LOCK (MANTER TELA ACESA NO CELULAR)
  // =========================================================================
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && typeof navigator.wakeLock.request === 'function') {
        if (state.wakeLockSentinel && !state.wakeLockSentinel.released) return;
        state.wakeLockSentinel = await navigator.wakeLock.request('screen');
        state.wakeLockSentinel.addEventListener('release', function () {
          state.wakeLockSentinel = null;
        });
      }
    } catch (e) {
      // Silencioso caso o navegador/bateria recuse
    }
  }

  function releaseWakeLock() {
    try {
      if (state.wakeLockSentinel) {
        state.wakeLockSentinel.release();
        state.wakeLockSentinel = null;
      }
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.isWorking) {
      requestWakeLock();
    }
  });

  // =========================================================================
  // MOTORES DE SINAIS DOUBLE (FIEL AO FLUSHTIME)
  // =========================================================================
  function buildR10GridRows(history) {
    if (!history || !history.length) return [];
    var sliced = history.length > 300 ? history.slice(0, 300) : history;
    var groups = {};
    for (var i = 0; i < sliced.length; i++) {
      var res = sliced[i];
      var d = new Date(res.timestamp);
      var cycleMin = Math.floor(d.getMinutes() / 10) * 10;
      var dCycle = new Date(res.timestamp);
      dCycle.setMinutes(cycleMin, 0, 0);
      dCycle.setSeconds(0, 0);
      var cs = dCycle.getTime();
      if (!groups[cs]) groups[cs] = [];
      groups[cs].push(res);
    }
    var cycleStarts = Object.keys(groups).map(Number).sort(function (a, b) { return b - a; });
    return cycleStarts.map(function (cs) {
      var cycleResults = groups[cs];
      var minGroups = [[], [], [], [], [], [], [], [], [], []];
      for (var i = 0; i < cycleResults.length; i++) {
        var r = cycleResults[i];
        var md = new Date(r.timestamp).getMinutes() % 10;
        if (md >= 0 && md < 10) minGroups[md].push(r);
      }
      var slots = new Array(20).fill(null);
      for (var m = 0; m < 10; m++) {
        var sorted = minGroups[m].sort(function (a, b) { return a.timestamp - b.timestamp; });
        if (sorted.length > 0) slots[m * 2] = sorted[0];
        if (sorted.length > 1) slots[m * 2 + 1] = sorted[1];
      }
      return { cycleStart: cs, slots: slots };
    });
  }

  function buildRF100Grid(history) {
    if (!history || !history.length) return [];
    var groups = {};
    for (var i = 0; i < history.length; i++) {
      var res = history[i];
      var d = new Date(res.timestamp);
      var cycleMin = Math.floor(d.getMinutes() / 10) * 10;
      var dCycle = new Date(res.timestamp);
      dCycle.setMinutes(cycleMin, 0, 0);
      dCycle.setSeconds(0, 0);
      dCycle.setMilliseconds(0);
      var cs = dCycle.getTime();
      if (!groups[cs]) groups[cs] = [];
      groups[cs].push(res);
    }
    var cycleStarts = Object.keys(groups).map(Number).sort(function (a, b) { return b - a; });
    return cycleStarts.map(function (cs) {
      var cycleResults = groups[cs];
      var slots = new Array(20).fill(null);
      var buckets = [[], [], [], [], [], [], [], [], [], []];
      for (var i = 0; i < cycleResults.length; i++) {
        var md = new Date(cycleResults[i].timestamp).getMinutes() % 10;
        if (md >= 0 && md < 10) buckets[md].push(cycleResults[i]);
      }
      for (var m = 0; m < 10; m++) {
        var sorted = buckets[m].sort(function (a, b) { return a.timestamp - b.timestamp; });
        if (sorted.length === 1) {
          var sec = new Date(sorted[0].timestamp).getSeconds();
          slots[sec >= 30 ? m * 2 + 1 : m * 2] = sorted[0];
        } else if (sorted.length >= 2) {
          slots[m * 2] = sorted[0];
          slots[m * 2 + 1] = sorted[1];
        }
      }
      return { cycleStart: cs, slots: slots };
    });
  }

  function isWhite(res) {
    return !!(res && (res.color === 'WHITE' || res.number === 0));
  }

  function getRF100ActivePullers(history) {
    var pullers = new Set([0]);
    if (!history || !history.length) return [0];
    var rows = buildRF100Grid(history.slice(0, 500));
    if (!rows.length) return [0];

    var resetRowIndex = -1;
    for (var r = 1; r < rows.length; r++) {
      var filled = rows[r].slots.filter(function (s) { return s !== null; });
      var whites = rows[r].slots.filter(isWhite);
      if (filled.length >= 6 && whites.length === 0) {
        resetRowIndex = r;
        break;
      }
    }
    var maxScanRow = resetRowIndex === -1 ? rows.length - 1 : resetRowIndex;
    for (var rowIdx = maxScanRow - 1; rowIdx >= 0; rowIdx--) {
      var row = rows[rowIdx];
      var prevRow = rows[rowIdx + 1];
      if (!row || !prevRow) continue;
      for (var c = 0; c < row.slots.length; c++) {
        if (isWhite(row.slots[c])) {
          var under = prevRow.slots[c];
          if (under) {
            if (isWhite(under)) pullers.add(0);
            else if (under.number > 0 && under.number <= 14) pullers.add(under.number);
          } else {
            var vCol = Math.floor(c / 2);
            var cand = prevRow.slots[vCol * 2] || prevRow.slots[vCol * 2 + 1];
            if (cand && cand.number > 0 && cand.number <= 14) pullers.add(cand.number);
          }
        }
      }
    }
    return Array.from(pullers);
  }

  function predictBrancoRF100(history) {
    if (!history || history.length < 2) return null;
    var pullers = getRF100ActivePullers(history);
    if (pullers.length > 9) return null;
    var lastNum = history[0].number;
    if (pullers.indexOf(lastNum) !== -1) {
      return { color: 'WHITE', step: 0, maxGales: 0, strategyName: 'RF-100 (' + pullers.length + '/9)' };
    }
    return null;
  }

  function predictFox(history) {
    if (!history || history.length < 2) return null;
    var minute = history[0].timestamp ? new Date(history[0].timestamp).getMinutes() : new Date().getMinutes();
    var finalMinute = minute % 10;
    var last = history[0];
    var penult = history[1];
    var sum = last.number === penult.number ? (last.number + finalMinute) : (last.number + penult.number + finalMinute);
    function reduceVal(v) {
      var a = Math.abs(v);
      if (a <= 14) return a;
      var s = String(a).split('').reduce(function (acc, ch) { return acc + parseInt(ch, 10); }, 0);
      return reduceVal(s);
    }
    var fv = reduceVal(sum);
    var color = (fv >= 1 && fv <= 7) ? 'RED' : 'BLACK';
    return { color: color, step: 0, strategyName: 'FOX', sequence: [color, color, color, color, color, color] };
  }

  function predictRei(history) {
    if (!history || history.length < 2) return null;
    var c0 = history[0].color;
    var c1 = history[1].color;
    if ((c0 !== 'RED' && c0 !== 'BLACK') || c0 !== c1) return null;
    return { color: c0, step: 0, strategyName: 'REI', sequence: [c0, c0, c0, c0, c0, c0] };
  }

  function predictR10Flush(history) {
    if (!history || !history.length) return null;
    var rows = buildR10GridRows(history.slice(0, 60));
    if (!rows.length) return null;
    var refTime = history[0].timestamp;
    var row = rows[0];
    var resA = row.slots[0];
    if (!resA || (resA.color !== 'RED' && resA.color !== 'BLACK')) return null;

    var resB = row.slots[1];
    if (!resB) {
      if (refTime > row.cycleStart + 90000) return null;
      return { color: resA.color, step: 0, maxGales: 2, strategyName: 'R10 FLUSH G0' };
    }
    if (resB.color === resA.color || resB.color === 'WHITE') return null;

    var resC = row.slots[2];
    if (!resC) {
      if (refTime > row.cycleStart + 150000) return null;
      return { color: resB.color, step: 1, maxGales: 2, strategyName: 'R10 FLUSH G1' };
    }
    if (resC.color === resB.color || resC.color === 'WHITE') return null;

    var resD = row.slots[3];
    if (!resD) {
      if (refTime > row.cycleStart + 210000) return null;
      return { color: resC.color, step: 2, maxGales: 2, strategyName: 'R10 FLUSH G2' };
    }
    return null;
  }

  function predictColuna(history, userMaxGales) {
    if (!history || history.length < 7) return null;
    for (var i = 0; i < 7; i++) {
      if (isWhite(history[i])) return null;
    }
    var rows = buildR10GridRows(history.slice(0, 100));
    if (!rows.length) return null;
    var slots = rows[0].slots;
    var maxG = Math.min(Math.max(userMaxGales || 0, 0), 5);

    var pairIdx = 0;
    while (pairIdx < 10) {
      var tIdx = pairIdx * 2;
      var targetIdx = tIdx + 1;
      var resTrigger = slots[tIdx];
      if (!resTrigger) return null;
      if (resTrigger.color !== 'RED' && resTrigger.color !== 'BLACK') {
        pairIdx++;
        continue;
      }
      var trigC = resTrigger.color;
      var g0 = trigC === 'RED' ? 'BLACK' : 'RED';
      var seq = [g0, trigC, g0, trigC, g0, trigC];

      var resG0 = slots[targetIdx];
      if (!resG0) {
        return { color: g0, step: 0, sequence: seq, maxGales: maxG, strategyName: 'COLUNA DJ-365' };
      }
      if (resG0.color === g0 || resG0.color === 'WHITE') {
        pairIdx++;
        continue;
      }
      var wonOrFinished = false;
      for (var g = 1; g <= maxG; g++) {
        var gCol = tIdx + 1 + g;
        if (gCol >= 20) return null;
        var resG = slots[gCol];
        if (!resG) {
          return { color: seq[g], step: g, sequence: seq, maxGales: maxG, strategyName: 'COLUNA DJ-365 G' + g };
        }
        if (resG.color === seq[g] || resG.color === 'WHITE') {
          pairIdx = Math.floor((gCol + 2) / 2);
          wonOrFinished = true;
          break;
        }
      }
      if (!wonOrFinished) {
        pairIdx = Math.floor((tIdx + 1 + maxG + 2) / 2);
      }
    }
    return null;
  }

  function predictOrbital(history, step) {
    if (!history || !history.length) return null;
    var refDate = new Date(history[0].timestamp || Date.now());
    var currentDecade = Math.floor(refDate.getMinutes() / 10) * 10;
    var refTs = history[0].timestamp || Date.now();

    function get4Colors(targetDecade, maxAgeMin) {
      var block = [];
      for (var i = 0; i < history.length; i++) {
        var s = history[i];
        var d = new Date(s.timestamp || Date.now());
        if (s.timestamp && Math.abs(refTs - s.timestamp) > maxAgeMin * 60000) continue;
        if (Math.floor(d.getMinutes() / 10) * 10 === targetDecade) block.push(s);
      }
      block.sort(function (a, b) { return (a.timestamp || 0) - (b.timestamp || 0); });
      var valid = [];
      for (var j = 0; j < block.length; j++) {
        if (block[j].color === 'RED' || block[j].color === 'BLACK') {
          valid.push(block[j].color);
          if (valid.length === 4) return valid;
        }
      }
      return null;
    }

    var formula = get4Colors(currentDecade, 25);
    if (!formula) formula = get4Colors((currentDecade - 10 + 60) % 60, 35);
    if (!formula) {
      var nw = history.filter(function (s) { return s.color === 'RED' || s.color === 'BLACK'; }).slice(0, 4).map(function (s) { return s.color; });
      formula = nw.length >= 4 ? [nw[3], nw[2], nw[1], nw[0]] : ['RED', 'RED', 'RED', 'BLACK'];
    }
    var seq = [formula[0], formula[1], formula[2], formula[3], formula[0], formula[1]];
    var target = seq[step || 0] || seq[0];
    return { color: target, step: step || 0, sequence: seq, strategyName: 'ORBITAL' };
  }

  function predictDynamic(history) {
    if (!history || history.length < 3) return null;
    var recent20 = history.slice(0, 20);
    var cols = recent20.filter(function (h) { return h.color === 'RED' || h.color === 'BLACK'; }).map(function (h) { return h.color; });
    if (cols.length < 3) return null;

    var latest = cols[0];
    var opp = latest === 'RED' ? 'BLACK' : 'RED';
    var altCount = 0, repCount = 0, redC = 0, blackC = 0;
    for (var i = 0; i < cols.length; i++) {
      if (cols[i] === 'RED') redC++; else blackC++;
      if (i < cols.length - 1) {
        if (cols[i] !== cols[i + 1]) altCount++; else repCount++;
      }
    }
    var altRatio = (altCount + repCount) > 0 ? altCount / (altCount + repCount) : 0.5;
    var streak = 1;
    for (var s = 1; s < cols.length; s++) {
      if (cols[s] === latest) streak++; else break;
    }
    var currAlt = 1;
    for (var a = 1; a < cols.length; a++) {
      var exp = (a % 2 === 0) ? latest : opp;
      if (cols[a] === exp) currAlt++; else break;
    }
    var isAltFav = currAlt >= 2 || (altRatio >= 0.5 && streak === 1);
    if (isAltFav) {
      return { color: opp, step: 0, sequence: [opp, latest, opp, latest, opp, latest], strategyName: 'DYNAMIC (Alt)' };
    }
    var total = redC + blackC;
    var startC = latest;
    if (total > 0 && redC / total >= 0.65) startC = 'BLACK';
    else if (total > 0 && blackC / total >= 0.65) startC = 'RED';
    return { color: startC, step: 0, sequence: [startC, startC, startC, startC, startC, startC], strategyName: 'DYNAMIC (Fixo)' };
  }

  function predictInvertido(history) {
    if (!history || !history.length) return null;
    var now = new Date(history[0].timestamp || Date.now());
    var targetMin = now.getMinutes();
    var currentHour = now.getHours();
    var matching = history.filter(function (item) {
      return new Date(item.timestamp).getMinutes() === targetMin;
    });
    if (!matching.length) return null;
    var prevHour = matching.filter(function (item) { return new Date(item.timestamp).getHours() !== currentHour; });
    var source = prevHour.length ? prevHour : matching;
    var refHour = new Date(source[0].timestamp).getHours();
    var refBlock = source.filter(function (item) { return new Date(item.timestamp).getHours() === refHour; });
    var refChron = refBlock.slice().reverse();
    var currMinRolls = history.filter(function (item) {
      var d = new Date(item.timestamp);
      return d.getHours() === currentHour && d.getMinutes() === targetMin;
    });
    var idx = currMinRolls.length;
    var color;
    if (refChron[idx]) {
      var rc = refChron[idx].color;
      color = rc === 'RED' ? 'BLACK' : (rc === 'BLACK' ? 'RED' : 'RED');
    } else {
      var rC = 0, bC = 0;
      refBlock.forEach(function (r) { if (r.color === 'RED') rC++; else if (r.color === 'BLACK') bC++; });
      color = rC > bC ? 'BLACK' : 'RED';
    }
    return { color: color, step: 0, sequence: [color, color, color, color, color, color], strategyName: 'GIRO' };
  }

  function predictGiro15(history) {
    if (!history || !history.length) return null;
    var now = new Date(history[0].timestamp || Date.now());
    var targetMin = now.getMinutes();
    var refMin15 = (targetMin - 15 + 60) % 60;
    var currTs = now.getTime();
    var minLim = currTs - 28 * 60000;
    var maxLim = currTs - 8 * 60000;
    var matching = history.filter(function (item) {
      return new Date(item.timestamp).getMinutes() === refMin15 && item.timestamp >= minLim && item.timestamp <= maxLim;
    });
    var source = matching.length ? matching : history.filter(function (item) {
      return new Date(item.timestamp).getMinutes() === refMin15;
    });
    if (!source.length) return null;
    var refChron = source.slice().reverse();
    var currMinRolls = history.filter(function (item) {
      return new Date(item.timestamp).getMinutes() === targetMin && Math.abs(currTs - item.timestamp) < 90000;
    });
    var idx = currMinRolls.length;
    var color;
    if (refChron[idx]) {
      color = refChron[idx].color === 'BLACK' ? 'BLACK' : 'RED';
    } else {
      var rC = 0, bC = 0;
      source.forEach(function (r) { if (r.color === 'RED') rC++; else if (r.color === 'BLACK') bC++; });
      color = rC >= bC ? 'RED' : 'BLACK';
    }
    return { color: color, step: 0, sequence: [color, color, color, color, color, color], strategyName: 'GIRO 15' };
  }

  function predictWhite(history, userMaxGales) {
    if (!history || history.length < 5) return null;
    var whites = [];
    for (var i = 0; i < history.length; i++) {
      if (isWhite(history[i])) {
        whites.push({ index: i, rank: whites.length + 1 });
        if (i > 300 || whites.length >= 30) break;
      }
    }
    if (whites.length < 2) return null;
    var last5 = whites.slice(0, 5);
    var distSet = new Set();
    for (var a = 0; a < last5.length - 1; a++) {
      for (var b = a + 1; b < last5.length; b++) {
        var d = last5[b].index - last5[a].index;
        if (d > 0) distSet.add(d);
      }
    }
    var distances = Array.from(distSet);
    if (!distances.length) return null;

    var maxG = userMaxGales || 0;
    var best = null;
    for (var wi = 0; wi < whites.length; wi++) {
      var w = whites[wi];
      var house = w.index + 1;
      for (var di = 0; di < distances.length; di++) {
        var dist = distances[di];
        var offset = house - dist;
        if (offset === 0) {
          if (w.index === 0 && isWhite(history[0]) && dist !== 1) continue;
          if (!best || 1 > best.priority) best = { step: 0, priority: 1 };
        } else if (offset >= 1 && offset <= maxG) {
          var hit = false;
          for (var k = 0; k < offset; k++) {
            if (history[k] && isWhite(history[k])) { hit = true; break; }
          }
          if (!hit) {
            var prio = offset + 1;
            if (!best || prio > best.priority) best = { step: offset, priority: prio };
          }
        }
      }
    }
    if (!best) return null;
    return { color: 'WHITE', step: best.step, sequence: ['WHITE', 'WHITE', 'WHITE', 'WHITE', 'WHITE', 'WHITE'], strategyName: 'WHITE' };
  }

  function predictBrancoSpace(history) {
    if (!history || history.length < 5) return null;
    var recentWhite = history.find(isWhite);
    if (!recentWhite) return null;
    var d = new Date(recentWhite.timestamp);
    var HM = d.getHours() * 100 + d.getMinutes();
    var year = 2026;

    function checkSys(val) {
      var digits = String(val).split('').map(Number);
      var trig = digits[0];
      var target = digits.slice(1).reduce(function (acc, n) { return acc + n; }, 0);
      var limit = Math.min(history.length, target + 5);
      for (var K = 0; K < limit; K++) {
        if (history[K].number === trig) {
          var after = K + 1;
          if (after >= target - 2 && after <= target + 2) {
            return { color: 'WHITE', step: Math.max(0, after - (target - 2)), sequence: ['WHITE', 'WHITE', 'WHITE', 'WHITE', 'WHITE', 'WHITE'], strategyName: 'BRANCO SPACE' };
          }
        }
      }
      return null;
    }

    return checkSys(year + HM) || checkSys(Math.abs(year - HM));
  }

  function detectLazerPattern(history) {
    if (!history || history.length < 5 || history[0].color === 'WHITE') return null;
    function hasWhiteInLastN(n) {
      for (var i = 0; i < n; i++) {
        if (!history[i] || history[i].color === 'WHITE') return true;
      }
      return false;
    }
    var R = 'RED', B = 'BLACK';
    var c = history.map(function (h) { return h.color; });

    if (history.length >= 7 && !hasWhiteInLastN(7)) {
      if (c[0] === R && c[1] === B && c[2] === R && c[3] === R && c[4] === R && c[5] === B && c[6] === B) {
        return { t1: R, t2: R, s1: [R, R, R, R, B, B], s2: [R, R, B, B, B, R] };
      }
      if (c[0] === B && c[1] === R && c[2] === B && c[3] === B && c[4] === B && c[5] === R && c[6] === R) {
        return { t1: B, t2: B, s1: [B, B, B, B, R, R], s2: [B, B, R, R, R, B] };
      }
    }
    if (history.length >= 8 && !hasWhiteInLastN(8)) {
      if (c[0] === R && c[1] === R && c[2] === B && c[3] === B && c[4] === B && c[5] === R && c[6] === R && c[7] === R) {
        return { t1: B, t2: B, s1: [B, B, B, B, R, R], s2: [B, B, B, B, R, R] };
      }
      if (c[0] === B && c[1] === B && c[2] === R && c[3] === R && c[4] === R && c[5] === B && c[6] === B && c[7] === B) {
        return { t1: R, t2: R, s1: [R, R, R, R, B, B], s2: [R, R, R, R, B, B] };
      }
    }
    if (history.length >= 5 && !hasWhiteInLastN(5)) {
      if (c[0] === R && c[1] === B && c[2] === B && c[3] === R && c[4] === R) {
        return { t1: B, t2: B, s1: [B, B, B, B, R, R], s2: [B, B, B, B, R, R] };
      }
      if (c[0] === B && c[1] === R && c[2] === R && c[3] === B && c[4] === B) {
        return { t1: R, t2: R, s1: [R, R, R, R, B, B], s2: [R, R, R, R, B, B] };
      }
      if (c[0] === R && c[1] === B && c[2] === R && c[3] === R && c[4] === R) {
        return { t1: R, t2: R, s1: [R, R, R, R, B, B], s2: [R, R, R, B, B, B] };
      }
      if (c[0] === B && c[1] === R && c[2] === B && c[3] === B && c[4] === B) {
        return { t1: B, t2: B, s1: [B, B, B, B, R, R], s2: [B, B, B, R, R, R] };
      }
      if (c[0] === R && c[1] === B && c[2] === R && c[3] === B && c[4] === R) {
        return { t1: B, t2: R, s1: [B, R, B, R, B, R], s2: [R, B, R, B, R, B] };
      }
      if (c[0] === B && c[1] === R && c[2] === B && c[3] === R && c[4] === B) {
        return { t1: R, t2: B, s1: [R, B, R, B, R, B], s2: [B, R, B, R, B, R] };
      }
    }
    return null;
  }

  function predictLazer(history) {
    var det = detectLazerPattern(history);
    if (!det) return null;
    return { color: det.t1, step: 0, sequence: det.s1, strategyName: 'LAZER' };
  }

  function predictTrend(history) {
    if (!history || history.length < 5 || history[0].color === 'WHITE') return null;
    var chron = history.slice(0, 10).reverse();
    var eff = [];
    for (var i = 0; i < chron.length; i++) {
      var col = chron[i].color;
      if (col === 'RED' || col === 'BLACK') eff.push(col);
      else if (eff.length >= 2) {
        var prev = eff[eff.length - 1];
        var prev2 = eff[eff.length - 2];
        if (prev !== prev2) eff.push(prev === 'RED' ? 'BLACK' : 'RED');
        else if (eff.length >= 3 && prev2 === eff[eff.length - 3]) eff.push(prev);
      }
    }
    var strVP = eff.map(function (c) { return c === 'RED' ? 'V' : 'P'; }).join('');
    var rules = [
      ['PPVPVPVP', 'RED'], ['VVPVPVPV', 'BLACK'], ['PPVPVPV', 'BLACK'], ['VVPVPVP', 'RED'],
      ['PPVPVP', 'RED'], ['VVPVPV', 'BLACK'],
      ['PVVVPVVVP', 'BLACK'], ['VPPPVPPPV', 'RED'], ['PPPVPPPVP', 'BLACK'], ['VVVPVVVPV', 'RED'],
      ['PVVVPVV', 'RED'], ['VPPPVPP', 'BLACK'], ['PVVVPV', 'RED'], ['VPPPVP', 'BLACK'],
      ['PPVPPVPPV', 'BLACK'], ['VVPVVPVVP', 'RED'], ['PPVPPVP', 'BLACK'], ['VVPVVPV', 'RED'],
      ['PPVPPV', 'BLACK'], ['VVPVVP', 'RED'],
      ['VVPPPPVVPP', 'BLACK'], ['PPVVVVPPVV', 'RED'], ['VVPPPPVVP', 'BLACK'], ['PPVVVVPPV', 'RED'],
      ['PPPPPPVPP', 'BLACK'], ['VVVVVVPVV', 'RED'], ['PPPPPPVP', 'BLACK'], ['VVVVVVPV', 'RED'],
      ['VVPPVVP', 'BLACK'], ['PPVVPPV', 'RED'], ['VPPVVPV', 'BLACK'], ['PVVPPVP', 'RED'],
      ['PVPVPVP', 'RED'], ['VPVPVPV', 'BLACK'], ['PVPVPV', 'BLACK'], ['VPVPVP', 'RED']
    ];
    for (var r = 0; r < rules.length; r++) {
      if (strVP.endsWith(rules[r][0])) {
        var tc = rules[r][1];
        return { color: tc, step: 0, sequence: [tc, tc, tc, tc, tc, tc], strategyName: 'FLOW 10' };
      }
    }
    return null;
  }

  function predictQuad(history, userMaxGales) {
    if (!history || history.length < 2) return null;
    var r10 = predictR10Flush(history);
    if (r10 && r10.color) return r10;
    var laz = predictLazer(history);
    var fox = predictFox(history);
    if (laz && fox && laz.color === fox.color) return laz;
    if (laz) return laz;
    return fox;
  }

  function predictOmni(history, userMaxGales) {
    if (!history || history.length < 5) return null;
    var rf = predictBrancoRF100(history);
    if (rf) return rf;

    var mods = [
      function (h) { return predictFox(h); },
      function (h) { return predictOrbital(h, 0); },
      function (h) { return predictLazer(h); },
      function (h) { return predictTrend(h); },
      function (h) { return predictDynamic(h); },
      function (h) { return predictR10Flush(h); },
      function (h, g) { return predictColuna(h, g); },
      function (h) { return predictGiro15(h); }
    ];

    var maxG = Math.min(Math.max(userMaxGales || 2, 0), 5);
    var bestMod = null;

    for (var m = 0; m < mods.length; m++) {
      var fn = mods[m];
      var curr = null;
      try { curr = fn(history, maxG); } catch (e) {}
      if (!curr || (curr.color !== 'RED' && curr.color !== 'BLACK')) continue;

      var losses = 0;
      var scan = Math.min(history.length - (maxG + 2), 50);
      var i = scan;
      while (i >= 1) {
        var sub = history.slice(i);
        var p = null;
        try { p = fn(sub, maxG); } catch (e) {}
        if (p && (p.color === 'RED' || p.color === 'BLACK')) {
          var hit = false;
          var steps = Math.min(maxG, i - 1);
          for (var s = 0; s <= steps; s++) {
            var out = history[i - 1 - s];
            if (!out) break;
            if (out.color === p.color || out.color === 'WHITE') {
              hit = true;
              i -= (s + 1);
              break;
            }
          }
          if (hit) losses = 0;
          else {
            losses++;
            i -= (steps + 1);
            continue;
          }
        }
        i--;
      }

      if (!bestMod || losses > bestMod.losses) {
        bestMod = { losses: losses, pred: curr };
      }
    }

    if (bestMod && bestMod.pred) return bestMod.pred;
    return predictFox(history);
  }

  function evaluateDoubleModule(moduleId, history, maxGales, step) {
    if (!history || history.length < 2) return null;
    switch (moduleId) {
      case 'IA_FOX': return predictFox(history);
      case 'IA_REI': return predictRei(history);
      case 'IA_R10_FLUSH': return predictR10Flush(history);
      case 'IA_COLUNA': return predictColuna(history, maxGales);
      case 'IA_ORBITAL': return predictOrbital(history, step || 0);
      case 'IA_DYNAMIC': return predictDynamic(history);
      case 'IA_INVERTIDO': return predictInvertido(history);
      case 'IA_GIRO_15': return predictGiro15(history);
      case 'IA_WHITE': return predictWhite(history, maxGales);
      case 'IA_BRANCO_SPACE': return predictBrancoSpace(history);
      case 'IA_LAZER': return predictLazer(history);
      case 'IA_TENDENCIA': return predictTrend(history);
      case 'IA_QUAD': return predictQuad(history, maxGales);
      case 'IA_OMNI': return predictOmni(history, maxGales);
      default: return predictFox(history);
    }
  }

  // =========================================================================
  // MOTORES DE SINAIS CRASH (FIEL AO crashStrategies.ts)
  // =========================================================================
  function evaluateCrashModule(moduleId, history) {
    if (!history || history.length < 5) return null;
    var mod = CRASH_MODULES.find(function (m) { return m.id === moduleId; }) || CRASH_MODULES[2];
    var sample = history.slice(0, Math.min(history.length, 80));
    var l1 = sample[0], l2 = sample[1], l3 = sample[2];

    if (moduleId === 'crash-flow-10') {
      var pinks = sample.filter(function (r) { return r.multiplier >= 10.0; }).slice(0, 15);
      if (pinks.length < 2) return null;
      var deltaMin = Math.max(1, Math.round((pinks[0].timestamp - pinks[1].timestamp) / 60000));
      if (deltaMin > 30) return null;
      var targetTs = pinks[0].timestamp + deltaMin * 60000;
      var currTs = sample[0].timestamp || Date.now();
      var currMinTs = Math.floor(currTs / 60000) * 60000;
      var targetMinTs = Math.floor(targetTs / 60000) * 60000;
      var minDiff = Math.round((targetMinTs - currMinTs) / 60000);
      var sec = new Date(currTs).getSeconds();
      var msRem = targetMinTs - currTs;
      var paidAfter = sample.some(function (r) { return r.timestamp > pinks[0].timestamp && r.multiplier >= 10.0; });
      if (paidAfter) return null;
      if (minDiff === 0 || minDiff === -1 || (minDiff === 1 && sec >= 30) || (msRem > 0 && msRem <= 32000)) {
        return { targetCashout: 10.00, reason: 'FLOW 10x ativo' };
      }
      return null;
    }

    if (moduleId === 'crash-fox') {
      var minMap = new Map();
      sample.slice(0, 40).forEach(function (it) {
        var k = Math.floor(it.timestamp / 60000) * 60000;
        if (!minMap.has(k)) minMap.set(k, []);
        minMap.get(k).push(it);
      });
      var latestMinTs = Math.floor((sample[0].timestamp || Date.now()) / 60000) * 60000;
      var emptyTs = null;
      for (var d = 1; d <= 3; d++) {
        var ck = latestMinTs - d * 60000;
        if (!(minMap.get(ck) || []).length) { emptyTs = ck; break; }
      }
      if (!emptyTs) return null;
      var paid = sample.some(function (r) { return r.timestamp > emptyTs && r.multiplier >= 10.0; });
      return paid ? null : { targetCashout: 10.00, reason: 'FOX 10x (minuto vazio)' };
    }

    if (moduleId === 'crash-apex-2x') {
      if (l1.multiplier < 2.0 && (l2.multiplier < 2.0 || l3.multiplier < 2.0)) {
        return { targetCashout: 2.00, reason: 'Apex 2.00x' };
      }
      return null;
    }

    if (moduleId === 'crash-sniper-15x') {
      if (l1.multiplier >= 1.05 && l1.multiplier <= 2.80) {
        return { targetCashout: 1.50, reason: 'Sniper 1.50x' };
      }
      return null;
    }

    if (moduleId === 'crash-rosa-hunter') {
      var pIdx = sample.findIndex(function (c) { return c.multiplier >= 10.0; });
      var since = pIdx === -1 ? sample.length : pIdx;
      if (since >= 12 && l1.multiplier >= 2.0) {
        return { targetCashout: 10.00, reason: 'Rosa Hunter 10x' };
      }
      return null;
    }

    if (moduleId === 'crash-fluxo-verde') {
      if (l1.multiplier >= 2.0 && l2.multiplier >= 2.0) {
        return { targetCashout: 2.50, reason: 'Fluxo Verde 2.50x' };
      }
      return null;
    }

    if (moduleId === 'crash-reversao-rsi') {
      if (l1.multiplier < 1.90 && l2.multiplier < 1.90 && l3.multiplier < 1.90) {
        return { targetCashout: 2.00, reason: 'Reversão RSI 2.00x' };
      }
      return null;
    }

    if (moduleId === 'crash-chronos-minutos') {
      var cm = new Date().getMinutes() % 10;
      if (cm === 2 || cm === 5 || cm === 7 || cm === 9) {
        return { targetCashout: 2.20, reason: 'Chronos 2.20x' };
      }
      return null;
    }

    return { targetCashout: mod.targetCashout || 2.00, reason: mod.label };
  }

  // =========================================================================
  // EXECUÇÃO DOM NA BLITZ4 / BLAZE (PORT EXATO DO BotManager.tsx)
  // =========================================================================
  function isOwnOverlayEl(el) {
    try {
      return !!(el && el.closest && (el.closest('#' + ROOT_ID) || el.closest('#' + PILL_ID)));
    } catch (e) {
      return false;
    }
  }

  function isElVisible(el) {
    if (!el || isOwnOverlayEl(el)) return false;
    try {
      var rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    } catch (e) {
      return false;
    }
  }

  function findAmountInput() {
    try {
      var inputs = Array.from(document.querySelectorAll('input')).filter(isElVisible);

      // 1. Âncoras "½", "1/2" ou "2x"
      var anchors = Array.from(document.querySelectorAll('button, div, span, p')).filter(function (el) {
        if (isOwnOverlayEl(el)) return false;
        var txt = (el.textContent || '').trim();
        return txt === '½' || txt === '1/2' || txt === '2x' || txt === '2X';
      });
      for (var i = 0; i < anchors.length; i++) {
        var parentForm = anchors[i].closest('form, div[class*="form"], div[class*="double"], div[class*="betting"], div[class*="game"]');
        if (parentForm && !isOwnOverlayEl(parentForm)) {
          var inside = Array.from(parentForm.querySelectorAll('input')).filter(isElVisible);
          if (inside.length) return inside[0];
          var firstInp = parentForm.querySelector('input');
          if (firstInp && !isOwnOverlayEl(firstInp)) return firstInp;
        }
      }

      // 2. Atributos explícitos de valor/aposta
      for (var j = 0; j < inputs.length; j++) {
        var inp = inputs[j];
        var ph = (inp.placeholder || '').toLowerCase();
        var nm = (inp.name || '').toLowerCase();
        var cn = (inp.className || '').toLowerCase();
        var al = (inp.getAttribute('aria-label') || '').toLowerCase();
        if (ph.includes('quantia') || ph.includes('valor') || ph.includes('amount') ||
            nm.includes('amount') || nm.includes('bet') ||
            cn.includes('amount') || cn.includes('bet') ||
            al.includes('quantia') || al.includes('valor') || al.includes('amount')) {
          var type = (inp.getAttribute('type') || '').toLowerCase();
          if (type !== 'search' && !nm.includes('search') && !ph.includes('search')) return inp;
        }
      }

      // 3. Rótulos textuais
      var labels = Array.from(document.querySelectorAll('label, span, p, div'));
      for (var k = 0; k < labels.length; k++) {
        var lb = labels[k];
        if (isOwnOverlayEl(lb)) continue;
        var txt = (lb.textContent || '').trim().toLowerCase();
        if (txt === 'quantia' || txt === 'valor' || txt === 'amount') {
          if (lb.closest('table, [class*="table"], [class*="header"], thead')) continue;
          var cont = lb.closest('div[class*="control"], div[class*="input"], div[class*="wrapper"], div');
          if (cont && !isOwnOverlayEl(cont)) {
            var found = cont.querySelector('input');
            if (found && isElVisible(found)) return found;
          }
        }
      }

      // 4. Fallback
      var cleaner = inputs.filter(function (inp) {
        var type = (inp.getAttribute('type') || '').toLowerCase();
        var nm = (inp.name || '').toLowerCase();
        var ph = (inp.placeholder || '').toLowerCase();
        if (type === 'search' || type === 'email' || type === 'password') return false;
        if (nm.includes('search') || ph.includes('pesquisar') || ph.includes('search')) return false;
        return true;
      });
      if (cleaner.length) return cleaner[0];
    } catch (e) {}
    return null;
  }

  function findCashoutInput() {
    try {
      var inputs = Array.from(document.querySelectorAll('input')).filter(isElVisible);
      for (var i = 0; i < inputs.length; i++) {
        var inp = inputs[i];
        var ph = (inp.placeholder || '').toLowerCase();
        var nm = (inp.name || '').toLowerCase();
        var cn = (inp.className || '').toLowerCase();
        var al = (inp.getAttribute('aria-label') || '').toLowerCase();
        var tid = (inp.getAttribute('data-testid') || '').toLowerCase();
        if (ph.includes('retirada') || ph.includes('cashout') || ph.includes('auto cash') || ph.includes('multiplicador') ||
            nm.includes('cashout') || nm.includes('multiplier') || nm.includes('cash_out') ||
            cn.includes('cashout') || cn.includes('multiplier') || cn.includes('cash-out') ||
            al.includes('retirada') || al.includes('cashout') || al.includes('multiplicador') ||
            tid.includes('cashout') || tid.includes('multiplier')) {
          return inp;
        }
      }

      var labels = Array.from(document.querySelectorAll('label, span, p, div'));
      for (var j = 0; j < labels.length; j++) {
        var lb = labels[j];
        if (isOwnOverlayEl(lb)) continue;
        var t = (lb.textContent || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (t.includes('auto retirada') || t.includes('retirada automatica') || t.includes('auto cashout') || t.includes('auto cash') || t === 'retirada' || t === 'cashout' || t.includes('multiplicador')) {
          if (lb.closest('table, thead, th, tr, [class*="history"], [class*="stats"]')) continue;
          var cont = lb.closest('div[class*="control"], div[class*="input"], div[class*="wrapper"], div[class*="field"], div');
          if (cont && !isOwnOverlayEl(cont)) {
            var found = cont.querySelector('input');
            if (found && isElVisible(found)) return found;
          }
        }
      }

      var amountInp = findAmountInput();
      if (amountInp) {
        var fc = amountInp.closest('form, div[class*="form"], div[class*="game"], div[class*="crash"], div[class*="controls"], div[class*="betting"]') || document;
        var formInputs = Array.from(fc.querySelectorAll('input')).filter(function (inp) {
          if (!isElVisible(inp)) return false;
          var tp = (inp.getAttribute('type') || '').toLowerCase();
          var nm = (inp.getAttribute('name') || '').toLowerCase();
          return tp !== 'search' && tp !== 'password' && tp !== 'email' && !nm.includes('search');
        });
        if (formInputs.length >= 2) {
          return formInputs.find(function (inp) { return inp !== amountInp; }) || formInputs[1];
        }
      }
    } catch (e) {}
    return null;
  }

  function findColorButton(color) {
    var rawColor = String(color || '').trim().toLowerCase();
    var targetCat = 'red';
    if (rawColor === 'black' || rawColor === 'preto' || rawColor === 'pr') targetCat = 'black';
    else if (rawColor === 'white' || rawColor === 'branco' || rawColor === 'br') targetCat = 'white';

    var input = findAmountInput();
    var formContainer = input ? (input.closest('form, div[class*="form"], div[class*="double"], div[class*="betting"], div[class*="game"], div[class*="bet"]') || document) : document;

    function isBtnVisible(el) {
      if (!el || isOwnOverlayEl(el)) return false;
      try {
        var r = el.getBoundingClientRect();
        return r.width >= 15 && r.height >= 15 && r.top >= -50;
      } catch (e) { return false; }
    }

    function getBestClickable(el) {
      if (!el) return null;
      var btn = el.closest('button, [role="button"], a[role="button"]');
      if (btn && isBtnVisible(btn)) return btn;
      return el;
    }

    function findByWhitePivot(container) {
      if (!container) return null;
      try {
        var all = Array.from(container.querySelectorAll('button, div[role="button"], [class*="btn"], [class*="button"], div, span'));
        var whites = all.filter(function (el) {
          if (!isBtnVisible(el)) return false;
          if (el.querySelectorAll('button, [role="button"]').length > 1) return false;
          var txt = (el.textContent || '').trim().toLowerCase().replace(/\s+/g, '');
          return txt === 'x14' || txt === '14x' || txt === '14' || txt === 'x35' || txt === '35x';
        });

        for (var i = 0; i < whites.length; i++) {
          var wEl = whites[i];
          var wRect = wEl.getBoundingClientRect();
          var parent = wEl.parentElement;
          for (var depth = 0; depth < 4 && parent && !isOwnOverlayEl(parent); depth++) {
            var rowBtns = Array.from(parent.querySelectorAll('button, div[role="button"], [class*="btn"], [class*="button"], div')).filter(function (b) {
              if (!isBtnVisible(b) || b === parent) return false;
              if (b.querySelectorAll('button, [role="button"]').length > 1) return false;
              var r = b.getBoundingClientRect();
              var sameRow = Math.abs((r.top + r.height / 2) - (wRect.top + wRect.height / 2)) < 25;
              var simSize = Math.abs(r.height - wRect.height) < 25;
              return sameRow && simSize;
            });
            var leaves = rowBtns.filter(function (b) {
              return !rowBtns.some(function (o) { return o !== b && b.contains(o); });
            });
            if (leaves.length >= 3) {
              leaves.sort(function (a, b) { return a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
              var leftC = leaves.filter(function (s) { return s.getBoundingClientRect().right <= wRect.left + 8; });
              var rightC = leaves.filter(function (s) { return s.getBoundingClientRect().left >= wRect.right - 8; });
              var leftBtn = leftC.length ? leftC[leftC.length - 1] : leaves[0];
              var centerBtn = wEl.closest('button, [role="button"], div') || wEl;
              var rightBtn = rightC.length ? rightC[0] : leaves[leaves.length - 1];
              if (leftBtn && centerBtn && rightBtn && leftBtn !== rightBtn && leftBtn !== centerBtn) {
                if (targetCat === 'red') return getBestClickable(leftBtn);
                if (targetCat === 'white') return getBestClickable(centerBtn);
                if (targetCat === 'black') return getBestClickable(rightBtn);
              }
            }
            parent = parent.parentElement;
          }
        }
      } catch (e) {}
      return null;
    }

    var res = findByWhitePivot(formContainer) || findByWhitePivot(document);
    if (res) return res;

    function findByColorStyles(container) {
      if (!container) return null;
      try {
        var els = Array.from(container.querySelectorAll('button, div[role="button"], [class*="btn"], [class*="button"], div')).filter(function (b) {
          if (!isBtnVisible(b)) return false;
          if (b.querySelectorAll('button, [role="button"]').length > 1) return false;
          var txt = (b.textContent || '').trim().toLowerCase();
          return txt !== '1/2' && txt !== '½' && txt !== 'auto' && txt !== 'normal' && !txt.includes('esperando') && !txt.includes('começar') && !txt.includes('apostar');
        });
        for (var i = 0; i < els.length; i++) {
          var el = els[i];
          var txt = (el.textContent || '').trim().toLowerCase();
          var cn = (el.className || '').toLowerCase();
          var bg = window.getComputedStyle(el).backgroundColor || '';
          if (targetCat === 'red') {
            if ((cn.includes('yellow') || cn.includes('amarel') || cn.includes('red') || bg.includes('245, 196') || bg.includes('241, 44')) && !txt.includes('14')) {
              return getBestClickable(el);
            }
          } else if (targetCat === 'white') {
            if (cn.includes('white') || cn.includes('branco') || txt === 'x14' || txt === '14x' || bg === 'rgb(255, 255, 255)') {
              return getBestClickable(el);
            }
          } else if (targetCat === 'black') {
            if ((cn.includes('black') || cn.includes('preto') || cn.includes('dark')) && !txt.includes('14')) {
              return getBestClickable(el);
            }
          }
        }
      } catch (e) {}
      return null;
    }

    return findByColorStyles(formContainer) || findByColorStyles(document);
  }

  function findBetActionButton() {
    var input = findAmountInput();
    var formContainer = input ? (input.closest('form, div[class*="form"], div[class*="double"], div[class*="betting"], div[class*="game"]') || document) : document;

    function searchIn(container) {
      if (!container) return null;
      var btns = Array.from(container.querySelectorAll('button, div[role="button"], div[class*="btn"], div[class*="button"], a[role="button"]'));
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (!isElVisible(b)) continue;
        if (b.closest('header, nav, .header, .menu, .topbar, .user-menu')) continue;
        var text = (b.textContent || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (text === '1/2' || text === '½' || text === '2x' || text === 'auto' || text === 'normal' || text.includes('depositar') || text.includes('saldo')) continue;
        if (text.includes('comecar o jogo') || text.includes('comecar jogo') || text === 'comecar' ||
            text.includes('apostar') || text === 'apostar' ||
            text.includes('entrar na rodada') || text.includes('entrar rodada') ||
            text.includes('place bet') || text.includes('start game')) {
          return b.closest('button, div[role="button"]') || b;
        }
      }
      return null;
    }

    var found = searchIn(formContainer) || searchIn(document);
    if (found) return found;

    if (formContainer && formContainer !== document) {
      var formBtns = Array.from(formContainer.querySelectorAll('button[type="submit"], .bet-btn, .place-bet, .submit-button, .place-bet-button, .start-bet, #bet-btn, button[class*="submit"], button[class*="place-bet"]'));
      var active = formBtns.find(function (b) {
        if (!isElVisible(b)) return false;
        var t = (b.textContent || '').trim().toLowerCase();
        return t !== '1/2' && t !== '½' && t !== '2x' && t !== 'auto' && t !== 'normal';
      });
      if (active) return active;
    }

    var globals = Array.from(document.querySelectorAll('button, div[role="button"]'));
    return globals.find(function (b) {
      if (!isElVisible(b)) return false;
      if (b.closest('header, nav, .header, .menu, .topbar, .user-menu')) return false;
      var t = (b.textContent || '').trim().toLowerCase();
      return t.includes('esperando') || t.includes('cancelar') || t.includes('girando');
    }) || null;
  }

  function fillInputValue(input, val) {
    if (!input) return;
    try {
      var valStr = Number(val).toFixed(2);
      var valComma = valStr.replace('.', ',');

      input.focus();
      try { input.select(); } catch (e) {}
      try {
        document.execCommand('selectAll', false, null);
        document.execCommand('delete', false, null);
        document.execCommand('insertText', false, valStr);
      } catch (e) {}

      var lastValue = input.value;
      var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      if (desc && desc.set) desc.set.call(input, valStr);
      else input.value = valStr;

      if (input._valueTracker) input._valueTracker.setValue(lastValue);

      try {
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: valStr }));
      } catch (e) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter', code: 'Enter', keyCode: 13 }));
      input.dispatchEvent(new Event('blur', { bubbles: true }));

      setTimeout(function () {
        if (input && (input.value === '' || input.value === '0.00' || input.value === '0,00')) {
          input.focus();
          try {
            document.execCommand('selectAll', false, null);
            document.execCommand('insertText', false, valComma);
          } catch (e) {}
          if (desc && desc.set) desc.set.call(input, valComma);
          else input.value = valComma;
          if (input._valueTracker) input._valueTracker.setValue('');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.dispatchEvent(new Event('blur', { bubbles: true }));
        }
      }, 45);
    } catch (e) {}
  }

  function clickElementWithEvents(el, holdDuration, callback) {
    if (!el) {
      if (typeof callback === 'function') callback();
      return;
    }
    try {
      el.style.pointerEvents = 'auto';
      var rect = el.getBoundingClientRect();
      var x = rect.left + rect.width / 2 + (Math.random() - 0.5) * Math.min(12, Math.max(2, rect.width * 0.2));
      var y = rect.top + rect.height / 2 + (Math.random() - 0.5) * Math.min(6, Math.max(2, rect.height * 0.2));
      var targetEl = document.elementFromPoint(x, y);
      if (!targetEl || isOwnOverlayEl(targetEl)) targetEl = el;

      var baseInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: x,
        clientY: y,
        screenX: window.screenX + x,
        screenY: window.screenY + y,
        pageX: window.scrollX + x,
        pageY: window.scrollY + y
      };

      try {
        targetEl.dispatchEvent(new PointerEvent('pointerover', Object.assign({}, baseInit, { pointerId: 1, isPrimary: true, pointerType: 'touch' })));
        targetEl.dispatchEvent(new MouseEvent('mouseover', baseInit));
        targetEl.dispatchEvent(new PointerEvent('pointermove', Object.assign({}, baseInit, { pointerId: 1, isPrimary: true, pointerType: 'touch' })));
      } catch (e) {}

      try {
        if (typeof window.Touch === 'function' && typeof window.TouchEvent === 'function') {
          var tStart = new Touch({
            identifier: Date.now(),
            target: targetEl,
            clientX: x,
            clientY: y,
            screenX: baseInit.screenX,
            screenY: baseInit.screenY,
            pageX: baseInit.pageX,
            pageY: baseInit.pageY,
            radiusX: 10,
            radiusY: 10,
            rotationAngle: 0,
            force: 1
          });
          targetEl.dispatchEvent(new TouchEvent('touchstart', {
            bubbles: true,
            cancelable: true,
            composed: true,
            view: window,
            touches: [tStart],
            targetTouches: [tStart],
            changedTouches: [tStart]
          }));
        }
        targetEl.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, baseInit, { button: 0, buttons: 1, pointerId: 1, isPrimary: true, pointerType: 'touch', width: 18, height: 18, pressure: 0.5 })));
        targetEl.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, baseInit, { button: 0, buttons: 1 })));
        if (typeof el.focus === 'function') el.focus({ preventScroll: true });
      } catch (e) {}

      var hold = Math.max(40, Number(holdDuration || 65));
      setTimeout(function () {
        try {
          if (typeof window.Touch === 'function' && typeof window.TouchEvent === 'function') {
            var tEnd = new Touch({
              identifier: Date.now(),
              target: targetEl,
              clientX: x,
              clientY: y,
              screenX: baseInit.screenX,
              screenY: baseInit.screenY,
              pageX: baseInit.pageX,
              pageY: baseInit.pageY,
              radiusX: 10,
              radiusY: 10,
              rotationAngle: 0,
              force: 0
            });
            targetEl.dispatchEvent(new TouchEvent('touchend', {
              bubbles: true,
              cancelable: true,
              composed: true,
              view: window,
              touches: [],
              targetTouches: [],
              changedTouches: [tEnd]
            }));
          }
          targetEl.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, baseInit, { button: 0, buttons: 0, pointerId: 1, isPrimary: true, pointerType: 'touch', width: 18, height: 18, pressure: 0 })));
          targetEl.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, baseInit, { button: 0, buttons: 0 })));
          if (typeof targetEl.click === 'function') targetEl.click();
          else el.click();
        } catch (e) {
          try { el.click(); } catch (err) {}
        } finally {
          if (typeof callback === 'function') callback();
        }
      }, hold);
    } catch (e) {
      try { el.click(); } catch (err) {}
      if (typeof callback === 'function') callback();
    }
  }

  function executeDoubleDomBet(color, amount, onDone) {
    if (Number(amount || 0) <= 0) {
      if (onDone) onDone(true);
      return;
    }
    var startTime = Date.now();
    var maxWait = 16000;
    var done = false;

    function attempt() {
      if (done || !state.isWorking) {
        if (!done && onDone) onDone(false);
        return;
      }
      var input = findAmountInput();
      var colorBtn = findColorButton(color);
      var betBtn = findBetActionButton();

      if (!input || !colorBtn || !betBtn) {
        if (Date.now() - startTime < maxWait) {
          setTimeout(attempt, 320);
        } else {
          if (onDone) onDone(false, 'Controles do Double não encontrados na tela');
        }
        return;
      }

      var bTxt = (betBtn.textContent || '').trim().toLowerCase();
      var isSpinning = bTxt.includes('girando') || bTxt.includes('esperando') || bTxt.includes('aguarde') ||
        betBtn.hasAttribute('disabled') || betBtn.disabled === true;
      if (isSpinning && Date.now() - startTime < 13000) {
        setTimeout(attempt, 260);
        return;
      }

      fillInputValue(input, amount);
      setTimeout(function () {
        if (!state.isWorking) { if (onDone) onDone(false); return; }
        var freshColor = findColorButton(color) || colorBtn;
        clickElementWithEvents(freshColor, 35, function () {
          setTimeout(function () {
            if (!state.isWorking) { if (onDone) onDone(false); return; }
            var freshBet = findBetActionButton() || betBtn;
            try {
              freshBet.removeAttribute('disabled');
              freshBet.disabled = false;
            } catch (e) {}
            done = true;
            clickElementWithEvents(freshBet, 40, function () {
              if (onDone) onDone(true);
            });
          }, 260);
        });
      }, 220);
    }

    setTimeout(attempt, 100);
  }

  function executeCrashDomBet(targetCashout, amount, onDone) {
    if (Number(amount || 0) <= 0) {
      if (onDone) onDone(true);
      return;
    }
    var mult = Number(targetCashout || 2.0).toFixed(2);
    var startTime = Date.now();
    var maxWait = 16000;

    function attempt() {
      if (!state.isWorking) {
        if (onDone) onDone(false);
        return;
      }
      var amountInput = findAmountInput();
      var cashoutInput = findCashoutInput();
      var betBtn = findBetActionButton();

      if (!amountInput || !betBtn) {
        if (Date.now() - startTime < maxWait) {
          setTimeout(attempt, 280);
        } else {
          if (onDone) onDone(false, 'Controles do Crash não encontrados na tela');
        }
        return;
      }

      var bTxt = (betBtn.textContent || '').trim().toLowerCase();
      if ((bTxt.includes('esperando') || bTxt.includes('aguarde') || betBtn.disabled) && Date.now() - startTime < 13000) {
        setTimeout(attempt, 260);
        return;
      }

      fillInputValue(amountInput, amount);
      setTimeout(function () {
        if (cashoutInput) fillInputValue(cashoutInput, mult);
        setTimeout(function () {
          var freshBet = findBetActionButton() || betBtn;
          try {
            freshBet.removeAttribute('disabled');
            freshBet.disabled = false;
          } catch (e) {}
          clickElementWithEvents(freshBet, 40, function () {
            if (onDone) onDone(true);
          });
        }, 200);
      }, 200);
    }

    setTimeout(attempt, 100);
  }

  // =========================================================================
  // CICLO DO ROBÔ + POLLING SUPABASE (1.5s)
  // =========================================================================
  function setStatus(text, tone) {
    state.statusText = text;
    state.statusTone = tone || 'neutral';
    updateLiveHeaderUI();
  }

  function formatColorLabel(c) {
    if (c === 'RED') return 'AMARELO';
    if (c === 'BLACK') return 'PRETO';
    if (c === 'WHITE') return 'BRANCO';
    return String(c || '');
  }

  function dispatchDoubleBet(targetColor, step, sequence, moduleId) {
    var factor = Math.pow(2, step);
    var stake = Number((state.baseValue * factor).toFixed(2));
    var whiteStake = (targetColor !== 'WHITE' && state.whiteProtection > 0)
      ? Number((state.whiteProtection * factor).toFixed(2))
      : 0;

    state.currentGale = step;
    state.pendingBet = {
      game: 'double',
      triggerRoundId: state.doubleHistory[0].id,
      lastRoundId: state.doubleHistory[0].id,
      targetColor: targetColor,
      step: step,
      stake: stake,
      whiteStake: whiteStake,
      sequence: sequence || [targetColor, targetColor, targetColor, targetColor, targetColor, targetColor],
      moduleId: moduleId
    };

    var msg = step === 0
      ? ('Entrada enviada: ' + formatColorLabel(targetColor) + ' (R$ ' + stake.toFixed(2) + ')')
      : ('Gale ' + step + ': ' + formatColorLabel(targetColor) + ' (R$ ' + stake.toFixed(2) + ')');
    setStatus(msg, step === 0 ? 'info' : 'warn');

    state.isBettingBusy = true;
    executeDoubleDomBet(targetColor, stake, function (ok, errMsg) {
      if (!ok) {
        state.isBettingBusy = false;
        if (errMsg) setStatus(errMsg, 'loss');
        return;
      }
      if (whiteStake > 0 && state.isWorking) {
        setTimeout(function () {
          executeDoubleDomBet('WHITE', whiteStake, function () {
            state.isBettingBusy = false;
          });
        }, 420);
      } else {
        state.isBettingBusy = false;
      }
    });
  }

  function dispatchCrashBet(targetCashout, step, moduleId) {
    var factor = Math.pow(2, step);
    var stake = Number((state.baseValue * factor).toFixed(2));

    state.currentGale = step;
    state.pendingBet = {
      game: 'crash',
      triggerRoundId: state.crashHistory[0].id,
      lastRoundId: state.crashHistory[0].id,
      targetCashout: targetCashout,
      step: step,
      stake: stake,
      moduleId: moduleId
    };

    var msg = step === 0
      ? ('Entrada enviada: ' + targetCashout.toFixed(2) + 'x (R$ ' + stake.toFixed(2) + ')')
      : ('Gale ' + step + ': ' + targetCashout.toFixed(2) + 'x (R$ ' + stake.toFixed(2) + ')');
    setStatus(msg, step === 0 ? 'info' : 'warn');

    state.isBettingBusy = true;
    executeCrashDomBet(targetCashout, stake, function (ok, errMsg) {
      state.isBettingBusy = false;
      if (!ok && errMsg) setStatus(errMsg, 'loss');
    });
  }

  function checkStops() {
    if (state.stopWin > 0 && state.sessionProfit >= state.stopWin) {
      stopBot('Stop Win atingido! 🏆', 'win');
      return true;
    }
    if (state.stopLoss > 0 && state.sessionProfit <= -Math.abs(state.stopLoss)) {
      stopBot('Stop Loss atingido! 🛑', 'loss');
      return true;
    }
    return false;
  }

  function processDoubleTick() {
    if (!state.isWorking || state.game !== 'double' || !state.doubleHistory.length || state.isBettingBusy) return;
    var latest = state.doubleHistory[0];

    // 1. Se existe aposta pendente, verifica se uma nova pedra saiu
    if (state.pendingBet && state.pendingBet.game === 'double') {
      if (latest.id === state.pendingBet.lastRoundId) return; // mesma pedra

      var pb = state.pendingBet;
      var hitTarget = (latest.color === pb.targetColor) || (pb.targetColor !== 'WHITE' && latest.color === 'WHITE');

      var betCost = pb.stake + (pb.whiteStake || 0);
      var payout = 0;
      if (pb.targetColor === 'WHITE') {
        if (latest.color === 'WHITE') payout = pb.stake * 14;
      } else {
        if (latest.color === pb.targetColor) payout += pb.stake * 2;
        if (latest.color === 'WHITE' && pb.whiteStake > 0) payout += pb.whiteStake * 14;
      }
      state.sessionProfit = Number((state.sessionProfit + (payout - betCost)).toFixed(2));
      state.lastEvaluatedRoundId = latest.id;

      if (hitTarget) {
        state.pendingBet = null;
        state.currentGale = 0;
        if (checkStops()) return;
        setStatus(latest.color === 'WHITE' ? 'Win no Branco! ⚪' : 'Win! ✅', 'win');
        // Avalia se já existe novo padrão imediato na mesma rodada ou aguarda
        var nextPred = evaluateDoubleModule(state.moduleId, state.doubleHistory, state.maxGales, 0);
        if (nextPred && nextPred.color && nextPred.step === 0) {
          setTimeout(function () {
            if (state.isWorking && !state.pendingBet) {
              dispatchDoubleBet(nextPred.color, 0, nextPred.sequence, state.moduleId);
            }
          }, 700);
        }
        return;
      }

      // Errou: verifica Gale
      var nextStep = pb.step + 1;
      if (nextStep <= state.maxGales) {
        var modPred = evaluateDoubleModule(pb.moduleId, state.doubleHistory, state.maxGales, nextStep);
        var nextColor = pb.sequence && pb.sequence[nextStep] ? pb.sequence[nextStep] : pb.targetColor;
        if (modPred && modPred.color && (pb.moduleId === 'IA_R10_FLUSH' || pb.moduleId === 'IA_COLUNA' || pb.moduleId === 'IA_ORBITAL' || pb.moduleId === 'IA_WHITE')) {
          nextColor = modPred.color;
        }
        if (checkStops()) return;
        dispatchDoubleBet(nextColor, nextStep, pb.sequence, pb.moduleId);
      } else {
        state.pendingBet = null;
        state.currentGale = 0;
        if (checkStops()) return;
        setStatus('Loss no ciclo • Aguardando padrão', 'loss');
      }
      return;
    }

    // 2. Sem aposta pendente: só avalia quando chega uma pedra nova após iniciar
    if (latest.id === state.lastEvaluatedRoundId) return;
    state.lastEvaluatedRoundId = latest.id;

    var pred = evaluateDoubleModule(state.moduleId, state.doubleHistory, state.maxGales, 0);
    if (pred && pred.color) {
      dispatchDoubleBet(pred.color, 0, pred.sequence, state.moduleId);
    } else {
      setStatus('Aguardando padrão...', 'neutral');
    }
  }

  function processCrashTick() {
    if (!state.isWorking || state.game !== 'crash' || !state.crashHistory.length || state.isBettingBusy) return;
    var latest = state.crashHistory[0];

    if (state.pendingBet && state.pendingBet.game === 'crash') {
      if (latest.id === state.pendingBet.lastRoundId) return;
      var pb = state.pendingBet;
      var win = latest.multiplier >= pb.targetCashout;
      var net = win ? (pb.stake * (pb.targetCashout - 1)) : -pb.stake;
      state.sessionProfit = Number((state.sessionProfit + net).toFixed(2));
      state.lastEvaluatedRoundId = latest.id;

      if (win) {
        state.pendingBet = null;
        state.currentGale = 0;
        if (checkStops()) return;
        setStatus('Win ' + latest.multiplier.toFixed(2) + 'x! ✅', 'win');
        return;
      }

      var nextStep = pb.step + 1;
      if (nextStep <= state.maxGales) {
        if (checkStops()) return;
        dispatchCrashBet(pb.targetCashout, nextStep, pb.moduleId);
      } else {
        state.pendingBet = null;
        state.currentGale = 0;
        if (checkStops()) return;
        setStatus('Loss ' + latest.multiplier.toFixed(2) + 'x • Aguardando padrão', 'loss');
      }
      return;
    }

    if (latest.id === state.lastEvaluatedRoundId) return;
    state.lastEvaluatedRoundId = latest.id;

    var sig = evaluateCrashModule(state.crashModuleId, state.crashHistory);
    if (sig && sig.targetCashout) {
      dispatchCrashBet(sig.targetCashout, 0, state.crashModuleId);
    } else {
      setStatus('Aguardando padrão...', 'neutral');
    }
  }

  async function pollSupabase() {
    if (state.isPollInFlight) return;
    if (!state.user) return;
    if (state.game === 'aviator') return;

    state.isPollInFlight = true;
    try {
      var isDouble = state.game === 'double';
      var table = isDouble ? 'blaze_double_oficial' : 'blaze_crash_oficial';
      var limit = isDouble ? 120 : 80;
      var url = SUPABASE_URL + '/rest/v1/' + table + '?select=*&order=created_at.desc&limit=' + limit;

      var res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_KEY
        }
      });

      if (res.ok) {
        var rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          if (isDouble) {
            var parsedD = rows.map(parseDoubleRow).filter(Boolean).sort(function (a, b) { return b.timestamp - a.timestamp; });
            if (parsedD.length > 0) {
              state.doubleHistory = parsedD;
              if (state.isWorking) processDoubleTick();
            }
          } else {
            var parsedC = rows.map(parseCrashRow).filter(Boolean).sort(function (a, b) { return b.timestamp - a.timestamp; });
            if (parsedC.length > 0) {
              state.crashHistory = parsedC;
              if (state.isWorking) processCrashTick();
            }
          }
          updateLiveHeaderUI();
        }
      }
    } catch (e) {
      // Ignora oscilações transitórias de rede mobile
    } finally {
      state.isPollInFlight = false;
    }
  }

  function startPollingLoop() {
    if (state.pollTimer) clearInterval(state.pollTimer);
    pollSupabase();
    state.pollTimer = setInterval(pollSupabase, 1500);
  }

  function startBot() {
    if (state.game === 'aviator') {
      setStatus('Aviator indisponível via bookmarklet (iframe cross-origin)', 'warn');
      return;
    }
    if (state.baseValue <= 0) {
      setStatus('Informe um Valor Base maior que R$ 0,00', 'loss');
      return;
    }
    saveConfig();
    state.isWorking = true;
    state.currentGale = 0;
    state.pendingBet = null;
    state.isBettingBusy = false;
    state.lastEvaluatedRoundId = null;
    requestWakeLock();
    setStatus('Aguardando padrão...', 'info');
    pollSupabase();
    render();
  }

  function stopBot(reason, tone) {
    state.isWorking = false;
    state.pendingBet = null;
    state.isBettingBusy = false;
    state.currentGale = 0;
    releaseWakeLock();
    setStatus(reason || 'Robô parado', tone || 'neutral');
    render();
  }

  // =========================================================================
  // ESTILOS CSS ISOLADOS (DARK / VERMELHO / DOURADO FLUSHTIME)
  // =========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + ROOT_ID + ', #' + ROOT_ID + ' * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }',
      '#' + ROOT_ID + ' { position: fixed; bottom: 0; left: 0; width: 100%; height: 48vh; z-index: 2147483647; background: linear-gradient(180deg, #111116 0%, #09090c 100%); color: #f4f4f5; border-top: 2px solid #F12C33; border-top-left-radius: 16px; border-top-right-radius: 16px; box-shadow: 0 -10px 35px rgba(0,0,0,0.85); display: flex; flex-direction: column; overflow: hidden; padding-bottom: env(safe-area-inset-bottom, 0px); pointer-events: auto; }',
      '#' + ROOT_ID + ' .ft-hdr { display: flex; align-items: center; justify-content: space-between; padding: 7px 12px; background: linear-gradient(90deg, rgba(241,44,51,0.18) 0%, rgba(245,196,67,0.08) 100%); border-bottom: 1px solid rgba(255,255,255,0.08); flex-shrink: 0; min-height: 38px; }',
      '#' + ROOT_ID + ' .ft-brand { display: flex; align-items: center; gap: 6px; font-weight: 900; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; }',
      '#' + ROOT_ID + ' .ft-brand-dot { width: 8px; height: 8px; border-radius: 50%; background: #F12C33; box-shadow: 0 0 8px #F12C33; }',
      '#' + ROOT_ID + ' .ft-brand-dot.working { background: #22c55e; box-shadow: 0 0 8px #22c55e; }',
      '#' + ROOT_ID + ' .ft-hdr-actions { display: flex; align-items: center; gap: 6px; }',
      '#' + ROOT_ID + ' .ft-btn-sm { background: rgba(255,255,255,0.08); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 4px 9px; font-size: 11px; font-weight: 700; cursor: pointer; }',
      '#' + ROOT_ID + ' .ft-btn-sm.gold { color: #F5C443; border-color: rgba(245,196,67,0.35); }',
      '#' + ROOT_ID + ' .ft-body { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 12px 10px; display: flex; flex-direction: column; gap: 7px; -webkit-overflow-scrolling: touch; }',
      '#' + ROOT_ID + ' .ft-login-box { display: flex; flex-direction: column; gap: 8px; max-width: 380px; width: 100%; margin: auto; }',
      '#' + ROOT_ID + ' .ft-lbl { font-size: 10px; font-weight: 800; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; display: block; }',
      '#' + ROOT_ID + ' .ft-inp, #' + ROOT_ID + ' .ft-sel { width: 100%; background: #18181f; color: #ffffff; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 6px 8px; font-size: 12px; font-weight: 700; outline: none; }',
      '#' + ROOT_ID + ' .ft-inp:focus, #' + ROOT_ID + ' .ft-sel:focus { border-color: #F5C443; }',
      '#' + ROOT_ID + ' .ft-tabs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; }',
      '#' + ROOT_ID + ' .ft-tab { background: #17171d; color: #a1a1aa; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 6px 4px; font-size: 11px; font-weight: 800; text-transform: uppercase; cursor: pointer; text-align: center; }',
      '#' + ROOT_ID + ' .ft-tab.active { background: linear-gradient(90deg, #F12C33 0%, #b91c1c 100%); color: #ffffff; border-color: #F5C443; }',
      '#' + ROOT_ID + ' .ft-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }',
      '#' + ROOT_ID + ' .ft-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }',
      '#' + ROOT_ID + ' .ft-status-card { background: #14141a; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 6px 8px; display: flex; flex-direction: column; gap: 5px; }',
      '#' + ROOT_ID + ' .ft-status-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; font-weight: 800; }',
      '#' + ROOT_ID + ' .ft-stones { display: flex; align-items: center; gap: 4px; overflow-x: auto; padding-bottom: 1px; }',
      '#' + ROOT_ID + ' .ft-stone { min-width: 22px; height: 22px; border-radius: 6px; font-size: 10px; font-weight: 900; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '#' + ROOT_ID + ' .ft-stone.RED { background: #F5C443; color: #111111; }',
      '#' + ROOT_ID + ' .ft-stone.BLACK { background: #27272a; color: #ffffff; border: 1px solid #52525b; }',
      '#' + ROOT_ID + ' .ft-stone.WHITE { background: #ffffff; color: #000000; }',
      '#' + ROOT_ID + ' .ft-chip { padding: 2px 6px; border-radius: 6px; font-size: 10px; font-weight: 900; background: #27272a; color: #e4e4e7; white-space: nowrap; }',
      '#' + ROOT_ID + ' .ft-chip.pink { background: rgba(236,72,153,0.22); color: #f472b6; border: 1px solid rgba(236,72,153,0.4); }',
      '#' + ROOT_ID + ' .ft-chip.green { background: rgba(34,197,94,0.2); color: #4ade80; border: 1px solid rgba(34,197,94,0.35); }',
      '#' + ROOT_ID + ' .ft-cta { width: 100%; border: none; border-radius: 10px; padding: 10px 12px; font-size: 13px; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; cursor: pointer; }',
      '#' + ROOT_ID + ' .ft-cta.start { background: linear-gradient(90deg, #F12C33 0%, #d97706 100%); color: #ffffff; box-shadow: 0 4px 16px rgba(241,44,51,0.35); }',
      '#' + ROOT_ID + ' .ft-cta.stop { background: #27272a; color: #fca5a5; border: 1px solid #ef4444; }',
      '#' + ROOT_ID + ' .ft-warn-box { background: rgba(245,196,67,0.12); border: 1px solid rgba(245,196,67,0.4); color: #fde68a; border-radius: 9px; padding: 8px; font-size: 11px; line-height: 1.35; font-weight: 600; }',
      '#' + ROOT_ID + ' .ft-err-box { background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.45); color: #fecaca; border-radius: 8px; padding: 6px 8px; font-size: 11px; font-weight: 700; }',
      '#' + PILL_ID + ' { position: fixed; bottom: 14px; right: 12px; z-index: 2147483647; background: linear-gradient(90deg, #121216 0%, #1f1215 100%); color: #ffffff; border: 1.5px solid #F5C443; border-radius: 999px; padding: 8px 14px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 11px; font-weight: 900; display: flex; align-items: center; gap: 8px; box-shadow: 0 6px 22px rgba(0,0,0,0.8); cursor: pointer; pointer-events: auto; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  // =========================================================================
  // RENDERIZAÇÃO DA INTERFACE MOBILE
  // =========================================================================
  function getToneColor(tone) {
    if (tone === 'win') return '#4ade80';
    if (tone === 'loss') return '#f87171';
    if (tone === 'warn') return '#F5C443';
    if (tone === 'info') return '#38bdf8';
    return '#d4d4d8';
  }

  function updateLiveHeaderUI() {
    var pill = document.getElementById(PILL_ID);
    if (pill) {
      var dotColor = state.isWorking ? '#22c55e' : '#F12C33';
      pill.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:' + dotColor + ';box-shadow:0 0 8px ' + dotColor + '"></span>' +
        '<span style="color:#F5C443">FLUSHTIME</span>' +
        '<span>' + formatBRL(state.sessionProfit) + '</span>' +
        '<span style="opacity:.75">▲</span>';
    }

    var stEl = document.getElementById('ft-live-status-msg');
    if (stEl) {
      stEl.textContent = state.statusText;
      stEl.style.color = getToneColor(state.statusTone);
    }
    var galeEl = document.getElementById('ft-live-gale');
    if (galeEl) {
      galeEl.textContent = 'G' + state.currentGale + '/' + state.maxGales;
    }
    var pnlEl = document.getElementById('ft-live-pnl');
    if (pnlEl) {
      pnlEl.textContent = formatBRL(state.sessionProfit);
      pnlEl.style.color = state.sessionProfit > 0 ? '#4ade80' : (state.sessionProfit < 0 ? '#f87171' : '#e4e4e7');
    }

    var stonesEl = document.getElementById('ft-live-stones');
    if (stonesEl) {
      if (state.game === 'double') {
        var sliceD = state.doubleHistory.slice(0, 10);
        stonesEl.innerHTML = sliceD.length
          ? sliceD.map(function (r) { return '<span class="ft-stone ' + r.color + '">' + r.number + '</span>'; }).join('')
          : '<span style="font-size:10px;color:#71717a;">Carregando pedras...</span>';
      } else if (state.game === 'crash') {
        var sliceC = state.crashHistory.slice(0, 8);
        stonesEl.innerHTML = sliceC.length
          ? sliceC.map(function (r) {
              var cls = r.multiplier >= 10 ? 'pink' : (r.multiplier >= 2 ? 'green' : '');
              return '<span class="ft-chip ' + cls + '">' + r.multiplier.toFixed(2) + 'x</span>';
            }).join('')
          : '<span style="font-size:10px;color:#71717a;">Carregando velas...</span>';
      } else {
        stonesEl.innerHTML = '<span style="font-size:10px;color:#F5C443;">Aviator indisponível no bookmarklet</span>';
      }
    }
  }

  function render() {
    injectStyles();

    var existingRoot = document.getElementById(ROOT_ID);
    var existingPill = document.getElementById(PILL_ID);
    if (existingRoot) existingRoot.remove();
    if (existingPill) existingPill.remove();

    if (state.minimized) {
      var pill = document.createElement('button');
      pill.id = PILL_ID;
      pill.type = 'button';
      pill.onclick = function () {
        state.minimized = false;
        render();
      };
      document.body.appendChild(pill);
      updateLiveHeaderUI();
      return;
    }

    var root = document.createElement('div');
    root.id = ROOT_ID;

    // Cabeçalho
    var hdr = document.createElement('div');
    hdr.className = 'ft-hdr';

    var brand = document.createElement('div');
    brand.className = 'ft-brand';
    brand.innerHTML = '<span class="ft-brand-dot ' + (state.isWorking ? 'working' : '') + '"></span>' +
      '<span style="color:#F5C443;">FLUSH</span><span style="color:#F12C33;">TIME</span>' +
      '<span style="color:#a1a1aa;font-size:10px;">MOBILE</span>';

    var actions = document.createElement('div');
    actions.className = 'ft-hdr-actions';

    if (state.user) {
      var btnLogout = document.createElement('button');
      btnLogout.type = 'button';
      btnLogout.className = 'ft-btn-sm';
      btnLogout.textContent = 'Sair';
      btnLogout.onclick = logoutUser;
      actions.appendChild(btnLogout);
    }

    var btnMin = document.createElement('button');
    btnMin.type = 'button';
    btnMin.className = 'ft-btn-sm gold';
    btnMin.textContent = 'Minimizar ▼';
    btnMin.onclick = function () {
      state.minimized = true;
      render();
    };
    actions.appendChild(btnMin);

    hdr.appendChild(brand);
    hdr.appendChild(actions);
    root.appendChild(hdr);

    // Corpo
    var body = document.createElement('div');
    body.className = 'ft-body';

    if (!state.user) {
      // TELA DE LOGIN FLUSHTIME
      var loginBox = document.createElement('form');
      loginBox.className = 'ft-login-box';
      loginBox.innerHTML = [
        '<div style="text-align:center;margin-bottom:2px;">',
        '  <div style="font-size:13px;font-weight:900;color:#F5C443;">LOGIN FLUSHTIME BOT</div>',
        '  <div style="font-size:10px;color:#a1a1aa;">Entre com sua conta autorizada FlushTime</div>',
        '</div>',
        state.loginError ? ('<div class="ft-err-box">' + state.loginError + '</div>') : '',
        '<div><label class="ft-lbl">E-mail</label><input id="ft-login-email" class="ft-inp" type="email" autocomplete="email" placeholder="seu@email.com" required /></div>',
        '<div><label class="ft-lbl">Senha</label><input id="ft-login-pass" class="ft-inp" type="password" autocomplete="current-password" placeholder="••••••••" required /></div>',
        '<button id="ft-login-submit" type="submit" class="ft-cta start">' + (state.loginLoading ? 'Autenticando...' : 'Entrar no Robô') + '</button>'
      ].join('');

      loginBox.onsubmit = async function (e) {
        e.preventDefault();
        if (state.loginLoading) return;
        var em = (document.getElementById('ft-login-email') || {}).value || '';
        var pw = (document.getElementById('ft-login-pass') || {}).value || '';
        state.loginLoading = true;
        state.loginError = '';
        render();
        try {
          var auth = await firebaseSignIn(em, pw);
          state.auth = auth;
          state.user = auth.user;
          state.loginLoading = false;

          var avail = getAvailableDoubleModules();
          if (!avail.some(function (m) { return m.id === state.moduleId; })) {
            state.moduleId = avail[0].id;
          }
          startPollingLoop();
          render();
        } catch (err) {
          state.loginLoading = false;
          state.loginError = (err && err.message) ? err.message : 'Falha ao fazer login.';
          render();
        }
      };

      body.appendChild(loginBox);
    } else {
      // PAINEL OPERACIONAL COMPACTO
      // 1. Seletor de Jogo
      var tabs = document.createElement('div');
      tabs.className = 'ft-tabs';
      [
        { id: 'double', label: '🟡 Double' },
        { id: 'crash', label: '📈 Crash' },
        { id: 'aviator', label: '✈️ Aviator' }
      ].forEach(function (g) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ft-tab' + (state.game === g.id ? ' active' : '');
        b.textContent = g.label;
        b.onclick = function () {
          if (state.isWorking && g.id !== state.game) {
            stopBot('Jogo alterado • Robô parado', 'neutral');
          }
          state.game = g.id;
          saveConfig();
          if (g.id !== 'aviator') pollSupabase();
          render();
        };
        tabs.appendChild(b);
      });
      body.appendChild(tabs);

      if (state.game === 'aviator') {
        var warn = document.createElement('div');
        warn.className = 'ft-warn-box';
        warn.innerHTML = '⚠️ <b>Aviator no Mobile (Cross-Origin):</b> O Aviator da Spribe roda dentro de um iframe de domínio externo bloqueado pelo navegador. Pelo bookmarklet no Chrome mobile você pode operar <b>Double</b> e <b>Crash</b> normalmente. Para Aviator automático no celular, use o Kiwi Browser + extensão FlushTime Operador BOT.';
        body.appendChild(warn);
      } else {
        // 2. Seletor de Módulo
        var modWrap = document.createElement('div');
        var modLbl = document.createElement('label');
        modLbl.className = 'ft-lbl';
        var isBasic = state.game === 'double' && isBasicRestrictedUser(state.user);
        modLbl.textContent = isBasic ? 'Módulo (Plano Básico: Fox e R10 Flush)' : 'Módulo de Estratégia';
        var modSel = document.createElement('select');
        modSel.className = 'ft-sel';
        modSel.disabled = state.isWorking;

        var list = state.game === 'double' ? getAvailableDoubleModules() : CRASH_MODULES;
        var currMod = state.game === 'double' ? state.moduleId : state.crashModuleId;
        if (!list.some(function (m) { return m.id === currMod; })) {
          currMod = list[0].id;
          if (state.game === 'double') state.moduleId = currMod;
          else state.crashModuleId = currMod;
        }
        list.forEach(function (m) {
          var opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = m.label;
          if (m.id === currMod) opt.selected = true;
          modSel.appendChild(opt);
        });
        modSel.onchange = function () {
          if (state.game === 'double') state.moduleId = modSel.value;
          else state.crashModuleId = modSel.value;
          saveConfig();
        };
        modWrap.appendChild(modLbl);
        modWrap.appendChild(modSel);
        body.appendChild(modWrap);

        // 3. Inputs Compactos
        var row1 = document.createElement('div');
        row1.className = 'ft-grid-3';

        row1.innerHTML = [
          '<div><label class="ft-lbl">Valor Base R$</label><input id="ft-cfg-base" class="ft-inp" type="number" step="0.1" min="0.1" value="' + state.baseValue + '" ' + (state.isWorking ? 'disabled' : '') + ' /></div>',
          '<div><label class="ft-lbl">Max Gales</label><select id="ft-cfg-gale" class="ft-sel" ' + (state.isWorking ? 'disabled' : '') + '>' +
            [0, 1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (state.maxGales === n ? ' selected' : '') + '>' + n + ' Gale' + (n === 1 ? '' : 's') + '</option>'; }).join('') +
          '</select></div>',
          '<div><label class="ft-lbl">Prot. Branco R$</label><input id="ft-cfg-white" class="ft-inp" type="number" step="0.1" min="0" value="' + state.whiteProtection + '" ' + ((state.isWorking || state.game !== 'double') ? 'disabled' : '') + ' /></div>'
        ].join('');
        body.appendChild(row1);

        var row2 = document.createElement('div');
        row2.className = 'ft-grid-2';
        row2.innerHTML = [
          '<div><label class="ft-lbl">Stop Win (R$)</label><input id="ft-cfg-win" class="ft-inp" type="number" step="1" min="0" value="' + state.stopWin + '" ' + (state.isWorking ? 'disabled' : '') + ' /></div>',
          '<div><label class="ft-lbl">Stop Loss (R$)</label><input id="ft-cfg-loss" class="ft-inp" type="number" step="1" min="0" value="' + state.stopLoss + '" ' + (state.isWorking ? 'disabled' : '') + ' /></div>'
        ].join('');
        body.appendChild(row2);

        // Listeners dos inputs
        setTimeout(function () {
          var bEl = document.getElementById('ft-cfg-base');
          var gEl = document.getElementById('ft-cfg-gale');
          var wEl = document.getElementById('ft-cfg-white');
          var swEl = document.getElementById('ft-cfg-win');
          var slEl = document.getElementById('ft-cfg-loss');
          if (bEl) bEl.onchange = function () { state.baseValue = Math.max(0.1, parseFloat(bEl.value) || 2); saveConfig(); };
          if (gEl) gEl.onchange = function () { state.maxGales = parseInt(gEl.value, 10) || 0; saveConfig(); updateLiveHeaderUI(); };
          if (wEl) wEl.onchange = function () { state.whiteProtection = Math.max(0, parseFloat(wEl.value) || 0); saveConfig(); };
          if (swEl) swEl.onchange = function () { state.stopWin = Math.max(0, parseFloat(swEl.value) || 0); saveConfig(); };
          if (slEl) slEl.onchange = function () { state.stopLoss = Math.max(0, parseFloat(slEl.value) || 0); saveConfig(); };
        }, 0);

        // 4. Display de Status ao Vivo
        var statusCard = document.createElement('div');
        statusCard.className = 'ft-status-card';
        statusCard.innerHTML = [
          '<div class="ft-status-top">',
          '  <span id="ft-live-status-msg" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>',
          '  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">',
          '    <span id="ft-live-gale" class="ft-chip"></span>',
          '    <span id="ft-live-pnl" style="font-weight:900;"></span>',
          '  </div>',
          '</div>',
          '<div id="ft-live-stones" class="ft-stones"></div>'
        ].join('');
        body.appendChild(statusCard);

        // 5. Botão Principal INICIAR TRABALHO / PARAR ROBÔ
        var cta = document.createElement('button');
        cta.type = 'button';
        cta.className = 'ft-cta ' + (state.isWorking ? 'stop' : 'start');
        cta.textContent = state.isWorking ? '⏹ PARAR ROBÔ' : '▶ INICIAR TRABALHO';
        cta.onclick = function () {
          if (state.isWorking) {
            stopBot('Robô parado pelo usuário', 'neutral');
          } else {
            // Sincroniza valores dos inputs antes de iniciar
            var bEl = document.getElementById('ft-cfg-base');
            var gEl = document.getElementById('ft-cfg-gale');
            var wEl = document.getElementById('ft-cfg-white');
            var swEl = document.getElementById('ft-cfg-win');
            var slEl = document.getElementById('ft-cfg-loss');
            if (bEl) state.baseValue = Math.max(0.1, parseFloat(bEl.value) || 2);
            if (gEl) state.maxGales = parseInt(gEl.value, 10) || 0;
            if (wEl) state.whiteProtection = Math.max(0, parseFloat(wEl.value) || 0);
            if (swEl) state.stopWin = Math.max(0, parseFloat(swEl.value) || 0);
            if (slEl) state.stopLoss = Math.max(0, parseFloat(slEl.value) || 0);
            startBot();
          }
        };
        body.appendChild(cta);
      }
    }

    root.appendChild(body);
    document.body.appendChild(root);
    updateLiveHeaderUI();
  }

  // =========================================================================
  // INICIALIZAÇÃO
  // =========================================================================
  loadSavedConfig();
  render();

  (async function bootstrap() {
    var session = await refreshSessionIfNeeded();
    if (session && session.user) {
      state.auth = session;
      state.user = session.user;
      var avail = getAvailableDoubleModules();
      if (!avail.some(function (m) { return m.id === state.moduleId; })) {
        state.moduleId = avail[0].id;
      }
      startPollingLoop();
      render();
    } else if (state.loginError) {
      render();
    }
  })();

  window.__FLUSHTIME_MOBILE__ = {
    expand: function () {
      state.minimized = false;
      render();
    },
    minimize: function () {
      state.minimized = true;
      render();
    },
    destroy: function () {
      stopBot('Encerrado', 'neutral');
      if (state.pollTimer) clearInterval(state.pollTimer);
      var r = document.getElementById(ROOT_ID);
      var p = document.getElementById(PILL_ID);
      var s = document.getElementById(STYLE_ID);
      if (r) r.remove();
      if (p) p.remove();
      if (s) s.remove();
      delete window.__FLUSHTIME_MOBILE__;
    }
  };
})();
