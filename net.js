// 접속: 한 기기가 방장이 되어 게임을 계산하고, 나머지는 입력을 보내고 화면을 받습니다.
// 방장이 나가면 남은 기기가 마지막 상태에서 그 구간을 이어받습니다.
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d, arr = v => Array.isArray(v) ? v : [];
const Net = {
  room: null, on: false, host: true, e: 1, t: Date.now(), cid: '', seq: 0, snaps: [], hostPeer: null, hostSeen: 0, hostQ: -1, last: null, sent: 0, sentTxt: '', status: '연결 중', peerCount: 1,
  init() {
    try { this.cid = sessionStorage.getItem('emberCid') || ''; } catch { }
    if (!this.cid) { this.cid = Math.random().toString(36).slice(2, 7); try { sessionStorage.setItem('emberCid', this.cid); } catch { } }
    const cl = window.claude; this.status = '혼자 하기'; if (cl?.use) { this.status = '연결 중'; cl.use('room').then(r => { if (r) this.attach(r); else this.status = '혼자 하기'; }).catch(() => { this.status = '혼자 하기'; }); }
    document.addEventListener('visibilitychange', () => { if (this.room && this.host && document.hidden && this.others().some(p => !num(p.presence.hid))) { this.host = false; this.gone = 1; this.room.presence({ h: null, s: null, hid: 1 }).catch(() => { }); } else this.room?.presence({ hid: document.hidden ? 1 : null }).catch(() => { }); });
  },
  attach(r) {
    this.room = r; this.began = performance.now(); this.status = '연결 중';
    const err = () => { this.on = false; this.room = null; this.status = '혼자 하기'; if (!this.host) this.takeover(); };
    r.onConnection(v => { this.on = v; this.status = v ? '접속됨' : '다시 연결 중'; if (v) this.began = performance.now(); }, err); r.onPeers(c => this.peers(c.peers), err);
  },
  others() { return this.room ? this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.c) : []; },
  settled() { return !this.room || performance.now() - this.began > 1800; },
  peers(ps) {
    const now = performance.now(); let best = null;
    this.peerCount = ps.filter(p => p.kind === 'viewer' && (p.sameTab || p.presence.c)).length || 1;
    for (const p of ps) { const h = p.presence.h; if (!h || p.sameTab || p.kind !== 'viewer') continue; const q = { p, e: num(h.e), t: num(h.t) }; if (!best || q.e > best.e || q.e === best.e && (q.t < best.t || q.t === best.t && p.peer < best.p.peer)) best = q; }
    if (best) {
      const mine = this.host && (this.e > best.e || this.e === best.e && this.t < best.t);
      if (!mine) {
        if (this.hostPeer !== best.p.peer) { this.hostPeer = best.p.peer; this.snaps = []; this.hostQ = -1; this.hostSeen = now; this.off = null; this.jit = 20; }
        this.gone = 0; if (this.host) { this.host = false; this.room.presence({ h: null, s: null }).catch(() => { }); }
        this.e = best.e; const s = best.p.presence.s; if (s && num(s.q) !== this.hostQ) { this.hostQ = num(s.q); this.hostSeen = now; try { const v = this.decode(s), ht = num(s.n), o = now - ht; if (this.off === null || Math.abs(o - this.off) > 1500) this.off = o; else if (o < this.off) this.off = o; else { this.off += (o - this.off) * .004; this.jit += (Math.min(160, o - this.off) - this.jit) * (o - this.off > this.jit ? .25 : .02); } const L = this.snaps[this.snaps.length - 1]; if (L && ht <= L.at) this.snaps = []; this.snaps.push({ at: ht, v }); if (this.snaps.length > 12) this.snaps.shift(); this.last = v; } catch { } }
      }
    } else if (!this.host && this.hostPeer) { this.hostPeer = null; this.hostSeen = Math.min(this.hostSeen, now - 2600); }
  },
  takeover() { this.host = true; this.gone = 0; this.e++; this.t = Date.now(); this.hostPeer = null; this.snaps = []; if (this.last) this.restore(this.last); },
  tick(me, now) {
    if (this.room && !this.host && !document.hidden) { const ids = this.others().filter(p => p.peer !== this.hostPeer && !num(p.presence.hid)).map(p => String(p.presence.c)).concat(this.cid).sort(); if (now - this.hostSeen > 4000 + ids.indexOf(this.cid) * 1500) this.takeover(); }
    if (this.host) this.ingest(me);
    if (!this.room || now - this.sent < 33) return;
    const L = me.map(l => [l.k, l.r, l.rd, +l.x.toFixed(2), +l.z.toFixed(2), l.a, l.j, l.s, l.d, l.pk[0], l.pk[1]]);
    if (this.host && this.settled()) { this.sent = now; this.room.presence({ c: this.cid, L, h: { e: this.e, t: this.t }, s: this.encode() }).catch(() => { }); }
    else { const x = JSON.stringify(L); if (x !== this.sentTxt || now - this.sent > 1500) { this.sentTxt = x; this.sent = now; this.room.presence({ c: this.cid, L }).catch(() => { }); } }
  },
  // 방장: 모든 기기의 입력을 게임에 반영
  ingest(me) {
    const S = Sim.S, seen = new Set(), src = [[this.cid, me.map(l => [l.k, l.r, l.rd, l.x, l.z, l.a, l.j, l.s, l.d, l.pk[0], l.pk[1]]), 0]];
    for (const p of this.others()) src.push([String(p.presence.c).slice(0, 8), arr(p.presence.L).slice(0, 4), num(p.presence.hid)]);
    for (const [cid, L, hid] of src) for (const raw of L) {
      const a = arr(raw).map(v => num(v)), id = cid + ':' + (a[0] | 0); let p = S.P.find(q => q.id === id);
      if (!p) { if (S.P.length >= MAXP) { const i = S.P.findIndex(q => q.away && !seen.has(q.id)); if (i < 0) continue; S.P.splice(i, 1); } p = newPlayer(id); S.P.push(p); }
      seen.add(id); const back = p.away && !hid; p.away = hid ? 1 : 0; if (back) { p.inv = 2; p.last = null; if (p.rd && S.mode !== 'lobby') p.x = S.cam + 300; }
      if (p.wait) { if (!a[2]) p.wait = 0; continue; }
      if (!p.rd) {
        const r = a[1] | 0; if (r >= 0 && r < 4) { const o = S.P.find(q => q !== p && q.role === r); if (!o || o.away) { if (o) { o.role = -1; o.rd = 0; } p.role = r; } }
        if (a[2] && p.role === r && r >= 0) { p.rd = 1; p.last = null; if (S.mode !== 'lobby') { p.pend = 0; p.gear = [[0, 0], [0, 0], [0, 0]]; Sim.spawn(p, 1); p.pend = S.lv - 1; if (p.pend > 0) { if (S.mode === 'play') Sim.levelMode(); else if (S.mode === 'level') Sim.deal(p); } } }
      } else if (S.mode === 'lobby' && !a[2]) p.rd = 0;
      if (p.rd) Sim.input(p, a.slice(3));
    }
    for (const p of S.P) if (!seen.has(p.id)) p.away = 1;
    if (S.mode === 'lobby') S.P = S.P.filter(p => seen.has(p.id));
  },
  encode() {
    const S = Sim.S, r = Math.round, b = S.E.find(e => FOE[e.ty].boss && e.st !== 5);
    const s = { n: Math.round(performance.now()), df: Sim.diff, q: ++this.seq, m: S.mode, g: S.stage, e: S.enc, c: +S.cam.toFixed(1), k: S.fight, lv: S.lv, xp: r(S.xp), tm: +S.tm.toFixed(1), sv: Sim.useSave && Sim.save ? 1 : -1, sx: Sim.save ? Sim.save.stage * 10 + Sim.save.enc : -1,
      P: S.P.map(p => [p.id, p.role, p.rd, r(p.x), r(p.z), r(p.y), p.f, p.st, r(p.t * 100), r(p.hp), r(p.mhp), r(p.mp), p.pkn, p.pend, p.ch, p.sk.join(''), p.gear.flat(), p.away, r(p.resp * 10), p.kills, r(p.dmg), p.hit > 0 ? 1 : 0, p.inv > 0 ? 1 : 0, p.combo]),
      B: S.B.filter(b => b.x < S.cam + VW + 160).slice(0, 8).map(b => [b.id, b.k, r(b.x), r(b.z), b.hit > 0 ? 1 : 0]),
      E: S.E.map(e => [e.id, e.ty, r(e.x), r(e.z), r(e.y), e.f, e.st, r(Math.min(1, e.t) * 100), r(Math.max(0, e.hp / e.mhp) * 100), e.hit > 0 ? 1 : 0, e.slow > 0 ? 1 : 0, e.mv, e.el]),
      R: S.R.slice(-24).map(q => [q.id, q.k, r(q.x), r(q.z), r(q.y), r(q.vx), r(q.vz)]), D: S.D.map(d => [d.id, d.k, d.r, r(d.x), r(d.z), r(Math.min(3, d.t) * 100), d.pw]),
      Z: S.Z.map(z => [z.id, r(z.x), r(z.z), r(z.r), r(z.t * 100), z.mine ? 1 : 0, z.k || 0]), F: S.F.slice(-12).map(f => f.slice(0, 6)) };
    if (JSON.stringify(s).length > 3100) for (const k of ['F', 'R', 'D', 'Z']) s[k] = s[k].slice(-6); return s;
  },
  decode(s) {
    const A = k => arr(s[k]).filter(Array.isArray), n = (a, i) => num(a[i]);
    return { mode: String(s.m), stage: clamp(num(s.g) | 0, 0, LAST), enc: num(s.e) | 0, cam: num(s.c), fight: num(s.k), lv: num(s.lv, 1), xp: num(s.xp), tm: num(s.tm), diff: clamp(num(s.df) | 0, 0, 2), sv: num(s.sv), sx: num(s.sx),
      P: A('P').slice(0, 4).map(a => ({ id: String(a[0]), role: clamp(n(a, 1) | 0, -1, 3), rd: n(a, 2), x: n(a, 3), z: n(a, 4), y: n(a, 5), f: n(a, 6) < 0 ? -1 : 1, st: n(a, 7), t: n(a, 8) / 100, hp: n(a, 9), mhp: n(a, 10) || 1, mp: n(a, 11), pkn: n(a, 12), pend: n(a, 13), ch: arr(a[14]).map(v => clamp(num(v) | 0, 0, 8)), sk: [...String(a[15]).padEnd(9, '0').slice(0, 9)].map(v => num(v)), gear: [0, 1, 2].map(i => [clamp(num(arr(a[16])[i * 2]) | 0, 0, 3), num(arr(a[16])[i * 2 + 1])]), away: n(a, 17), resp: n(a, 18) / 10, kills: n(a, 19), dmg: n(a, 20), hit: n(a, 21), inv: n(a, 22), combo: clamp(n(a, 23) | 0, 0, 2) })),
      B: A('B').map(a => ({ id: n(a, 0), k: clamp(n(a, 1) | 0, 0, 3), x: n(a, 2), z: n(a, 3), hit: n(a, 4) })),
      E: A('E').filter(a => FOE[a[1]]).map(a => ({ id: n(a, 0), ty: n(a, 1), x: n(a, 2), z: n(a, 3), y: n(a, 4), f: n(a, 5) < 0 ? -1 : 1, st: n(a, 6), t: n(a, 7) / 100, hp: n(a, 8) / 100, hit: n(a, 9), slow: n(a, 10), mv: n(a, 11), el: n(a, 12) })),
      R: A('R').map(a => ({ id: n(a, 0), k: n(a, 1), x: n(a, 2), z: n(a, 3), y: n(a, 4), vx: n(a, 5), vz: n(a, 6) })), D: A('D').map(a => ({ id: n(a, 0), k: clamp(n(a, 1) | 0, 0, 4), r: clamp(n(a, 2) | 0, 0, 3), x: n(a, 3), z: n(a, 4), t: n(a, 5) / 100, pw: n(a, 6) })),
      Z: A('Z').map(a => ({ id: n(a, 0), x: n(a, 1), z: n(a, 2), r: Math.abs(n(a, 3)), t: n(a, 4) / 100, mine: n(a, 5), k: n(a, 6) })), F: A('F').map(a => a.map(v => num(v))) };
  },
  hostView() { const S = Sim.S; return { ...S, diff: Sim.diff, sv: Sim.useSave && Sim.save ? 1 : -1, sx: Sim.save ? Sim.save.stage * 10 + Sim.save.enc : -1, E: S.E.map(e => ({ ...e, hp: e.hp / e.mhp })) }; },
  view(now) {
    if (this.host) return this.hostView(); const q = this.snaps; if (!q.length) return this.last; const at = now - (this.off || 0) - (42 + clamp(this.jit * 1.3, 8, 150)); let i = q.length - 1; while (i > 0 && q[i - 1].at > at) i--;
    const b = q[i], a = q[i - 1]; if (!a || b.at - a.at > 400 || at - b.at > 400) return { ...b.v, F: q[q.length - 1].v.F }; const kk = (at - a.at) / (b.at - a.at), k = clamp(kk, 0, 1), kx = clamp(kk, 0, 2), lp = (x, y) => x + (y - x) * k, lx = (x, y) => x + (y - x) * kx;
    const mix = key => b.v[key].map(o => { const p = a.v[key].find(e => e.id === o.id); return p && Math.abs(p.x - o.x) < 200 ? { ...o, x: lx(p.x, o.x), z: lx(p.z, o.z), y: lp(p.y || 0, o.y || 0), t: p.st === o.st && p.t <= o.t ? lp(p.t, o.t) : o.t } : o; });
    const end = q[q.length - 1].v; return { ...b.v, cam: Math.abs(b.v.cam - a.v.cam) < 300 ? lx(a.v.cam, b.v.cam) : b.v.cam, P: mix('P'), E: mix('E'), R: mix('R'), F: end.F, mode: end.mode };
  },
  restore(v) {
    Sim.diff = v.diff ?? Sim.diff; const S = Sim.S = newState(); Object.assign(S, { stage: v.stage, lv: v.lv, xp: v.xp, fs: UI.fxSeen + 1 });
    S.P = v.P.map(o => Object.assign(newPlayer(o.id), { role: o.role, rd: o.rd, sk: o.sk, gear: o.gear, kills: o.kills, dmg: o.dmg, pend: o.pend, pkn: o.pkn }));
    if (v.mode === 'lobby' || v.mode === 'win') { for (const p of S.P) p.rd = 0; return; } if (v.mode === 'clear') S.stage = Math.min(LAST, S.stage + 1); Sim.enter(v.mode === 'clear' ? 0 : v.enc); if (S.P.some(p => p.pend > 0)) Sim.levelMode();
  },
};
