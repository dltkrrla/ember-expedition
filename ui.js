// 조작(터치, 게임패드, 키보드), 화면 전환, 소리, 메인 루프
const $ = i => document.getElementById(i);
const newLocal = k => ({ k, r: -1, rd: 0, x: 0, z: 0, a: 0, j: 0, s: 0, d: 0, pk: [-1, 0], sel: 1, pad: -1 });
const UI = { fxSeen: 0, V: null, coarse: matchMedia('(pointer:coarse)').matches, bag: false, gear: '', mode: '' };
const me = [newLocal(0)], idOf = l => Net.cid + ':' + l.k, pOf = l => UI.V?.P.find(p => p.id === idOf(l));
const txt = (e, s) => { if (e.textContent !== s) e.textContent = s; }, show = (e, v) => { if (e.hidden === v) e.hidden = !v; };

// ---------- 저장: 구간이 바뀔 때마다 모든 기기에 저장해, 다음에 누가 방을 열어도 이어집니다 ----------
try { const s = JSON.parse(localStorage.getItem('emberSave')); if (s && s.heroes && s.stage * 10 + (s.enc | 0) > 0 && s.stage <= LAST) { s.enc |= 0; Sim.save = s; Sim.useSave = true; } } catch { }
function saveView(V) { if (V.stage * 10 + V.enc < 1) return; const heroes = { ...(Sim.save?.heroes || {}) }; for (const p of V.P) if (p.role >= 0) heroes[p.role] = { sk: p.sk.slice(), gear: p.gear.map(g => g.slice()) }; Sim.save = { stage: V.stage, enc: V.enc, lv: V.lv, xp: Math.round(V.xp), heroes }; Sim.useSave = true; try { localStorage.setItem('emberSave', JSON.stringify(Sim.save)); } catch { } }
try { const d = localStorage.getItem('emberDiff'); if (d !== null) Sim.diff = clamp(d | 0, 0, 2); } catch { }
function clearSave() { Sim.save = null; Sim.useSave = false; try { localStorage.removeItem('emberSave'); } catch { } }

// ---------- 소리 ----------
const Snd = {
  c: null, off: false, step: 0, next: 0,
  wake() { try { this.c ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended') this.c.resume().catch(() => { }); this.decode(); } catch { } },
  // 모든 소리는 여기로 모아 날카로운 고음을 깎고, 한꺼번에 겹쳐도 깨지지 않게 눌러 줍니다
  bus() {
    const c = this.c; if (this.b?.c === c) return this.b; const lim = c.createDynamicsCompressor(), out = c.createGain(), fx = c.createBiquadFilter(), mu = c.createBiquadFilter(), mg = c.createGain(), dl = c.createDelay(1), fb = c.createGain(), dw = c.createGain();
    lim.threshold.value = -7; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; out.gain.value = .95; lim.connect(out).connect(c.destination);
    fx.type = mu.type = 'lowpass'; fx.frequency.value = 3400; fx.Q.value = mu.Q.value = .4; mu.frequency.value = 1500; mg.gain.value = .4; fx.connect(lim); mu.connect(mg).connect(lim);
    dl.delayTime.value = .34; fb.gain.value = .3; dw.gain.value = .3; mu.connect(dl); dl.connect(fb).connect(dl); dl.connect(dw).connect(lim); const sx = c.createGain(); sx.gain.value = .78; sx.connect(lim); return this.b = { c, fx, mu, sx };
  },
  tone(f0, f1, d, type = 'square', v = .06, at = 0) { const c = this.c; if (!c || this.off || c.state !== 'running') return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); if (type === 'sawtooth' || type === 'square') { type = 'triangle'; v *= 1.35; } o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + d); g.gain.linearRampToValueAtTime(0, t + d + .02); o.connect(g).connect(this.bus().fx); o.start(t); o.stop(t + d + .03); },
  // 배경음악 한 음: 천천히 커졌다가 천천히 사라짐
  note(f, at, d, v, a, type = 'sine') { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); a = Math.min(a, d * .5); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, (d - a) / 3.2); o.connect(g).connect(this.bus().mu); o.start(t); o.stop(t + d * 1.7); },
  noise(d, f, v = .1) { const c = this.c; if (!c || this.off || c.state !== 'running') return; if (!this.buf) { this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = this.buf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.buf; q.type = 'lowpass'; q.Q.value = .3; q.frequency.setValueAtTime(f * .8, t); q.frequency.exponentialRampToValueAtTime(80, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + d); g.gain.linearRampToValueAtTime(0, t + d + .02); s.connect(q).connect(g).connect(this.bus().fx); s.start(t, Math.random() * .5, d + .03); },
  synth(k, a) { if (k < 2) { this.noise(.09, k ? 3200 : 1800, .12); if (k) this.tone(520, 180, .12, 'square', .05); } if (k === 2) { this.noise(a > 1 ? 1.2 : .3, 900, a > 1 ? .4 : .14); this.tone(180, 40, a > 1 ? 1 : .25, 'sawtooth', .07); } if (k === 3) { this.tone(140, 620, .3, 'sawtooth', .07); this.noise(.45, 1500, .2); } if (k === 4) this.tone(220, 90, .18, 'sawtooth', .08); if (k === 5) { this.tone(660, 670, .08, 'triangle', .1); this.tone(990, 1000, .14, 'triangle', .1, .08); } if (k === 6) [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, .3, 'triangle', .1, i * .09)); if (k === 7) this.noise(.35, 700, .22); if (k === 13) { this.noise(.16, 1300, .2); this.tone(150, 60, .1, 'square', .05); } if (k === 8) this.tone(a === 1 ? 880 : 420, a === 1 ? 300 : 190, .12, 'triangle', .06); if (k === 9) this.noise(.1, 1100, .05); if (k === 11) { this.tone(95, 42, 1.4, 'sawtooth', .16); this.noise(1.2, 500, .2); } if (k === 12) this.tone(440, 880, .3, 'sine', .08); },
  // 효과음 파일: 미리 풀어 두고 높낮이를 조금씩 바꿔 재생. 못 불러오면 synth로 대신합니다
  raw: {}, smp: {}, last: {}, live: 0, role: 0, duck: 0,
  preload() { for (const k of 'swing heavy foe hit1 hit2 hit3 blunt crit bow bolt burst boom sp0 sp1 sp2 sp3 kill hurt wood pot ice roar pick level heal'.split(' ')) fetch(`snd/${k}.mp3?v=12`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { this.raw[k] = b; this.decode(); }).catch(() => { }); },
  decode() { const c = this.c; if (!c) return; for (const k in this.raw) { const b = this.raw[k]; delete this.raw[k]; new Promise((y, n) => { const q = c.decodeAudioData(b, y, n); q?.catch?.(n); }).then(v => { this.smp[k] = v; }).catch(() => { }); } },
  play(k, v = 1, pitch = 1, gap = .05) {
    const c = this.c, b = this.smp[k]; if (!b) return false; if (this.off || c.state !== 'running') return true; const t = c.currentTime; if (t - (this.last[k] ?? -9) < gap || this.live > 26) return true; this.last[k] = t;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = pitch * (.94 + Math.random() * .12); g.gain.value = v; s.connect(g).connect(this.bus().sx); this.live++; s.onended = () => { this.live--; }; s.start(); return true;
  },
  fx(k, a) {
    const boss = k === 2 && a > 1; if (k === 3 || k === 11 || boss) this.duck = .8; let ok = true;
    if (k === 8) { if (a !== 5) this.role = a; ok = this.play(a === 1 ? 'bolt' : 'bow', a === 5 ? .4 : .6); }
    else if (k === 9) { if (a !== 4) this.role = a; ok = this.play(a === 4 ? 'foe' : a === 2 ? 'heavy' : 'swing', a === 4 ? .5 : .75); }
    else if (k === 0) ok = this.play(this.role === 2 ? 'blunt' : 'hit' + (1 + Math.random() * 3 | 0), .85);
    else if (k === 1) ok = this.play('crit', 1);
    else if (k === 2) ok = this.play(boss ? 'boom' : 'kill', boss ? 1 : .7) && (!boss || this.play('roar', .9, .8));
    else if (k === 3) ok = this.play('sp' + a, 1, 1, .2);
    else if (k === 4) ok = this.play('hurt', .9);
    else if (k === 5) ok = this.play('pick', .7); else if (k === 6) ok = this.play('level', .8); else if (k === 12) ok = this.play('heal', .6);
    else if (k === 7) { const q = a / 1000 | 0, z = a % 1000; ok = q === 1 ? this.play('ice', .8, .85, .09) : q === 2 ? this.play('sp2', .7, 1.2, .12) : q === 3 ? this.play('burst', .7, .75, .09) : this.play(q === 4 || z > 150 ? 'boom' : 'burst', q === 4 || z > 150 ? .95 : .75, 1, .09); }
    else if (k === 11) ok = this.play('roar', 1, 1, .5);
    else if (k === 13) { const v = Math.abs(a), full = v < 10 || v > 19; ok = this.play(['wood', 'wood', 'pot', 'ice'][v % 10], full ? .95 : .5, full ? 1 : 1.25); }
    if (!ok) this.synth(k, a);
  },
  music(boss) { const c = this.c; if (!c || this.off || c.state !== 'running') return; const bt = boss ? .17 : .27; if (this.next < c.currentTime) this.next = c.currentTime + .05; while (this.next < c.currentTime + .4) { const i = this.step++, at = this.next - c.currentTime, bar = (i >> 4) % 4, root = [110, 87.31, 98, 82.41][bar] * [1, .89, .84, 1.06, .94][UI.V?.stage || 0], m = [1, 1.5, 2, 2.378, 3, 2.378, 2, 1.5][i % 8]; if (i % 16 === 0) for (const [k, v] of [[1, .05], [1.5, .028], [2, .03], [2.378, .018]]) { this.note(root * k * .997, at, bt * 17, v, bt * 4); this.note(root * k * 1.003, at, bt * 17, v, bt * 4); } if (i % (boss ? 1 : 2) === 0) this.note(root * m, at, bt * 3, boss ? .04 : .05, .02, 'triangle'); if (boss && i % 4 === 0) this.tone(90, 38, .2, 'sine', .15, at); this.next += bt; } },
};
// 오케스트라 배경음악: 0 전투, 1 보스, 2 흑룡. 불러오지 못하면 Snd.music의 기본 음악으로 대신합니다
const SONGS = ['04aa47bf-937a-4d8b-b325-2eeccaf2de8d', 'fd45f491-5522-4fd9-98bb-dca039c1e08e', '27fdbc29-8b14-40c6-8204-fbaf1d10681a'].map(k => 'https://ai-music-tracks.s3.us-east-1.amazonaws.com/ed229504-ef71-41b6-b78b-a59b5f226601/' + k + '.mp3');
const Song = {
  el: null, g: null, cur: -1, want: 0, v: 0, cors: true, dead: false, mute: false,
  make() {
    const a = new Audio(); if (this.cors) a.crossOrigin = 'anonymous'; a.loop = true; a.preload = 'auto'; this.el = a; this.g = null; this.cur = -1;
    a.onerror = () => { if (this.el !== a) return; if (this.cors) { this.cors = false; this.make(); this.load(this.want); } else this.dead = true; }; return a;
  },
  load(i) { this.cur = i; this.v = 0; this.el.src = SONGS[i]; this.set(); this.play(); },
  play() { if (this.el?.src && this.el.paused && !this.mute && !Snd.off && !document.hidden) this.el.play().catch(() => { }); },
  set() { const v = this.v * .24 * (1 - .45 * Math.min(1, Snd.duck * 2)); if (this.cors && Snd.c && !this.g) try { const n = Snd.c.createMediaElementSource(this.el); this.g = Snd.c.createGain(); n.connect(this.g).connect(Snd.c.destination); } catch { } if (this.g) this.g.gain.value = v; else this.el.volume = v; },
  wake() { if (this.dead) return; if (!this.el) this.make(); if (this.cur < 0) this.load(this.want); else this.play(); },
  // 돌려주는 값이 true면 기본 음악이 필요 없다는 뜻
  tick(want, loud, dt) {
    Snd.duck = Math.max(0, Snd.duck - dt);
    this.want = want; if (this.dead) return false; if (!this.el || this.cur < 0) return true; const on = !this.mute && !Snd.off; if (!on) { if (!this.el.paused) this.el.pause(); return true; }
    const go = want === this.cur ? loud : 0; this.v += clamp(go - this.v, -dt * 1.4, dt * .8); if (want !== this.cur && this.v <= .01) this.load(want); this.set(); return true;
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Song.el?.pause(); else Song.play(); });
// 소리 버튼: 전부, 효과음만, 끔
let sndM = 0; try { sndM = clamp(+localStorage.getItem('emberSnd') | 0, 0, 2); } catch { }
const setSnd = m => { sndM = m; Snd.off = m === 2; Song.mute = m > 0; txt($('bSnd'), ['소리 전부', '효과음만', '소리 끔'][m]); try { localStorage.setItem('emberSnd', m); } catch { } };
setSnd(sndM); Snd.preload(); $('bSnd').onclick = () => { setSnd((sndM + 1) % 3); Song.wake(); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { Snd.wake(); Song.wake(); }, { passive: true });

// ---------- 입력 ----------
const keys = new Set(), KEY = { KeyJ: 'a', KeyK: 'j', KeyL: 's', ShiftLeft: 'd', ShiftRight: 'd', Semicolon: 'd', KeyZ: 'a', KeyX: 'j', KeyC: 's', KeyV: 'd' }, DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
let joy = null, joyV = [0, 0], padNote = false;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.repeat || e.ctrlKey || e.metaKey) { if (DIR[e.code]) e.preventDefault(); return; } if (DIR[e.code]) { keys.add(e.code); nav(me[0], DIR[e.code][0] || DIR[e.code][1]); e.preventDefault(); } if (KEY[e.code]) { me[0].hand = 1; press(me[0], KEY[e.code]); touchUI(false); } if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') press(me[0], 'a'); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function touchUI(v) { UI.touch = v; show($('touch'), v); }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !UI.touch) touchUI(true); }, true); touchUI(UI.coarse);
const stick = $('stick'), knob = $('knob'), base = $('base');
const joyMove = e => { if (!joy || e.pointerId !== joy.id) return; let x = (e.clientX - joy.x) / 48, y = (e.clientY - joy.y) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joyV = [Math.abs(x) < .16 ? 0 : x, Math.abs(y) < .16 ? 0 : y]; knob.style.transform = `translate(${x * 46}px,${y * 46}px)`; };
stick.addEventListener('pointerdown', e => { if (joy) return; e.preventDefault(); stick.setPointerCapture(e.pointerId); const r = stick.getBoundingClientRect(); base.style.cssText = `left:${clamp(e.clientX - r.left - 64, 4, r.width - 132)}px;top:${clamp(e.clientY - r.top - 64, 4, r.height - 132)}px;bottom:auto`; const b = base.getBoundingClientRect(); joy = { id: e.pointerId, x: b.left + 64, y: b.top + 64 }; joyMove(e); });
stick.addEventListener('pointermove', joyMove); const joyUp = e => { if (joy?.id !== e.pointerId) return; joy = null; joyV = [0, 0]; knob.style.transform = ''; base.style.cssText = ''; }; stick.addEventListener('pointerup', joyUp); stick.addEventListener('pointercancel', joyUp);
document.querySelectorAll('#acts button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('dn'); me[0].hand = 1; press(me[0], b.dataset.b); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => b.classList.remove('dn')); });
addEventListener('contextmenu', e => e.preventDefault());

// 로비와 스킬 선택에서는 같은 버튼이 메뉴 조작이 됩니다
const inLobby = l => { const p = pOf(l), V = UI.V; return !p || !p.rd || V?.mode === 'lobby'; };
function press(l, b) {
  Snd.wake(); Song.wake(); const p = pOf(l), V = UI.V;
  if (UI.bag) { if (b === 'j') UI.bag = false; return; }
  if (V?.mode === 'level' && p?.pend > 0) { if (b === 'a' || b === 'j') l.pk = [p.pkn, l.sel]; return; }
  if (inLobby(l)) { if (b === 'a' || b === 'j' || V && V.mode !== 'lobby') { if (l.r < 0) nav(l, 1); else ready(l, true); } else if (b === 'd') ready(l, false); return; }
  l[b]++;
}
const taken = (r, l) => UI.V?.P.find(p => p.role === r && p.id !== idOf(l) && !p.away);
function nav(l, d) {
  const V = UI.V, p = pOf(l); if (V?.mode === 'level' && p?.pend > 0) { l.sel = clamp(l.sel + d, 0, p.ch.length - 1); return; }
  if (inLobby(l) && !l.rd) { let r = l.r < 0 ? (d > 0 ? -1 : 4) : l.r; for (let i = 0; i < 4; i++) { r = (r + d + 4) % 4; if (!taken(r, l)) { l.r = r; return; } } }
}
function ready(l, v) { if (!artReady()) return; const p = pOf(l); if (v && (!p || p.role !== l.r)) return; l.rd = v ? 1 : 0; }
const padPrev = {}; let padErr = false;
// 크롬은 조이콘 왼쪽과 오른쪽을 'Joy-Con L+R' 하나로 합칩니다. 하나씩 옆으로 쥐고 쓰도록 다시 둘로 나눕니다
let joySplit = true, joyPair = false; try { joySplit = localStorage.getItem('emberJoy') !== '1'; } catch { }
const OFFB = { pressed: false, value: 0 }, half = (g, off, x, y, map) => ({ index: g.index + off, mapping: 'standard', axes: [x || 0, y || 0], buttons: map.map(i => i < 0 ? OFFB : g.buttons[i] || OFFB) });
// 크롬의 패드 기능이 놓치는 조이콘을 직접 읽습니다(WebHID). 하나라도 직접 연결하면 조이콘은 모두 이쪽으로만 받습니다
const Joy = {
  L: [], n: 0,
  add(d) {
    if (d.vendorId !== 0x57e || (d.productId !== 0x2006 && d.productId !== 0x2007) || this.L.some(q => q.d === d)) return; const q = { d, left: d.productId === 0x2006, index: 300 + this.n++, ax: [0, 0], b: Array(10).fill(false), c: null, full: false, seq: 0, seen: 0 }; this.L.push(q);
    d.addEventListener('inputreport', e => this.read(q, e.reportId, e.data)); (d.opened ? Promise.resolve() : d.open()).then(() => this.wake(q)).catch(() => { this.L = this.L.filter(v => v !== q); });
  },
  send(q, sub, arg) { return q.d.sendReport(1, new Uint8Array([q.seq++ & 15, 0, 1, 64, 64, 0, 1, 64, 64, sub, arg])).catch(() => { }); },
  // 자세한 신호(60Hz)로 바꿔 달라고 요청. 답이 올 때까지 몇 번 더 보냄
  async wake(q) { for (let i = 0; i < 6 && !q.full && this.L.includes(q); i++) { await this.send(q, 3, 0x30); await new Promise(r => setTimeout(r, 700)); } this.send(q, 0x30, 1 << this.L.indexOf(q) % 4); },
  read(q, id, v) {
    q.seen = performance.now();
    if (id === 0x30 && v.byteLength > 10) {
      q.full = true; const k = v.getUint8(q.left ? 4 : 2), m = v.getUint8(3), o = q.left ? 5 : 8, a = v.getUint8(o), b = v.getUint8(o + 1), e = v.getUint8(o + 2), x = a | (b & 15) << 8, y = b >> 4 | e << 4; if (!q.c) { if (!x && !y) return; q.c = [x, y].map(n => n > 1500 && n < 2600 ? n : 2048); }
      const f = n => Math.abs(n) < .15 ? 0 : clamp(n, -1, 1), X = f((x - q.c[0]) / 1150), Y = f((y - q.c[1]) / 1150); q.ax = q.left ? [-Y, -X] : [Y, X];
      q.b = (q.left ? [8, 1, 2, 4, 32, 16, 128, 0, 64] : [8, 2, 4, 1, 32, 16, 0, 128, 64]).map(z => !!(k & z)); q.b[9] = !!(m & (q.left ? 1 : 2));
    } else if (id === 0x3f && !q.full && v.byteLength > 2) {
      const k = v.getUint8(0), m = v.getUint8(1), h = v.getUint8(2); q.b = [k & 1, k & 2, k & 4, k & 8, k & 16, k & 32, q.left && m & 128, !q.left && m & 128, m & 64, m & 3].map(Boolean); const t = h * Math.PI / 4; q.ax = h < 8 ? [Math.sin(t), -Math.cos(t)] : [0, 0];
    }
  },
  pads() { return this.L.map(q => ({ index: q.index, mapping: 'standard', axes: q.ax, buttons: q.b.map(p => ({ pressed: p, value: +p })) })); },
  async ask() { try { for (const d of await navigator.hid.requestDevice({ filters: [{ vendorId: 0x57e, productId: 0x2006 }, { vendorId: 0x57e, productId: 0x2007 }] })) this.add(d); } catch { } },
};
if (navigator.hid) { navigator.hid.getDevices().then(L => L.forEach(d => Joy.add(d))).catch(() => { }); navigator.hid.addEventListener('connect', e => Joy.add(e.device)); navigator.hid.addEventListener('disconnect', e => { Joy.L = Joy.L.filter(q => q.d !== e.device); }); }
$('bHid').onclick = () => { $('bHid').blur(); Joy.ask(); };
function padList() {
  const o = Joy.pads(); joyPair = false; for (const g of navigator.getGamepads?.() || []) {
    if (!g || g.connected === false || Joy.L.length && /joy-?con/i.test(g.id || '')) continue; if (!/joy-?con.*l\s*\+\s*r/i.test(g.id || '')) { o.push(g); continue; } joyPair = true; if (!joySplit) { o.push(g); continue; }
    o.push(half(g, 100, g.axes[1], -g.axes[0], [14, 13, 12, 15, 18, 19, 6, -1, 4, 8]), half(g, 200, -g.axes[3], g.axes[2], [1, 3, 0, 2, 20, 21, -1, 7, 5, 9]));
  } return o;
}
$('bJoy').onclick = () => { joySplit = !joySplit; try { localStorage.setItem('emberJoy', joySplit ? '0' : '1'); } catch { } $('bJoy').blur(); };
function pads(now) {
  let G = []; try { G = padList(); } catch { padErr = true; } const used = new Set();
  for (const g of G) {
    let l = me.find(q => q.pad === g.index); const B = g.buttons.map(b => b.pressed || b.value > .5), pv = padPrev[g.index] || (padPrev[g.index] = { B: [], n: 0 }), hit = i => B[i] && !pv.B[i];
    if (!l) { if (B.some(Boolean) || Math.abs(g.axes[0]) > .6) { const lost = me.find(q => q.had && q.pad < 0); if (lost) l = lost; else if (me[0].pad < 0 && !(me[0].hand && me[0].rd)) l = me[0]; else if (me.length < 4) { l = newLocal(Math.max(...me.map(q => q.k)) + 1); me.push(l); } if (l) { const nw = !l.had; l.pad = g.index; l.had = 1; pv.B = B; if (nw && l.r < 0) nav(l, 1); if (l.k && nw) { Snd.play('pick', .8); say(`패드 ${me.indexOf(l) + 1} 연결됨`, 1.6); } if (l.k === 0) touchUI(false); } } if (!l) continue; }
    used.add(l); let x = g.axes[0] || 0, z = g.axes[1] || 0; if (g.mapping !== 'standard' && g.axes.length > 9) { const h = g.axes[9]; if (h >= -1 && h <= 1) { const a = Math.round((h + 1) * 3.5) * Math.PI / 4; x = Math.sin(a); z = -Math.cos(a); } }
    if (Math.hypot(x, z) < .25) x = z = 0; if (B[14]) x = -1; if (B[15]) x = 1; if (B[12]) z = -1; if (B[13]) z = 1; l.px = x; l.pz = z;
    const d = Math.abs(x) > .6 ? Math.sign(x) : 0; if (d && d !== pv.d) nav(l, d); pv.d = d;
    if (hit(2) || hit(5)) press(l, 'a'); if (hit(0)) press(l, 'j'); if (hit(3) || hit(7)) press(l, 's'); if (hit(1) || hit(4) || hit(6)) press(l, 'd'); if (hit(9) && l.k === 0 && !inLobby(l)) UI.bag = !UI.bag; pv.B = B;
  }
  for (const l of me) if (l.pad >= 0 && !used.has(l)) { l.px = l.pz = 0; if (!G.some(g => g.index === l.pad)) l.pad = -1; }
  for (let i = me.length; --i > 0;) if (me[i].pad < 0 && inLobby(me[i])) me.splice(i, 1);
}
function gather() { let x = joyV[0], z = joyV[1]; for (const k of keys) { x += DIR[k][0]; z += DIR[k][1]; } for (const l of me) { l.x = clamp((l.px || 0) + (l.k === 0 ? x : 0), -1, 1); l.z = clamp((l.pz || 0) + (l.k === 0 ? z : 0), -1, 1); if (UI.bag && l.k === 0) l.x = l.z = 0; } }

// ---------- 로비 ----------
$('cards').innerHTML = ROLES.map((r, i) => `<button class="hero" id="h${i}"><canvas></canvas><span><h2>${r.n}</h2><small>${r.d}<br>필살기: ${r.sp} (다시 누르면 ${r.sp2})<br>점프 중 공격: 내리찍기 · 구르기 중 공격: 돌진 베기 · 점프→구르기→공격: 천둥 강습</small><em></em></span></button>`).join('');
const cards = ROLES.map((_, i) => { const b = $('h' + i); b.onclick = () => { const l = me[0]; if (!l.rd && !taken(i, l)) l.r = i; b.blur(); }; return { b, cv: b.querySelector('canvas'), em: b.querySelector('em') }; });
$('bReady').onclick = () => { const l = me[0]; if (l.pad < 0) l.hand = 1; ready(l, !l.rd); $('bReady').blur(); };
$('bSave').onclick = () => { if (Net.host) Sim.useSave = !Sim.useSave; };
$('bDiff').onclick = () => { if (!Net.host) return; Sim.diff = (Sim.diff + 1) % 3; try { localStorage.setItem('emberDiff', Sim.diff); } catch { } };
$('bBag').onclick = () => { UI.bag = !UI.bag; }; $('bClose').onclick = () => { UI.bag = false; };
const who = (id, i) => { const l = me.find(q => idOf(q) === id); return l ? (l.k ? `이 기기 패드 ${me.indexOf(l) + 1}` : '나') : `친구 ${i}`; };
function lobbyUI(V, now) {
  partyUI();
  const m = pOf(me[0]), full = V && !m && V.P.length >= MAXP; txt($('net'), full ? '네 자리가 모두 찼어요' : Net.room || Net.status !== '혼자 하기' ? `${Net.status}, ${Net.peerCount}대 연결` : '이 기기에서만 플레이 중');
  cards.forEach((q, i) => {
    const p = V?.P.find(o => o.role === i && !o.away), mine = p && p.id === idOf(me[0]); q.b.classList.toggle('me', !!mine || me[0].r === i); q.b.classList.toggle('tk', !!p && !mine); txt(q.em, p ? `${who(p.id, V.P.filter(o => !me.some(l => idOf(l) === o.id)).indexOf(p) + 1)}${p.rd ? ', 준비 완료' : ''}` : '');
    const c = q.cv.getContext('2d'), w = q.cv.clientWidth, h = q.cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (q.cv.width !== Math.round(w * d)) q.cv.width = Math.round(w * d); if (q.cv.height !== Math.round(h * d)) q.cv.height = Math.round(h * d);
    if (!artReady()) return; c.setTransform(d, 0, 0, d, 0, 0); const bz = h / 620; c.drawImage(ART.street, [60, 1250, 640, 1560][i], 230, Math.min(480, w / bz), 582, 0, 0, w, h * .92); c.drawImage(ART.floor, 200 + i * 300, 0, 500, 200, 0, h * .86, w, h * .14); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(18,8,12,.72)'); g.addColorStop(1, 'rgba(18,8,12,.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h); glow(c, w / 2, h * .5, h * .7, HERO[i], p ? .55 : .3);
    const act = p ? now / 1000 * (p.rd ? .9 : .55) % 1.6 : 9, sz = Math.min(h / (i === 1 ? 250 : 238), w / 270); shade(c, w / 2, h - 10, 56 * sz); unit(c, 'h' + i, w / 2 - (i === 2 ? 14 : 0) * sz, h - 10, 1, act < 1 ? 2 : 0, act < 1 ? act : 0, now / 1000 + i, { scale: sz });
  });
  const l = me[0], b = $('bReady'), ok = m && m.role === l.r && l.r >= 0; b.disabled = !ok || !artReady(); const wait = V?.P.filter(p => !p.rd && !p.away && p.id !== idOf(l)).length || 0;
  txt(b, artErr ? '그림을 불러오지 못했어요' : !artReady() ? `그림 불러오는 중 ${Math.round(artN / FILES.length * 100)}%` : !ok ? (l.r >= 0 ? '자리 확인 중' : '영웅을 고르세요') : l.rd ? (wait ? `${wait}명 기다리는 중, 취소` : '출발합니다') : V.mode === 'lobby' ? '준비 완료' : '전투에 합류');
  show($('bDiff'), !!V && V.mode === 'lobby'); if (V) { txt($('bDiff'), `난이도: ${DIFF[V.diff ?? 1].n}`); $('bDiff').disabled = !Net.host; } show($('bSave'), !!V && V.sx > 0 && V.mode === 'lobby'); if (V?.sx > 0) { txt($('bSave'), V.sv > 0 ? `이어하기: ${STAGES[clamp(V.sx / 10 | 0, 0, LAST)].n} ${V.sx % 10 + 1}구간` : '처음부터 시작'); $('bSave').disabled = !Net.host; }
  txt($('help'), padErr ? '이 화면에서는 게임패드를 쓸 수 없어요. 터치나 키보드로 플레이하세요.' : UI.touch ? !Net.room || Party.web ? '왼쪽을 밀어 이동하고 오른쪽 버튼으로 싸웁니다. 가로로 돌리면 화면이 넓어집니다.' : '친구의 패드에서도 이 페이지를 열면 같은 방에 들어와요. 가로로 돌리면 화면이 넓어집니다.' : '키보드: 방향키 이동, J 공격, K 점프, L 필살기, Shift 구르기. 게임패드: 왼쪽 버튼 공격, 아래 점프, 위 필살기, 오른쪽 구르기.');
}

// ---------- 전투 화면 ----------
// 도중에 붙은 패드 안내, 인식된 패드 수
function joinUI(lob) {
  const L = me.filter(l => l.pad >= 0 && inLobby(l) && (l.k || !lob)), full = UI.V?.P.filter(p => p.rd && !p.away).length >= MAXP; show($('join'), !lob && L.length > 0);
  if (!lob && L.length) { const h = L.map(l => full ? `패드 ${me.indexOf(l) + 1}: 네 자리가 모두 찼어요` : `패드 ${me.indexOf(l) + 1}: ${l.r >= 0 ? ROLES[l.r].n : '영웅 고르기'}`).join('   '); txt($('join').children[0], h); txt($('join').children[1], full ? '' : '스틱 좌우로 영웅을 고르고, 아무 버튼이나 누르면 합류해요'); }
  show($('bJoy'), joyPair); show($('bHid'), !!navigator.hid && !UI.coarse); txt($('bHid'), Joy.L.length ? `조이콘 직접 연결: ${Joy.L.length}개, 더 추가` : '조이콘 직접 연결'); txt($('bJoy'), joySplit ? '조이콘: 하나씩 쓰기' : '조이콘: 한 쌍으로 쓰기'); let n = 0; try { n = padList().length; } catch { } const u = me.filter(l => l.pad >= 0).length; txt($('padN'), n ? `패드 ${n}개 인식됨, ${u}개 참가${n > u ? '. 참가하지 않은 패드는 버튼을 한 번 누르세요' : ''}` : '');
}
let sayT = 0; function say(s, d = 2.2) { txt($('say'), s); $('say').classList.add('on'); sayT = d; }
function toast(s) { const p = document.createElement('p'); p.textContent = s; $('toast').append(p); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => p.remove(), 3200); }
const pls = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'pl'; d.innerHTML = '<canvas width="96" height="96"></canvas><b><em style="font-style:normal"></em><span></span></b><i><u></u></i><i><u></u></i>'; $('pls').append(d); return { d, cv: d.querySelector('canvas'), role: -1, n: d.querySelector('em'), h: d.querySelector('span'), u: d.querySelectorAll('u') }; });
function hud(V) {
  const L = V.P.filter(p => p.rd && p.role >= 0); pls.forEach((q, i) => { const p = L[i]; show(q.d, !!p); if (!p) return; const mine = me.some(l => idOf(l) === p.id); q.d.classList.toggle('me', mine); q.d.classList.toggle('off', !!p.away || p.st === 5); txt(q.n, ROLES[p.role].n.split(' ')[0]); if (q.role !== p.role && artReady()) { q.role = p.role; const c = q.cv.getContext('2d', { alpha: false }); c.fillStyle = '#2a1416'; c.fillRect(0, 0, 96, 96); c.drawImage(ART.face, p.role * 96, 0, 96, 96, 0, 0, 96, 96); } txt(q.h, `${Math.ceil(p.hp)}/${Math.round(p.mhp)}`); q.u[0].style.width = clamp(p.hp / p.mhp * 100, 0, 100) + '%'; q.u[1].style.width = clamp(p.mp, 0, 100) + '%'; });
  txt($('lv').children[0], `레벨 ${V.lv}, ${DIFF[V.diff ?? 1].n}, ${STAGES[V.stage].n} ${V.enc + 1}/${STAGES[V.stage].w.length}`); $('lv').querySelector('u').style.width = clamp(V.xp / need(V.lv) * 100, 0, 100) + '%';
  const b = V.E.find(e => FOE[e.ty].boss && e.st !== 5); show($('boss'), !!b); if (b) { txt($('boss').children[0], FOE[b.ty].n); const bf = $('bossFace'), pic = b.ty === 15 ? 'art/boss15.webp' : b.ty === 16 ? 'art/boss16.webp' : ''; show(bf, !!pic); if (pic && bf.getAttribute('src') !== pic) bf.src = pic; $('boss').querySelector('u').style.width = b.hp * 100 + '%'; } UI.boss = !!b; if (b && UI.bn !== b.id) { UI.bn = b.id; say(FOE[b.ty].n, 2.6); }
  const m = pOf(me[0]); if (m?.rd) { const g = JSON.stringify(m.gear); if (UI.gear && UI.gear !== g && UI.gid === m.id + m.role) { const o = JSON.parse(UI.gear); m.gear.forEach((v, i) => { if (v[1] > o[i][1]) toast(`${itemName(m.role, i, v[0])} 장착, ${itemStat(i, v[1])}`); }); } UI.gear = g; UI.gid = m.id + m.role; $('acts').querySelector('.s').style.opacity = m.mp >= 40 ? 1 : .5; }
}
let optKey = '';
function pickUI(V) {
  const l = V.mode === 'level' && me.find(q => pOf(q)?.pend > 0 && pOf(q).rd), wait = V.mode === 'level' && !l; show($('pick'), !!l || wait);
  if (wait) { txt($('pkT'), '레벨 업'); txt($('pkS'), `동료가 스킬을 고르는 중이에요. ${Math.max(0, Math.ceil(V.tm))}초`); if (optKey !== 'w') { optKey = 'w'; $('opts').textContent = ''; } return; } if (!l) { optKey = ''; return; }
  const p = pOf(l); txt($('pkT'), `레벨 ${V.lv - p.pend + 1}, ${ROLES[p.role].n}${me.length > 1 ? ` (패드 ${me.indexOf(l) + 1})` : ''}`); txt($('pkS'), `스킬 하나를 고르세요. ${Math.max(0, Math.ceil(V.tm))}초`);
  const k = p.id + p.pkn; if (k !== optKey) { optKey = k; l.sel = Math.min(1, p.ch.length - 1); $('opts').innerHTML = p.ch.map(s => { const [n, d] = skillInfo(p.role, s); return `<button><h3>${n}</h3><small>${d}</small><b>${p.sk[s] ? `${p.sk[s]}단계에서 ${p.sk[s] + 1}단계로` : '새 스킬'}</b></button>`; }).join(''); [...$('opts').children].forEach((b, i) => b.onclick = () => { l.pk = [p.pkn, i]; l.sel = i; }); }
  [...$('opts').children].forEach((b, i) => { b.classList.toggle('on', i === l.sel); b.disabled = l.pk[0] === p.pkn; });
}
function bagUI() { const p = pOf(me[0]); show($('bag'), UI.bag && !!p?.rd); if (!UI.bag || !p?.rd) return; txt($('bgT'), ROLES[p.role].n); const row = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`; const h = p.gear.map((g, i) => row(['무기', '갑옷', '부적'][i], g[1] ? `${itemName(p.role, i, g[0])}, ${itemStat(i, g[1])}` : '아직 없음')).join('') + p.sk.map((v, i) => v ? row(`${skillInfo(p.role, i)[0]} ${v}단계`, skillInfo(p.role, i)[1]) : '').join(''); if (h !== UI.bh) { UI.bh = h; $('bagIn').innerHTML = h; } }
function endUI(V) {
  const v = V.mode === 'clear' || V.mode === 'win'; show($('end'), v); if (!v) return; txt($('edT'), V.mode === 'win' ? '폭풍 마녀 세라를 쓰러뜨렸다' : `${STAGES[V.stage].n} 돌파`); txt($('edS'), V.mode === 'win' ? `원정 완료, 최종 레벨 ${V.lv}. ${Math.ceil(V.tm)}초 뒤 처음 화면으로` : `${Math.ceil(V.tm)}초 뒤 ${STAGES[Math.min(LAST, V.stage + 1)].n}(으)로 이동`);
  const h = V.P.filter(p => p.rd && p.role >= 0).map(p => `<div><b>${ROLES[p.role].n}</b><span>처치 ${Math.round(p.kills)}, 피해 ${Math.round(p.dmg).toLocaleString('ko-KR')}</span></div>`).join(''); if (h !== UI.eh) { UI.eh = h; $('endIn').innerHTML = h; }
}

// ---------- 메인 루프 ----------
const cv = $('game'), cx = cv.getContext('2d', { alpha: false }); let Q = 1, slow = 0, fast = 0, sdt = 1 / 60, W = 0, H = 0, sc = 1, prev = 0, acc = 0, hudT = 0, pred = null;
function size() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2, 1700 / w) * Q; cv.width = Math.round(w * d); cv.height = Math.round(h * d); H = clamp(VW * h / w, 560, 1000); sc = cv.width / VW; UI.tall = VW * h / w > 1000; UI.short = VW * h / w < 560; if (UI.short) sc = cv.height / H; W = VW; SC = sc; LOW = Q < .8; cv.style.filter = LOW ? 'none' : 'blur(.4px) saturate(.9) contrast(.95) brightness(1.04)'; }
addEventListener('resize', size); size();
// 프레임이 계속 밀리면 해상도를 한 단계씩 낮춥니다
function tune(raw) { if (document.hidden || raw > .4 || UI.mode !== 'play') return; if (raw > .0235) slow++; else fast++; if (slow + fast >= 90) { if (slow > 28 && Q > .55) { Q *= .84; size(); } slow = fast = 0; } }
function predict(V, dt) { // 내 영웅은 신호를 기다리지 않고 바로 움직입니다
  const p = pOf(me[0]); if (Net.host || !p?.rd || V.mode !== 'play' || p.st > 2) { pred = null; return; } if (!pred || Math.hypot(pred.x - p.x, pred.z - p.z) > 150) pred = { x: p.x, z: p.z };
  const l = me[0], n = Math.max(1, Math.hypot(l.x, l.z)), v = ROLES[p.role].spd * (1 + .08 * p.sk[2]) * (p.st === 2 ? .3 : 1); pred.x += l.x / n * v * dt; pred.z += l.z / n * v * .72 * dt; const k = 1 - Math.exp(-dt * (l.x || l.z ? 2.2 : 9)); pred.x += (p.x - pred.x) * k; pred.z += (p.z - pred.z) * k;
  pred.x = clamp(pred.x, V.cam + 40, V.cam + VW - 40); pred.z = clamp(pred.z, 0, ZMAX); p.x = pred.x; p.z = pred.z; if (p.st < 2) { const mv = Math.hypot(l.x, l.z) > .15; p.st = mv ? 1 : 0; if (Math.abs(l.x) > .15) p.f = l.x > 0 ? 1 : -1; }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000 || 0; prev = now; sdt += (clamp(raw, .004, .05) - sdt) * .15; const dt = raw > .05 ? Math.min(.1, raw) : Math.abs(raw - sdt) < .006 ? sdt : raw; tune(raw); pads(now); gather(); Net.tick(me, now);
  if (Net.host) for (let r = dt; r > .0005; r -= 1 / 30) Sim.step(Math.min(r, 1 / 30));
  const V = UI.V = Net.view(now); if (!V) { lobbyUI(null, now); return; }
  // 새 판이 시작되면 준비 상태를 되돌림
  if (V.mode !== UI.mode) { if (V.mode === 'lobby' && UI.mode === 'win') for (const l of me) l.rd = 0; if (V.mode === 'over') say('모두 쓰러졌다\n다시 일어난다', 3.5); if (V.mode === 'win') clearSave(); if (V.mode === 'lobby') UI.ek = ''; UI.mode = V.mode; }
  const key = V.mode === 'play' ? V.stage + '/' + V.enc + '/' + !!V.fight : UI.ek; if (key !== UI.ek) { if (V.enc === 0 && !V.fight) say(STAGES[V.stage].n);  else if (!V.fight) say('앞으로 전진', 1.6); if (!V.fight || !UI.ek) saveView(V); UI.ek = key; }
  predict(V, dt); for (const f of V.F) if (f[0] > UI.fxSeen) { effect(f, V, me); Snd.fx(f[1], f[5]); UI.fxSeen = f[0]; } if (V.F.length && V.F[V.F.length - 1][0] < UI.fxSeen - 60) UI.fxSeen = 0;
  const lob = V.mode === 'lobby' || inLobby(me[0]); show($('lobby'), lob); show($('play'), !lob);
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#160e0e'; cx.fillRect(0, 0, cv.width, cv.height);
  const ox = UI.short ? (cv.width - VW * sc) / 2 : 0, oy = 0; cx.setTransform(sc, 0, 0, sc, ox, oy); cx.save(); cx.beginPath(); cx.rect(0, 0, VW, H); cx.clip(); if (!artReady()) { cx.restore(); if (lob) lobbyUI(V, now); return; } const vis = V.mode === 'lobby' ? { ...V, cam: now * .012, E: [], P: [], D: [], R: [], Z: [], B: [], stage: 0, fight: 1 } : V; render(cx, vis, H, now / 1000, dt, me.map(idOf)); cx.restore();
  if (lob) lobbyUI(V, now); if ((hudT -= dt) <= 0) { hudT = .08; joinUI(lob); if (!lob) hud(V); pickUI(lob ? { mode: '' } : V); bagUI(); endUI(V); }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); const bs = V.mode === 'play' && UI.boss ? V.E.some(e => e.ty === 12) ? 2 : 1 : 0; if (!Song.tick(bs, V.mode === 'play' ? 1 : .55, dt) && !Song.mute) Snd.music(bs > 0);
}
const rm = $('room');
$('rMake').onclick = () => Party.go(''); $('rJoin').onclick = () => { const v = $('rCode').value.replace(/\D/g, ''); if (v.length === 5) Party.go(v); else Party.err = '방 번호 5자리를 넣어 주세요.'; };
$('rCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('rJoin').click(); });
$('rShow').onclick = () => { show($('inv'), true); txt($('ivC'), Party.code); $('ivL').value = Party.link(); Party.qr($('ivQ')).catch(() => { }); }; $('ivX').onclick = () => show($('inv'), false);
$('ivS').onclick = async () => { try { if (navigator.share) await navigator.share({ title: '잿불 원정대', url: Party.link() }); else { await navigator.clipboard.writeText(Party.link()); txt($('ivS'), '복사했어요'); } } catch { $('ivL').select(); } };
function partyUI() { show(rm, Party.web); if (!Party.web) return; const s = Party.state; show($('rOut'), s !== 'in'); show($('rIn'), s === 'in'); $('rMake').disabled = $('rJoin').disabled = s === 'busy'; txt($('rMsg'), s === 'busy' ? '연결하는 중이에요' : Party.err); txt($('rNo'), Party.code); txt($('ver'), `버전 ${VER}, 스테이지 ${STAGES.length}개`); }
$('say').style.whiteSpace = 'pre-line'; Net.init(); { const q = new URLSearchParams(location.search).get('room'); if (Party.web && /^\d{5}$/.test(q || '')) Party.go(q, true); } requestAnimationFrame(frame);

// 전체 화면: 브라우저가 지원할 때만 보입니다(아이폰 사파리는 지원하지 않습니다)
if (document.documentElement.requestFullscreen) {
  const fb = $('bFull'), setFull = () => { txt(fb, document.fullscreenElement ? '창 모드' : '전체 화면'); };
  fb.onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen().catch(() => { }); };
  document.addEventListener('fullscreenchange', setFull); setFull();
} else document.querySelectorAll('#bFull').forEach(b => b.hidden = true);
