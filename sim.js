// 게임 규칙과 전투 계산. 방장 기기에서만 돌고, 결과는 net.js가 다른 기기로 보냅니다.
const VW = 1280, ZMAX = 200, MAXP = 4;
const LAST = 8;
const ROLES = [
  { n: '검사', d: '앞에서 버티며 3연속 베기', sp: '회전 베기', sp2: '검기 폭풍', hp: 125, spd: 255, dmg: 21, rng: 190, cd: .36 },
  { n: '마법사', d: '터지는 마력탄으로 무리를 태움', sp: '운석 낙하', sp2: '별의 폭풍', hp: 85, spd: 235, dmg: 15, rng: 620, cd: .56 },
  { n: '드워프', d: '느리지만 무겁고 단단한 망치', sp: '대지 강타', sp2: '대지 붕괴', hp: 165, spd: 215, dmg: 40, rng: 150, cd: .62 },
  { n: '엘프 궁수', d: '빠른 발로 멀리서 연속 사격', sp: '화살비', sp2: '화살 소나기', hp: 95, spd: 280, dmg: 11, rng: 820, cd: .42 },
];
const COMMON = [
  ['힘의 룬', '공격력 +15%'], ['강인함', '최대 체력 +25'], ['신속', '이동 +8%, 공격 속도 +10%'],
  ['피의 갈증', '적을 쓰러뜨리면 체력 4 회복'], ['명상', '마력 회복 +50%'], ['급소 찌르기', '치명타 확률 +10%'],
];
const OWN = [
  [['검기', '세 번째 베기가 검기를 날림'], ['넓은 베기', '베기 거리 +20%'], ['칼바람', '회전 베기 피해 +40%']],
  [['연쇄 폭발', '마력탄 폭발 범위 +35%'], ['서리 마력', '맞은 적이 느려짐'], ['쌍둥이 탄', '마력탄 +1발']],
  [['지진 망치', '망치질이 적을 기절시킴'], ['분노', '체력이 절반 아래면 피해 +35%'], ['산울림', '대지 강타 범위와 피해 +30%']],
  [['다중 사격', '화살 +1발'], ['관통 화살', '화살이 적 하나를 더 뚫음'], ['독화살', '맞은 적이 계속 피해를 입음']],
];
const skillInfo = (role, i) => i < 6 ? COMMON[i] : OWN[role][i - 6];
const RAR = ['낡은', '강철', '룬', '전설의'];
const WEAPON = ['장검', '지팡이', '전투 망치', '장궁'];
const itemName = (role, slot, r) => RAR[r] + ' ' + (slot === 0 ? WEAPON[role] : slot === 1 ? '갑옷' : '부적');
const itemStat = (slot, pw) => slot === 0 ? `공격력 +${pw}%` : slot === 1 ? `최대 체력 +${pw * 2}` : `치명타 +${Math.round(pw / 2)}%, 마력 회복 +${pw}%`;
// 웨이브: 숫자는 적 종류, 100을 더하면 정예
const STAGES = [
  { n: '불타는 마을', w: [[[0, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 1, 1], [2, 0, 0]], [[2, 0, 0], [0, 2, 1], [3, 0]], [[103], [0, 1, 1, 2]], [[1, 1, 1, 1], [3, 2, 0], [3, 0, 1]], [[3, 3], [2, 2, 1, 1]], [[0, 1, 0], [10]]] },
  { n: '망자의 묘지', w: [[[5, 0, 0], [5, 5]], [[4, 0, 0], [5, 1, 1], [5, 5, 2]], [[2, 2, 5], [4, 0, 0, 0]], [[105], [5, 1, 1, 4]], [[1, 1, 1, 5], [4, 4, 0], [5, 5, 5]], [[3, 5], [4, 2, 5, 5]], [[5, 5], [11]]] },
  { n: '지하 감옥', w: [[[6, 0, 0], [6, 1, 1]], [[6, 6], [2, 2, 1], [1, 1, 1, 1]], [[3, 6], [0, 0, 2, 2], [6, 6, 1]], [[106], [6, 2, 2]], [[1, 1, 1, 1, 1], [6, 6, 4], [3, 6]], [[106, 1, 1], [6, 6, 2, 2]], [[6, 1], [13]]] },
  { n: '얼어붙은 산길', w: [[[7, 7], [7, 0, 0]], [[7, 7, 7], [2, 2, 0], [7, 3]], [[2, 2, 7, 7], [3, 3], [7, 7, 0, 0]], [[107], [7, 7, 7, 2]], [[3, 7, 7], [5, 5, 5], [7, 7, 7, 7]], [[103, 7], [3, 2, 2, 7]], [[7, 7], [14]]] },
  { n: '검은 성', w: [[[3, 4], [3, 2, 2]], [[4, 4, 6], [3, 3], [5, 5, 5, 4]], [[6, 6, 3], [2, 2, 2, 3], [1, 1, 1, 1, 4]], [[103, 4], [3, 3, 4]], [[106, 5, 5], [7, 7, 7], [4, 4, 3]], [[103, 104], [3, 6, 5, 4], [105, 1, 1, 1]], [[3, 3, 4], [12]]] },
  { n: '폭풍우 치는 왕의 무덤', w: [[[1, 1, 0], [7, 7]], [[0, 0, 2], [7, 7, 1], [3, 0]], [[2, 2, 5], [5, 5, 1, 1], [3, 7]], [[107], [0, 0, 7, 7]], [[5, 5, 5, 2], [3, 3, 7], [1, 1, 1, 7]], [[103, 5], [2, 2, 0, 7], [106, 5, 1]], [[15]]] },
  { n: '저주받은 피의 성당', w: [[[5, 5], [4, 0, 0]], [[4, 4, 5], [2, 2, 0]], [[3, 4, 4], [5, 5, 5, 1, 1], [6, 2, 2]], [[104, 5], [4, 4, 2, 2], [5, 5]], [[6, 6, 4], [3, 3, 5, 5], [6, 4, 4]], [[106, 4], [5, 5, 5, 5, 1]], [[16]]] },
  { n: '불타는 지옥문', w: [[[1, 1, 1], [0, 0, 7]], [[3, 7, 7], [2, 2, 1, 1, 1]], [[6, 6], [4, 4, 0, 0], [3, 3], [6, 6, 1]], [[103, 1], [7, 7, 7, 2], [4, 4, 3]], [[3, 3, 4], [5, 5, 5, 6]], [[106, 7], [4, 4, 6, 6]], [[10], [12]]] },
  { n: '하늘 성채', w: [[[1, 1, 7], [0, 0, 7]], [[3, 7, 7], [2, 2, 1]], [[6, 6, 4], [5, 5, 5, 3]], [[107, 3], [1, 1, 6, 6]], [[4, 4, 7, 7], [3, 3, 5, 5, 1]], [[106, 6], [7, 7, 7, 4, 4]], [[17], [18]]] },
];
// 보스 구간이 아니면 증원을 한 번 더 붙입니다
for (const s of STAGES) for (const e of s.w.slice(1, 6)) if (e.length < 3) e.push([...e[e.length - 1].map(v => v % 100), e[0][0] % 100]);
// hp, 속도, 피해, 사거리, 준비시간, 쉬는시간, 경험치, 몸 반경
const FOE = {
  0: { n: '해골 병사', hp: 48, spd: 105, dmg: 9, rng: 130, wind: .5, cd: 1.3, xp: 10, r: 26 },
  1: { n: '구울', hp: 34, spd: 185, dmg: 7, rng: 118, wind: .32, cd: 1.1, xp: 9, r: 26 },
  2: { n: '해골 궁수', hp: 32, spd: 95, dmg: 9, rng: 480, wind: .75, cd: 1.9, xp: 11, r: 24 },
  3: { n: '흑기사', hp: 150, spd: 80, dmg: 19, rng: 170, wind: .75, cd: 1.6, xp: 28, r: 34, arm: 1 },
  4: { n: '사교도', hp: 55, spd: 85, dmg: 14, rng: 430, wind: .8, cd: 2.6, xp: 16, r: 26 },
  5: { n: '망령', hp: 46, spd: 125, dmg: 10, rng: 195, wind: .55, cd: 1.5, xp: 13, r: 28 },
  6: { n: '감옥 간수', hp: 110, spd: 90, dmg: 14, rng: 165, wind: .62, cd: 1.4, xp: 22, r: 32 },
  7: { n: '서리 늑대', hp: 62, spd: 240, dmg: 13, rng: 198, wind: .4, cd: 1.3, xp: 13, r: 34 },
  10: { n: '도살자', hp: 860, spd: 115, dmg: 22, rng: 200, wind: .7, cd: 1, xp: 110, r: 80, arm: 1, boss: 1 },
  11: { n: '리치 모르갈', hp: 900, spd: 95, dmg: 17, rng: 600, wind: .65, cd: .9, xp: 150, r: 56, arm: 1, boss: 1 },
  13: { n: '미노타우로스 그롬', hp: 1000, spd: 118, dmg: 17, rng: 300, wind: .85, cd: 1.15, xp: 170, r: 84, arm: 1, boss: 1 },
  14: { n: '서리 거인 이스문드', hp: 1500, spd: 88, dmg: 19, rng: 270, wind: .75, cd: .8, xp: 190, r: 90, arm: 1, boss: 1 },
  12: { n: '흑룡 베르녹', hp: 2500, spd: 85, dmg: 26, rng: 350, wind: .8, cd: .8, xp: 200, r: 150, arm: 1, boss: 1 },
  // 새 보스는 그림과 행동을 기존 보스에서 빌려옵니다(art: 그림 번호, base: 행동 번호)
  15: { n: '해골왕 카잘', hp: 1000, spd: 92, dmg: 19, rng: 560, wind: .65, cd: .95, xp: 160, r: 58, arm: 1, boss: 1, art: 11, base: 11 },
  16: { n: '피의 대사제 바엘', hp: 950, spd: 100, dmg: 21, rng: 210, wind: .7, cd: 1, xp: 170, r: 80, arm: 1, boss: 1, art: 10, base: 10 },
  17: { n: '천공 기사 카엘', hp: 1100, spd: 95, dmg: 22, rng: 170, wind: .7, cd: .9, xp: 180, r: 80, arm: 1, boss: 1, art: 10, base: 10 },
  18: { n: '폭풍 마녀 세라', hp: 950, spd: 120, dmg: 18, rng: 520, wind: .6, cd: .9, xp: 170, r: 60, arm: 1, boss: 1, art: 11, base: 11 },
};
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pickOne = a => a[Math.random() * a.length | 0];
const need = lv => 50 + 32 * lv;
const lockX = enc => 520 + enc * 880;
let uid = 1;

function newPlayer(id) {
  return { id, role: -1, rd: 0, x: 200, z: 100, y: 0, vy: 0, f: 1, st: 0, t: 0, T: 1, hp: 100, mhp: 100, mp: 60, pend: 0, pkn: 0, ch: [], sk: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    gear: [[0, 0], [0, 0], [0, 0]], away: 0, resp: 0, kills: 0, dmg: 0, inv: 0, rcd: 0, combo: 0, cbt: 0, buf: 0, hit: 0, inX: 0, inZ: 0, last: null, seen: 0 };
}
function newState() {
  return { mode: 'lobby', stage: 0, enc: 0, wave: 0, queue: [], fight: 0, cam: 0, lv: 1, xp: 0, tm: 0, P: [], E: [], R: [], D: [], Z: [], B: [], F: [], fs: 1, time: 0 };
}
// 난이도: 체력, 피해, 공격 간격, 물약 회복량, 부활 대기
const DIFF = [{ n: '보통', hp: 1, dmg: 1, cd: 1, heal: .4, resp: 12 }, { n: '어려움', hp: 1.2, dmg: 1.45, cd: .78, heal: .32, resp: 15 }, { n: '지옥', hp: 1.45, dmg: 2, cd: .62, heal: .25, resp: 20 }];
const Sim = {
  diff: 1, S: newState(), get DF() { return DIFF[this.diff] || DIFF[1]; },
  stat(p) {
    const r = ROLES[p.role], s = p.sk, S = this.S;
    let dm = r.dmg * (1 + .06 * (S.lv - 1)) * (1 + .15 * s[0]) * (1 + p.gear[0][1] / 100);
    if (p.role === 2 && s[7] && p.hp < p.mhp / 2) dm *= 1 + .35 * s[7];
    return { dm, mhp: r.hp + 25 * s[1] + p.gear[1][1] * 2 + 8 * (S.lv - 1), spd: r.spd * (1 + .08 * s[2]), as: 1 + .1 * s[2], crit: .05 + .1 * s[5] + p.gear[2][1] / 200, reg: 5 * (1 + .5 * s[4] + p.gear[2][1] / 100) };
  },
  fx(k, x, z, y = 0, a = 0) { const S = this.S; S.F.push([S.fs++, k, Math.round(x), Math.round(z), Math.round(y), Math.round(a), S.time]); if (S.F.length > 16) S.F.shift(); },
  live() { return this.S.P.filter(p => p.rd && !p.away && p.st !== 5); },
  crew() { return this.S.P.filter(p => p.rd && !p.away); },
  start(save) {
    const S = this.S;
    Object.assign(S, { mode: 'play', stage: 0, lv: 1, xp: 0, E: [], R: [], D: [], Z: [] });
    if (save) { S.stage = clamp(save.stage | 0, 0, LAST); S.enc0 = clamp(save.enc | 0, 0, 6); S.lv = clamp(save.lv | 0, 1, 40); S.xp = save.xp | 0; }
    for (const p of S.P) { const q = save?.heroes?.[p.role]; p.sk = q ? q.sk.slice() : Array(9).fill(0); p.gear = q ? q.gear.map(g => g.slice()) : [[0, 0], [0, 0], [0, 0]]; p.kills = p.dmg = p.pend = 0; p.pend = Math.max(0, S.lv - 1 - p.sk.reduce((a, b) => a + b, 0)); }
    this.enter(save ? S.enc0 : 0);
    if (S.P.some(p => p.pend)) this.levelMode();
  },
  enter(enc) {
    const S = this.S;
    Object.assign(S, { enc, wave: 0, fight: 0, queue: [], E: [], R: [], Z: [], D: [], mode: 'play', cam: enc ? lockX(enc) - 420 : 0, B: this.props(S.stage, enc) });
    S.P.forEach((p, i) => { if (p.role >= 0) this.spawn(p, i); });
  },
  spawn(p, i = 0) { const s = this.stat(p); Object.assign(p, { x: this.S.cam + 180 + (i % 2) * 90, z: 40 + i * 42, y: 0, vy: 0, st: 0, t: 0, mhp: s.mhp, hp: s.mhp, mp: 100, inv: 1.5, resp: 0 }); },
  // 부서지는 물건: 0 나무통, 1 상자, 2 항아리, 3 얼음 수정
  props(st, enc) {
    const K = [[0, 1, 0], [2, 1, 2], [0, 1, 2], [3, 3, 1], [2, 1, 2], [2, 1, 0], [2, 0, 1], [1, 2, 3], [0, 2, 3]][st], B = [];
    for (let e = enc; e < 7; e++) for (let i = 0; i < 3; i++) B.push({ id: uid++, k: pickOne(K), x: lockX(e) + 130 + i * 380 + rnd(0, 250), z: Math.random() < .7 ? rnd(4, 26) : rnd(170, 192), hp: 2, hit: 0 });
    return B;
  },
  smash(b, n, f = 1) {
    if (b.hit > 0 || b.hp <= 0) return; b.hp -= n; b.hit = .12; this.fx(13, b.x, b.z, 0, (b.k + (b.hp > 0 ? 10 : 0)) * f || 20 * f); if (b.hp > 0) return;
    const q = Math.random(), S = this.S; if (q < .17) S.D.push(this.drop(4, b.x, b.z)); else if (q < .36) S.D.push(this.drop(3, b.x, b.z)); else if (q < .46) { const d = this.drop(Math.random() * 3 | 0, b.x, b.z); d.r = Math.random() < .3 ? 1 : 0; d.pw = Math.round(rnd(5, 9) * (1 + d.r * .75) * (1 + S.stage * .45)); S.D.push(d); }
  },
  levelMode() {
    const S = this.S; S.mode = 'level'; S.tm = 25;
    for (const p of S.P) if (p.pend > 0) this.deal(p);
  },
  deal(p) {
    p.pkn++; const pool = []; for (let i = 0; i < 9; i++) if (p.sk[i] < (i < 6 ? 5 : 3)) pool.push(i, ...(i > 5 ? [i] : []));
    p.ch = []; while (p.ch.length < 3 && pool.length) { const v = pickOne(pool); p.ch.push(v); for (let j = pool.length; j--;) if (pool[j] === v) pool.splice(j, 1); }
    if (!p.ch.length) p.pend = 0;
  },
  choose(p, i) {
    const s = p.ch[i]; if (!(p.pend > 0) || s === undefined) return;
    p.sk[s]++; p.pend--; const m = this.stat(p).mhp; p.hp = p.st === 5 ? p.hp : Math.min(m, p.hp + Math.max(0, m - p.mhp)); p.mhp = m; p.ch = [];
    if (p.pend > 0) this.deal(p);
  },
  addXp(v) {
    const S = this.S, n = Math.max(1, this.crew().length); S.xp += v * .8 * (1 + .55 * S.stage) / (.5 + .5 * n) * 1.15;
    while (S.xp >= need(S.lv)) { S.xp -= need(S.lv); S.lv++; for (const p of S.P) if (p.role >= 0) { p.pend++; if (p.rd && p.st !== 5) { p.mhp = this.stat(p).mhp; p.hp = Math.min(p.mhp, p.hp + p.mhp * .25); } } S.up = .7; this.fx(6, S.cam + 640, 100); }
  },
  // 입력: [x, z, 공격, 점프, 필살기, 구르기, 선택번호, 선택] 버튼은 누른 횟수
  input(p, a) {
    p.inX = clamp(+a[0] || 0, -1, 1); p.inZ = clamp(+a[1] || 0, -1, 1);
    const b = [a[2] | 0, a[3] | 0, a[4] | 0, a[5] | 0];
    if (p.last && this.S.mode === 'play') for (let i = 0; i < 4; i++) if (b[i] !== p.last[i]) { p.buf = i + 1; p.bt = .28; }
    p.last = b;
    if (this.S.mode === 'level' && a[6] === p.pkn && p.pend > 0) this.choose(p, a[7] | 0);
  },
  foe(ty, x, z) {
    const el = ty >= 100 ? 1 : 0; ty %= 100; const S = this.S, d = FOE[ty], n = Math.max(1, this.crew().length), k = d.boss ? .2 + .8 * n : .5 + .5 * n;
    const hp = d.hp * 1.6 * this.DF.hp * k * (el ? 2.6 : 1) * (1 + .75 * S.stage + .22 * S.stage * S.stage);
    S.E.push({ id: uid++, ty, el, x, z, y: 0, f: -1, st: 9, t: 0, T: d.boss ? 1.4 : .6, hp, mhp: hp, cd: rnd(.4, 1.4), hit: 0, stun: 0, slow: 0, poi: 0, pt: 0, kx: 0, mv: 0, seq: 0, off: rnd(-40, 40) });
  },
  step(dt) {
    const S = this.S; S.time += dt; S.F = S.F.filter(f => S.time - f[6] < .6);
    if (S.mode === 'lobby') {
      const c = S.P.filter(p => !p.away); if (c.length && c.every(p => p.rd)) { S.tm += dt; if (S.tm > 1.2) { this.start(this.useSave ? this.save : null); } } else S.tm = 0; return;
    }
    if (S.mode === 'level') {
      S.tm -= dt; const w = S.P.filter(p => p.pend > 0 && p.rd);
      for (const p of w) if (p.away || S.tm <= 0) while (p.pend > 0) { if (!p.ch.length) this.deal(p); if (p.pend > 0) this.choose(p, Math.random() * p.ch.length | 0); }
      if (!S.P.some(p => p.pend > 0 && p.rd)) { S.mode = 'play'; for (const p of S.P) p.inv = Math.max(p.inv, .8); } return;
    }
    if (S.mode === 'over') { S.tm -= dt; if (S.tm <= 0) this.enter(S.enc); return; }
    if (S.mode === 'clear') {
      S.tm -= dt; if (S.tm <= 0) { S.stage++; this.enter(0); } return;
    }
    if (S.mode === 'win') { S.tm -= dt; if (S.tm <= 0) { const P = S.P; Object.assign(S, newState(), { P, fs: S.fs }); for (const p of P) { p.rd = 0; p.wait = 1; p.st = 0; } } return; }
    if (!this.crew().length) return;
    if (S.up > 0 && (S.up -= dt) <= 0) { this.levelMode(); return; }
    for (const p of S.P) if (p.rd && !p.away) this.stepP(p, dt);
    for (const e of S.E) this.stepE(e, dt);
    for (const b of S.B) if (b.hit > 0) b.hit -= dt; S.B = S.B.filter(b => b.hp > 0 && b.x > S.cam - 200);
    S.E = S.E.filter(e => !(e.st === 5 && e.t >= 1));
    this.stepR(dt);
    for (const z of S.Z) { z.t += dt / z.T; if (z.t >= 1) { this.fx(7, z.x, z.z, 0, z.r + (z.mine ? 4 : z.k || 0) * 1000); if (z.mine) this.area(z.x, z.z, z.r, z.d, z.mine, .5); else for (const p of this.live()) if (Math.hypot(p.x - z.x, (p.z - z.z) * 1.7) < z.r && p.y < 60) this.hurtP(p, z.d, z.x); } }
    S.Z = S.Z.filter(z => z.t < 1);
    this.stepD(dt); this.director(dt);
  },
  director(dt) {
    const S = this.S, L = this.live();
    if (!L.length) { if (this.crew().every(p => p.st === 5)) { S.mode = 'over'; S.tm = 4; } return; }
    const lead = Math.max(...L.map(p => p.x)), avg = L.reduce((a, p) => a + p.x, 0) / L.length, lk = lockX(S.enc);
    const to = clamp(Math.max(avg - 560, lead - 860), S.cam, lk); S.cam += clamp((to - S.cam) * 4, 0, 420) * dt;
    if (!S.fight && S.cam >= lk - 6) { S.cam = lk; S.fight = 1; S.wave = 0; this.wave(); }
    if (S.fight) {
      while (S.queue.length && S.E.length < 7 + this.crew().length) { const q = S.queue.shift(); this.foe(q, FOE[q % 100].boss ? S.cam + 980 : S.cam + (Math.random() < .7 ? rnd(1000, 1240) : rnd(30, 200)), rnd(10, ZMAX - 10)); }
      if (!S.queue.length && !S.E.length) {
        const W = STAGES[S.stage].w; S.wave++;
        if (S.wave < W[S.enc].length) this.wave();
        else if (S.enc < W.length - 1) { S.enc++; S.fight = 0; S.D.push(this.drop(4, S.cam + 700, 70)); if (S.enc % 2) S.D.push(this.drop(3, S.cam + 800, 130)); this.fx(12, S.cam + 700, 70); }
        else if (S.up > 0) { /* 레벨업 먼저 */ }
        else if ((S.end = (S.end || 0) + dt) > 3) { S.end = 0; if (S.stage < LAST) { S.mode = 'clear'; S.tm = 9; } else { S.mode = 'win'; S.tm = 25; this.onWin?.(); } }
      }
    }
  },
  wave() {
    const S = this.S, w = STAGES[S.stage].w[S.enc][S.wave], n = this.crew().length; S.queue = w.slice();
    if (!FOE[w[0] % 100].boss) for (let i = 0, k = Math.round(w.length * .55 * (n - 1)); i < k; i++) S.queue.push(pickOne(w) % 100); else this.fx(11, S.cam + 900, 100);
  },
  drop(k, x, z) { return { id: uid++, k, r: 0, pw: 0, x: clamp(x, this.S.cam + 60, this.S.cam + 1220), z: clamp(z, 10, ZMAX - 10), t: 0 }; }, // k: 0~2 장비, 3 마력, 4 체력
  loot(e) {
    const S = this.S, b = FOE[e.ty].boss, n = b ? 3 + this.crew().length : e.el ? 2 : Math.random() < .2 ? 1 : 0;
    for (let i = 0; i < n; i++) { const d = this.drop(i % 3, e.x + rnd(-120, 120), e.z + rnd(-60, 60)); if (!b) d.k = Math.random() * 3 | 0; const q = Math.random() + (b ? .3 : e.el ? .2 : 0) + S.stage * .1; d.r = q > 1.08 ? 3 : q > .8 ? 2 : q > .4 ? 1 : 0; d.pw = Math.round(rnd(5, 9) * (1 + d.r * .75) * (1 + S.stage * .45)); S.D.push(d); }
    if (!b && Math.random() < .15) S.D.push(this.drop(Math.random() < .6 ? 4 : 3, e.x, e.z));
  },
  stepD(dt) {
    const S = this.S;
    for (const d of S.D) {
      d.t += dt; if (d.t < .4) continue;
      for (const p of this.live()) if (!d.x0 && Math.abs(p.x - d.x) < 42 && Math.abs(p.z - d.z) < 34) {
        if (d.k === 4) { if (p.hp >= p.mhp) continue; p.hp = Math.min(p.mhp, p.hp + p.mhp * this.DF.heal); } else if (d.k === 3) { if (p.mp >= 100) continue; p.mp = 100; }
        else { if (d.pw <= p.gear[d.k][1]) continue; p.gear[d.k] = [d.r, d.pw]; const m = this.stat(p).mhp; p.hp += Math.max(0, m - p.mhp); p.mhp = m; p.hp = Math.min(p.hp, m); }
        d.x0 = 1; this.fx(5, d.x, d.z, 0, d.k);
      }
    }
    S.D = S.D.filter(d => !d.x0 && d.t < 30); if (S.D.length > 12) S.D.shift();
  },
  stepP(p, dt) {
    const S = this.S, s = this.stat(p);
    p.inv = Math.max(0, p.inv - dt); p.rcd -= dt; p.hit = Math.max(0, p.hit - dt); p.cbt -= dt; if (p.bt > 0) p.bt -= dt; else p.buf = 0;
    if (p.st === 5) { p.t = Math.min(1, p.t + dt * 2); p.y = Math.max(0, p.y - 500 * dt); p.x = clamp(p.x, S.cam + 40, S.cam + VW - 40); if ((p.resp -= dt) <= 0) { p.st = 0; p.hp = p.mhp * .45; p.inv = 2; this.fx(12, p.x, p.z); } return; }
    p.mp = Math.min(100, p.mp + s.reg * dt); p.spw = Math.max(0, (p.spw || 0) - dt);
    const l = Math.hypot(p.inX, p.inZ), k = l > 1 ? 1 / l : 1; let mx = p.inX * k, mz = p.inZ * k;
    if (p.st === 6) { p.x += p.rf * 620 * dt; p.z += mz * 150 * dt; } if (p.slam === 2) p.x += p.f * 260 * dt;
    else if (p.st !== 4) {
      const m = p.st === 2 ? (p.role === 1 || p.role === 3 ? .4 : .22) : p.st === 3 ? .1 : 1;
      p.x += mx * s.spd * m * dt; p.z += mz * s.spd * .72 * m * dt;
      if (p.st < 2) { if (Math.abs(mx) > .15) p.f = mx > 0 ? 1 : -1; p.st = l > .15 ? 1 : 0; }
    }
    if (p.y > 0 || p.vy > 0) { p.vy -= 1750 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.slam) { const h = p.slam === 2; p.slam = 0; this.slam(p, s, h); } } }
    if (p.st >= 2) {
      const o = p.t; if (p.fz > 0) p.fz -= dt; else p.t += dt / p.T;
      if (p.st === 2 && o < .4 && p.t >= .4 && !p.slam) this.strike(p, s);
      if (p.st === 3 && o < .45 && p.t >= .45) { this.special(p, s, p.sl === 2); p.spw = p.sl === 2 ? 0 : 1.2; }
      if (p.t >= 1) { p.st = 0; p.t = 0; }
    }
    if (p.buf && (p.st < 2 || (p.st === 6 && p.buf === 1))) {
      const b = p.buf; p.buf = 0;
      if (b === 1 && p.st === 6 && p.y > 2) { p.st = 2; p.t = 0; p.T = .55; p.slam = 2; p.vy = Math.min(p.vy, -1000); p.combo = 0; p.cbt = 0; }
      else if (b === 1 && p.st === 6) { p.rush = 1; p.st = 2; p.t = 0; p.T = .42; p.f = p.rf; p.combo = 0; p.cbt = 0; }
      else if (b === 1 && p.y > 2) { p.st = 2; p.t = 0; p.T = .5; p.slam = 1; p.vy = Math.min(p.vy, -950); }
      else if (b === 1) { p.st = 2; p.t = 0; p.T = ROLES[p.role].cd / s.as; p.combo = p.cbt > 0 ? (p.combo + 1) % 3 : 0; p.cbt = p.T + .5; if (Math.abs(p.inX) > .3) p.f = p.inX > 0 ? 1 : -1; }
      if (b === 2 && p.y === 0) { p.vy = 760; p.y = 1; }
      if (b === 3) { const two = p.spw > 0 && p.mp >= 60; if (two || p.mp >= 40) { p.mp -= two ? 60 : 40; p.st = 3; p.t = 0; p.T = two ? .8 : .62; p.inv = Math.max(p.inv, .5); p.sl = two ? 2 : 1; p.spw = 0; } }
      if (b === 4 && p.rcd <= 0) { p.st = 6; p.t = 0; p.T = .34; p.rf = Math.abs(p.inX) > .2 ? Math.sign(p.inX) : p.f; p.f = p.rf; p.inv = Math.max(p.inv, .36); p.rcd = .8; }
    }
    p.x = clamp(p.x, S.cam + 40, S.cam + VW - 40); p.z = clamp(p.z, 0, ZMAX);
  },
  slam(p, s, heavy) { // 공중 내리찍기: 착지하면 주변을 흔듭니다. heavy면 구르다 뛰어든 천둥 강습
    const r = heavy ? 270 : 175; this.fx(7, p.x, p.z, 0, r + 2000); this.area(p.x, p.z, r, s.dm * (heavy ? 3.4 : 1.9), p, heavy ? 1 : .5);
  },
  strike(p, s) {
    if (p.rush) { // 구르기 공격: 앞으로 돌진하며 베기
      p.rush = 0; const x0 = p.x, S = this.S; p.x = clamp(p.x + p.f * 200, S.cam + 40, S.cam + VW - 40); this.fx(9, p.x + p.f * 50, p.z, p.y + 60, p.role);
      for (const e of S.E) if (this.hitable(e) && (e.x - x0) * p.f > -30 && (e.x - x0) * p.f < 300 + FOE[e.ty].r && Math.abs(e.z - p.z) < 56 + FOE[e.ty].r * .3) this.hurtE(e, s.dm * 1.5, p, s, 1.8, .3);
      for (const b of S.B) if ((b.x - x0) * p.f > -40 && (b.x - x0) * p.f < 320 && Math.abs(b.z - p.z) < 60) this.smash(b, 2, p.f);
      return;
    }
    const S = this.S, k = p.sk; this.fx(p.role === 1 || p.role === 3 ? 8 : 9, p.x + p.f * 50, p.z, p.y + 60, p.role);
    if (p.role === 0 || p.role === 2) {
      const third = p.role === 0 && p.combo === 2, rng = ROLES[p.role].rng * (p.role === 0 ? 1 + .2 * k[7] : 1);
      for (const e of S.E) if (this.hitable(e) && (e.x - p.x) * p.f > -30 && (e.x - p.x) * p.f < rng + FOE[e.ty].r * .7 && Math.abs(e.z - p.z) < 48 + FOE[e.ty].r * .3 && p.y < 130) this.hurtE(e, s.dm * (third ? 1.6 : 1), p, s, p.role === 2 ? 1.5 : third ? 1.6 : .6, p.role === 2 && k[6] ? .35 + .3 * k[6] : 0);
      for (const b of S.B) if ((b.x - p.x) * p.f > -40 && (b.x - p.x) * p.f < rng + 24 && Math.abs(b.z - p.z) < 60 && p.y < 110) { this.smash(b, p.role === 2 ? 2 : 1, p.f); p.fz = .04; }
      if (third && k[6]) S.R.push({ id: uid++, k: 2, x: p.x + p.f * 80, z: p.z, y: 95, vx: p.f * 620, vz: 0, vy: 0, o: p, d: s.dm * (.6 + .4 * k[6]), n: 9, l: .8, h: [] });
    } else {
      const mage = p.role === 1, n = 1 + (mage ? k[8] : k[6]);
      for (let i = 0; i < n; i++) { const a = i - (n - 1) / 2; S.R.push({ id: uid++, k: mage ? 1 : 0, x: p.x + p.f * 90, z: p.z + a * 10, y: p.y + (mage ? 158 : 150), vx: p.f * (mage ? 560 : 860), vz: a * 70, vy: 0, o: p, d: s.dm * (n > 1 ? .8 : 1), n: mage ? 1 : 1 + k[7], l: 1.2, h: [], sp: mage ? 70 * (1 + .35 * k[6]) : 0 }); }
    }
  },
  special(p, s, two) { // two: 두 번째 필살기(필살기 직후 다시 누르면 나갑니다)
    const S = this.S, k = p.sk; this.fx(3, p.x, p.z, p.y, p.role);
    if (p.role === 0) { if (two) { this.area(p.x + p.f * 150, p.z, 270, s.dm * 3.4 * (1 + .4 * k[8]), p, .7); this.area(p.x, p.z, 170, s.dm * 1.6, p, .4); } else this.area(p.x, p.z, 230, s.dm * 2.6 * (1 + .4 * k[8]), p, .4); }
    if (p.role === 2) { if (two) this.area(p.x, p.z, 470 * (1 + .15 * k[8]), s.dm * 3.2 * (1 + .3 * k[8]), p, 1.9); else this.area(p.x, p.z, 310 * (1 + .15 * k[8]), s.dm * 1.8 * (1 + .3 * k[8]), p, 1.4); }
    if (p.role === 1) { const L = S.E.filter(e => this.hitable(e)), n = two ? 7 : 4; for (let i = 0; i < n; i++) { const e = L[i % (L.length || 1)]; S.Z.push({ id: uid++, x: e ? e.x + rnd(-30, 30) : p.x + p.f * (180 + i * 90), z: e ? e.z : p.z, r: two ? 150 : 120, t: 0, T: .45 + i * .16, d: s.dm * (two ? 2.2 : 1.5), mine: p }); } }
    if (p.role === 3) for (let i = 0; i < (two ? 13 : 9); i++) S.R.push({ id: uid++, k: 8, x: p.x + p.f * 30, z: p.z, y: 120, vx: p.f * rnd(760, 900), vz: (i - (two ? 6 : 4)) * (two ? 36 : 48), vy: 0, o: p, d: s.dm * 1.0, n: 3 + k[7], l: 1.1, h: [] });
  },
  hitable(e) { return e.st !== 5 && !(e.st === 9 && FOE[e.ty].boss) && !e.gone; },
  area(x, z, r, d, p, stun) { const s = this.stat(p); for (const b of this.S.B) if (Math.hypot(b.x - x, (b.z - z) * 1.6) < r + 20) this.smash(b, 2, b.x < x ? -1 : 1); for (const e of this.S.E) if (this.hitable(e) && Math.hypot(e.x - x, (e.z - z) * 1.6) < r + FOE[e.ty].r * .6) this.hurtE(e, d, p, s, 1.6, stun, x); },
  hurtE(e, d, p, s, kb = .6, stun = 0, from) {
    const S = this.S, D = FOE[e.ty], cr = Math.random() < s.crit; d *= (cr ? 1.8 : 1) * rnd(.9, 1.1); e.hp -= d; e.hit = .09; p.dmg += Math.min(d, e.hp + d);
    this.fx(cr ? 1 : 0, e.x, e.z, e.y + (D.boss ? 250 : 165), d);
    if (p.st === 2 && (p.role === 0 || p.role === 2)) p.fz = e.fz = p.role === 2 ? .07 : .045;
    const dir = from === undefined ? p.f : Math.sign(e.x - from) || 1;
    if (!D.boss) { e.kx = dir * 260 * kb * (D.arm ? .35 : 1); if (stun) e.stun = Math.max(e.stun, stun); if (!D.arm && !e.el || kb > 1.4) { e.y = 0; e.st = 4; e.t = 0; e.T = .26; } }
    if (e.hp <= 0) { e.st = 5; e.t = 0; e.T = D.boss ? 2.2 : .95; p.kills++; if (p.sk[3] && p.st !== 5) p.hp = Math.min(p.mhp, p.hp + 4 * p.sk[3]); this.fx(2, e.x, e.z, 50, D.boss ? 2 : 1); this.addXp(D.xp * (e.el ? 3 : 1)); this.loot(e); if (D.boss) { S.Z = S.Z.filter(z => z.mine); S.R = S.R.filter(r => r.o); S.queue = []; for (const o of S.E) if (o !== e && o.st !== 5) { o.st = 5; o.t = 0; o.T = .5; } } }
  },
  hurtP(p, d, from) {
    if (p.inv > 0 || p.st === 5 || p.st === 6) return; const S = this.S;
    d *= this.DF.dmg * (1.12 + .13 * Math.max(1, this.crew().length)) * rnd(.9, 1.1) * (1 + .5 * S.stage + .06 * S.stage * S.stage) * Math.max(.55, 1 - p.gear[1][1] / 200) * (1 - .015 * Math.min(12, S.lv)); p.hp -= d; p.hit = .12; p.inv = .55; this.fx(4, p.x, p.z, p.y + 110, d);
    if (p.hp <= 0) { p.hp = 0; p.st = 5; p.t = 0; p.resp = this.DF.resp; } else if (p.st !== 3) { p.st = 4; p.t = 0; p.T = .24; p.x += (p.x < from ? -1 : 1) * 14; }
  },
  shoot(e, k, x, z, y, vx, vz, d) { this.S.R.push({ id: uid++, k, x, z, y, vx, vz, vy: 0, o: null, d, n: 1, l: 3, h: [] }); },
  zone(x, z, r, T, d, k = 0) { this.S.Z.push({ id: uid++, x, z: clamp(z, 0, ZMAX), r, t: 0, T, d, k, mine: null }); },
  stepE(e, dt) {
    const S = this.S, D = FOE[e.ty]; e.hit = Math.max(0, e.hit - dt); if (e.el) e.stun = Math.min(e.stun, .3); e.x += e.kx * dt; e.kx *= Math.exp(-7 * dt);
    if (e.poi > 0 && e.st !== 5) { e.pt += dt; if (e.pt > .5) { e.pt = 0; e.poi--; this.hurtE(e, e.pd, e.po, { crit: 0 }, 0); if (!D.boss && e.st === 4) e.st = 0; } }
    if (e.st === 5) { e.t += dt / e.T; return; }
    e.slow = Math.max(0, e.slow - dt); const sl = e.slow > 0 ? .5 : 1;
    if (e.fz > 0) { e.fz -= dt; return; }
    if (e.st === 9 || e.st === 4) { e.t += dt / e.T; if (e.t >= 1) { e.st = 0; e.t = 0; } return; }
    if (e.stun > 0) { e.stun -= dt; e.st = 0; return; }
    const L = this.live(); if (!L.length) { e.st = 0; return; }
    let q = L[0], bd = 1e9; for (const p of L) { const d = Math.hypot(p.x - e.x, (p.z - e.z) * 1.5) - (p.id === e.tg ? 60 : 0); if (d < bd) bd = d, q = p; } e.tg = q.id;
    if (D.boss) return this.boss(e, D, q, dt, sl);
    e.cd -= dt * sl; const dx = q.x - e.x, dz = q.z - e.z;
    if (e.st === 8) { e.t += dt / D.wind * sl; if (e.t >= 1) { e.st = 2; e.t = 0; e.T = e.ty === 5 || e.ty === 7 ? .4 : .3; this.foeHit(e, D, q); } return; }
    if (e.st === 2) { if (e.ty === 1) e.x += e.f * 420 * dt; if (e.ty === 5) e.x += e.f * 460 * dt; if (e.ty === 7) { e.x += e.f * 600 * dt; e.y = Math.sin(Math.min(1, e.t) * 3.14) * 46; } e.t += dt / e.T; if (e.t >= 1) { e.st = 0; e.y = 0; e.cd = D.cd * this.DF.cd * rnd(.7, 1.2); } return; }
    e.f = dx > 0 ? 1 : -1; const far = D.rng > 200, wx = q.x - e.f * (far ? 380 : D.rng * .7), wz = q.z + (e.cd > 0 && !far ? e.off : 0), ax = wx - e.x, az = wz - e.z, l = Math.hypot(ax, az);
    if (e.cd <= 0 && Math.abs(dx) < D.rng && Math.abs(dz) < (e.ty === 4 ? 200 : 30)) { e.st = 8; e.t = 0; return; }
    if (l > 12) { e.x += ax / l * D.spd * sl * dt; e.z += az / l * D.spd * .8 * sl * dt; e.st = 1; } else e.st = 0;
    for (const o of S.E) if (o !== e && o.st !== 5 && Math.abs(o.x - e.x) < 72 && Math.abs(o.z - e.z) < 24) { e.x += Math.sign(e.x - o.x || rnd(-1, 1)) * 110 * dt; e.z += Math.sign(e.z - o.z || rnd(-1, 1)) * 80 * dt; }
    e.x = clamp(e.x, S.cam - 60, S.cam + VW + 60); e.z = clamp(e.z, 0, ZMAX);
  },
  foeHit(e, D, q) {
    if (e.ty === 2) { this.fx(8, e.x, e.z, 60, 5); return this.shoot(e, 3, e.x + e.f * 70, e.z, 138, e.f * 430, 0, D.dmg); }
    if (e.ty === 4) { this.zone(q.x, q.z, 105, .85, D.dmg, this.S.stage === 1 ? 3 : 0); if (e.el) for (const p of this.live()) this.zone(p.x + rnd(-90, 90), p.z, 105, 1.15, D.dmg); return; }
    this.fx(9, e.x + e.f * 40, e.z, 60, 4); this.sweep(e, D.rng, 38, D.dmg * (e.el ? 1.3 : 1));
  },
  sweep(e, rng, dz, d) { for (const p of this.live()) if ((p.x - e.x) * e.f > -40 && (p.x - e.x) * e.f < rng + 18 && Math.abs(p.z - e.z) < dz && p.y < 95) this.hurtP(p, d, e.x); },
  boss(e, D, q, dt, sl) {
    const S = this.S, rage = e.hp < e.mhp * .5, dx = q.x - e.x, dz = q.z - e.z, ty = FOE[e.ty].base ?? e.ty, brute = ty === 10 || ty === 13, L = this.live(); dt *= rage ? 1.35 : 1;
    const ring = (r, y) => { this.fx(7, e.x, e.z, 0, r); for (const p of L) if (Math.hypot(p.x - e.x, (p.z - e.z) * 1.6) < r && p.y < y) this.hurtP(p, D.dmg, e.x); };
    if (e.st === 8) { // 준비 동작이 끝나는 순간 공격
      e.t += dt / e.T; if (brute && e.mv === 1) e.f = dx > 0 ? 1 : -1; if (e.t < 1) return; e.t = 0; e.st = 2; e.T = .42;
      if (brute) {
        if (e.mv === 0) { this.fx(9, e.x + e.f * 80, e.z, 60, 4); this.sweep(e, ty === 13 ? 330 : 235, ty === 13 ? 54 : 62, D.dmg); }
        if (e.mv === 1) { e.T = ty === 13 ? 1.9 : 1.05; e.hs = {}; }
        if (e.mv === 2) { ring(ty === 13 ? 290 : 240, 40); if (ty === 13) for (const p of L) for (let i = 0; i < (rage ? 2 : 1); i++) this.zone(p.x + (i ? rnd(-200, 200) : 0), p.z + (i ? rnd(-90, 90) : 0), 95, .8 + i * .3, D.dmg, 2); }
      }
      if (ty === 11) {
        if (e.mv === 0) for (let i = -2; i < 3; i++) this.shoot(e, 4, e.x + e.f * 90, e.z, 120, e.f * 340, i * 45 + clamp(dz, -90, 90) * .5, D.dmg);
        if (e.mv === 1) for (const p of L) for (let i = 0; i < (rage ? 4 : 3); i++) this.zone(p.x + (i ? rnd(-170, 170) : 0), p.z + (i ? rnd(-80, 80) : 0), 95, .8 + i * .28, D.dmg, 3);
        if (e.mv === 2) for (let i = 0; i < 2 + (this.crew().length > 2); i++) if (S.E.length < 9) this.foe([5, 0, 1][i], clamp(e.x + rnd(-200, 200), S.cam + 60, S.cam + 1220), rnd(20, 180));
        if (e.mv === 3) { this.fx(2, e.x, e.z, 60, 1); e.x = S.cam + (e.x > S.cam + 640 ? rnd(140, 420) : rnd(860, 1140)); e.z = rnd(30, 170); this.fx(2, e.x, e.z, 60, 1); }
      }
      if (ty === 14) {
        if (e.mv === 0) { this.sweep(e, 280, 66, D.dmg); for (let i = 0; i < (rage ? 5 : 4); i++) this.zone(e.x + e.f * (230 + i * 120), e.z, 82, .25 + i * .15, D.dmg, 1); }
        if (e.mv === 1) e.T = 1.6;
        if (e.mv === 2) { ring(230, 30); for (const p of L) { this.zone(p.x, p.z, 95, .75, D.dmg, 1); if (rage) this.zone(p.x + rnd(-190, 190), p.z + rnd(-70, 70), 95, 1.1, D.dmg, 1); } }
      }
      if (ty === 12) {
        if (e.mv === 0) this.sweep(e, 370, 78, D.dmg); if (e.mv === 1) e.T = 1.8;
        if (e.mv === 2) { e.T = .8; for (let i = 0; i < (rage ? 9 : 6); i++) this.zone(S.cam + rnd(80, 1200), rnd(10, 190), 110, .9 + i * .13, D.dmg); for (const p of L) this.zone(p.x, p.z, 110, 1, D.dmg); }
        if (e.mv === 3) ring(360, 30);
      }
      return;
    }
    if (e.st === 2) {
      if (brute && e.mv === 1) {
        e.x += e.f * (ty === 13 ? 740 : 640) * dt; for (const p of L) if (!e.hs[p.id] && Math.abs(p.x - e.x) < 105 && Math.abs(p.z - e.z) < 44 && p.y < 80) { e.hs[p.id] = 1; this.hurtP(p, D.dmg, e.x); }
        for (const b of S.B) if (Math.abs(b.x - e.x) < 110 && Math.abs(b.z - e.z) < 60) this.smash(b, 2, e.f);
        if (e.x < S.cam + 100 || e.x > S.cam + 1180) { e.x = clamp(e.x, S.cam + 100, S.cam + 1180); this.fx(7, e.x, e.z, 60, 80); if (ty === 13 && e.t < .62) { e.f = -e.f; e.hs = {}; e.z = clamp(q.z, 0, ZMAX); } else e.t = 1; }
      }
      if ((ty === 12 || ty === 14) && e.mv === 1) { e.br = (e.br || 0) + dt; if (e.br > .085) { e.br = 0; const ice = ty === 14; this.shoot(e, ice ? 7 : 6, e.x + e.f * (ice ? 150 : 300), e.z, ice ? 130 : 95, e.f * (ice ? 470 : 540), Math.sin(e.t * (ice ? 7 : 9)) * (ice ? 80 : 110), D.dmg * .6); S.R[S.R.length - 1].l = 1.5; } }
      e.t += dt / e.T; if (e.t >= 1) { e.st = 0; e.t = 0; e.cd = D.cd * this.DF.cd * rnd(.7, 1.2); } return;
    }
    e.cd -= dt; e.f = dx > 0 ? 1 : -1; const keep = { 10: 160, 13: 190, 11: 430, 14: 190, 12: 290 }[ty], ed = ty === 12 ? 220 : 110, ax = q.x - e.f * keep - e.x, l = Math.hypot(ax, dz);
    if (l > 16) { e.x += ax / l * D.spd * sl * dt; e.z += dz / l * D.spd * .8 * sl * dt; e.st = 1; } else e.st = 0;
    e.x = clamp(e.x, S.cam + ed, S.cam + VW - ed); e.z = clamp(e.z, 0, ZMAX);
    if (e.cd <= 0) {
      const near = Math.abs(dx) < D.rng && Math.abs(dz) < 60; e.st = 8; e.t = 0; e.T = D.wind; e.seq++;
      if (brute) { e.mv = e.seq % 4 === 3 ? 2 : near ? 0 : 1; if (e.mv === 1) e.T = .85; }
      if (ty === 11) e.mv = [0, 1, 3, 0, 2, 1, 3][e.seq % 7];
      if (ty === 14) { e.mv = e.seq % 4 === 0 ? 2 : e.seq % 3 === 1 ? 1 : near ? 0 : 1; if (e.mv === 1) e.T = .95; }
      if (ty === 12) { e.mv = e.seq % 5 === 0 ? 3 : e.seq % 2 ? 1 : near ? 0 : 2; if (e.mv === 1) e.T = 1; }
    }
  },
  stepR(dt) {
    const S = this.S;
    for (const r of S.R) {
      r.x += r.vx * dt; r.z += r.vz * dt; r.l -= dt; if (r.x < S.cam - 80 || r.x > S.cam + VW + 80) r.l = 0; if (r.l <= 0) continue;
      if (r.o) {
        for (const b of S.B) if (!r.h.includes(b.id) && Math.abs(b.x - r.x) < 44 && Math.abs(b.z - r.z) < 34 && r.y < 190) { r.h.push(b.id); this.smash(b, r.k === 0 ? 1 : 2, Math.sign(r.vx) || 1); }
        for (const e of S.E) if (this.hitable(e) && !r.h.includes(e.id) && Math.abs(e.x - r.x) < FOE[e.ty].r + 14 && Math.abs(e.z - r.z) < 34 + FOE[e.ty].r * .35 && r.y < (FOE[e.ty].boss ? 330 : 235)) {
          const p = r.o, s = this.stat(p); r.h.push(e.id);
          if (r.sp) { this.fx(7, r.x, r.z, r.y, r.sp); for (const o of S.E) if (this.hitable(o) && Math.hypot(o.x - r.x, (o.z - r.z) * 1.5) < r.sp + FOE[o.ty].r * .5) { this.hurtE(o, r.d * (o === e ? 1 : .7), p, s, .5, 0, r.x - r.vx); if (p.sk[7]) o.slow = .8 + .7 * p.sk[7]; } }
          else { this.hurtE(e, r.d, p, s, .4); if ((r.k === 0 || r.k === 8) && p.sk[8]) { e.poi = 4; e.pd = s.dm * .16 * p.sk[8]; e.po = p; } }
          if (--r.n <= 0) { r.l = 0; break; }
        }
      } else for (const p of this.live()) if (Math.abs(p.x - r.x) < 30 && Math.abs(p.z - r.z) < 24 && Math.abs(p.y - 40) < 85 && p.inv <= 0) { this.hurtP(p, r.d, r.x - r.vx); r.l = 0; break; }
    }
    S.R = S.R.filter(r => r.l > 0); if (S.R.length > 40) S.R.splice(0, S.R.length - 40);
  },
};
