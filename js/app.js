// Monopoly Türkiye — Ana Uygulama & Arayüz Kontrolcüsü
import { COLOR_GROUPS, TOKENS, getBoardConfig, formatMoney } from './boards.js';
import {
  createInitialGameState,
  applyAction,
  computeBotAction,
  getPlayer,
  getCurrentPlayer,
  getPlayerOwnedTiles,
  hasMonopoly,
  calculateNetWorth,
  calculateRent,
  canBuildHouse,
  canSellHouse,
  canMortgage,
  canUnmortgage,
  groupHasAnyBuildings,
} from './engine.js';
import { RoomNetwork, getOrCreateClientId } from './net.js';
import { sfx } from './sfx.js';
import { renderLandmarkSvg, renderCenterEmblemSvg } from './landmarks.js';

// ================= UYGULAMA DURUMU =================
const app = {
  mode: 'local', // 'local' | 'online-host' | 'online-guest'
  network: null,
  clientId: getOrCreateClientId(),
  roomCode: null,

  // Lobby tercihleri
  hostEdition: 'izmir',
  localEdition: 'izmir',
  hostTokenId: TOKENS[0].id,
  guestTokenId: TOKENS[1].id,
  onlineRoster: [], // [{ clientId, id, slot, name, tokenId, emoji, color, isHost, isBot, connected }]
  localPlayers: [
    { name: 'Karakter 1', tokenIdx: 0, isBot: false },
    { name: 'Karakter 2', tokenIdx: 1, isBot: false },
  ],

  // Aktif oyun
  state: null,
  myPlayerId: null,     // Online modda sabit, lokal modda takip edilen oyuncu
  viewPlayerId: null,   // Mülklerim/Üst bar'da görüntülenen oyuncu
  lastEventSeq: 0,
  lastRollSeq: 0,
  lastMoveSeq: 0,
  animating: false,
  animatingPlayerId: null,
  animRunId: 0,
  displayDice: [1, 1],
  dicePhase: 'idle',    // 'idle' | 'rolling' | 'landed'
  diceBadgeTimer: null,
  lastKnownCash: {},
  zoomLevel: 0, // 0: Tam Ekran, 1: 1.5x, 2: 2x
  activeMobileTab: 'board', // board | wallet | players | log
  activeDesktopTab: 'wallet', // wallet | players | log
  botTimer: null,
  manualModal: null, // { type: 'deed'|'trade'|'menu', ... }
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

// ================= BAŞLATMA =================
function init() {
  renderTokenPicker('#host-token-grid', app.hostTokenId, (id) => { app.hostTokenId = id; });
  renderTokenPicker('#guest-token-grid', app.guestTokenId, (id) => { app.guestTokenId = id; });
  renderLocalPlayersEditor();
  bindLobbyEvents();
  bindGameEvents();
  checkUrlRoomParam();
  updateSoundButton();
}

function checkUrlRoomParam() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('oda');
  if (code) {
    switchLobbyTab('online-join');
    $('#join-code').value = code.toUpperCase().slice(0, 6);
    showToast(`Oda kodu (${code.toUpperCase()}) otomatik dolduruldu. Adını yazıp katıl!`);
  }
}

function showToast(msg, isError = false) {
  const wrap = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast${isError ? ' error' : ''}`;
  el.innerHTML = `
    <span class="toast-text">${escapeHtml(msg)}</span>
    <button type="button" class="toast-close" aria-label="Bildirimi Kapat" title="Kapat">✕</button>
  `;
  wrap.appendChild(el);

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(timer);
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s';
    setTimeout(() => el.remove(), 210);
  };

  el.querySelector('.toast-close').addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });
  el.addEventListener('click', dismiss);

  const timer = setTimeout(dismiss, 3000);
}

// ================= LOBBY UI =================
function switchLobbyTab(mode) {
  $$('.mode-tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('#panel-online-host').classList.toggle('hidden', mode !== 'online-host');
  $('#panel-online-join').classList.toggle('hidden', mode !== 'online-join');
  $('#panel-local').classList.toggle('hidden', mode !== 'local');
}

function renderTokenPicker(selector, selectedId, onPick) {
  const box = $(selector);
  box.innerHTML = '';
  TOKENS.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `token-choice${t.id === selectedId ? ' selected' : ''}`;
    btn.style.setProperty('--tok-color', t.color);
    btn.innerHTML = `<span class="t-emoji">${t.emoji}</span><span class="t-name">${t.label}</span>`;
    btn.addEventListener('click', () => {
      onPick(t.id);
      renderTokenPicker(selector, t.id, onPick);
    });
    box.appendChild(btn);
  });
}

function openLocalTokenPickerModal(playerIdx) {
  const lp = app.localPlayers[playerIdx];
  if (!lp) return;
  const backdrop = $('#modal-backdrop');
  const box = $('#modal-container');
  app.manualModal = { type: 'token-pick' };

  box.innerHTML = `
    <h3>✨ Karakter ${playerIdx + 1} Simgesi Seç</h3>
    <div class="token-grid" id="modal-token-grid" style="max-height:320px"></div>
    <button class="btn btn-secondary btn-block" id="btn-close-tok-modal">Kapat</button>
  `;

  const grid = $('#modal-token-grid');
  TOKENS.forEach((t, tIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `token-choice${lp.tokenIdx === tIdx ? ' selected' : ''}`;
    btn.style.setProperty('--tok-color', t.color);
    btn.innerHTML = `<span class="t-emoji">${t.emoji}</span><span class="t-name">${t.label}</span>`;
    btn.addEventListener('click', () => {
      lp.tokenIdx = tIdx;
      renderLocalPlayersEditor();
      app.manualModal = null;
      backdrop.classList.add('hidden');
    });
    grid.appendChild(btn);
  });

  $('#btn-close-tok-modal').addEventListener('click', () => {
    app.manualModal = null;
    backdrop.classList.add('hidden');
  });
  backdrop.classList.remove('hidden');
}

function renderLocalPlayersEditor() {
  const list = $('#local-players-list');
  list.innerHTML = '';
  app.localPlayers.forEach((lp, idx) => {
    const tok = TOKENS[lp.tokenIdx % TOKENS.length];
    const row = document.createElement('div');
    row.className = 'local-player-row';
    row.innerHTML = `
      <span class="slot-pill" style="background:${tok.color}">K${idx + 1}</span>
      <button type="button" class="local-token-cycle" style="border-color:${tok.color}" title="Simge Seç">${tok.emoji}</button>
      <input type="text" maxlength="16" value="${escapeHtml(lp.name)}" placeholder="Karakter ${idx + 1}" />
      ${lp.isBot ? '<span class="roster-tag">🤖 Bot</span>' : '<span class="roster-tag">👤</span>'}
      ${app.localPlayers.length > 2 ? '<button type="button" class="btn btn-danger btn-xs btn-rm">✕</button>' : ''}
    `;
    row.querySelector('.local-token-cycle').addEventListener('click', () => {
      openLocalTokenPickerModal(idx);
    });
    row.querySelector('input').addEventListener('input', (e) => {
      lp.name = e.target.value;
    });
    const rm = row.querySelector('.btn-rm');
    if (rm) {
      rm.addEventListener('click', () => {
        app.localPlayers.splice(idx, 1);
        renderLocalPlayersEditor();
      });
    }
    list.appendChild(row);
  });
}

function bindLobbyEvents() {
  $$('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchLobbyTab(btn.dataset.mode));
  });

  // Harita seçiciler
  $$('#host-edition-picker .edition-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.hostEdition = btn.dataset.edition;
      $$('#host-edition-picker .edition-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  $$('#local-edition-picker .edition-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.localEdition = btn.dataset.edition;
      $$('#local-edition-picker .edition-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Lokal oyuncu ekle
  $('#btn-local-add-human').addEventListener('click', () => {
    if (app.localPlayers.length >= 6) return showToast('En fazla 6 oyuncu eklenebilir.', true);
    const n = app.localPlayers.length + 1;
    app.localPlayers.push({ name: `Karakter ${n}`, tokenIdx: (n - 1) % TOKENS.length, isBot: false });
    renderLocalPlayersEditor();
  });
  $('#btn-local-add-bot').addEventListener('click', () => {
    if (app.localPlayers.length >= 6) return showToast('En fazla 6 oyuncu eklenebilir.', true);
    const n = app.localPlayers.length + 1;
    app.localPlayers.push({ name: `Bot ${n}`, tokenIdx: (n - 1) % TOKENS.length, isBot: true });
    renderLocalPlayersEditor();
  });

  // Lokal oyun başlat
  $('#btn-start-local-game').addEventListener('click', () => {
    const players = app.localPlayers.map((lp, i) => {
      const tok = TOKENS[lp.tokenIdx % TOKENS.length];
      return {
        id: `p${i + 1}`,
        name: lp.name.trim() || `Karakter ${i + 1}`,
        tokenId: tok.id,
        emoji: tok.emoji,
        color: tok.color,
        isBot: lp.isBot,
      };
    });
    const rules = {
      startBonus400: $('#local-rule-go400').checked,
      freeParkingJackpot: $('#local-rule-parking').checked,
    };
    app.mode = 'local';
    app.state = createInitialGameState({ edition: app.localEdition, players, rules });
    const firstHuman = app.state.players.find((p) => !p.isBot) || app.state.players[0];
    app.myPlayerId = firstHuman.id;
    app.viewPlayerId = firstHuman.id;
    enterGameScreen();
  });

  // Online Oda Kur
  $('#btn-create-room').addEventListener('click', handleCreateRoom);
  $('#btn-close-room').addEventListener('click', () => {
    app.network?.destroy();
    app.network = null;
    app.roomCode = null;
    $('#host-waiting-view').classList.add('hidden');
    $('#host-setup-view').classList.remove('hidden');
  });

  $('#btn-add-online-bot').addEventListener('click', () => {
    if (app.onlineRoster.length >= 6) return showToast('Oda dolu (maksimum 6 oyuncu).', true);
    const slot = app.onlineRoster.length + 1;
    const tok = pickUnusedToken();
    app.onlineRoster.push({
      clientId: `bot_${Date.now()}_${slot}`,
      id: `p${slot}`,
      slot,
      name: `Bot ${slot}`,
      tokenId: tok.id,
      emoji: tok.emoji,
      color: tok.color,
      isHost: false,
      isBot: true,
      connected: true,
    });
    broadcastLobby();
    renderOnlineRosters();
  });

  $('#btn-copy-link').addEventListener('click', async () => {
    const url = buildRoomShareUrl(app.roomCode);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Davet linki kopyalandı! WhatsApp veya mesajla gönder.');
    } catch {
      showToast(`Oda Kodu: ${app.roomCode}`);
    }
  });

  $('#btn-share-native').addEventListener('click', async () => {
    const url = buildRoomShareUrl(app.roomCode);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Monopoly Türkiye Odası',
          text: `Monopoly Türkiye oyunuma katıl! Oda Kodu: ${app.roomCode}`,
          url,
        });
      } catch (_) {}
    } else {
      $('#btn-copy-link').click();
    }
  });

  $('#btn-start-online-game').addEventListener('click', () => {
    if (app.onlineRoster.length < 2) return showToast('En az 2 oyuncu gerekli.', true);
    const rules = {
      startBonus400: $('#host-rule-go400').checked,
      freeParkingJackpot: $('#host-rule-parking').checked,
    };
    app.state = createInitialGameState({
      edition: app.hostEdition,
      players: app.onlineRoster.map((m) => ({
        id: m.id,
        name: m.name,
        tokenId: m.tokenId,
        emoji: m.emoji,
        color: m.color,
        isBot: m.isBot,
      })),
      rules,
    });
    app.myPlayerId = 'p1';
    app.viewPlayerId = 'p1';
    app.network.broadcast({ type: 'STATE', state: app.state });
    enterGameScreen();
  });

  // Online Odaya Katıl
  $('#btn-join-room').addEventListener('click', handleJoinRoom);
  $('#btn-leave-room').addEventListener('click', () => {
    app.network?.destroy();
    app.network = null;
    app.roomCode = null;
    $('#guest-waiting-view').classList.add('hidden');
    $('#guest-form-view').classList.remove('hidden');
  });
}

function buildRoomShareUrl(code) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?oda=${encodeURIComponent(code)}`;
}

function pickUnusedToken(preferredId = null) {
  const used = new Set(app.onlineRoster.map((m) => m.tokenId));
  if (preferredId && !used.has(preferredId)) {
    return TOKENS.find((t) => t.id === preferredId) || TOKENS[0];
  }
  return TOKENS.find((t) => !used.has(t.id)) || TOKENS[app.onlineRoster.length % TOKENS.length];
}

async function handleCreateRoom() {
  const btn = $('#btn-create-room');
  btn.disabled = true;
  btn.textContent = '⏳ Oda oluşturuluyor...';
  try {
    const net = new RoomNetwork({
      message: ({ conn, msg }) => handleHostMessage(conn, msg),
      guestDisconnect: ({ clientId }) => {
        const m = app.onlineRoster.find((x) => x.clientId === clientId);
        if (m) {
          m.connected = false;
          showToast(`${m.name} bağlantısı koptu. Aynı linkle tekrar katılabilir.`);
          if (!app.state) {
            broadcastLobby();
            renderOnlineRosters();
          }
        }
      },
      error: (errMsg) => showToast(errMsg, true),
    });

    const code = await net.createRoom();
    app.network = net;
    app.mode = 'online-host';
    app.roomCode = code;

    const tok = TOKENS.find((t) => t.id === app.hostTokenId) || TOKENS[0];
    const hostName = $('#host-name').value.trim() || 'Karakter 1';
    app.onlineRoster = [{
      clientId: app.clientId,
      id: 'p1',
      slot: 1,
      name: hostName,
      tokenId: tok.id,
      emoji: tok.emoji,
      color: tok.color,
      isHost: true,
      isBot: false,
      connected: true,
    }];

    $('#display-room-code').textContent = code;
    $('#display-room-link').textContent = buildRoomShareUrl(code);
    $('#host-setup-view').classList.add('hidden');
    $('#host-waiting-view').classList.remove('hidden');
    renderOnlineRosters();
    showToast(`Oda açıldı! Kod: ${code}`);
  } catch (err) {
    showToast(err.message || 'Oda kurulamadı.', true);
  } finally {
    btn.disabled = false;
    btn.textContent = '🚀 Canlı Oda Oluştur';
  }
}

async function handleJoinRoom() {
  const code = $('#join-code').value.trim().toUpperCase();
  if (code.length < 4) return showToast('Lütfen geçerli oda kodunu girin.', true);

  const btn = $('#btn-join-room');
  btn.disabled = true;
  btn.textContent = '⏳ Bağlanılıyor...';

  try {
    const name = $('#join-name').value.trim() || 'Oyuncu';
    const net = new RoomNetwork({
      message: ({ msg }) => handleGuestMessage(msg),
      status: ({ state }) => {
        if (state === 'disconnected' && app.state) {
          showToast('Oda sahibiyle bağlantı kesildi. Sayfayı yenileyip aynı oda koduyla yeniden bağlanabilirsiniz.', true);
        }
      },
      error: (errMsg) => showToast(errMsg, true),
    });

    const joinedCode = await net.joinRoom(code, {
      clientId: app.clientId,
      name,
      tokenId: app.guestTokenId,
    });
    app.network = net;
    app.mode = 'online-guest';
    app.roomCode = joinedCode;

    $('#guest-room-code').textContent = joinedCode;
    $('#guest-form-view').classList.add('hidden');
    $('#guest-waiting-view').classList.remove('hidden');
  } catch (err) {
    showToast(err.message || 'Odaya bağlanılamadı.', true);
  } finally {
    btn.disabled = false;
    btn.textContent = '🔗 Odaya Bağlan';
  }
}

function handleHostMessage(conn, msg) {
  if (!msg || !msg.type) return;

  if (msg.type === 'JOIN') {
    let existing = app.onlineRoster.find((m) => m.clientId === msg.clientId);
    if (existing) {
      existing.connected = true;
      conn.send({ type: 'WELCOME', playerId: existing.id, slot: existing.slot, edition: app.hostEdition });
      if (app.state) {
        conn.send({ type: 'STATE', state: app.state });
      } else {
        broadcastLobby();
        renderOnlineRosters();
      }
      showToast(`${existing.name} tekrar bağlandı!`);
      return;
    }

    if (app.state) {
      conn.send({ type: 'ERROR', message: 'Bu odada oyun zaten başlamış.' });
      return;
    }
    if (app.onlineRoster.length >= 6) {
      conn.send({ type: 'ERROR', message: 'Oda dolu (maksimum 6 oyuncu).' });
      return;
    }

    const slot = app.onlineRoster.length + 1;
    const tok = pickUnusedToken(msg.tokenId);
    const member = {
      clientId: msg.clientId,
      id: `p${slot}`,
      slot,
      name: (msg.name || '').trim() || `Karakter ${slot}`,
      tokenId: tok.id,
      emoji: tok.emoji,
      color: tok.color,
      isHost: false,
      isBot: false,
      connected: true,
    };
    app.onlineRoster.push(member);
    conn.send({ type: 'WELCOME', playerId: member.id, slot: member.slot, edition: app.hostEdition });
    broadcastLobby();
    renderOnlineRosters();
    showToast(`${member.emoji} ${member.name} (Karakter ${slot}) odaya katıldı!`);
    return;
  }

  if (msg.type === 'ACTION' && app.state) {
    const member = app.onlineRoster.find((m) => m.clientId === conn._clientId);
    if (!member) return;
    // Güvenlik: istemcinin playerId'sini host zorunlu kılar
    const safeAction = { ...msg.action, playerId: member.id };
    const res = applyAction(app.state, safeAction);
    if (!res.ok) {
      conn.send({ type: 'ERROR', message: res.error });
      return;
    }
    app.state = res.state;
    app.network.broadcast({ type: 'STATE', state: app.state });
    onStateUpdated();
  }
}

function handleGuestMessage(msg) {
  if (!msg || !msg.type) return;

  if (msg.type === 'WELCOME') {
    app.myPlayerId = msg.playerId;
    app.viewPlayerId = msg.playerId;
    showToast(`Odaya katıldın! Sen Karakter ${msg.slot} oyuncususun.`);
    return;
  }

  if (msg.type === 'LOBBY') {
    app.onlineRoster = msg.roster || [];
    renderOnlineRosters();
    return;
  }

  if (msg.type === 'STATE') {
    const firstEnter = !app.state;
    app.state = msg.state;
    if (firstEnter) {
      enterGameScreen();
    } else {
      onStateUpdated();
    }
    return;
  }

  if (msg.type === 'ERROR') {
    showToast(msg.message || 'İşlem başarısız.', true);
  }
}

function broadcastLobby() {
  app.network?.broadcast({ type: 'LOBBY', roster: app.onlineRoster, edition: app.hostEdition });
}

function renderOnlineRosters() {
  const renderList = (selector, canRemoveBot) => {
    const el = $(selector);
    if (!el) return;
    el.innerHTML = '';
    app.onlineRoster.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'roster-item';
      row.innerHTML = `
        <span class="slot-pill" style="background:${m.color}">K${m.slot}</span>
        <span class="roster-emoji">${m.emoji}</span>
        <span class="roster-name">${escapeHtml(m.name)}</span>
        <span class="roster-tag">${m.isHost ? '👑 Kurucu' : m.isBot ? '🤖 Bot' : m.connected ? '🟢 Bağlı' : '🔴 Koptu'}</span>
        ${canRemoveBot && m.isBot ? '<button type="button" class="btn btn-danger btn-xs btn-rm-bot">✕</button>' : ''}
      `;
      const rm = row.querySelector('.btn-rm-bot');
      if (rm) {
        rm.addEventListener('click', () => {
          app.onlineRoster.splice(idx, 1);
          // Slot numaralarını yeniden sırala
          app.onlineRoster.forEach((x, i) => { x.slot = i + 1; x.id = `p${i + 1}`; });
          broadcastLobby();
          renderOnlineRosters();
        });
      }
      el.appendChild(row);
    });
  };

  renderList('#host-roster-list', true);
  renderList('#guest-roster-list', false);

  const cnt = $('#host-player-count');
  if (cnt) cnt.textContent = String(app.onlineRoster.length);
  const startBtn = $('#btn-start-online-game');
  if (startBtn) {
    const ok = app.onlineRoster.length >= 2;
    startBtn.disabled = !ok;
    startBtn.textContent = ok
      ? `🎲 Oyunu Başlat (${app.onlineRoster.length} Oyuncu)`
      : '🎲 Oyunu Başlat (En az 2 oyuncu)';
  }
}

// ================= AKSİYON GÖNDERME =================
function dispatchAction(action) {
  if (!app.state) return;

  if (app.mode === 'online-guest') {
    const ok = app.network?.sendToHost({ type: 'ACTION', action });
    if (!ok) showToast('Oda sahibine bağlanılamıyor.', true);
    return;
  }

  // Host veya Lokal modda doğrudan motoru çalıştır
  const actorId = action.playerId || getActiveControlledPlayerId();
  const res = applyAction(app.state, { ...action, playerId: actorId });
  if (!res.ok) {
    showToast(res.error || 'Bu hamle şu an yapılamaz.', true);
    return;
  }
  app.state = res.state;
  if (app.mode === 'online-host') {
    app.network?.broadcast({ type: 'STATE', state: app.state });
  }
  onStateUpdated();
}

function getActiveControlledPlayerId() {
  if (app.mode !== 'local') return app.myPlayerId;
  // Lokal modda: açık artırma/borç/takas varsa ilgili insan oyuncu, yoksa görüntülenen veya aktif oyuncu
  const st = app.state;
  if (st.phase === 'auction' && st.auction) {
    const p = getPlayer(st, st.auction.turnBidderId);
    if (p && !p.isBot) return p.id;
  }
  if (st.phase === 'debt' && st.pendingDebt) {
    const p = getPlayer(st, st.pendingDebt.debtorId);
    if (p && !p.isBot) return p.id;
  }
  if (st.pendingTrade) {
    const p = getPlayer(st, st.pendingTrade.toId);
    if (p && !p.isBot) return p.id;
  }
  return app.viewPlayerId || getCurrentPlayer(st).id;
}

// ================= OYUN EKRANINA GEÇİŞ & GÜNCELLEME =================
function enterGameScreen() {
  $('#screen-lobby').classList.remove('active');
  $('#screen-game').classList.add('active');
  app.lastEventSeq = app.state.eventSeq || 0;
  app.lastRollSeq = app.state.rollSeq || 0;
  app.lastMoveSeq = app.state.moveSeq || 0;
  app.displayDice = [...app.state.dice];
  app.dicePhase = 'idle';
  app.animating = false;
  app.animatingPlayerId = null;
  app.lastKnownCash = {};
  app.state.players.forEach((p) => { app.lastKnownCash[p.id] = p.cash; });
  buildStaticBoardDOM();
  onStateUpdated();
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function onStateUpdated() {
  const st = app.state;
  if (!st) return;

  // Lokal modda birden fazla insan varsa sıra insan oyuncuya geçince görünümü otomatik takip et
  if (app.mode === 'local') {
    const cur = getCurrentPlayer(st);
    if (cur && !cur.isBot) {
      app.myPlayerId = cur.id;
      app.viewPlayerId = cur.id;
    }
  }

  // Bu güncellemede oluşan yeni olayları sırayla topla
  const feed = Array.isArray(st.eventFeed) ? st.eventFeed : [];
  const newEvents = feed.filter((ev) => ev.seq > app.lastEventSeq);
  if (st.eventSeq > app.lastEventSeq) {
    app.lastEventSeq = st.eventSeq;
  }

  const hasNewRoll = st.rollSeq !== app.lastRollSeq;
  const hasNewMove = st.moveSeq !== app.lastMoveSeq && Boolean(st.lastMove);
  app.lastRollSeq = st.rollSeq;
  app.lastMoveSeq = st.moveSeq;

  if (hasNewRoll || hasNewMove) {
    runTurnAnimationSequence({
      hasNewRoll,
      move: hasNewMove ? st.lastMove : null,
      newEvents,
    });
    return;
  }

  // Normal (zar/hareket dışı) güncellemeler
  renderAllGamePanels();
  processEventPopups(newEvents);
  scheduleBotIfNeeded();
}

function renderAllGamePanels() {
  renderTopBar(true);
  renderLocalSwitcher();
  renderBoardDynamic();
  renderWallet();
  renderPlayersTab();
  renderLogTab();
  renderActionDock();
  renderSystemModals();
}

async function runTurnAnimationSequence({ hasNewRoll, move, newEvents }) {
  const runId = ++app.animRunId;
  clearTimeout(app.botTimer);
  app.animating = true;

  // Mobilde kart/oyuncu sekmesindeyken zar atıldıysa animasyonu izlemek için tahtaya odaklanmak isteyebilir;
  // ancak kullanıcı bilerek cüzdanındaysa zorla kesmeyelim — kendi zar attıysa zaten Tahta'dadır.
  renderActionDock();
  renderTurnStrip();

  // 1) ZAR ATMA ANİMASYONU
  if (hasNewRoll && app.state) {
    app.dicePhase = 'rolling';
    sfx.dice();
    clearTimeout(app.diceBadgeTimer);

    const tumbleTicks = 8;
    for (let t = 0; t < tumbleTicks; t++) {
      if (app.animRunId !== runId || !app.state) return;
      app.displayDice = [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ];
      renderBoardCenter();
      await waitMs(75);
    }

    if (app.animRunId !== runId || !app.state) return;
    app.displayDice = [...app.state.dice];
    app.dicePhase = 'landed';
    const isDouble = app.state.dice[0] === app.state.dice[1];
    sfx.diceLand(isDouble);
    renderBoardCenter();

    app.diceBadgeTimer = setTimeout(() => {
      if (app.dicePhase === 'landed') {
        app.dicePhase = 'idle';
        renderBoardCenter();
      }
    }, 2400);

    await waitMs(280);
  }

  // 2) KARAKTER ADIM ADIM HAREKET + NEON BULUT İZİ
  let goEventShownDuringWalk = false;
  if (move && app.state) {
    const player = getPlayer(app.state, move.playerId);
    const fxLayer = $('#board-fx-layer');
    const boardVisible = fxLayer && fxLayer.offsetWidth > 0;

    if (player && boardVisible) {
      app.animatingPlayerId = player.id;
      renderBoardDynamic(); // Hareket eden karakterin statik piyonunu gizle

      const path = buildStepPath(move);
      const startPt = getTileCenter(move.from);
      const pawnEl = document.createElement('div');
      pawnEl.className = 'moving-pawn';
      pawnEl.style.setProperty('--neon', player.color);
      pawnEl.style.left = `${startPt.x}px`;
      pawnEl.style.top = `${startPt.y}px`;
      pawnEl.innerHTML = `<div class="moving-pawn-body">${player.emoji}</div>`;
      fxLayer.appendChild(pawnEl);

      // İlk konumda kısa bir parıltı
      spawnNeonCloudBurst(fxLayer, startPt.x, startPt.y, player.color, 3);
      await waitMs(70);

      let prevPt = startPt;
      for (let i = 0; i < path.length; i++) {
        if (app.animRunId !== runId || !app.state) {
          pawnEl.remove();
          return;
        }
        const tileId = path[i];
        const pt = getTileCenter(tileId);

        // Arkada neon bulut saç (önceki kare ve ara noktaya)
        const midX = (prevPt.x + pt.x) / 2;
        const midY = (prevPt.y + pt.y) / 2;
        spawnNeonCloudBurst(fxLayer, prevPt.x, prevPt.y, player.color, 2);
        spawnNeonCloudBurst(fxLayer, midX, midY, player.color, 3);

        // Karakteri sonraki kareye sıçrat
        pawnEl.classList.remove('hopping');
        void pawnEl.offsetWidth;
        pawnEl.classList.add('hopping');
        pawnEl.style.left = `${pt.x}px`;
        pawnEl.style.top = `${pt.y}px`;

        flashTileNeon(tileId, player.color);
        sfx.step(i);
        if (app.zoomLevel > 0) scrollBoardToTile(tileId);

        // Başlangıç noktasından tam geçerken +₺200 patlaması!
        if (tileId === 0 && move.passedGo && !goEventShownDuringWalk) {
          goEventShownDuringWalk = true;
          const goEv = newEvents.find((e) => e.type === 'go_bonus');
          if (goEv) showSingleEventPopup(goEv);
          else spawnBoardFloatDelta(0, `+${formatMoney(move.goBonus || 200)}`, true);
        }

        prevPt = pt;
        await waitMs(move.isJail ? 260 : 145);
      }

      // Varış karesinde final neon bulut halkası
      spawnNeonCloudBurst(fxLayer, prevPt.x, prevPt.y, player.color, 5);
      await waitMs(130);
      pawnEl.remove();
    }
  }

  if (app.animRunId !== runId || !app.state) return;

  // 3) FİNAL DURUMU VE POP-UP BİLDİRİMLERİ
  app.animating = false;
  app.animatingPlayerId = null;
  renderAllGamePanels();

  const remainingEvents = goEventShownDuringWalk
    ? newEvents.filter((e) => e.type !== 'go_bonus')
    : newEvents;
  processEventPopups(remainingEvents);
  scheduleBotIfNeeded();
}

function buildStepPath(move) {
  if (move.isJail) return [10];
  const path = [];
  let cur = move.from;
  const dir = move.isBackward ? -1 : 1;
  const maxSteps = Math.max(1, Math.min(move.steps || 1, 20));
  for (let i = 0; i < maxSteps; i++) {
    cur = (cur + dir + 40) % 40;
    path.push(cur);
    if (cur === move.to) break;
  }
  if (path[path.length - 1] !== move.to) {
    path.push(move.to);
  }
  return path;
}

function getTileCenter(tileId) {
  const board = $('#monopoly-board');
  const cell = $(`.board-tile[data-tile-id="${tileId}"]`);
  if (!board || !cell) return { x: 0, y: 0 };
  return {
    x: cell.offsetLeft + cell.offsetWidth / 2,
    y: cell.offsetTop + cell.offsetHeight / 2,
  };
}

function spawnNeonCloudBurst(fxLayer, x, y, color, count = 3) {
  if (!fxLayer) return;
  for (let i = 0; i < count; i++) {
    const cloud = document.createElement('span');
    cloud.className = 'neon-cloud';
    const size = 14 + Math.random() * 14;
    const angle = Math.random() * Math.PI * 2;
    const dist = 5 + Math.random() * 14;
    cloud.style.width = `${size}px`;
    cloud.style.height = `${size}px`;
    cloud.style.left = `${x + (Math.random() - 0.5) * 8}px`;
    cloud.style.top = `${y + (Math.random() - 0.5) * 8}px`;
    cloud.style.setProperty('--neon', color);
    cloud.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    cloud.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    fxLayer.appendChild(cloud);
    setTimeout(() => cloud.remove(), 760);
  }
}

function flashTileNeon(tileId, color) {
  const cell = $(`.board-tile[data-tile-id="${tileId}"]`);
  if (!cell) return;
  cell.style.setProperty('--trail-color', color);
  cell.classList.add('step-trail');
  setTimeout(() => cell.classList.remove('step-trail'), 420);
}

function spawnBoardFloatDelta(tileId, text, isPositive) {
  const fxLayer = $('#board-fx-layer');
  if (!fxLayer || fxLayer.offsetWidth === 0) return;
  const pt = getTileCenter(tileId);
  const el = document.createElement('div');
  el.className = `board-float-delta ${isPositive ? 'pos' : 'neg'}`;
  el.textContent = text;
  el.style.left = `${pt.x}px`;
  el.style.top = `${pt.y}px`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function spawnTopbarCashDelta(diff) {
  if (!diff) return;
  const wrap = $('.topbar-cash-wrap');
  if (!wrap) return;
  const isPos = diff > 0;
  wrap.classList.remove('pulse-gain', 'pulse-loss');
  void wrap.offsetWidth;
  wrap.classList.add(isPos ? 'pulse-gain' : 'pulse-loss');
  setTimeout(() => wrap.classList.remove('pulse-gain', 'pulse-loss'), 700);

  const badge = document.createElement('span');
  badge.className = `cash-float-delta ${isPos ? 'pos' : 'neg'}`;
  badge.textContent = `${isPos ? '+' : '-'}${formatMoney(Math.abs(diff))}`;
  wrap.appendChild(badge);
  setTimeout(() => badge.remove(), 1750);
}

function processEventPopups(events) {
  if (!events || events.length === 0) return;
  let delay = 0;
  events.forEach((ev) => {
    playEventSound(ev);
    if (['go_bonus', 'rent', 'buy', 'tax', 'cash', 'build', 'jail'].includes(ev.type)) {
      setTimeout(() => showSingleEventPopup(ev), delay);
      delay += 260;
    }
  });
}

function showSingleEventPopup(ev) {
  const st = app.state;
  if (!st || !ev) return;
  const me = getViewingPlayer();
  const meId = me?.id;
  const actor = ev.playerId ? getPlayer(st, ev.playerId) : null;

  let title = '';
  let sub = '';
  let amountText = '';
  let tone = 'neutral'; // gain | loss | neutral
  let amountClass = 'info';
  let avatarEmoji = actor?.emoji || '🎲';
  let avatarColor = actor?.color || '#eab308';

  if (ev.type === 'go_bonus') {
    const isMe = actor?.id === meId;
    title = isMe ? 'Başlangıçtan Geçtin! 🎉' : `${actor?.name || 'Oyuncu'} Başlangıçtan Geçti!`;
    sub = 'Başlangıç maaşı kasana eklendi';
    amountText = `+${formatMoney(ev.amount)}`;
    tone = 'gain';
    amountClass = 'pos';
    spawnBoardFloatDelta(0, amountText, true);
  } else if (ev.type === 'rent') {
    const owner = ev.creditorId ? getPlayer(st, ev.creditorId) : null;
    const propLabel = ev.tileName || 'arazi';
    if (owner && owner.id === meId) {
      // KULLANICININ İSTEDİĞİ ÖZEL KİRA BİLDİRİMİ!
      title = `${actor?.name || 'Bir oyuncu'} senin ${propLabel} mülküne uğradı!`;
      sub = 'Sana kira ödedi 🎉';
      amountText = `+${formatMoney(ev.amount)}`;
      tone = 'gain';
      amountClass = 'pos';
      spawnBoardFloatDelta(ev.tileId ?? actor?.position ?? 0, amountText, true);
    } else if (actor && actor.id === meId) {
      title = `${owner?.name || 'Rakibin'} ${propLabel} mülküne uğradın`;
      sub = 'Kira ödedin';
      amountText = `-${formatMoney(ev.amount)}`;
      tone = 'loss';
      amountClass = 'neg';
      spawnBoardFloatDelta(ev.tileId ?? actor?.position ?? 0, amountText, false);
    } else {
      title = `${actor?.name || ''} → ${owner?.name || ''}`;
      sub = `${propLabel} için kira ödedi`;
      amountText = `-${formatMoney(ev.amount)}`;
      tone = 'neutral';
      amountClass = 'neg';
      spawnBoardFloatDelta(ev.tileId ?? actor?.position ?? 0, `-${formatMoney(ev.amount)}`, false);
    }
  } else if (ev.type === 'buy') {
    const isMe = actor?.id === meId;
    const absAmt = Math.abs(ev.amount || 0);
    title = isMe ? `${ev.tileName || 'Mülk'} satın aldın! 🏡` : `${actor?.name || ''}, ${ev.tileName || 'mülk'} aldı`;
    sub = 'Tapu senedi cüzdana eklendi';
    amountText = `-${formatMoney(absAmt)}`;
    tone = 'neutral';
    amountClass = 'neg';
    if (ev.tileId != null) spawnBoardFloatDelta(ev.tileId, amountText, false);
  } else if (ev.type === 'tax' || ev.type === 'cash' || ev.type === 'build') {
    const amt = Number(ev.amount) || 0;
    if (!amt) return;
    const isPos = amt > 0;
    const isMe = actor?.id === meId;
    const label = ev.reason || ev.tileName || (isPos ? 'Para Kazandın' : 'Ödeme');
    title = isMe ? label : `${actor?.name || ''}: ${label}`;
    sub = isPos ? (isMe ? 'Bakiyene eklendi 💰' : 'Nakit kazandı') : (isMe ? 'Bakiyenden düşüldü' : 'Ödeme yaptı');
    amountText = `${isPos ? '+' : '-'}${formatMoney(Math.abs(amt))}`;
    tone = isPos ? 'gain' : 'loss';
    amountClass = isPos ? 'pos' : 'neg';
    if (ev.tileId != null) spawnBoardFloatDelta(ev.tileId, amountText, isPos);
  } else if (ev.type === 'jail') {
    const isMe = actor?.id === meId;
    title = isMe ? 'Kodese Düştün! 🚓' : `${actor?.name || ''} Kodese Girdi! 🚓`;
    sub = 'Çift zar atarak veya ₺50 kefaletle çıkabilirsin';
    amountText = 'KODES';
    tone = 'loss';
    amountClass = 'neg';
  } else {
    return;
  }

  const stack = $('#event-popup-stack');
  if (!stack) return;

  // En fazla 2 pop-up aynı anda ekranda dursun (tahtayı kapatmasın)
  while (stack.children.length >= 2) {
    stack.firstElementChild.remove();
  }

  const card = document.createElement('div');
  card.className = `event-popup ${tone}`;
  card.innerHTML = `
    <div class="ep-avatar" style="--ep-color:${avatarColor}">${avatarEmoji}</div>
    <div class="ep-body">
      <div class="ep-title">${escapeHtml(title)}</div>
      <div class="ep-sub">${escapeHtml(sub)}</div>
    </div>
    <div class="ep-amount ${amountClass}">${escapeHtml(amountText)}</div>
    <button type="button" class="ep-close" aria-label="Pop-up Kapat" title="Kapat">✕</button>
  `;
  stack.appendChild(card);

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(timer);
    card.classList.add('leaving');
    setTimeout(() => card.remove(), 260);
  };

  card.querySelector('.ep-close').addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });
  card.addEventListener('click', dismiss);

  const timer = setTimeout(dismiss, 3400);
}

function playEventSound(ev) {
  if (!ev) return;
  if (ev.type === 'buy') sfx.buy();
  else if (ev.type === 'go_bonus') sfx.cash(true);
  else if (ev.type === 'rent') {
    const me = getViewingPlayer();
    sfx.cash(ev.creditorId === me?.id);
  } else if (ev.type === 'tax') sfx.cash(false);
  else if (ev.type === 'cash') sfx.cash((ev.amount || 0) >= 0);
  else if (ev.type === 'card') sfx.card();
  else if (ev.type === 'jail') sfx.jail();
  else if (ev.type === 'build') sfx.build();
  else if (ev.type === 'win') sfx.win();
}

function scheduleBotIfNeeded() {
  clearTimeout(app.botTimer);
  if (!app.state || app.state.phase === 'gameover' || app.animating) return;
  if (app.mode === 'online-guest') return; // Botları sadece host/lokal yürütür

  const botAct = computeBotAction(app.state);
  if (botAct) {
    const delay = botAct.type === 'ROLL_DICE' ? 900 : 700;
    app.botTimer = setTimeout(() => {
      if (!app.state || app.animating) return;
      const latest = computeBotAction(app.state);
      if (latest) dispatchAction(latest);
    }, delay);
  }
}

// ================= TAHTA OLUŞTURMA (11x11) =================
function getTileGridPos(idx) {
  if (idx === 0) return { col: 11, row: 11, side: 'corner corner-go' };
  if (idx >= 1 && idx <= 9) return { col: 11 - idx, row: 11, side: 'side-bottom' };
  if (idx === 10) return { col: 1, row: 11, side: 'corner corner-jail' };
  if (idx >= 11 && idx <= 19) return { col: 1, row: 11 - (idx - 10), side: 'side-left' };
  if (idx === 20) return { col: 1, row: 1, side: 'corner corner-parking' };
  if (idx >= 21 && idx <= 29) return { col: 1 + (idx - 20), row: 1, side: 'side-top' };
  if (idx === 30) return { col: 11, row: 1, side: 'corner corner-gotojail' };
  return { col: 11, row: 1 + (idx - 30), side: 'side-right' };
}

function buildStaticBoardDOM() {
  const board = getBoardConfig(app.state.edition);
  const el = $('#monopoly-board');
  el.innerHTML = '';

  board.tiles.forEach((tile) => {
    const pos = getTileGridPos(tile.id);
    const cell = document.createElement('div');
    const isCorner = [0, 10, 20, 30].includes(tile.id);
    const hasColor = tile.type === 'street';
    cell.className = `board-tile ${isCorner ? 'tile-corner ' : ''}${pos.side}${hasColor ? ' has-color' : ''}`;
    cell.style.gridColumn = String(pos.col);
    cell.style.gridRow = String(pos.row);
    cell.dataset.tileId = String(tile.id);

    let iconHtml = '';
    if (tile.id === 0) iconHtml = '<span class="tile-icon">🏁</span>';
    else if (tile.id === 10) iconHtml = '<span class="tile-icon">⛓️</span>';
    else if (tile.id === 20) iconHtml = '<span class="tile-icon">🅿️</span>';
    else if (tile.id === 30) iconHtml = '<span class="tile-icon">🚓</span>';
    else if (tile.type === 'chance') iconHtml = '<span class="tile-icon">❓</span>';
    else if (tile.type === 'chest') iconHtml = '<span class="tile-icon">📦</span>';
    else if (tile.type === 'tax') iconHtml = '<span class="tile-icon">🧾</span>';
    else if (tile.icon) iconHtml = `<span class="tile-icon">${tile.icon}</span>`;

    const colorBarHtml = hasColor
      ? `<div class="tile-color-bar" style="background:${COLOR_GROUPS[tile.group].hex}" data-buildings="${tile.id}"></div>`
      : '';

    const priceText = tile.price ? `₺${tile.price}` : tile.amount ? `₺${tile.amount}` : tile.id === 0 ? '+₺200' : '';

    cell.innerHTML = `
      ${colorBarHtml}
      <div class="tile-owner-stripe" data-owner="${tile.id}"></div>
      <div class="tile-inner">
        <span class="tile-name">${escapeHtml(tile.short)}</span>
        ${iconHtml}
        ${priceText ? `<span class="tile-price">${priceText}</span>` : ''}
      </div>
      <div class="tile-pawns" data-pawns="${tile.id}"></div>
    `;

    cell.addEventListener('click', () => openDeedModal(tile.id));
    el.appendChild(cell);
  });

  // Merkez panel
  const center = document.createElement('div');
  center.className = 'board-center';
  center.id = 'board-center';
  el.appendChild(center);

  // Hareket & Neon Bulut FX Katmanı
  const fx = document.createElement('div');
  fx.className = 'board-fx-layer';
  fx.id = 'board-fx-layer';
  el.appendChild(fx);
}

function renderBoardDynamic() {
  const st = app.state;
  const cur = getCurrentPlayer(st);

  // Her kare için sahip, bina, ipotek ve piyon güncellemesi
  for (let id = 0; id < 40; id++) {
    const cell = $(`.board-tile[data-tile-id="${id}"]`);
    if (!cell) continue;
    const prop = st.properties[id];

    cell.classList.toggle('highlight-active', !app.animating && cur && !cur.bankrupt && cur.position === id);
    cell.classList.toggle('mortgaged', Boolean(prop?.mortgaged));

    // Sahip rengi şeridi
    const stripe = cell.querySelector(`[data-owner="${id}"]`);
    if (stripe) {
      const owner = prop?.ownerId ? getPlayer(st, prop.ownerId) : null;
      stripe.style.background = owner ? owner.color : 'transparent';
    }

    // Evler / Otel
    const bar = cell.querySelector(`[data-buildings="${id}"]`);
    if (bar && prop) {
      if (prop.houses === 5) {
        bar.innerHTML = '<span class="b-hotel" title="Otel"></span>';
      } else if (prop.houses > 0) {
        bar.innerHTML = '<span class="b-house"></span>'.repeat(prop.houses);
      } else {
        bar.innerHTML = '';
      }
    }

    // Piyonlar (şu an uçarak yürüyen piyon hariç)
    const pawnsBox = cell.querySelector(`[data-pawns="${id}"]`);
    if (pawnsBox) {
      const here = st.players.filter((p) => !p.bankrupt && p.position === id && p.id !== app.animatingPlayerId);
      pawnsBox.innerHTML = here
        .map((p) => {
          const isCur = p.id === cur?.id;
          return `<span class="pawn-chip${isCur ? ' current-pawn' : ''}" style="border-color:${p.color}" title="${escapeHtml(p.name)}">${p.emoji}</span>`;
        })
        .join('');
    }
  }

  renderBoardCenter();
  renderTurnStrip();
}

function renderDieHtml(val, isDouble, phase) {
  // 3x3 pip haritası (0..8)
  const map = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const on = new Set(map[val] || [4]);
  let pips = '';
  for (let i = 0; i < 9; i++) {
    pips += `<span class="pip${on.has(i) ? ' on' : ''}"></span>`;
  }
  const cls = phase === 'rolling'
    ? ' rolling-tumble'
    : phase === 'landed'
      ? ` land-pop${isDouble ? ' double-glow' : ''}`
      : isDouble ? ' double-glow' : '';
  return `<div class="die${cls}">${pips}</div>`;
}

function renderBoardCenter() {
  const center = $('#board-center');
  if (!center || !app.state) return;
  const st = app.state;
  const board = getBoardConfig(st.edition);
  const [d1, d2] = app.dicePhase === 'rolling' ? app.displayDice : st.dice;
  const isDouble = st.rollSeq > 0 && d1 === d2 && app.dicePhase !== 'rolling';
  const sum = d1 + d2;
  const showBadge = app.dicePhase === 'landed' && st.rollSeq > 0;

  center.innerHTML = `
    ${renderCenterEmblemSvg(st.edition)}

    <div class="center-top-row">
      <div class="deck-pill deck-chest">📦 KAMU FONU</div>
      <div class="deck-pill deck-chance">❓ ŞANS</div>
    </div>

    <div class="center-brand">
      <div class="center-logo">MONOPOLY</div>
      <div class="center-edition">${escapeHtml(board.subtitle)}</div>
      <div class="dice-stage">
        ${renderDieHtml(d1, isDouble, app.dicePhase)}
        ${renderDieHtml(d2, isDouble, app.dicePhase)}
        ${showBadge ? `<div class="dice-result-pill${isDouble ? ' is-double' : ''}">${isDouble ? `ÇİFT ZAR! ${sum}` : `${sum} GELDİ!`}</div>` : ''}
      </div>
    </div>

    <div class="center-bottom-row">
      <div class="bank-stock" title="Bankadaki kalan ev ve otel stoğu">
        <span>🏠 ${st.bankHouses}</span>
        <span>🏨 ${st.bankHotels}</span>
      </div>
      ${st.rules.freeParkingJackpot ? `<span class="pot-badge">🅿️ ${formatMoney(st.freeParkingPot)}</span>` : `<span>Tur #${st.turn}</span>`}
    </div>
  `;
}

function renderTurnStrip() {
  const st = app.state;
  const cur = getCurrentPlayer(st);
  const strip = $('#turn-strip');
  const txt = $('#turn-strip-text');
  const isMine = cur.id === getViewingPlayer().id && (app.mode !== 'online-guest' || cur.id === app.myPlayerId);

  strip.classList.toggle('my-turn', isMine && !cur.isBot);
  const board = getBoardConfig(st.edition);
  const tileName = board.tiles[cur.position]?.name || '';

  if (app.animating) {
    txt.textContent = app.dicePhase === 'rolling'
      ? `🎲 ${cur.emoji} ${cur.name} zar atıyor...`
      : `✨ ${cur.emoji} ${cur.name} ilerliyor...`;
  } else if (st.phase === 'gameover') {
    const win = getPlayer(st, st.winnerId);
    txt.textContent = `🏆 Şampiyon: ${win?.name || ''}!`;
  } else if (st.phase === 'auction' && st.auction) {
    const bidder = getPlayer(st, st.auction.turnBidderId);
    txt.textContent = `🔨 Açık Artırma (${st.auction.tileName}) — Teklif sırası: ${bidder?.name}`;
  } else {
    txt.textContent = `Sıra: K${cur.slot} ${cur.emoji} ${cur.name} • Konum: ${tileName}${cur.inJail ? ' (Kodeste)' : ''}`;
  }
}

// ================= ÜST BAR & KARAKTER GEÇİŞİ =================
function getViewingPlayer() {
  const st = app.state;
  return getPlayer(st, app.viewPlayerId) || getCurrentPlayer(st);
}

function renderTopBar(animateCashDelta = false) {
  const me = getViewingPlayer();
  const board = getBoardConfig(app.state.edition);
  const tile = board.tiles[me.position];
  const ownedCount = getPlayerOwnedTiles(app.state, me.id).length;

  const prevCash = app.lastKnownCash[me.id];
  if (animateCashDelta && typeof prevCash === 'number' && prevCash !== me.cash) {
    spawnTopbarCashDelta(me.cash - prevCash);
  }
  app.state.players.forEach((p) => { app.lastKnownCash[p.id] = p.cash; });

  $('#me-avatar').textContent = me.emoji;
  $('#me-avatar').style.borderColor = me.color;
  $('#me-slot-badge').textContent = `K${me.slot}`;
  $('#me-slot-badge').style.background = me.color;
  $('#me-name').textContent = me.name;
  $('#me-sub').textContent = `${tile.name}${me.inJail ? ' • 🔒 Kodeste' : ''} • ${ownedCount} tapu`;
  $('#me-cash').textContent = formatMoney(me.cash);

  $('#badge-my-props-m').textContent = String(ownedCount);
  $('#badge-my-props-d').textContent = String(ownedCount);
}

function renderLocalSwitcher() {
  const bar = $('#local-switcher');
  if (app.mode !== 'local') {
    bar.classList.add('hidden');
    return;
  }
  const humans = app.state.players.filter((p) => !p.isBot && !p.bankrupt);
  if (humans.length <= 1) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  const cur = getCurrentPlayer(app.state);
  bar.innerHTML = '';
  humans.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `switcher-pill${p.id === app.viewPlayerId ? ' viewing' : ''}${p.id === cur.id ? ' active-turn' : ''}`;
    btn.innerHTML = `<span>${p.emoji}</span><span>K${p.slot} ${escapeHtml(p.name)}</span><span>(${formatMoney(p.cash)})</span>`;
    btn.addEventListener('click', () => {
      app.viewPlayerId = p.id;
      renderTopBar();
      renderLocalSwitcher();
      renderWallet();
      renderActionDock();
    });
    bar.appendChild(btn);
  });
}

// ================= KİŞİSEL CÜZDAN & MÜLKLERİM SEKMESİ =================
function renderWallet() {
  const st = app.state;
  const me = getViewingPlayer();
  const board = getBoardConfig(st.edition);
  const ownedIds = getPlayerOwnedTiles(st, me.id);
  const netWorth = calculateNetWorth(st, me.id);
  const canControlMe = (app.mode === 'local' && !me.isBot) || me.id === app.myPlayerId;

  const defaultSlotLabel = `Karakter ${me.slot}`;
  const walletHeading = me.name.toLowerCase() === defaultSlotLabel.toLowerCase()
    ? defaultSlotLabel
    : `Karakter ${me.slot}: ${me.name}`;

  // Özet Kartı
  $('#wallet-summary').innerHTML = `
    <div class="ws-head">
      <div class="ws-user">
        <div class="ws-avatar" style="border-color:${me.color}">${me.emoji}</div>
        <div>
          <div style="font-weight:800;font-size:0.96rem;">${escapeHtml(walletHeading)}</div>
          <div style="font-size:0.74rem;color:var(--text-muted);">${app.roomCode ? `Oda: ${app.roomCode}` : board.title}</div>
        </div>
      </div>
      ${canControlMe && !me.bankrupt ? '<button class="btn btn-gold btn-xs" id="btn-wallet-trade">🤝 Takas Yap</button>' : ''}
    </div>

    <div class="ws-stats">
      <div class="ws-stat"><span>Nakit</span><strong style="color:#6ee7b7">${formatMoney(me.cash)}</strong></div>
      <div class="ws-stat"><span>Toplam Servet</span><strong>${formatMoney(netWorth)}</strong></div>
      <div class="ws-stat"><span>Tapu Sayısı</span><strong>${ownedIds.length}</strong></div>
    </div>

    ${me.jailFreeCards.length > 0 ? `
      <div class="jail-card-banner">
        <span>🎫 Kodesten Ücretsiz Çıkış Kartı</span>
        <strong>${me.jailFreeCards.length} Adet</strong>
      </div>
    ` : ''}
  `;

  const tradeBtn = $('#btn-wallet-trade');
  if (tradeBtn) tradeBtn.addEventListener('click', () => openTradeModal());

  // Sahip Olunan Tapu Kartları
  const cardsEl = $('#wallet-cards');
  if (ownedIds.length === 0) {
    cardsEl.innerHTML = `
      <div class="empty-wallet">
        Henüz satın aldığın bir mülk yok.<br/>
        Tahtada ilerleyip sahipsiz semt/şehir, istasyon veya idareleri satın aldığında tüm tapu senetlerin burada görünecek!
      </div>
    `;
    return;
  }

  cardsEl.innerHTML = '';
  ownedIds.forEach((tid) => {
    const tile = board.tiles[tid];
    const prop = st.properties[tid];
    const isStreet = tile.type === 'street';
    const grp = isStreet ? COLOR_GROUPS[tile.group] : null;
    const mono = isStreet && hasMonopoly(st, me.id, tile.group);
    const headerBg = grp ? grp.hex : tile.type === 'station' ? '#334155' : '#0f766e';
    const headerTxt = grp ? grp.text : '#ffffff';

    const curRent = tile.type === 'utility'
      ? (st.properties[12]?.ownerId === me.id && st.properties[28]?.ownerId === me.id ? 'Zar × 10' : 'Zar × 4')
      : formatMoney(calculateRent(st, tid, 7));

    const bldCheck = canControlMe ? canBuildHouse(st, me.id, tid) : { ok: false };
    const sellCheck = canControlMe ? canSellHouse(st, me.id, tid) : { ok: false };
    const mortCheck = canControlMe ? canMortgage(st, me.id, tid) : { ok: false };
    const unmortCheck = canControlMe ? canUnmortgage(st, me.id, tid) : { ok: false };

    const buildingsText = prop.houses === 5
      ? '🏨 1 Otel'
      : prop.houses > 0
        ? `🏠 ${prop.houses} Ev`
        : prop.mortgaged
          ? '🏦 İPOTEKLİ'
          : 'Arsa';

    const card = document.createElement('div');
    card.className = `deed-mini${prop.mortgaged ? ' is-mortgaged' : ''}`;
    card.innerHTML = `
      <div class="deed-mini-head" style="background:${headerBg};color:${headerTxt}">
        <span>${tile.icon ? tile.icon + ' ' : ''}${escapeHtml(tile.name)}</span>
        ${mono ? '<span class="monopoly-tag">★ TEKEL</span>' : `<span>${formatMoney(tile.price)}</span>`}
      </div>
      ${renderLandmarkSvg(st.edition, tid, true)}
      <div class="deed-mini-body">
        <div class="deed-mini-meta">
          <span>Durum: <strong>${buildingsText}</strong></span>
          <span>Güncel Kira: <strong style="color:#fef08a">${prop.mortgaged ? '₺0' : curRent}</strong></span>
        </div>
        <div class="deed-mini-actions">
          <button class="btn btn-secondary btn-xs" data-act="inspect">📄 Tapu</button>
          ${bldCheck.ok ? `<button class="btn btn-emerald btn-xs" data-act="build">+${prop.houses === 4 ? 'Otel' : 'Ev'} (${formatMoney(tile.houseCost)})</button>` : ''}
          ${sellCheck.ok ? `<button class="btn btn-secondary btn-xs" data-act="sell">-Bina (+${formatMoney(Math.floor(tile.houseCost / 2))})</button>` : ''}
          ${mortCheck.ok ? `<button class="btn btn-danger btn-xs" data-act="mortgage">İpotek (+${formatMoney(tile.mortgage)})</button>` : ''}
          ${prop.mortgaged && canControlMe ? `<button class="btn btn-gold btn-xs" data-act="unmortgage" ${unmortCheck.ok ? '' : 'disabled'}>Kaldır (-${formatMoney(Math.ceil(tile.mortgage * 1.1))})</button>` : ''}
        </div>
      </div>
    `;

    card.querySelector('[data-act="inspect"]').addEventListener('click', () => openDeedModal(tid));
    card.querySelector('[data-act="build"]')?.addEventListener('click', () => dispatchAction({ type: 'BUILD_HOUSE', playerId: me.id, tileId: tid }));
    card.querySelector('[data-act="sell"]')?.addEventListener('click', () => dispatchAction({ type: 'SELL_HOUSE', playerId: me.id, tileId: tid }));
    card.querySelector('[data-act="mortgage"]')?.addEventListener('click', () => dispatchAction({ type: 'MORTGAGE', playerId: me.id, tileId: tid }));
    card.querySelector('[data-act="unmortgage"]')?.addEventListener('click', () => dispatchAction({ type: 'UNMORTGAGE', playerId: me.id, tileId: tid }));

    cardsEl.appendChild(card);
  });
}

// ================= OYUNCULAR & GÜNLÜK SEKMELERİ =================
function renderPlayersTab() {
  const st = app.state;
  const board = getBoardConfig(st.edition);
  const cur = getCurrentPlayer(st);
  const me = getViewingPlayer();
  const list = $('#players-list');
  list.innerHTML = '';

  const sorted = [...st.players].sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return calculateNetWorth(st, b.id) - calculateNetWorth(st, a.id);
  });

  sorted.forEach((p) => {
    const owned = getPlayerOwnedTiles(st, p.id);
    const nw = calculateNetWorth(st, p.id);
    const tileName = board.tiles[p.position]?.name || '';
    const canTrade = !p.bankrupt && !me.bankrupt && p.id !== me.id && (app.mode === 'local' || me.id === app.myPlayerId);

    const el = document.createElement('div');
    el.className = `player-card${p.id === cur.id ? ' is-current' : ''}${p.bankrupt ? ' is-bankrupt' : ''}`;
    el.innerHTML = `
      <div class="pc-top">
        <div class="pc-avatar" style="border-color:${p.color}">${p.emoji}</div>
        <div class="pc-info">
          <div class="pc-name">
            <span class="slot-pill" style="background:${p.color}">K${p.slot}</span>
            <span>${escapeHtml(p.name)}</span>
            ${p.isBot ? '<span class="roster-tag">🤖</span>' : ''}
            ${p.id === cur.id && !p.bankrupt ? '<span class="roster-tag" style="color:#6ee7b7">SIRA</span>' : ''}
            ${p.inJail ? '<span class="roster-tag" style="color:#fca5a5">🔒 KODES</span>' : ''}
            ${p.bankrupt ? '<span class="roster-tag" style="color:#f87171">İFLAS</span>' : ''}
          </div>
          <div class="pc-pos">Konum: ${escapeHtml(tileName)} • ${owned.length} tapu${p.jailFreeCards.length ? ` • 🎫×${p.jailFreeCards.length}` : ''}</div>
        </div>
        <div class="pc-cash">
          <strong>${formatMoney(p.cash)}</strong>
          <small>Servet: ${formatMoney(nw)}</small>
        </div>
      </div>

      ${owned.length > 0 ? `
        <div class="pc-props">
          ${owned.map((tid) => {
            const t = board.tiles[tid];
            const prop = st.properties[tid];
            const bg = t.group ? COLOR_GROUPS[t.group].hex : t.type === 'station' ? '#475569' : '#0f766e';
            const fg = t.group ? COLOR_GROUPS[t.group].text : '#fff';
            const bld = prop.houses === 5 ? ' 🏨' : prop.houses > 0 ? ` 🏠${prop.houses}` : '';
            return `<span class="prop-dot-chip" data-inspect="${tid}" style="background:${bg};color:${fg};${prop.mortgaged ? 'opacity:0.5;text-decoration:line-through' : ''}">${escapeHtml(t.short)}${bld}</span>`;
          }).join('')}
        </div>
      ` : ''}

      ${canTrade ? `<button class="btn btn-secondary btn-xs btn-trade-target">🤝 ${escapeHtml(p.name)} ile Takas Teklif Et</button>` : ''}
    `;

    el.querySelectorAll('[data-inspect]').forEach((chip) => {
      chip.addEventListener('click', () => openDeedModal(Number(chip.dataset.inspect)));
    });
    el.querySelector('.btn-trade-target')?.addEventListener('click', () => openTradeModal(p.id));
    list.appendChild(el);
  });
}

function renderLogTab() {
  const list = $('#log-list');
  list.innerHTML = app.state.log
    .map((entry) => `
      <div class="log-item ${entry.type || 'info'}">
        <span class="log-time">${entry.time}</span>
        <span>${escapeHtml(entry.text)}</span>
      </div>
    `)
    .join('');
}

// ================= YAPIŞKAN AKSİYON ÇUBUĞU =================
function renderActionDock() {
  const dock = $('#action-dock');
  const st = app.state;
  const cur = getCurrentPlayer(st);
  const myControlledId = app.mode === 'local' ? (cur.isBot ? null : cur.id) : app.myPlayerId;
  const isMyTurn = cur.id === myControlledId && !cur.isBot;
  const board = getBoardConfig(st.edition);

  if (app.animating) {
    const label = app.dicePhase === 'rolling'
      ? `🎲 ${cur.emoji} ${cur.name} zar atıyor...`
      : `✨ ${cur.emoji} ${cur.name} tahtada ilerliyor...`;
    dock.innerHTML = `<div class="dock-info"><strong>${escapeHtml(label)}</strong></div>`;
    return;
  }

  if (st.phase === 'gameover') {
    const w = getPlayer(st, st.winnerId);
    dock.innerHTML = `
      <div class="dock-row">
        <button class="btn btn-gold" id="dock-new-game">🏆 ${escapeHtml(w?.name || 'Oyun Bitti')} Kazandı — Yeni Oyun</button>
      </div>
    `;
    $('#dock-new-game').addEventListener('click', returnToLobby);
    return;
  }

  // Borç Ödeme Durumu
  if (st.phase === 'debt' && st.pendingDebt) {
    const debtor = getPlayer(st, st.pendingDebt.debtorId);
    const isDebtorMe = debtor.id === (app.mode === 'local' ? debtor.id : app.myPlayerId) && !debtor.isBot;
    const canPay = debtor.cash >= st.pendingDebt.amount;
    if (isDebtorMe) {
      dock.innerHTML = `
        <div class="dock-decision-banner" style="border:1px solid #f87171">
          <span>⚠️ <strong>${escapeHtml(st.pendingDebt.reason)}</strong>: ${formatMoney(st.pendingDebt.amount)} borç</span>
          <span>Nakit: <strong>${formatMoney(debtor.cash)}</strong></span>
        </div>
        <div class="dock-row">
          <button class="btn btn-emerald" id="dock-pay-debt" ${canPay ? '' : 'disabled'}>💳 Borcu Öde (${formatMoney(st.pendingDebt.amount)})</button>
          <button class="btn btn-secondary" id="dock-go-wallet">🃏 Mülk Sat / İpotek</button>
          <button class="btn btn-danger" id="dock-bankrupt" style="flex:0.65">🏳️ İflas</button>
        </div>
      `;
      $('#dock-pay-debt').addEventListener('click', () => dispatchAction({ type: 'PAY_DEBT', playerId: debtor.id }));
      $('#dock-go-wallet').addEventListener('click', () => switchGameTab('wallet'));
      $('#dock-bankrupt').addEventListener('click', () => {
        if (confirm('İflas ilan etmek istediğine emin misin? Tüm mülklerin devredilecek.')) {
          dispatchAction({ type: 'DECLARE_BANKRUPTCY', playerId: debtor.id });
        }
      });
    } else {
      dock.innerHTML = `<div class="dock-info">⏳ ${escapeHtml(debtor.name)}, ${formatMoney(st.pendingDebt.amount)} borcunu çözmeye çalışıyor...</div>`;
    }
    return;
  }

  // Sıra bende değilse
  if (!isMyTurn) {
    const label = cur.isBot ? `🤖 ${cur.name} hamlesini düşünüyor...` : `⏳ Sıra ${cur.emoji} ${cur.name} (Karakter ${cur.slot}) oyuncusunda...`;
    dock.innerHTML = `
      <div class="dock-info">
        <span>${escapeHtml(label)}</span>
        <button class="btn btn-secondary btn-xs" id="dock-quick-wallet">🃏 Mülklerim</button>
        <button class="btn btn-gold btn-xs" id="dock-quick-trade">🤝 Takas</button>
      </div>
    `;
    $('#dock-quick-wallet').addEventListener('click', () => switchGameTab('wallet'));
    $('#dock-quick-trade').addEventListener('click', () => openTradeModal());
    return;
  }

  // Sıra bende: Zar Atma / Kodes
  if (st.phase === 'roll') {
    if (cur.inJail) {
      dock.innerHTML = `
        <div class="dock-decision-banner">
          <span>🔒 Kodestesin (Deneme ${cur.jailTurns + 1}/3)</span>
          <span>Çift zar at veya kefalet öde</span>
        </div>
        <div class="dock-row">
          <button class="btn btn-primary" id="dock-roll">🎲 Çift Zar Dene</button>
          <button class="btn btn-gold" id="dock-jail-pay" ${cur.cash < 50 ? 'disabled' : ''}>🔓 ₺50 Öde</button>
          ${cur.jailFreeCards.length > 0 ? '<button class="btn btn-emerald" id="dock-jail-card">🎫 Kart Kullan</button>' : ''}
        </div>
      `;
      $('#dock-roll').addEventListener('click', () => dispatchAction({ type: 'ROLL_DICE', playerId: cur.id }));
      $('#dock-jail-pay').addEventListener('click', () => dispatchAction({ type: 'JAIL_PAY', playerId: cur.id }));
      $('#dock-jail-card')?.addEventListener('click', () => dispatchAction({ type: 'JAIL_USE_CARD', playerId: cur.id }));
      return;
    }

    dock.innerHTML = `
      <div class="dock-row">
        <button class="btn btn-primary btn-lg" id="dock-roll">🎲 ZAR AT (${escapeHtml(cur.name)})</button>
        <button class="btn btn-secondary" id="dock-trade" style="flex:0.42">🤝 Takas</button>
      </div>
    `;
    $('#dock-roll').addEventListener('click', () => dispatchAction({ type: 'ROLL_DICE', playerId: cur.id }));
    $('#dock-trade').addEventListener('click', () => openTradeModal());
    return;
  }

  // Satın Alma Kararı
  if (st.phase === 'decision') {
    const tile = board.tiles[cur.position];
    const canBuy = cur.cash >= tile.price;
    const badgeColor = tile.group ? COLOR_GROUPS[tile.group].hex : '#475569';
    dock.innerHTML = `
      <div class="dock-decision-banner">
        <span style="display:flex;align-items:center;gap:7px">
          <span style="width:12px;height:12px;border-radius:3px;background:${badgeColor};display:inline-block"></span>
          <strong>${escapeHtml(tile.name)}</strong>
        </span>
        <button class="btn btn-ghost btn-xs" id="dock-inspect-tile">📄 Tapu Detayı</button>
      </div>
      <div class="dock-row">
        <button class="btn btn-emerald" id="dock-buy" ${canBuy ? '' : 'disabled'}>🏠 Satın Al (${formatMoney(tile.price)})</button>
        <button class="btn btn-gold" id="dock-auction">🔨 Açık Artırma</button>
      </div>
    `;
    $('#dock-inspect-tile').addEventListener('click', () => openDeedModal(tile.id));
    $('#dock-buy').addEventListener('click', () => dispatchAction({ type: 'BUY_PROPERTY', playerId: cur.id }));
    $('#dock-auction').addEventListener('click', () => dispatchAction({ type: 'START_AUCTION', playerId: cur.id }));
    return;
  }

  // Tur Sonu
  if (st.phase === 'end_turn') {
    const again = st.canRollAgain && !cur.inJail;
    dock.innerHTML = `
      <div class="dock-row">
        <button class="btn ${again ? 'btn-primary' : 'btn-emerald'} btn-lg" id="dock-end-turn">
          ${again ? '🎲 ÇİFT ZAR! Tekrar Zar At' : '✅ Turu Bitir'}
        </button>
        <button class="btn btn-secondary" id="dock-wallet-btn" style="flex:0.45">🃏 Mülkler</button>
        <button class="btn btn-gold" id="dock-trade-btn" style="flex:0.4">🤝 Takas</button>
      </div>
    `;
    $('#dock-end-turn').addEventListener('click', () => dispatchAction({ type: 'END_TURN', playerId: cur.id }));
    $('#dock-wallet-btn').addEventListener('click', () => switchGameTab('wallet'));
    $('#dock-trade-btn').addEventListener('click', () => openTradeModal());
    return;
  }

  dock.innerHTML = `<div class="dock-info">Oyun devam ediyor...</div>`;
}

// ================= MODALLAR (KART, AÇIK ARTIRMA, TAKAS, TAPU, MENÜ) =================
function renderSystemModals() {
  const st = app.state;
  const backdrop = $('#modal-backdrop');
  const box = $('#modal-container');

  // 1. Oyun Bitti Modalı
  if (st.phase === 'gameover') {
    const win = getPlayer(st, st.winnerId);
    box.innerHTML = `
      <div style="text-align:center;padding:10px 4px">
        <div style="font-size:3.2rem">🏆</div>
        <h2 style="font-size:1.55rem;margin-top:4px;color:var(--accent-gold)">MONOPOLY ŞAMPİYONU!</h2>
        <p style="font-size:1.15rem;font-weight:800;margin:8px 0">${win?.emoji || ''} ${escapeHtml(win?.name || '')}</p>
        <p style="font-size:0.85rem;color:var(--text-muted)">Toplam Servet: <strong>${formatMoney(calculateNetWorth(st, win?.id))}</strong> • Toplam Tur: ${st.turn}</p>
      </div>
      <button class="btn btn-primary btn-lg btn-block" id="modal-win-restart">🎲 Yeni Oyun Kur</button>
    `;
    $('#modal-win-restart').addEventListener('click', returnToLobby);
    backdrop.classList.remove('hidden');
    return;
  }

  // 2. Şans / Kamu Fonu Kartı Modalı
  if (st.phase === 'card' && st.activeCard) {
    const { deck, card, playerId } = st.activeCard;
    const p = getPlayer(st, playerId);
    const canAck = (app.mode === 'local' && !p.isBot) || playerId === app.myPlayerId;
    const isChance = deck === 'chance';
    box.innerHTML = `
      <div class="event-card-box ${isChance ? 'chance' : 'chest'}">
        <div class="event-card-icon">${isChance ? '❓' : '📦'}</div>
        <div class="event-card-title">${isChance ? 'ŞANS KARTI' : 'KAMU FONU'}</div>
        <div class="event-card-text">${escapeHtml(card.text)}</div>
      </div>
      <div style="text-align:center;font-size:0.8rem;color:var(--text-muted)">Kartı çeken: <strong>${p.emoji} ${escapeHtml(p.name)}</strong></div>
      ${canAck
        ? '<button class="btn btn-primary btn-lg btn-block" id="modal-ack-card">Tamam, Uygula</button>'
        : '<div class="hint-text">Oyuncunun kartı onaylaması bekleniyor...</div>'}
    `;
    $('#modal-ack-card')?.addEventListener('click', () => dispatchAction({ type: 'ACKNOWLEDGE_CARD', playerId }));
    backdrop.classList.remove('hidden');
    return;
  }

  // 3. Açık Artırma Modalı
  if (st.phase === 'auction' && st.auction) {
    const auc = st.auction;
    const board = getBoardConfig(st.edition);
    const tile = board.tiles[auc.tileId];
    const bidder = getPlayer(st, auc.turnBidderId);
    const highP = auc.highestBidderId ? getPlayer(st, auc.highestBidderId) : null;
    const canBid = (app.mode === 'local' && !bidder.isBot) || bidder.id === app.myPlayerId;
    const minBid = Math.max(10, auc.highestBid + 10);
    const bg = tile.group ? COLOR_GROUPS[tile.group].hex : '#334155';
    const fg = tile.group ? COLOR_GROUPS[tile.group].text : '#fff';

    box.innerHTML = `
      <div style="text-align:center">
        <div style="display:inline-block;padding:4px 12px;border-radius:8px;background:${bg};color:${fg};font-weight:800;font-size:0.9rem;margin-bottom:6px">
          🔨 AÇIK ARTIRMA: ${escapeHtml(tile.name)}
        </div>
        <div style="font-size:0.78rem;color:var(--text-muted)">Liste Fiyatı: ${formatMoney(tile.price)}</div>
      </div>

      ${renderLandmarkSvg(st.edition, tile.id, true) ? `<div class="auction-landmark-wrap">${renderLandmarkSvg(st.edition, tile.id, true)}</div>` : ''}

      <div class="auction-bid-box">
        <div style="font-size:0.74rem;color:var(--text-muted)">EN YÜKSEK TEKLİF</div>
        <div class="auction-current-bid">${auc.highestBid > 0 ? formatMoney(auc.highestBid) : 'Henüz yok'}</div>
        <div style="font-size:0.8rem;color:#6ee7b7">${highP ? `${highP.emoji} ${escapeHtml(highP.name)}` : 'İlk teklifi ver!'}</div>
      </div>

      <div style="text-align:center;font-size:0.86rem;font-weight:700">
        Sıradaki Teklifçi: <span style="color:var(--accent-gold)">${bidder.emoji} ${escapeHtml(bidder.name)}</span> (${formatMoney(bidder.cash)})
      </div>

      ${canBid ? `
        <div class="dock-row">
          <button class="btn btn-emerald btn-sm" id="auc-b10" ${bidder.cash < minBid ? 'disabled' : ''}>${formatMoney(minBid)}</button>
          <button class="btn btn-emerald btn-sm" id="auc-b50" ${bidder.cash < Math.max(50, auc.highestBid + 50) ? 'disabled' : ''}>${formatMoney(Math.max(50, auc.highestBid + 50))}</button>
          <button class="btn btn-emerald btn-sm" id="auc-b100" ${bidder.cash < Math.max(100, auc.highestBid + 100) ? 'disabled' : ''}>${formatMoney(Math.max(100, auc.highestBid + 100))}</button>
        </div>
        <button class="btn btn-danger btn-block" id="auc-pass">❌ Pas Geç</button>
      ` : `<div class="hint-text">⏳ ${escapeHtml(bidder.name)} karar veriyor...</div>`}
    `;

    $('#auc-b10')?.addEventListener('click', () => dispatchAction({ type: 'AUCTION_BID', playerId: bidder.id, amount: minBid }));
    $('#auc-b50')?.addEventListener('click', () => dispatchAction({ type: 'AUCTION_BID', playerId: bidder.id, amount: Math.max(50, auc.highestBid + 50) }));
    $('#auc-b100')?.addEventListener('click', () => dispatchAction({ type: 'AUCTION_BID', playerId: bidder.id, amount: Math.max(100, auc.highestBid + 100) }));
    $('#auc-pass')?.addEventListener('click', () => dispatchAction({ type: 'AUCTION_PASS', playerId: bidder.id }));
    backdrop.classList.remove('hidden');
    return;
  }

  // 4. Gelen Takas Teklifi Modalı
  if (st.pendingTrade) {
    const tr = st.pendingTrade;
    const fromP = getPlayer(st, tr.fromId);
    const toP = getPlayer(st, tr.toId);
    const board = getBoardConfig(st.edition);
    const isTargetMe = (app.mode === 'local' && !toP.isBot) || toP.id === app.myPlayerId;
    const isSenderMe = (app.mode === 'local' && !fromP.isBot) || fromP.id === app.myPlayerId;

    const listItems = (cash, props, jailC) => {
      const lines = [];
      if (cash > 0) lines.push(`💵 ${formatMoney(cash)}`);
      props.forEach((tid) => lines.push(`🏠 ${board.tiles[tid].name}`));
      if (jailC > 0) lines.push(`🎫 ${jailC}× Kodesten Çıkış Kartı`);
      return lines.length ? lines.map((l) => `<div>${escapeHtml(l)}</div>`).join('') : '<div style="opacity:0.5">Yok</div>';
    };

    box.innerHTML = `
      <h3 style="text-align:center">🤝 Takas Teklifi</h3>
      <div class="trade-columns">
        <div class="trade-col">
          <h4>${fromP.emoji} ${escapeHtml(fromP.name)} Veriyor:</h4>
          <div style="font-size:0.84rem;display:flex;flex-direction:column;gap:4px">${listItems(tr.offerCash, tr.offerProps, tr.offerJailCards)}</div>
        </div>
        <div class="trade-col">
          <h4>${toP.emoji} ${escapeHtml(toP.name)} Veriyor:</h4>
          <div style="font-size:0.84rem;display:flex;flex-direction:column;gap:4px">${listItems(tr.requestCash, tr.requestProps, tr.requestJailCards)}</div>
        </div>
      </div>
      ${isTargetMe ? `
        <div class="dock-row">
          <button class="btn btn-emerald" id="tr-accept">✅ Kabul Et</button>
          <button class="btn btn-danger" id="tr-reject">❌ Reddet</button>
        </div>
      ` : isSenderMe ? `
        <div class="hint-text">⏳ ${escapeHtml(toP.name)} yanıtı bekleniyor...</div>
        <button class="btn btn-ghost btn-sm btn-block" id="tr-cancel">Teklifi Geri Çek</button>
      ` : `<div class="hint-text">⏳ ${escapeHtml(fromP.name)} ⇄ ${escapeHtml(toP.name)} takas görüşmesi sürüyor...</div>`}
    `;

    $('#tr-accept')?.addEventListener('click', () => dispatchAction({ type: 'RESPOND_TRADE', playerId: toP.id, accept: true }));
    $('#tr-reject')?.addEventListener('click', () => dispatchAction({ type: 'RESPOND_TRADE', playerId: toP.id, accept: false }));
    $('#tr-cancel')?.addEventListener('click', () => dispatchAction({ type: 'RESPOND_TRADE', playerId: fromP.id, accept: false }));
    backdrop.classList.remove('hidden');
    return;
  }

  // Sistem modalı yoksa manuel modal açık değilse kapat
  if (!app.manualModal) {
    backdrop.classList.add('hidden');
  }
}

function closeManualModal() {
  app.manualModal = null;
  if (app.state) {
    renderSystemModals();
  } else {
    $('#modal-backdrop').classList.add('hidden');
  }
}

// Tapu Senedi İnceleme Modalı
function openDeedModal(tileId) {
  const st = app.state;
  const board = getBoardConfig(st.edition);
  const tile = board.tiles[tileId];
  const prop = st.properties[tileId];
  const owner = prop?.ownerId ? getPlayer(st, prop.ownerId) : null;

  app.manualModal = { type: 'deed', tileId };
  const backdrop = $('#modal-backdrop');
  const box = $('#modal-container');

  if (!prop) {
    // Köşe, vergi veya şans karesi
    const descMap = {
      go: 'Başlangıç noktasından her geçtiğinde Bankadan ₺200 maaş alırsın.',
      jail: 'Sadece ziyaretçiysen hiçbir ceza ödemezsin. Kodese düştüysen çift zar atarak, ₺50 kefalet ödeyerek veya çıkış kartıyla kurtulabilirsin.',
      parking: st.rules.freeParkingJackpot
        ? `Ücretsiz Otopark! Biriken vergi ve cezalar (${formatMoney(st.freeParkingPot)}) burada durana gider.`
        : 'Ücretsiz dinlenme alanı. Güvenle mola ver!',
      go_to_jail: 'Doğrudan Kodese gönderilirsin ve Başlangıç\'tan geçsen bile ₺200 alamazsın.',
      tax: `Devlete ${formatMoney(tile.amount)} vergi ödenir.`,
      chance: 'Şans destesinden bir kart çekilir ve üzerindeki talimat uygulanır.',
      chest: 'Kamu Fonu destesinden bir kart çekilir ve üzerindeki talimat uygulanır.',
    };
    box.innerHTML = `
      <h3>${escapeHtml(tile.name)}</h3>
      <p style="margin:0;color:var(--text-muted);font-size:0.9rem;line-height:1.5">${descMap[tile.type] || ''}</p>
      <button class="btn btn-secondary btn-block" id="btn-close-modal">Kapat</button>
    `;
    $('#btn-close-modal').addEventListener('click', closeManualModal);
    backdrop.classList.remove('hidden');
    return;
  }

  const grp = tile.group ? COLOR_GROUPS[tile.group] : null;
  const headBg = grp ? grp.hex : tile.type === 'station' ? '#1e293b' : '#0f766e';
  const headFg = grp ? grp.text : '#ffffff';

  let rowsHtml = '';
  if (tile.type === 'street') {
    rowsHtml = `
      <div class="tapu-row"><span>Arsa Kirası</span><strong>${formatMoney(tile.rent[0])}</strong></div>
      <div class="tapu-row"><span>Tam Renk Seti (Tekel)</span><strong>${formatMoney(tile.rent[0] * 2)}</strong></div>
      <div class="tapu-row ${prop.houses === 1 ? 'highlight' : ''}"><span>🏠 1 Ev ile Kira</span><strong>${formatMoney(tile.rent[1])}</strong></div>
      <div class="tapu-row ${prop.houses === 2 ? 'highlight' : ''}"><span>🏠🏠 2 Ev ile Kira</span><strong>${formatMoney(tile.rent[2])}</strong></div>
      <div class="tapu-row ${prop.houses === 3 ? 'highlight' : ''}"><span>🏠🏠🏠 3 Ev ile Kira</span><strong>${formatMoney(tile.rent[3])}</strong></div>
      <div class="tapu-row ${prop.houses === 4 ? 'highlight' : ''}"><span>🏠🏠🏠🏠 4 Ev ile Kira</span><strong>${formatMoney(tile.rent[4])}</strong></div>
      <div class="tapu-row ${prop.houses === 5 ? 'highlight' : ''}"><span>🏨 OTEL ile Kira</span><strong>${formatMoney(tile.rent[5])}</strong></div>
      <div class="tapu-row"><span>Ev / Otel Maliyeti</span><strong>${formatMoney(tile.houseCost)}</strong></div>
      <div class="tapu-row"><span>İpotek Değeri</span><strong>${formatMoney(tile.mortgage)}</strong></div>
    `;
  } else if (tile.type === 'station') {
    rowsHtml = `
      <div class="tapu-row"><span>1 İstasyon Sahibi</span><strong>₺25</strong></div>
      <div class="tapu-row"><span>2 İstasyon Sahibi</span><strong>₺50</strong></div>
      <div class="tapu-row"><span>3 İstasyon Sahibi</span><strong>₺100</strong></div>
      <div class="tapu-row"><span>4 İstasyon Sahibi</span><strong>₺200</strong></div>
      <div class="tapu-row"><span>İpotek Değeri</span><strong>${formatMoney(tile.mortgage)}</strong></div>
    `;
  } else {
    rowsHtml = `
      <div class="tapu-row"><span>1 İdare Sahibi</span><strong>Zar Toplamı × 4</strong></div>
      <div class="tapu-row"><span>2 İdare Sahibi</span><strong>Zar Toplamı × 10</strong></div>
      <div class="tapu-row"><span>İpotek Değeri</span><strong>${formatMoney(tile.mortgage)}</strong></div>
    `;
  }

  box.innerHTML = `
    <div class="tapu-card">
      <div class="tapu-header" style="background:${headBg};color:${headFg}">
        <button type="button" class="tapu-close-x" id="btn-close-modal-x" aria-label="Kapat" title="Kapat">✕</button>
        <div class="tapu-sub">TAPU SENEDİ • ${formatMoney(tile.price)}</div>
        <div class="tapu-name">${tile.icon ? tile.icon + ' ' : ''}${escapeHtml(tile.name)}</div>
      </div>
      ${renderLandmarkSvg(st.edition, tile.id, false)}
      <div class="tapu-body">
        ${rowsHtml}
        <div class="tapu-row" style="margin-top:6px;padding-top:8px;border-top:2px solid #17251d">
          <span>Mülk Sahibi</span>
          <strong>${owner ? `${owner.emoji} ${escapeHtml(owner.name)}` : 'Banka (Satılık)'}${prop.mortgaged ? ' • İPOTEKLİ' : ''}</strong>
        </div>
      </div>
    </div>
    <button class="btn btn-secondary btn-block" id="btn-close-modal">Kapat</button>
  `;
  $('#btn-close-modal').addEventListener('click', closeManualModal);
  $('#btn-close-modal-x')?.addEventListener('click', closeManualModal);
  backdrop.classList.remove('hidden');
}

// Takas Oluşturma Modalı
function openTradeModal(presetTargetId = null) {
  const st = app.state;
  const me = getViewingPlayer();
  const targets = st.players.filter((p) => !p.bankrupt && p.id !== me.id);
  if (targets.length === 0) return showToast('Takas yapılabilecek oyuncu yok.', true);

  let selectedTargetId = presetTargetId || targets[0].id;
  app.manualModal = { type: 'trade' };
  const backdrop = $('#modal-backdrop');
  const box = $('#modal-container');
  const board = getBoardConfig(st.edition);

  const renderTradeForm = () => {
    const target = getPlayer(st, selectedTargetId);
    const myProps = getPlayerOwnedTiles(st, me.id).filter((tid) => {
      const t = board.tiles[tid];
      return !(t.type === 'street' && groupHasAnyBuildings(st, t.group));
    });
    const theirProps = getPlayerOwnedTiles(st, target.id).filter((tid) => {
      const t = board.tiles[tid];
      return !(t.type === 'street' && groupHasAnyBuildings(st, t.group));
    });

    const propCheckboxes = (ids, cls) => ids.length === 0
      ? '<div style="font-size:0.74rem;color:var(--text-dim)">Takasa uygun mülk yok</div>'
      : ids.map((tid) => {
          const t = board.tiles[tid];
          const dot = t.group ? COLOR_GROUPS[t.group].hex : '#64748b';
          return `
            <label class="trade-prop-item">
              <input type="checkbox" class="${cls}" value="${tid}" />
              <span class="trade-color-dot" style="background:${dot}"></span>
              <span>${escapeHtml(t.short)}</span>
            </label>
          `;
        }).join('');

    box.innerHTML = `
      <h3>🤝 Takas Teklifi Oluştur</h3>
      <div class="form-group">
        <label>Takas Yapılacak Oyuncu</label>
        <select id="trade-target-select" style="padding:10px;border-radius:10px;background:#0a1c14;color:#fff;border:1px solid var(--border-strong);font-family:inherit;font-weight:700">
          ${targets.map((t) => `<option value="${t.id}" ${t.id === selectedTargetId ? 'selected' : ''}>K${t.slot} ${t.emoji} ${escapeHtml(t.name)} (${formatMoney(t.cash)})</option>`).join('')}
        </select>
      </div>

      <div class="trade-columns">
        <div class="trade-col">
          <h4>Senin Teklifin (${escapeHtml(me.name)})</h4>
          <input type="number" id="tr-offer-cash" min="0" max="${me.cash}" step="10" value="0" placeholder="₺ Nakit" style="padding:7px;border-radius:8px;background:#0a1c14;color:#fff;border:1px solid var(--border-subtle);width:100%" />
          <div class="trade-prop-list">${propCheckboxes(myProps, 'tr-my-prop')}</div>
        </div>
        <div class="trade-col">
          <h4>İstediklerin (${escapeHtml(target.name)})</h4>
          <input type="number" id="tr-req-cash" min="0" max="${target.cash}" step="10" value="0" placeholder="₺ Nakit" style="padding:7px;border-radius:8px;background:#0a1c14;color:#fff;border:1px solid var(--border-subtle);width:100%" />
          <div class="trade-prop-list">${propCheckboxes(theirProps, 'tr-their-prop')}</div>
        </div>
      </div>

      <div class="dock-row">
        <button class="btn btn-emerald" id="btn-send-trade">📤 Teklifi Gönder</button>
        <button class="btn btn-secondary" id="btn-cancel-trade-modal">İptal</button>
      </div>
    `;

    $('#trade-target-select').addEventListener('change', (e) => {
      selectedTargetId = e.target.value;
      renderTradeForm();
    });
    $('#btn-cancel-trade-modal').addEventListener('click', closeManualModal);
    $('#btn-send-trade').addEventListener('click', () => {
      const offerCash = Number($('#tr-offer-cash').value) || 0;
      const requestCash = Number($('#tr-req-cash').value) || 0;
      const offerProps = $$('.tr-my-prop:checked').map((el) => Number(el.value));
      const requestProps = $$('.tr-their-prop:checked').map((el) => Number(el.value));
      closeManualModal();
      dispatchAction({
        type: 'PROPOSE_TRADE',
        playerId: me.id,
        toId: selectedTargetId,
        offerCash,
        requestCash,
        offerProps,
        requestProps,
        offerJailCards: 0,
        requestJailCards: 0,
      });
    });
  };

  renderTradeForm();
  backdrop.classList.remove('hidden');
}

// Oyun Menüsü Modalı
function openMenuModal() {
  app.manualModal = { type: 'menu' };
  const backdrop = $('#modal-backdrop');
  const box = $('#modal-container');
  const board = getBoardConfig(app.state.edition);

  box.innerHTML = `
    <h3>⚙️ Oyun Menüsü</h3>
    <div style="font-size:0.84rem;color:var(--text-muted);line-height:1.5">
      <div><strong>Harita:</strong> ${escapeHtml(board.title)}</div>
      <div><strong>Tur:</strong> #${app.state.turn}</div>
      ${app.roomCode ? `<div><strong>Canlı Oda Kodu:</strong> <span style="color:var(--accent-gold);font-weight:800">${app.roomCode}</span></div>` : ''}
    </div>

    ${app.roomCode ? '<button class="btn btn-secondary btn-block" id="menu-copy-room">📋 Oda Davet Linkini Kopyala</button>' : ''}
    <div style="background:rgba(0,0,0,0.24);padding:10px 12px;border-radius:10px;font-size:0.78rem;color:var(--text-muted);line-height:1.5">
      <strong style="color:#fff">Hızlı Kurallar:</strong><br/>
      • Tahtadaki herhangi bir kareye dokunarak <strong>Tapu Senedini</strong> görebilirsin.<br/>
      • Bir renk grubunun tüm mülklerini toplayınca <strong>Tekel</strong> olur, arsa kirası 2 katına çıkar ve eşit şekilde <strong>Ev/Otel</strong> kurabilirsin.<br/>
      • Üst üste 3 kez çift zar atarsan <strong>Kodese</strong> girersin.<br/>
      • Mülkü almak istemezsen herkesin katıldığı <strong>Açık Artırma</strong> başlar.
    </div>
    <button class="btn btn-danger btn-block" id="menu-exit-lobby">🚪 Ana Menüye Dön</button>
    <button class="btn btn-secondary btn-block" id="menu-close">Oyuna Devam Et</button>
  `;

  $('#menu-copy-room')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildRoomShareUrl(app.roomCode));
      showToast('Davet linki kopyalandı!');
    } catch {
      showToast(`Oda Kodu: ${app.roomCode}`);
    }
  });
  $('#menu-exit-lobby').addEventListener('click', () => {
    if (confirm('Mevcut oyundan çıkıp ana menüye dönmek istiyor musun?')) {
      returnToLobby();
    }
  });
  $('#menu-close').addEventListener('click', closeManualModal);
  backdrop.classList.remove('hidden');
}

function returnToLobby() {
  app.animRunId += 1;
  app.animating = false;
  app.animatingPlayerId = null;
  app.dicePhase = 'idle';
  clearTimeout(app.diceBadgeTimer);
  clearTimeout(app.botTimer);
  app.network?.destroy();
  app.network = null;
  app.roomCode = null;
  app.state = null;
  app.manualModal = null;
  const stack = $('#event-popup-stack');
  if (stack) stack.innerHTML = '';
  $('#modal-backdrop').classList.add('hidden');
  $('#host-waiting-view').classList.add('hidden');
  $('#host-setup-view').classList.remove('hidden');
  $('#guest-waiting-view').classList.add('hidden');
  $('#guest-form-view').classList.remove('hidden');
  $('#screen-game').classList.remove('active');
  $('#screen-lobby').classList.add('active');
}

// ================= OYUN EKRANI ETKİLEŞİMLERİ =================
function switchGameTab(tab) {
  app.activeMobileTab = tab;

  // Mobil alt bar
  $$('.mnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.mtab === tab));
  const boardPane = $('#pane-board');
  const sidePane = $('.side-pane');

  if (tab === 'board') {
    boardPane.classList.add('active-pane');
    sidePane.classList.remove('active-pane');
  } else {
    boardPane.classList.remove('active-pane');
    sidePane.classList.add('active-pane');
    switchSideSubView(tab);
  }
}

function switchSideSubView(sub) {
  app.activeDesktopTab = sub;
  $$('.dtab').forEach((b) => b.classList.toggle('active', b.dataset.side === sub));
  $('#pane-wallet').classList.toggle('active-view', sub === 'wallet');
  $('#pane-players').classList.toggle('active-view', sub === 'players');
  $('#pane-log').classList.toggle('active-view', sub === 'log');
}

function updateSoundButton() {
  $('#btn-toggle-sound').textContent = sfx.muted ? '🔇' : '🔊';
}

function scrollBoardToTile(tileId) {
  const vp = $('#board-viewport');
  const cell = $(`.board-tile[data-tile-id="${tileId}"]`);
  if (!vp || !cell) return;
  const targetLeft = cell.offsetLeft + cell.offsetWidth / 2 - vp.clientWidth / 2;
  const targetTop = cell.offsetTop + cell.offsetHeight / 2 - vp.clientHeight / 2;
  vp.scrollTo({
    left: Math.max(0, targetLeft),
    top: Math.max(0, targetTop),
    behavior: 'smooth',
  });
}

function applyZoomLevel(level) {
  app.zoomLevel = level % 3;
  const vp = $('#board-viewport');
  vp.classList.remove('zoom-1', 'zoom-2');
  if (app.zoomLevel === 1) vp.classList.add('zoom-1');
  if (app.zoomLevel === 2) vp.classList.add('zoom-2');

  const labels = ['🔍 1x', '🔎 1.5x', '🔎 2x'];
  const stripBtn = $('#btn-strip-zoom');
  if (stripBtn) stripBtn.textContent = labels[app.zoomLevel];
  $('#btn-toggle-zoom').textContent = app.zoomLevel === 0 ? '🔍' : '🔎';

  if (app.zoomLevel > 0 && app.state) {
    const cur = getCurrentPlayer(app.state);
    setTimeout(() => scrollBoardToTile(cur.position), 60);
  }
}

function bindGameEvents() {
  $$('.mnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchGameTab(btn.dataset.mtab));
  });
  $$('.dtab').forEach((btn) => {
    btn.addEventListener('click', () => switchSideSubView(btn.dataset.side));
  });

  const handleZoom = () => applyZoomLevel((app.zoomLevel + 1) % 3);
  $('#btn-toggle-zoom').addEventListener('click', handleZoom);
  $('#btn-strip-zoom')?.addEventListener('click', handleZoom);

  $('#btn-toggle-sound').addEventListener('click', () => {
    sfx.toggleMute();
    updateSoundButton();
    showToast(sfx.muted ? 'Sesler kapatıldı.' : 'Sesler açıldı.');
  });

  $('#btn-open-menu').addEventListener('click', openMenuModal);

  $('#modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop' && app.manualModal) {
      closeManualModal();
    }
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Başlat!
init();
