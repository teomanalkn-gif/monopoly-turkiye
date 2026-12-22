// Monopoly Türkiye - Resmi Kurallar Oyun Motoru (Saf, JSON-serileştirilebilir Durum)
import { COLOR_GROUPS, getBoardConfig, buildChanceDeck, buildChestDeck, formatMoney } from './boards.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialGameState({ edition = 'istanbul', players = [], rules = {} }) {
  const board = getBoardConfig(edition);
  const properties = {};
  for (const tile of board.tiles) {
    if (tile.type === 'street' || tile.type === 'station' || tile.type === 'utility') {
      properties[tile.id] = {
        ownerId: null,
        houses: 0, // 0..4 = ev, 5 = otel
        mortgaged: false,
      };
    }
  }

  const gamePlayers = players.map((p, idx) => ({
    id: p.id || `p${idx + 1}`,
    slot: idx + 1,
    name: p.name?.trim() || `Karakter ${idx + 1}`,
    tokenId: p.tokenId || 'hat',
    emoji: p.emoji || '🎩',
    color: p.color || '#E11D48',
    isBot: Boolean(p.isBot),
    cash: 1500,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: [],
    bankrupt: false,
    stats: { rentCollected: 0, rentPaid: 0, propertiesBought: 0, turnsTaken: 0 },
  }));

  const state = {
    version: 1,
    edition,
    rules: {
      startBonus400: Boolean(rules.startBonus400),
      freeParkingJackpot: Boolean(rules.freeParkingJackpot),
    },
    freeParkingPot: 0,
    turn: 1,
    currentPlayerIdx: 0,
    phase: 'roll', // roll | decision | auction | card | debt | end_turn | gameover
    dice: [1, 1],
    rollSeq: 0,
    doublesCount: 0,
    canRollAgain: false,
    specialRentMultiplier: null, // Şans kartından gelen 2x istasyon veya 10x idare
    players: gamePlayers,
    properties,
    bankHouses: 32,
    bankHotels: 12,
    chanceDeck: shuffle(buildChanceDeck(board.tiles)),
    chestDeck: shuffle(buildChestDeck()),
    auction: null,
    activeCard: null,
    pendingDebt: null,
    pendingTrade: null,
    winnerId: null,
    moveSeq: 0,
    lastMove: null,
    eventSeq: 1,
    lastEvent: { seq: 1, type: 'start', text: `${board.title} başladı!` },
    eventFeed: [],
    log: [
      {
        id: 1,
        time: nowTime(),
        text: `🎲 ${board.title} başladı! Her oyuncu ₺1.500 ile oyuna giriyor.`,
        type: 'system',
      },
    ],
  };

  return state;
}

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function addLog(state, text, type = 'info') {
  const id = (state.log[0]?.id || 0) + 1;
  state.log.unshift({ id, time: nowTime(), text, type });
  if (state.log.length > 80) state.log.length = 80;
}

function emitEvent(state, type, payload = {}) {
  state.eventSeq = (state.eventSeq || 0) + 1;
  const ev = { seq: state.eventSeq, type, ...payload };
  state.lastEvent = ev;
  if (!Array.isArray(state.eventFeed)) state.eventFeed = [];
  state.eventFeed.push(ev);
  if (state.eventFeed.length > 16) state.eventFeed.shift();
}

function recordMove(state, { playerId, from, to, steps, isBackward = false, isJail = false, passedGo = false, goBonus = 0 }) {
  state.moveSeq = (state.moveSeq || 0) + 1;
  state.lastMove = {
    seq: state.moveSeq,
    playerId,
    from,
    to,
    steps,
    isBackward,
    isJail,
    passedGo,
    goBonus,
  };
}

export function getPlayer(state, playerId) {
  return state.players.find((p) => p.id === playerId) || null;
}

export function getCurrentPlayer(state) {
  return state.players[state.currentPlayerIdx];
}

export function getActivePlayers(state) {
  return state.players.filter((p) => !p.bankrupt);
}

export function getPlayerOwnedTiles(state, playerId) {
  return Object.entries(state.properties)
    .filter(([, prop]) => prop.ownerId === playerId)
    .map(([tileId]) => Number(tileId))
    .sort((a, b) => a - b);
}

export function hasMonopoly(state, playerId, group) {
  const grp = COLOR_GROUPS[group];
  if (!grp) return false;
  return grp.indices.every((idx) => state.properties[idx]?.ownerId === playerId);
}

export function groupHasAnyMortgaged(state, group) {
  const grp = COLOR_GROUPS[group];
  if (!grp) return false;
  return grp.indices.some((idx) => state.properties[idx]?.mortgaged);
}

export function groupHasAnyBuildings(state, group) {
  const grp = COLOR_GROUPS[group];
  if (!grp) return false;
  return grp.indices.some((idx) => (state.properties[idx]?.houses || 0) > 0);
}

export function calculateNetWorth(state, playerId) {
  const board = getBoardConfig(state.edition);
  const p = getPlayer(state, playerId);
  if (!p || p.bankrupt) return 0;
  let total = p.cash;
  for (const [idStr, prop] of Object.entries(state.properties)) {
    if (prop.ownerId === playerId) {
      const tile = board.tiles[Number(idStr)];
      total += prop.mortgaged ? tile.mortgage : tile.price;
      if (tile.houseCost && prop.houses > 0) {
        total += prop.houses * tile.houseCost;
      }
    }
  }
  return total;
}

export function calculateRent(state, tileId, diceSum, specialMult = null) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const prop = state.properties[tileId];
  if (!tile || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (tile.type === 'street') {
    if (prop.houses > 0) {
      return tile.rent[prop.houses];
    }
    const monopoly = hasMonopoly(state, prop.ownerId, tile.group);
    return monopoly ? tile.rent[0] * 2 : tile.rent[0];
  }

  if (tile.type === 'station') {
    const stationIds = [5, 15, 25, 35];
    const ownedCount = stationIds.filter((id) => state.properties[id]?.ownerId === prop.ownerId).length;
    const base = tile.rent[Math.max(0, ownedCount - 1)];
    return specialMult === 'double_station' ? base * 2 : base;
  }

  if (tile.type === 'utility') {
    const utilIds = [12, 28];
    const ownedCount = utilIds.filter((id) => state.properties[id]?.ownerId === prop.ownerId).length;
    const mult = specialMult === 'ten_utility' ? 10 : (ownedCount >= 2 ? 10 : 4);
    return diceSum * mult;
  }

  return 0;
}

export function canBuildHouse(state, playerId, tileId) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const prop = state.properties[tileId];
  const player = getPlayer(state, playerId);
  if (!player || player.bankrupt || !tile || tile.type !== 'street' || !prop) return { ok: false, reason: 'Geçersiz mülk' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Bu mülk sana ait değil' };
  if (!hasMonopoly(state, playerId, tile.group)) return { ok: false, reason: 'Önce bu renk grubunun tüm tapularını toplamalısın' };
  if (groupHasAnyMortgaged(state, tile.group)) return { ok: false, reason: 'Bu renkte ipotekli mülk varken bina yapılamaz' };
  if (prop.houses >= 5) return { ok: false, reason: 'Zaten otel kurulu' };
  if (player.cash < tile.houseCost) return { ok: false, reason: `Yetersiz nakit (${formatMoney(tile.houseCost)} gerekli)` };

  // Eşit inşaat kuralı
  const grpIndices = COLOR_GROUPS[tile.group].indices;
  const minHouses = Math.min(...grpIndices.map((idx) => state.properties[idx].houses));
  if (prop.houses > minHouses) {
    return { ok: false, reason: 'Eşit inşaat kuralı: Önce bu gruptaki daha az evli mülklere ev kurmalısın' };
  }

  // Banka stok kontrolü
  if (prop.houses === 4) {
    if (state.bankHotels <= 0) return { ok: false, reason: 'Bankada otel stoğu kalmadı (12/12)' };
  } else {
    if (state.bankHouses <= 0) return { ok: false, reason: 'Bankada ev stoğu kalmadı (32/32)' };
  }

  return { ok: true };
}

export function canSellHouse(state, playerId, tileId) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const prop = state.properties[tileId];
  if (!tile || tile.type !== 'street' || !prop || prop.ownerId !== playerId) return { ok: false, reason: 'Geçersiz mülk' };
  if (prop.houses <= 0) return { ok: false, reason: 'Satılacak bina yok' };

  const grpIndices = COLOR_GROUPS[tile.group].indices;
  const maxHouses = Math.max(...grpIndices.map((idx) => state.properties[idx].houses));
  if (prop.houses < maxHouses) {
    return { ok: false, reason: 'Eşit yıkım kuralı: Önce daha fazla binası olan mülkten satmalısın' };
  }
  if (prop.houses === 5 && state.bankHouses < 4) {
    // Otel bozulurken bankada yeterli ev yoksa direkt 0'a inme yerine bankadaki kadar verilir ya da bloklanır;
    // Resmi kural: bankada 4 ev yoksa otel bozulup 4 eve çevrilemez, ancak toplu satış yapılabilir.
    // Basit ve temiz kural: bankada 4 ev varsa 4 eve döner, yoksa direkt oteli + tüm evleri tek hamlede değil sadece mevcut stok kadar veya 0'a çekmeden önce uyarı.
    // Kullanıcı deneyimi için bankada <4 ev varsa otel satılınca mevcut evler düşsün:
    return { ok: true, warning: 'Bankada 4 ev kalmadığı için otel doğrudan kaldırılır.' };
  }
  return { ok: true };
}

export function canMortgage(state, playerId, tileId) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const prop = state.properties[tileId];
  if (!tile || !prop || prop.ownerId !== playerId) return { ok: false, reason: 'Bu mülk sana ait değil' };
  if (prop.mortgaged) return { ok: false, reason: 'Zaten ipotekli' };
  if (tile.type === 'street' && groupHasAnyBuildings(state, tile.group)) {
    return { ok: false, reason: 'Bu renk grubundaki tüm ev/otelleri satmadan ipotek edemezsin' };
  }
  return { ok: true };
}

export function canUnmortgage(state, playerId, tileId) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const prop = state.properties[tileId];
  const player = getPlayer(state, playerId);
  if (!tile || !prop || !player || prop.ownerId !== playerId) return { ok: false, reason: 'Geçersiz mülk' };
  if (!prop.mortgaged) return { ok: false, reason: 'İpotekli değil' };
  const cost = Math.ceil(tile.mortgage * 1.1);
  if (player.cash < cost) return { ok: false, reason: `İpotek kaldırma bedeli ${formatMoney(cost)}` };
  return { ok: true, cost };
}

// Ana Aksiyon İşleyici - tüm istemci/host/bot eylemleri buradan geçer
export function applyAction(rawState, action) {
  const state = structuredClone(rawState);
  if (state.phase === 'gameover') return { state, ok: false, error: 'Oyun sona erdi.' };

  const actor = action.playerId ? getPlayer(state, action.playerId) : getCurrentPlayer(state);
  const cur = getCurrentPlayer(state);

  switch (action.type) {
    case 'ROLL_DICE': {
      if (state.phase !== 'roll') return { state, ok: false, error: 'Şu an zar atılamaz.' };
      if (!actor || actor.id !== cur.id) return { state, ok: false, error: 'Sıra sende değil.' };
      handleRollDice(state, cur);
      return { state, ok: true };
    }

    case 'JAIL_PAY': {
      if (state.phase !== 'roll' || !cur.inJail || actor.id !== cur.id) {
        return { state, ok: false, error: 'Kefalet şu an ödenemez.' };
      }
      if (cur.cash < 50) return { state, ok: false, error: 'Kefalet için ₺50 nakit gerekli.' };
      cur.cash -= 50;
      if (state.rules.freeParkingJackpot) state.freeParkingPot += 50;
      cur.inJail = false;
      cur.jailTurns = 0;
      addLog(state, `🔓 ${cur.name}, ₺50 kefalet ödeyerek Kodesten çıktı! Şimdi zar atabilir.`, 'jail');
      emitEvent(state, 'cash', { playerId: cur.id, amount: -50, text: 'Kefalet -₺50' });
      return { state, ok: true };
    }

    case 'JAIL_USE_CARD': {
      if (state.phase !== 'roll' || !cur.inJail || actor.id !== cur.id) {
        return { state, ok: false, error: 'Şu an kart kullanılamaz.' };
      }
      if (cur.jailFreeCards.length === 0) return { state, ok: false, error: 'Kodesten çıkış kartın yok.' };
      const deckType = cur.jailFreeCards.pop();
      const cardObj = {
        id: deckType === 'chance' ? 'ch10' : 'cc5',
        deck: deckType,
        text: 'Kodesten Ücretsiz Çıkış Kartı! İhtiyaç duyduğunda kullan veya takas et.',
        action: 'jail_free',
      };
      if (deckType === 'chance') state.chanceDeck.push(cardObj);
      else state.chestDeck.push(cardObj);
      cur.inJail = false;
      cur.jailTurns = 0;
      addLog(state, `🎫 ${cur.name}, Kodesten Ücretsiz Çıkış Kartı kullandı! Şimdi zar atabilir.`, 'jail');
      emitEvent(state, 'jail_free', { playerId: cur.id });
      return { state, ok: true };
    }

    case 'BUY_PROPERTY': {
      if (state.phase !== 'decision' || actor.id !== cur.id) {
        return { state, ok: false, error: 'Şu an satın alma yapılamaz.' };
      }
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[cur.position];
      const prop = state.properties[tile.id];
      if (!prop || prop.ownerId) return { state, ok: false, error: 'Bu mülk satın alınamaz.' };
      if (cur.cash < tile.price) return { state, ok: false, error: 'Yetersiz nakit! Açık artırmaya çıkarabilirsin.' };

      cur.cash -= tile.price;
      cur.stats.propertiesBought += 1;
      prop.ownerId = cur.id;
      addLog(state, `🏡 ${cur.name}, ${tile.name} mülkünü ${formatMoney(tile.price)} karşılığında satın aldı!`, 'buy');
      emitEvent(state, 'buy', { playerId: cur.id, tileId: tile.id, tileName: tile.name, amount: -tile.price, reason: `${tile.name} satın alındı`, text: `${tile.name} alındı` });
      finishTurnStep(state);
      return { state, ok: true };
    }

    case 'START_AUCTION': {
      if (state.phase !== 'decision' || actor.id !== cur.id) {
        return { state, ok: false, error: 'Açık artırma başlatılamaz.' };
      }
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[cur.position];
      startAuction(state, tile.id);
      return { state, ok: true };
    }

    case 'AUCTION_BID': {
      if (state.phase !== 'auction' || !state.auction) {
        return { state, ok: false, error: 'Aktif açık artırma yok.' };
      }
      const res = handleAuctionBid(state, actor.id, Number(action.amount));
      return res.ok ? { state, ok: true } : { state, ok: false, error: res.error };
    }

    case 'AUCTION_PASS': {
      if (state.phase !== 'auction' || !state.auction) {
        return { state, ok: false, error: 'Aktif açık artırma yok.' };
      }
      const res = handleAuctionPass(state, actor.id);
      return res.ok ? { state, ok: true } : { state, ok: false, error: res.error };
    }

    case 'ACKNOWLEDGE_CARD': {
      if (state.phase !== 'card' || !state.activeCard) {
        return { state, ok: false, error: 'Aktif kart yok.' };
      }
      if (actor.id !== state.activeCard.playerId) {
        return { state, ok: false, error: 'Kartı sadece çeken oyuncu onaylayabilir.' };
      }
      resolveActiveCard(state);
      return { state, ok: true };
    }

    case 'BUILD_HOUSE': {
      if (!actor || actor.bankrupt) return { state, ok: false, error: 'Geçersiz oyuncu.' };
      const check = canBuildHouse(state, actor.id, action.tileId);
      if (!check.ok) return { state, ok: false, error: check.reason };
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[action.tileId];
      const prop = state.properties[action.tileId];

      actor.cash -= tile.houseCost;
      const builtHotel = prop.houses === 4;
      if (builtHotel) {
        prop.houses = 5;
        state.bankHotels -= 1;
        state.bankHouses += 4;
        addLog(state, `🏨 ${actor.name}, ${tile.name} üzerine OTEL kurdu! (-${formatMoney(tile.houseCost)})`, 'build');
      } else {
        prop.houses += 1;
        state.bankHouses -= 1;
        addLog(state, `🏠 ${actor.name}, ${tile.name} üzerine ${prop.houses}. evi kurdu. (-${formatMoney(tile.houseCost)})`, 'build');
      }
      emitEvent(state, 'build', {
        playerId: actor.id,
        tileId: tile.id,
        tileName: tile.name,
        amount: -tile.houseCost,
        reason: builtHotel ? `${tile.name} Otel Kuruldu` : `${tile.name} Ev Kuruldu`,
      });
      return { state, ok: true };
    }

    case 'SELL_HOUSE': {
      if (!actor || actor.bankrupt) return { state, ok: false, error: 'Geçersiz oyuncu.' };
      const check = canSellHouse(state, actor.id, action.tileId);
      if (!check.ok) return { state, ok: false, error: check.reason };
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[action.tileId];
      const prop = state.properties[action.tileId];
      const refund = Math.floor(tile.houseCost / 2);

      if (prop.houses === 5) {
        state.bankHotels += 1;
        if (state.bankHouses >= 4) {
          prop.houses = 4;
          state.bankHouses -= 4;
        } else {
          prop.houses = 0;
        }
        actor.cash += refund;
        addLog(state, `🏚️ ${actor.name}, ${tile.name} otelini sattı (+${formatMoney(refund)}).`, 'build');
      } else {
        prop.houses -= 1;
        state.bankHouses += 1;
        actor.cash += refund;
        addLog(state, `🏚️ ${actor.name}, ${tile.name} üzerinden 1 ev sattı (+${formatMoney(refund)}).`, 'build');
      }
      emitEvent(state, 'cash', { playerId: actor.id, tileId: tile.id, tileName: tile.name, amount: refund, reason: `${tile.name} Bina Satışı` });
      tryResolvePendingDebt(state);
      return { state, ok: true };
    }

    case 'MORTGAGE': {
      if (!actor || actor.bankrupt) return { state, ok: false, error: 'Geçersiz oyuncu.' };
      const check = canMortgage(state, actor.id, action.tileId);
      if (!check.ok) return { state, ok: false, error: check.reason };
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[action.tileId];
      const prop = state.properties[action.tileId];
      prop.mortgaged = true;
      actor.cash += tile.mortgage;
      addLog(state, `🏦 ${actor.name}, ${tile.name} mülkünü ipotek etti (+${formatMoney(tile.mortgage)}).`, 'mortgage');
      emitEvent(state, 'cash', { playerId: actor.id, tileId: tile.id, tileName: tile.name, amount: tile.mortgage, reason: `${tile.name} İpotek` });
      tryResolvePendingDebt(state);
      return { state, ok: true };
    }

    case 'UNMORTGAGE': {
      if (!actor || actor.bankrupt) return { state, ok: false, error: 'Geçersiz oyuncu.' };
      const check = canUnmortgage(state, actor.id, action.tileId);
      if (!check.ok) return { state, ok: false, error: check.reason };
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[action.tileId];
      const prop = state.properties[action.tileId];
      prop.mortgaged = false;
      actor.cash -= check.cost;
      addLog(state, `✅ ${actor.name}, ${tile.name} ipoteğini kaldırdı (-${formatMoney(check.cost)}).`, 'mortgage');
      emitEvent(state, 'cash', { playerId: actor.id, tileId: tile.id, tileName: tile.name, amount: -check.cost, reason: `${tile.name} İpotek Kaldırma` });
      return { state, ok: true };
    }

    case 'PAY_DEBT': {
      if (state.phase !== 'debt' || !state.pendingDebt) {
        return { state, ok: false, error: 'Ödenecek borç yok.' };
      }
      if (actor.id !== state.pendingDebt.debtorId) {
        return { state, ok: false, error: 'Sadece borçlu oyuncu ödeme yapabilir.' };
      }
      if (actor.cash < state.pendingDebt.amount) {
        return { state, ok: false, error: `Borç (${formatMoney(state.pendingDebt.amount)}) için nakit yetersiz. Bina sat veya mülk ipotek et.` };
      }
      settlePendingDebt(state);
      return { state, ok: true };
    }

    case 'DECLARE_BANKRUPTCY': {
      if (!actor || actor.bankrupt) return { state, ok: false, error: 'Geçersiz oyuncu.' };
      // Kendi borcu varken veya kendi sırasında pes edebilir
      if (state.phase === 'debt' && state.pendingDebt?.debtorId === actor.id) {
        bankruptPlayer(state, actor.id, state.pendingDebt.creditorId);
        return { state, ok: true };
      }
      if (actor.id === cur.id && (state.phase === 'roll' || state.phase === 'end_turn')) {
        bankruptPlayer(state, actor.id, 'bank');
        return { state, ok: true };
      }
      return { state, ok: false, error: 'Şu an iflas ilan edilemez.' };
    }

    case 'PROPOSE_TRADE': {
      if (state.pendingTrade) return { state, ok: false, error: 'Zaten yanıt bekleyen bir takas teklifi var.' };
      const toPlayer = getPlayer(state, action.toId);
      if (!actor || !toPlayer || actor.bankrupt || toPlayer.bankrupt || actor.id === toPlayer.id) {
        return { state, ok: false, error: 'Geçersiz takas tarafı.' };
      }
      const offerCash = Math.max(0, Math.floor(Number(action.offerCash) || 0));
      const requestCash = Math.max(0, Math.floor(Number(action.requestCash) || 0));
      const offerProps = (action.offerProps || []).map(Number);
      const requestProps = (action.requestProps || []).map(Number);
      const offerJailCards = Math.max(0, Math.min(actor.jailFreeCards.length, Math.floor(Number(action.offerJailCards) || 0)));
      const requestJailCards = Math.max(0, Math.min(toPlayer.jailFreeCards.length, Math.floor(Number(action.requestJailCards) || 0)));

      if (offerCash > actor.cash) return { state, ok: false, error: 'Teklif edilen nakit bakiyeni aşıyor.' };
      if (requestCash > toPlayer.cash) return { state, ok: false, error: 'İstenen nakit karşı oyuncunun bakiyesini aşıyor.' };

      const board = getBoardConfig(state.edition);
      for (const tid of offerProps) {
        const prop = state.properties[tid];
        const tile = board.tiles[tid];
        if (!prop || prop.ownerId !== actor.id) return { state, ok: false, error: 'Teklif ettiğin mülk sana ait değil.' };
        if (tile.type === 'street' && groupHasAnyBuildings(state, tile.group)) {
          return { state, ok: false, error: `${tile.name} renk grubunda bina varken takas edilemez.` };
        }
      }
      for (const tid of requestProps) {
        const prop = state.properties[tid];
        const tile = board.tiles[tid];
        if (!prop || prop.ownerId !== toPlayer.id) return { state, ok: false, error: 'İstediğin mülk karşı oyuncuya ait değil.' };
        if (tile.type === 'street' && groupHasAnyBuildings(state, tile.group)) {
          return { state, ok: false, error: `${tile.name} renk grubunda bina varken takas edilemez.` };
        }
      }

      if (offerCash === 0 && requestCash === 0 && offerProps.length === 0 && requestProps.length === 0 && offerJailCards === 0 && requestJailCards === 0) {
        return { state, ok: false, error: 'Boş takas teklifi gönderilemez.' };
      }

      state.pendingTrade = {
        id: Date.now(),
        fromId: actor.id,
        toId: toPlayer.id,
        offerCash,
        offerProps,
        offerJailCards,
        requestCash,
        requestProps,
        requestJailCards,
      };
      addLog(state, `🤝 ${actor.name}, ${toPlayer.name} oyuncusuna takas teklifi gönderdi.`, 'trade');
      emitEvent(state, 'trade_offer', { fromId: actor.id, toId: toPlayer.id });
      return { state, ok: true };
    }

    case 'RESPOND_TRADE': {
      const tr = state.pendingTrade;
      if (!tr) return { state, ok: false, error: 'Bekleyen takas teklifi yok.' };
      if (action.accept) {
        if (actor.id !== tr.toId) return { state, ok: false, error: 'Bu teklifi sadece muhatap oyuncu kabul edebilir.' };
        const fromP = getPlayer(state, tr.fromId);
        const toP = getPlayer(state, tr.toId);
        if (fromP.cash < tr.offerCash || toP.cash < tr.requestCash) {
          state.pendingTrade = null;
          return { state, ok: false, error: 'Taraflardan birinin nakdi yetersiz kaldığı için takas iptal edildi.' };
        }
        fromP.cash -= tr.offerCash;
        toP.cash += tr.offerCash;
        toP.cash -= tr.requestCash;
        fromP.cash += tr.requestCash;
        for (const tid of tr.offerProps) state.properties[tid].ownerId = toP.id;
        for (const tid of tr.requestProps) state.properties[tid].ownerId = fromP.id;
        for (let i = 0; i < tr.offerJailCards; i++) {
          const c = fromP.jailFreeCards.pop();
          if (c) toP.jailFreeCards.push(c);
        }
        for (let i = 0; i < tr.requestJailCards; i++) {
          const c = toP.jailFreeCards.pop();
          if (c) fromP.jailFreeCards.push(c);
        }
        addLog(state, `✅ Takas gerçekleşti: ${fromP.name} ⇄ ${toP.name}!`, 'trade');
        emitEvent(state, 'trade_done', { fromId: fromP.id, toId: toP.id });
        state.pendingTrade = null;
        tryResolvePendingDebt(state);
      } else {
        if (actor.id !== tr.toId && actor.id !== tr.fromId) {
          return { state, ok: false, error: 'Takası reddetme yetkin yok.' };
        }
        const fromP = getPlayer(state, tr.fromId);
        const toP = getPlayer(state, tr.toId);
        addLog(state, `❌ ${actor.name}, takas teklifini iptal etti/reddetti (${fromP.name} ⇄ ${toP.name}).`, 'trade');
        state.pendingTrade = null;
      }
      return { state, ok: true };
    }

    case 'END_TURN': {
      if (state.phase !== 'end_turn' || actor.id !== cur.id) {
        return { state, ok: false, error: 'Şu an tur bitirilemez.' };
      }
      if (state.pendingTrade) {
        return { state, ok: false, error: 'Turu bitirmeden önce bekleyen takası sonuçlandırın.' };
      }
      if (state.canRollAgain && !cur.inJail && !cur.bankrupt) {
        state.canRollAgain = false;
        state.phase = 'roll';
        addLog(state, `🎲 Çift zar hakkı! ${cur.name} tekrar zar atıyor.`, 'roll');
        return { state, ok: true };
      }
      advanceToNextPlayer(state);
      return { state, ok: true };
    }

    default:
      return { state, ok: false, error: 'Bilinmeyen aksiyon.' };
  }
}

function handleRollDice(state, player) {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const sum = d1 + d2;
  const isDouble = d1 === d2;

  state.dice = [d1, d2];
  state.rollSeq += 1;
  player.stats.turnsTaken += 1;
  state.specialRentMultiplier = null;

  emitEvent(state, 'dice', { playerId: player.id, dice: [d1, d2], isDouble });

  // Kodeste ise
  if (player.inJail) {
    if (isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      state.doublesCount = 0;
      state.canRollAgain = false; // Resmi kural: Kodesten çift zarla çıkınca ekstra tur olmaz
      addLog(state, `🎲 ${player.name} çift zar attı (${d1}+${d2}) ve Kodesten ücretsiz çıktı!`, 'jail');
      movePlayerBy(state, player, sum);
      return;
    }
    player.jailTurns += 1;
    if (player.jailTurns >= 3) {
      player.inJail = false;
      player.jailTurns = 0;
      addLog(state, `🔓 ${player.name} 3. denemede de çift atamadı (${d1}+${d2}); ₺50 kefalet ödeyip ilerliyor.`, 'jail');
      chargePlayer(state, player, 50, 'bank', 'Kodes Kefaleti (3. Tur)', () => {
        movePlayerBy(state, player, sum);
      });
      return;
    }
    addLog(state, `🔒 ${player.name} Kodeste (${d1}+${d2}) çift atamadı. (${player.jailTurns}/3 deneme)`, 'jail');
    state.canRollAgain = false;
    state.phase = 'end_turn';
    return;
  }

  // Normal zar atışı
  if (isDouble) {
    state.doublesCount += 1;
    if (state.doublesCount >= 3) {
      state.doublesCount = 0;
      state.canRollAgain = false;
      addLog(state, `🚓 ${player.name} üst üste 3 kez çift zar attı (${d1}+${d2})! Doğrudan Kodese gidiyor!`, 'jail');
      sendToJail(state, player);
      return;
    }
    state.canRollAgain = true;
    addLog(state, `🎲 ${player.name} ÇİFT ZAR attı: ${d1} + ${d2} = ${sum}! (Ekstra atış hakkı)`, 'roll');
  } else {
    state.doublesCount = 0;
    state.canRollAgain = false;
    addLog(state, `🎲 ${player.name} zar attı: ${d1} + ${d2} = ${sum}.`, 'roll');
  }

  movePlayerBy(state, player, sum);
}

function sendToJail(state, player) {
  const oldPos = player.position;
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.doublesCount = 0;
  state.canRollAgain = false;
  state.phase = 'end_turn';
  recordMove(state, { playerId: player.id, from: oldPos, to: 10, steps: 1, isJail: true });
  emitEvent(state, 'jail', { playerId: player.id, tileId: 10 });
}

function movePlayerBy(state, player, steps) {
  const oldPos = player.position;
  const newPos = (oldPos + steps + 40) % 40;
  const passedGo = steps > 0 && (oldPos + steps >= 40);
  const goBonus = passedGo ? ((newPos === 0 && state.rules.startBonus400) ? 400 : 200) : 0;
  player.position = newPos;

  recordMove(state, {
    playerId: player.id,
    from: oldPos,
    to: newPos,
    steps: Math.abs(steps),
    isBackward: steps < 0,
    passedGo,
    goBonus,
  });

  if (passedGo) {
    player.cash += goBonus;
    addLog(state, `💰 ${player.name} Başlangıç noktasından geçti (+${formatMoney(goBonus)})!`, 'cash');
    emitEvent(state, 'go_bonus', {
      playerId: player.id,
      amount: goBonus,
      tileId: 0,
      reason: 'Başlangıç Maaşı',
      text: `Başlangıç +${formatMoney(goBonus)}`,
    });
  }

  resolveLanding(state, player);
}

function movePlayerTo(state, player, targetPos, collectGoIfPassed = true) {
  const oldPos = player.position;
  const passedGo = collectGoIfPassed && (targetPos <= oldPos);
  const goBonus = passedGo ? ((targetPos === 0 && state.rules.startBonus400) ? 400 : 200) : 0;
  const steps = ((targetPos - oldPos) + 40) % 40 || 40;
  player.position = targetPos;

  recordMove(state, {
    playerId: player.id,
    from: oldPos,
    to: targetPos,
    steps: Math.min(steps, 16), // Uzun kart sıçramaları çok uzun sürmesin
    isBackward: false,
    passedGo,
    goBonus,
  });

  if (passedGo) {
    player.cash += goBonus;
    addLog(state, `💰 ${player.name} Başlangıç noktasından geçti (+${formatMoney(goBonus)})!`, 'cash');
    emitEvent(state, 'go_bonus', {
      playerId: player.id,
      amount: goBonus,
      tileId: 0,
      reason: 'Başlangıç Maaşı',
      text: `Başlangıç +${formatMoney(goBonus)}`,
    });
  }

  resolveLanding(state, player);
}

function resolveLanding(state, player) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[player.position];

  switch (tile.type) {
    case 'go':
    case 'jail': {
      if (tile.type === 'jail') {
        addLog(state, `👀 ${player.name}, Kodes ziyaretçisi olarak durdu.`, 'info');
      }
      finishTurnStep(state);
      return;
    }

    case 'parking': {
      if (state.rules.freeParkingJackpot && state.freeParkingPot > 0) {
        const pot = state.freeParkingPot;
        state.freeParkingPot = 0;
        player.cash += pot;
        addLog(state, `🅿️ ${player.name}, Ücretsiz Otopark ikramiyesini kaptı: +${formatMoney(pot)}!`, 'cash');
        emitEvent(state, 'cash', {
          playerId: player.id,
          amount: pot,
          tileId: 20,
          reason: 'Ücretsiz Otopark İkramiyesi',
          text: `Otopark +${formatMoney(pot)}`,
        });
      } else {
        addLog(state, `🅿️ ${player.name}, Ücretsiz Otopark'ta dinleniyor.`, 'info');
      }
      finishTurnStep(state);
      return;
    }

    case 'go_to_jail': {
      addLog(state, `🚓 ${player.name}, "Kodese Gir!" karesine geldi! Doğrudan Kodese!`, 'jail');
      sendToJail(state, player);
      return;
    }

    case 'tax': {
      addLog(state, `🧾 ${player.name}, ${tile.name} karesinde ${formatMoney(tile.amount)} ödüyor.`, 'tax');
      chargePlayer(state, player, tile.amount, 'bank', tile.name, null, { tileId: tile.id, tileName: tile.name });
      return;
    }

    case 'chance': {
      drawCard(state, player, 'chance');
      return;
    }

    case 'chest': {
      drawCard(state, player, 'chest');
      return;
    }

    case 'street':
    case 'station':
    case 'utility': {
      const prop = state.properties[tile.id];
      if (!prop.ownerId) {
        state.phase = 'decision';
        addLog(state, `🏷️ ${player.name}, sahipsiz ${tile.name} (${formatMoney(tile.price)}) karesine geldi.`, 'info');
        return;
      }
      if (prop.ownerId === player.id) {
        addLog(state, `🏠 ${player.name}, kendi mülkü ${tile.name} karesinde.`, 'info');
        finishTurnStep(state);
        return;
      }
      if (prop.mortgaged) {
        addLog(state, `🏦 ${tile.name} ipotekli olduğu için kira alınmıyor.`, 'info');
        finishTurnStep(state);
        return;
      }
      const owner = getPlayer(state, prop.ownerId);
      const diceSum = state.dice[0] + state.dice[1];
      const rent = calculateRent(state, tile.id, diceSum, state.specialRentMultiplier);
      state.specialRentMultiplier = null;
      addLog(state, `💸 ${player.name}, ${owner.name}'ın mülkü ${tile.name} için ${formatMoney(rent)} kira ödüyor!`, 'rent');
      chargePlayer(state, player, rent, owner.id, `${tile.name} Kirası`, null, { tileId: tile.id, tileName: tile.name });
      return;
    }
  }
}

function drawCard(state, player, deckType) {
  const deck = deckType === 'chance' ? state.chanceDeck : state.chestDeck;
  if (deck.length === 0) {
    const board = getBoardConfig(state.edition);
    if (deckType === 'chance') state.chanceDeck = shuffle(buildChanceDeck(board.tiles));
    else state.chestDeck = shuffle(buildChestDeck());
  }
  const card = (deckType === 'chance' ? state.chanceDeck : state.chestDeck).shift();
  state.activeCard = {
    deck: deckType,
    playerId: player.id,
    card,
  };
  state.phase = 'card';
  emitEvent(state, 'card', { playerId: player.id, deck: deckType, text: card.text });
}

function resolveActiveCard(state) {
  const { deck, playerId, card } = state.activeCard;
  const player = getPlayer(state, playerId);
  state.activeCard = null;

  // Kodesten çıkış kartı değilse destenin altına geri koy
  if (card.action !== 'jail_free') {
    if (deck === 'chance') state.chanceDeck.push(card);
    else state.chestDeck.push(card);
  }

  const label = deck === 'chance' ? 'Şans' : 'Kamu Fonu';
  addLog(state, `🃏 ${player.name} (${label}): "${card.text}"`, 'card');

  switch (card.action) {
    case 'collect': {
      player.cash += card.amount;
      emitEvent(state, 'cash', {
        playerId: player.id,
        amount: card.amount,
        tileId: player.position,
        reason: `${label} Kartı`,
        text: `+${formatMoney(card.amount)}`,
      });
      finishTurnStep(state);
      return;
    }

    case 'pay': {
      chargePlayer(state, player, card.amount, 'bank', `${label} Kartı`, null, { tileId: player.position });
      return;
    }

    case 'jail_free': {
      player.jailFreeCards.push(deck);
      finishTurnStep(state);
      return;
    }

    case 'go_to_jail': {
      sendToJail(state, player);
      return;
    }

    case 'move': {
      movePlayerTo(state, player, card.target, true);
      return;
    }

    case 'move_rel': {
      const oldPos = player.position;
      const target = (oldPos + card.delta + 40) % 40;
      player.position = target;
      recordMove(state, {
        playerId: player.id,
        from: oldPos,
        to: target,
        steps: Math.abs(card.delta),
        isBackward: card.delta < 0,
      });
      resolveLanding(state, player);
      return;
    }

    case 'nearest_station': {
      const stations = [5, 15, 25, 35];
      const next = stations.find((s) => s > player.position) ?? stations[0];
      state.specialRentMultiplier = 'double_station';
      movePlayerTo(state, player, next, true);
      return;
    }

    case 'nearest_utility': {
      const utils = [12, 28];
      const next = utils.find((u) => u > player.position) ?? utils[0];
      state.specialRentMultiplier = 'ten_utility';
      movePlayerTo(state, player, next, true);
      return;
    }

    case 'repairs': {
      let houses = 0;
      let hotels = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          if (prop.houses === 5) hotels += 1;
          else houses += prop.houses;
        }
      }
      const total = houses * card.perHouse + hotels * card.perHotel;
      if (total > 0) {
        addLog(state, `🔧 ${player.name}: ${houses} ev, ${hotels} otel için toplam ${formatMoney(total)} tadilat ödüyor.`, 'tax');
        chargePlayer(state, player, total, 'bank', 'Bina Tadilatı', null, { tileId: player.position });
      } else {
        addLog(state, `🔧 ${player.name}'ın binası olmadığı için ₺0 tadilat ödedi.`, 'info');
        finishTurnStep(state);
      }
      return;
    }

    case 'collect_each': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      let collected = 0;
      for (const o of others) {
        const amt = Math.min(o.cash, card.amount);
        o.cash -= amt;
        player.cash += amt;
        collected += amt;
      }
      emitEvent(state, 'cash', {
        playerId: player.id,
        amount: collected,
        tileId: player.position,
        reason: 'Doğum Günü Hediyesi',
        text: `+${formatMoney(collected)}`,
      });
      finishTurnStep(state);
      return;
    }

    case 'pay_each': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      const total = others.length * card.amount;
      if (player.cash >= total) {
        player.cash -= total;
        for (const o of others) o.cash += card.amount;
        emitEvent(state, 'cash', {
          playerId: player.id,
          amount: -total,
          tileId: player.position,
          reason: 'Yönetim Kurulu Ödemesi',
          text: `-${formatMoney(total)}`,
        });
        finishTurnStep(state);
      } else {
        // Borç moduna al; ödenince herkese dağıtılacak şekilde 'all_others' creditor
        state.pendingDebt = {
          debtorId: player.id,
          creditorId: 'all_others',
          perPlayer: card.amount,
          amount: total,
          reason: 'Yönetim Kurulu Ödemesi',
        };
        state.phase = 'debt';
      }
      return;
    }

    default:
      finishTurnStep(state);
  }
}

function chargePlayer(state, debtor, amount, creditorId, reason, afterCallback = null, meta = {}) {
  if (amount <= 0) {
    if (afterCallback) afterCallback();
    else finishTurnStep(state);
    return;
  }

  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (creditorId === 'bank') {
      if (state.rules.freeParkingJackpot) state.freeParkingPot += amount;
      emitEvent(state, 'tax', {
        playerId: debtor.id,
        amount: -amount,
        tileId: meta.tileId ?? debtor.position,
        tileName: meta.tileName || reason,
        reason,
        text: `${reason} -${formatMoney(amount)}`,
      });
    } else {
      const cred = getPlayer(state, creditorId);
      if (cred) {
        cred.cash += amount;
        cred.stats.rentCollected += amount;
        debtor.stats.rentPaid += amount;
      }
      emitEvent(state, 'rent', {
        playerId: debtor.id,
        creditorId,
        amount,
        tileId: meta.tileId ?? debtor.position,
        tileName: meta.tileName || reason,
        reason,
        text: `${reason} ${formatMoney(amount)}`,
      });
    }
    if (afterCallback) afterCallback();
    else finishTurnStep(state);
    return;
  }

  // Nakit yetersiz: Borç çözme aşaması (ev sat, ipotek et, takas yap veya iflas et)
  state.pendingDebt = {
    debtorId: debtor.id,
    creditorId,
    amount,
    reason,
  };
  state.phase = 'debt';
  addLog(state, `⚠️ ${debtor.name}'ın ${formatMoney(amount)} (${reason}) ödemesi için nakdi yetersiz! Bina satabilir, ipotek edebilir veya iflas ilan edebilir.`, 'warn');
}

function tryResolvePendingDebt(state) {
  if (state.phase === 'debt' && state.pendingDebt) {
    const debtor = getPlayer(state, state.pendingDebt.debtorId);
    if (debtor && debtor.cash >= state.pendingDebt.amount) {
      // Kullanıcı isterse butona basarak öder, nakit yettiği anda UI belirgin şekilde "Borcu Öde" açar
      return true;
    }
  }
  return false;
}

function settlePendingDebt(state) {
  const debt = state.pendingDebt;
  if (!debt) return;
  const debtor = getPlayer(state, debt.debtorId);
  debtor.cash -= debt.amount;

  if (debt.creditorId === 'bank') {
    if (state.rules.freeParkingJackpot) state.freeParkingPot += debt.amount;
  } else if (debt.creditorId === 'all_others') {
    const others = getActivePlayers(state).filter((p) => p.id !== debtor.id);
    for (const o of others) o.cash += debt.perPlayer;
  } else {
    const cred = getPlayer(state, debt.creditorId);
    if (cred) {
      cred.cash += debt.amount;
      cred.stats.rentCollected += debt.amount;
      debtor.stats.rentPaid += debt.amount;
    }
  }

  addLog(state, `✅ ${debtor.name}, ${formatMoney(debt.amount)} (${debt.reason}) borcunu ödedi!`, 'cash');
  emitEvent(state, 'cash', { playerId: debtor.id, amount: -debt.amount, text: `Borç ödendi` });
  state.pendingDebt = null;
  finishTurnStep(state);
}

function bankruptPlayer(state, playerId, creditorId) {
  const debtor = getPlayer(state, playerId);
  if (!debtor || debtor.bankrupt) return;

  debtor.bankrupt = true;
  const board = getBoardConfig(state.edition);
  const creditor = (creditorId && creditorId !== 'bank' && creditorId !== 'all_others')
    ? getPlayer(state, creditorId)
    : null;

  // Önce varsa binaları bankaya iade et
  for (const [tidStr, prop] of Object.entries(state.properties)) {
    if (prop.ownerId === debtor.id) {
      const tile = board.tiles[Number(tidStr)];
      if (prop.houses > 0) {
        if (prop.houses === 5) state.bankHotels += 1;
        else state.bankHouses += prop.houses;
        debtor.cash += Math.floor((prop.houses * (tile.houseCost || 0)) / 2);
        prop.houses = 0;
      }
      if (creditor && !creditor.bankrupt) {
        prop.ownerId = creditor.id;
      } else {
        prop.ownerId = null;
        prop.mortgaged = false;
      }
    }
  }

  if (creditor && !creditor.bankrupt) {
    creditor.cash += Math.max(0, debtor.cash);
    while (debtor.jailFreeCards.length > 0) {
      creditor.jailFreeCards.push(debtor.jailFreeCards.pop());
    }
    addLog(state, `💀 ${debtor.name} İFLAS ETTİ! Tüm malvarlığı ${creditor.name}'a devredildi.`, 'bankrupt');
  } else {
    while (debtor.jailFreeCards.length > 0) {
      const deck = debtor.jailFreeCards.pop();
      const cardObj = {
        id: deck === 'chance' ? 'ch10' : 'cc5',
        deck,
        text: 'Kodesten Ücretsiz Çıkış Kartı! İhtiyaç duyduğunda kullan veya takas et.',
        action: 'jail_free',
      };
      if (deck === 'chance') state.chanceDeck.push(cardObj);
      else state.chestDeck.push(cardObj);
    }
    addLog(state, `💀 ${debtor.name} İFLAS ETTİ! Tüm mülkleri Bankaya geri döndü.`, 'bankrupt');
  }

  debtor.cash = 0;
  state.pendingDebt = null;
  state.pendingTrade = null;
  emitEvent(state, 'bankrupt', { playerId: debtor.id });

  const remaining = getActivePlayers(state);
  if (remaining.length <= 1) {
    state.phase = 'gameover';
    state.winnerId = remaining[0]?.id || null;
    if (remaining[0]) {
      addLog(state, `🏆 TEBRİKLER! ${remaining[0].name} MONOPOLY TÜRKİYE ŞAMPİYONU OLDU!`, 'win');
      emitEvent(state, 'win', { playerId: remaining[0].id });
    }
    return;
  }

  if (getCurrentPlayer(state).id === debtor.id) {
    state.canRollAgain = false;
    state.doublesCount = 0;
    advanceToNextPlayer(state);
  }
}

function startAuction(state, tileId) {
  const board = getBoardConfig(state.edition);
  const tile = board.tiles[tileId];
  const activeIds = getActivePlayers(state).map((p) => p.id);

  // Sırayı mevcut oyuncudan başlat
  const curId = getCurrentPlayer(state).id;
  const startIdx = activeIds.indexOf(curId);
  const ordered = startIdx >= 0
    ? [...activeIds.slice(startIdx), ...activeIds.slice(0, startIdx)]
    : activeIds;

  state.auction = {
    tileId,
    tileName: tile.name,
    listPrice: tile.price,
    highestBid: 0,
    highestBidderId: null,
    passedIds: [],
    order: ordered,
    turnBidderId: ordered[0],
  };
  state.phase = 'auction';
  addLog(state, `🔨 AÇIK ARTIRMA BAŞLADI: ${tile.name} (Liste fiyatı: ${formatMoney(tile.price)})!`, 'auction');
  emitEvent(state, 'auction_start', { tileId });
}

function handleAuctionBid(state, playerId, amount) {
  const auc = state.auction;
  if (auc.turnBidderId !== playerId) return { ok: false, error: 'Teklif sırası sende değil.' };
  const player = getPlayer(state, playerId);
  const minBid = Math.max(10, auc.highestBid + 10);
  if (amount < minBid) return { ok: false, error: `En az ${formatMoney(minBid)} teklif vermelisin.` };
  if (amount > player.cash) return { ok: false, error: 'Nakit bakiyenden fazla teklif veremezsin.' };

  auc.highestBid = amount;
  auc.highestBidderId = playerId;
  addLog(state, `🔨 ${player.name}, ${auc.tileName} için ${formatMoney(amount)} teklif verdi!`, 'auction');
  emitEvent(state, 'bid', { playerId, amount });
  advanceAuctionTurn(state);
  return { ok: true };
}

function handleAuctionPass(state, playerId) {
  const auc = state.auction;
  if (auc.turnBidderId !== playerId) return { ok: false, error: 'Sıra sende değil.' };
  if (!auc.passedIds.includes(playerId)) auc.passedIds.push(playerId);
  const player = getPlayer(state, playerId);
  addLog(state, `🔨 ${player.name} açık artırmada pas geçti.`, 'auction');
  advanceAuctionTurn(state);
  return { ok: true };
}

function advanceAuctionTurn(state) {
  const auc = state.auction;
  const remaining = auc.order.filter((id) => !auc.passedIds.includes(id));

  // Herkes pas geçtiyse ve teklif yoksa banka elinde kalır
  if (remaining.length === 0) {
    addLog(state, `🔨 ${auc.tileName} için teklif çıkmadı, mülk Bankada kaldı.`, 'auction');
    state.auction = null;
    finishTurnStep(state);
    return;
  }

  // Tek bir kişi kaldıysa ve en yüksek teklif onunsa (veya tek kalan henüz teklif vermediyse)
  if (remaining.length === 1 && auc.highestBidderId === remaining[0]) {
    finalizeAuctionWinner(state, remaining[0], auc.highestBid);
    return;
  }

  // Sıradaki pas geçmemiş oyuncuyu bul
  const curIdx = auc.order.indexOf(auc.turnBidderId);
  for (let step = 1; step <= auc.order.length; step++) {
    const nextId = auc.order[(curIdx + step) % auc.order.length];
    if (!auc.passedIds.includes(nextId)) {
      // Eğer tek kalan oyuncu highestBidderId değilse bir kere teklif hakkı ver
      auc.turnBidderId = nextId;
      return;
    }
  }
}

function finalizeAuctionWinner(state, winnerId, price) {
  const auc = state.auction;
  const winner = getPlayer(state, winnerId);
  winner.cash -= price;
  winner.stats.propertiesBought += 1;
  state.properties[auc.tileId].ownerId = winner.id;
  addLog(state, `🏆 ${winner.name}, açık artırmayı kazanarak ${auc.tileName} mülkünü ${formatMoney(price)} karşılığında aldı!`, 'buy');
  emitEvent(state, 'buy', { playerId: winner.id, tileId: auc.tileId, amount: -price });
  state.auction = null;
  finishTurnStep(state);
}

function finishTurnStep(state) {
  const cur = getCurrentPlayer(state);
  if (cur.bankrupt) {
    advanceToNextPlayer(state);
    return;
  }
  state.phase = 'end_turn';
}

function advanceToNextPlayer(state) {
  const count = state.players.length;
  for (let i = 1; i <= count; i++) {
    const nextIdx = (state.currentPlayerIdx + i) % count;
    if (!state.players[nextIdx].bankrupt) {
      state.currentPlayerIdx = nextIdx;
      break;
    }
  }
  state.turn += 1;
  state.doublesCount = 0;
  state.canRollAgain = false;
  state.specialRentMultiplier = null;
  state.phase = 'roll';
  const next = getCurrentPlayer(state);
  addLog(state, `➡️ Sıra ${next.name} (${next.emoji}) oyuncusuna geçti.`, 'turn');
}

// Akıllı Bot Karar Motoru
export function computeBotAction(state) {
  if (state.phase === 'gameover') return null;

  // 1. Bekleyen takas bir bota gelmişse değerlendir
  if (state.pendingTrade) {
    const target = getPlayer(state, state.pendingTrade.toId);
    if (target && target.isBot) {
      const accept = evaluateBotTrade(state, state.pendingTrade);
      return { type: 'RESPOND_TRADE', playerId: target.id, accept };
    }
  }

  // 2. Açık artırmada sıra botta ise
  if (state.phase === 'auction' && state.auction) {
    const bidder = getPlayer(state, state.auction.turnBidderId);
    if (bidder && bidder.isBot) {
      const maxWilling = Math.min(
        bidder.cash - 120,
        Math.floor(state.auction.listPrice * 1.15)
      );
      const nextBid = Math.max(10, state.auction.highestBid + 10);
      if (nextBid <= maxWilling && bidder.cash >= nextBid + 50) {
        return { type: 'AUCTION_BID', playerId: bidder.id, amount: nextBid };
      }
      return { type: 'AUCTION_PASS', playerId: bidder.id };
    }
    return null;
  }

  // 3. Borç ödeme fazında borçlu bot ise
  if (state.phase === 'debt' && state.pendingDebt) {
    const debtor = getPlayer(state, state.pendingDebt.debtorId);
    if (!debtor || !debtor.isBot) return null;
    if (debtor.cash >= state.pendingDebt.amount) {
      return { type: 'PAY_DEBT', playerId: debtor.id };
    }
    // Ev satmayı dene
    const owned = getPlayerOwnedTiles(state, debtor.id);
    for (const tid of owned) {
      if (canSellHouse(state, debtor.id, tid).ok) {
        return { type: 'SELL_HOUSE', playerId: debtor.id, tileId: tid };
      }
    }
    // İpotek etmeyi dene
    for (const tid of owned) {
      if (canMortgage(state, debtor.id, tid).ok) {
        return { type: 'MORTGAGE', playerId: debtor.id, tileId: tid };
      }
    }
    return { type: 'DECLARE_BANKRUPTCY', playerId: debtor.id };
  }

  const cur = getCurrentPlayer(state);
  if (!cur || !cur.isBot) return null;

  // 4. Kart onayı
  if (state.phase === 'card' && state.activeCard?.playerId === cur.id) {
    return { type: 'ACKNOWLEDGE_CARD', playerId: cur.id };
  }

  // 5. Zar atma (veya kodesten çıkma)
  if (state.phase === 'roll') {
    if (cur.inJail) {
      if (cur.jailFreeCards.length > 0) return { type: 'JAIL_USE_CARD', playerId: cur.id };
      if (cur.cash >= 350 && state.turn < 30) return { type: 'JAIL_PAY', playerId: cur.id };
    }
    return { type: 'ROLL_DICE', playerId: cur.id };
  }

  // 6. Satın alma kararı
  if (state.phase === 'decision') {
    const board = getBoardConfig(state.edition);
    const tile = board.tiles[cur.position];
    if (cur.cash >= tile.price + 80 || (cur.cash >= tile.price && tile.price <= 200)) {
      return { type: 'BUY_PROPERTY', playerId: cur.id };
    }
    return { type: 'START_AUCTION', playerId: cur.id };
  }

  // 7. Tur sonu: zengin bot ipotek kaldırır ve ev inşa eder
  if (state.phase === 'end_turn') {
    const owned = getPlayerOwnedTiles(state, cur.id);
    // Önce ipotek kaldır
    for (const tid of owned) {
      const unm = canUnmortgage(state, cur.id, tid);
      if (unm.ok && cur.cash - unm.cost >= 250) {
        return { type: 'UNMORTGAGE', playerId: cur.id, tileId: tid };
      }
    }
    // Sonra ev inşa et
    for (const tid of owned) {
      const board = getBoardConfig(state.edition);
      const tile = board.tiles[tid];
      if (canBuildHouse(state, cur.id, tid).ok && cur.cash - tile.houseCost >= 220) {
        return { type: 'BUILD_HOUSE', playerId: cur.id, tileId: tid };
      }
    }
    return { type: 'END_TURN', playerId: cur.id };
  }

  return null;
}

function evaluateBotTrade(state, tr) {
  const board = getBoardConfig(state.edition);
  let incoming = tr.offerCash + tr.offerJailCards * 50;
  let outgoing = tr.requestCash + tr.requestJailCards * 50;

  for (const tid of tr.offerProps) {
    const tile = board.tiles[tid];
    const prop = state.properties[tid];
    incoming += prop.mortgaged ? tile.mortgage : tile.price;
  }
  for (const tid of tr.requestProps) {
    const tile = board.tiles[tid];
    const prop = state.properties[tid];
    let val = prop.mortgaged ? tile.mortgage : tile.price;
    // Tekelini bozmak istemez
    if (tile.group && hasMonopoly(state, tr.toId, tile.group)) val *= 2.5;
    outgoing += val;
  }
  return incoming >= outgoing * 0.95;
}
