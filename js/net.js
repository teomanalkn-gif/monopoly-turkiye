// Monopoly Türkiye - Çoklu Telefon Online Oda Senkronizasyonu (PeerJS WebRTC)
// Statik GitHub Pages üzerinde sunucu gerektirmeden telefonlar arası canlı bağlantı sağlar.

const PEER_PREFIX = 'monopoly-tr-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

export function generateRoomCode(len = 5) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function getOrCreateClientId() {
  let id = localStorage.getItem('monopoly_tr_client_id');
  if (!id) {
    id = 'c_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    localStorage.setItem('monopoly_tr_client_id', id);
  }
  return id;
}

export class RoomNetwork {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.role = null; // 'host' | 'guest'
    this.roomCode = null;
    this.peer = null;
    this.hostConn = null;
    this.guestConns = new Map(); // clientId -> DataConnection
    this.destroyed = false;
  }

  _emit(name, payload) {
    if (this.handlers[name]) this.handlers[name](payload);
  }

  _checkPeerAvailable() {
    if (typeof window.Peer === 'undefined') {
      throw new Error('Canlı bağlantı kütüphanesi (PeerJS) yüklenemedi. İnternet bağlantınızı kontrol edin.');
    }
  }

  createRoom(customCode = null) {
    this._checkPeerAvailable();
    this.destroy();
    this.destroyed = false;
    this.role = 'host';
    this.roomCode = (customCode || generateRoomCode()).toUpperCase();

    return new Promise((resolve, reject) => {
      let settled = false;
      const peerId = PEER_PREFIX + this.roomCode;
      const peer = new window.Peer(peerId, { debug: 0, config: ICE_CONFIG });
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Oda açılırken zaman aşımı oluştu. Tekrar deneyin.'));
        }
      }, 12000);

      peer.on('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          this._emit('status', { state: 'connected', roomCode: this.roomCode, role: 'host' });
          resolve(this.roomCode);
        }
      });

      peer.on('connection', (conn) => {
        conn.on('open', () => {
          this._emit('peerOpen', conn);
        });
        conn.on('data', (msg) => {
          if (msg && msg.type === 'JOIN' && msg.clientId) {
            this.guestConns.set(msg.clientId, conn);
            conn._clientId = msg.clientId;
          }
          this._emit('message', { conn, msg });
        });
        conn.on('close', () => {
          if (conn._clientId && this.guestConns.get(conn._clientId) === conn) {
            this.guestConns.delete(conn._clientId);
            this._emit('guestDisconnect', { clientId: conn._clientId });
          }
        });
        conn.on('error', () => {
          if (conn._clientId && this.guestConns.get(conn._clientId) === conn) {
            this.guestConns.delete(conn._clientId);
            this._emit('guestDisconnect', { clientId: conn._clientId });
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          if (err?.type === 'unavailable-id' && !customCode) {
            // Farklı kodla otomatik dene
            this.createRoom(generateRoomCode()).then(resolve, reject);
            return;
          }
          reject(new Error(translatePeerError(err)));
        } else {
          this._emit('error', translatePeerError(err));
        }
      });

      peer.on('disconnected', () => {
        if (!this.destroyed && this.peer && !this.peer.destroyed) {
          try { this.peer.reconnect(); } catch (_) {}
        }
      });
    });
  }

  joinRoom(rawCode, joinPayload) {
    this._checkPeerAvailable();
    this.destroy();
    this.destroyed = false;
    this.role = 'guest';
    this.roomCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    return new Promise((resolve, reject) => {
      let settled = false;
      const peer = new window.Peer(undefined, { debug: 0, config: ICE_CONFIG });
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Odaya bağlanılamadı (zaman aşımı). Oda kodunu kontrol edin.'));
        }
      }, 14000);

      peer.on('open', () => {
        const conn = peer.connect(PEER_PREFIX + this.roomCode, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          conn.send({ type: 'JOIN', ...joinPayload });
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this._emit('status', { state: 'connected', roomCode: this.roomCode, role: 'guest' });
            resolve(this.roomCode);
          }
        });

        conn.on('data', (msg) => {
          this._emit('message', { conn, msg });
        });

        conn.on('close', () => {
          this._emit('status', { state: 'disconnected', roomCode: this.roomCode, role: 'guest' });
        });

        conn.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error(translatePeerError(err)));
          } else {
            this._emit('error', translatePeerError(err));
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error(translatePeerError(err)));
        } else {
          this._emit('error', translatePeerError(err));
        }
      });
    });
  }

  sendToHost(msg) {
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(msg);
      return true;
    }
    return false;
  }

  sendToGuest(clientId, msg) {
    const conn = this.guestConns.get(clientId);
    if (conn && conn.open) {
      conn.send(msg);
      return true;
    }
    return false;
  }

  broadcast(msg) {
    for (const conn of this.guestConns.values()) {
      if (conn && conn.open) {
        try { conn.send(msg); } catch (_) {}
      }
    }
  }

  destroy() {
    this.destroyed = true;
    try { this.hostConn?.close(); } catch (_) {}
    for (const c of this.guestConns.values()) {
      try { c.close(); } catch (_) {}
    }
    this.guestConns.clear();
    try { this.peer?.destroy(); } catch (_) {}
    this.peer = null;
    this.hostConn = null;
    this.role = null;
    this.roomCode = null;
  }
}

function translatePeerError(err) {
  const t = err?.type || '';
  if (t === 'peer-unavailable') return 'Bu kodla açık bir oda bulunamadı. Oda kodunu kontrol edin.';
  if (t === 'network' || t === 'server-error') return 'Bağlantı sunucusuna ulaşılamadı. İnternetinizi kontrol edin.';
  if (t === 'unavailable-id') return 'Bu oda kodu zaten kullanımda.';
  return err?.message || 'Bağlantı hatası oluştu.';
}
