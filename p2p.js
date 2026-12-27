// GitHub 같은 일반 웹에서 쓰는 접속: 기기끼리 WebRTC로 직접 연결합니다(PeerJS 신호 서버는 처음 연결할 때만 사용).
// 방을 연 기기가 중계를 맡고, 그 기기가 나가면 남은 기기 중 하나가 다음 번호로 중계를 이어받습니다.
const VER = 14; // 올릴 때마다 ver.json과 함께 하나씩 올립니다
const P2P_ID = `jaetbul-v${VER}-`, GENS = 5; // 버전이 다른 기기끼리는 같은 방에 섞이지 않습니다
// 새 버전이 올라왔으면 첫 화면에 있을 때 스스로 새로 엽니다
async function checkVersion() {
  if (window.claude?.use || document.hidden || !['', 'lobby'].includes(UI.mode)) return;
  try { const v = (await (await fetch('ver.json?t=' + Date.now(), { cache: 'no-store' })).json()).v; const q = new URLSearchParams(location.search); if (v > VER && q.get('u') !== String(v)) { q.set('u', v); location.replace(location.pathname + '?' + q); } } catch { }
}
addEventListener('load', () => { checkVersion(); setInterval(checkVersion, 30000); }); document.addEventListener('visibilitychange', checkVersion);
class P2PRoom {
  constructor(code) { this.code = code; this.id = Math.random().toString(36).slice(2, 12); this.map = new Map(); this.mine = {}; this.L = []; this.C = []; this.conns = new Map(); this.hub = null; this.isHub = false; this.gen = 0; this.up = false; this.dead = false; this.put(this.id, {}); this.timer = setInterval(() => this.watch(), 1000); document.addEventListener('visibilitychange', this.vis = () => { if (!document.hidden && this.isHub && !this.conns.size && this.had) this.rejoin(this.gen + 1); }); }
  put(id, pr) { this.map.set(id, { peer: id, sameTab: id === this.id, isMe: id === this.id, kind: 'viewer', guest: false, by: null, presence: pr, updatedAt: Date.now() }); this.fire(); }
  fire() { if (this.q) return; this.q = true; queueMicrotask(() => { this.q = false; const ps = this.peers(); for (const f of this.L) f({ peers: ps, joined: [], left: [], updated: [] }); }); }
  peers() { return [...this.map.values()]; }
  connected() { return this.up; }
  onPeers(f) { this.L.push(f); this.fire(); return () => { }; }
  onConnection(f) { this.C.push(f); queueMicrotask(() => f(this.up)); return () => { }; }
  setUp(v) { if (this.up === v) return; this.up = v; for (const f of this.C) f(v); }
  presence(p) { for (const k in p) if (p[k] === null) delete this.mine[k]; else this.mine[k] = p[k]; this.put(this.id, { ...this.mine }); this.out({ t: 'p', id: this.id, pr: this.mine }); return Promise.resolve(); }
  tx(c, m) { try { if (c.open && (m.t !== 'p' || !(c.dataChannel?.bufferedAmount > 12000))) c.send(m); } catch { } }
  out(m, not) { if (this.isHub) { for (const c of this.conns.keys()) if (c !== not) this.tx(c, m); } else if (this.hub) this.tx(this.hub, m); }
  mkPeer(id) { return new Promise((ok, no) => { const p = id ? new Peer(id, window.PEER_OPTS) : new Peer(window.PEER_OPTS); const t = setTimeout(() => { p.destroy(); no({ type: 'timeout' }); }, 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); }); p.on('disconnected', () => { setTimeout(() => { if (!p.destroyed && !this.dead && p.disconnected) try { p.reconnect(); } catch { } }, 2000); }); }); }
  async open(gen = 0) { // 중계 맡기
    const p = await this.mkPeer(P2P_ID + this.code + '-' + gen); if (this.dead) { p.destroy(); return; } this.peer?.destroy(); this.peer = p; this.isHub = true; this.gen = gen; this.hub = null; this.setUp(true);
    p.on('connection', c => {
      c.on('open', () => { if (this.conns.size >= 7) { c.close(); return; } this.had = true; this.conns.set(c, { at: Date.now(), id: null }); this.tx(c, { t: 'all', gen, list: this.peers().map(q => [q.peer, q.presence]) }); });
      c.on('data', m => { const s = this.conns.get(c); if (!s || !m || typeof m !== 'object') return; s.at = Date.now(); if (m.t === 'p' && typeof m.id === 'string' && m.pr && typeof m.pr === 'object') { s.id ||= m.id.slice(0, 16); if (s.id === this.id) return; this.put(s.id, m.pr); this.out({ t: 'p', id: s.id, pr: m.pr }, c); } });
      const bye = () => this.drop(c); c.on('close', bye); c.on('error', bye);
    });
  }
  drop(c) { const s = this.conns.get(c); if (!s) return; this.conns.delete(c); try { c.close(); } catch { } if (s.id && ![...this.conns.values()].some(q => q.id === s.id)) { this.map.delete(s.id); this.out({ t: 'x', id: s.id }); this.fire(); } }
  async join(from = 0, wait = 14000) { // 열려 있는 중계를 찾아 접속
    const p = await this.mkPeer(); if (this.dead) { p.destroy(); return false; }
    const c = await new Promise(ok => { let left = 0; const t = setTimeout(() => { this.seen = left > 0 && left < GENS; ok(null); }, wait), cs = []; p.on('error', e => { if (e.type === 'peer-unavailable' && --left <= 0) { clearTimeout(t); ok(null); } }); for (let g = from; g < from + GENS; g++) { left++; const q = p.connect(P2P_ID + this.code + '-' + g, { serialization: 'json', reliable: true }); q.g = g; cs.push(q); q.on('open', () => { clearTimeout(t); for (const o of cs) if (o !== q) try { o.close(); } catch { } ok(q); }); } });
    if (!c) { p.destroy(); return false; } const old = this.peer; this.peer = p; if (old && old !== p) old.destroy(); this.hub = c; this.isHub = false; this.gen = c.g; this.hubAt = Date.now(); this.hubId = null;
    c.on('data', m => { if (this.hub !== c || !m || typeof m !== 'object') return; this.hubAt = Date.now(); if (m.t === 'all' && Array.isArray(m.list)) { this.map.clear(); this.put(this.id, { ...this.mine }); m.list.slice(0, 8).forEach((q, i) => { if (Array.isArray(q) && q[0] !== this.id) { this.put(String(q[0]), q[1] || {}); if (!i) this.hubId = String(q[0]); } }); this.setUp(true); this.tx(c, { t: 'p', id: this.id, pr: this.mine }); } if (m.t === 'p' && m.id !== this.id && m.pr && typeof m.pr === 'object') this.put(String(m.id), m.pr); if (m.t === 'x') { this.map.delete(m.id); this.fire(); } });
    const lost = () => { if (this.hub === c) this.lost(); }; c.on('close', lost); c.on('error', lost); return true;
  }
  lost() { if (this.dead) return; this.hub = null; this.setUp(false); if (this.hubId) { this.map.delete(this.hubId); this.fire(); } this.rejoin(this.gen + 1); }
  async rejoin(gen) { // 이름 순서대로 조금씩 늦게 시도해 한 기기만 중계를 맡게 함
    if (this.busy || this.dead) return; this.busy = true; const order = this.peers().map(p => p.peer).sort().indexOf(this.id);
    for (let i = 0; i < 8 && !this.dead; i++) { await new Promise(r => setTimeout(r, i ? 1200 : 200 + order * 900)); try { if (await this.join(Math.max(0, gen - 1), 2600)) break; } catch { } if (this.isHub && this.conns.size) break; try { await this.open(gen); break; } catch { } }
    this.busy = false;
  }
  watch() { const n = Date.now(); if (this.isHub) { for (const [c, s] of this.conns) if (n - s.at > 9000) this.drop(c); } else if (this.hub && n - this.hubAt > 5000 && !document.hidden) { const h = this.hub; this.hub = null; try { h.close(); } catch { } this.lost(); } }
  close() { this.dead = true; clearInterval(this.timer); document.removeEventListener('visibilitychange', this.vis); this.peer?.destroy(); }
}
const loadJs = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
const Party = {
  web: !window.claude?.use, code: '', state: 'idle', err: '',
  async go(code, auto) { // auto: 링크나 QR로 온 경우, 방이 없으면 그 번호로 새로 엽니다
    if (this.state === 'busy') return; this.state = 'busy'; this.err = '';
    try {
      if (!window.Peer) await loadJs('vendor/peerjs.min.js'); let r;
      if (code) { r = new P2PRoom(code); let ok = await r.join(); for (let i = 0; !ok && auto && !r.seen && i < 3; i++) { try { await r.open(); ok = true; } catch (e) { if (e.type !== 'unavailable-id') throw e; await new Promise(q => setTimeout(q, 600)); ok = await r.join(); } } if (!ok) { const seen = r.seen; r.close(); throw { type: seen ? 'blocked' : 'none' }; } }
      else for (let i = 0; ; i++) { code = String(10000 + Math.random() * 90000 | 0); r = new P2PRoom(code); try { await r.open(); break; } catch (e) { r.close(); if (e.type !== 'unavailable-id' || i > 4) throw e; } }
      this.room = r; this.code = code; this.state = 'in'; try { const q = new URLSearchParams(location.search); q.set('room', code); history.replaceState(null, '', '?' + q); } catch { } Net.attach(r);
    } catch (e) { this.state = 'idle'; this.err = e?.type === 'blocked' ? '방은 찾았는데 기기끼리 연결이 막혔어요. 모두 같은 와이파이에 연결한 뒤 다시 참가해 주세요.' : e?.type === 'none' ? '그 번호의 방을 찾지 못했어요. 번호를 확인하세요.' : '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'; }
  },
  link() { return location.origin + location.pathname + '?room=' + this.code; },
  async qr(el) { if (!window.qrcode) await loadJs('vendor/qrcode.js'); const q = qrcode(0, 'M'); q.addData(this.link()); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); },
};
// 페이지를 닫으면 방 번호를 바로 비워 다음 사람이 쓸 수 있게 합니다
addEventListener('pagehide', () => { const r = Party.room; if (r) { r.dead = true; r.peer?.destroy(); } }); addEventListener('pageshow', e => { if (e.persisted && Party.room) location.reload(); });
