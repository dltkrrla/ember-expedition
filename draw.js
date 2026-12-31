// 그림: 도트 스프라이트 시트(art/*.webp)를 읽어 화면을 그립니다. 화면 상태(view)만 읽고 게임 규칙은 건드리지 않습니다.
const TAU = Math.PI * 2, OUT = '#120c0d', HERO = ['#d8453a', '#5cc9e4', '#e39a3e', '#9cc75a'], LIT = '#ff8a3c';
// 프레임: [x, y, 너비, 높이, 발 중심 x, 배율]
// 영웅과 도살자 0~7: 대기 2, 걷기 4, 점프, 구르기 / 8~15: 준비, 휘두름, 타격, 회수, 필살기 2, 피격, 쓰러짐
// 적 0~7: 대기, 걷기 3, 준비, 타격, 피격, 쓰러짐
const META = {
  n15: [[0, 0, 591, 665, 296, .5]], n16: [[0, 0, 591, 665, 296, .5]], n17: [[0, 0, 591, 591, 296, .6]], n18: [[0, 0, 591, 591, 296, .6]],
  h0: [[0,0,285,253,120,1],[289,0,277,264,120,1],[570,0,264,260,100,1],[838,0,273,259,106,1],[1115,0,285,253,122,1],[0,268,281,253,90,1],[285,268,257,208,109,1],[546,268,149,159,74,1],[699,268,229,337,130,1],[932,268,337,243,108,1],[0,609,355,227,115,1],[359,609,306,206,152,1],[669,609,272,243,184,1],[945,609,314,244,124,1],[1263,609,207,258,101,1],[0,871,310,78,155,1]],
  h1: [[0,0,187,319,86,1],[191,0,200,319,85,1],[395,0,209,319,97,1],[608,0,163,318,73,1],[775,0,205,318,99,1],[984,0,164,320,60,1],[1152,0,282,322,129,1],[0,326,204,213,102,1],[208,326,248,307,114,1.12],[460,326,276,245,94,1.12],[740,326,386,242,110,1.12],[1130,326,252,239,121,1.12],[0,637,266,231,99,1.12],[270,637,252,336,102,1.12],[526,637,206,234,86,1.12],[736,637,324,64,162,1.12]],
  h2: [[0,0,256,260,92,1],[260,0,255,261,98,1],[519,0,262,258,103,1],[785,0,240,258,96,1],[1029,0,250,255,108,1],[0,265,242,252,94,1],[246,265,206,298,92,1],[456,265,191,192,96,1],[651,265,264,283,144,1.08],[919,265,227,335,100,1.08],[1150,265,302,208,147,1.08],[0,604,284,216,94,1.08],[288,604,189,319,106,1.08],[481,604,248,208,120,1.08],[733,604,254,218,107,1.08],[991,604,291,94,146,1.08]],
  h3: [[0,0,272,297,142,1],[276,0,268,297,140,1],[548,0,274,282,106,1],[826,0,271,288,94,1],[1101,0,283,276,108,1],[0,301,268,286,64,1],[272,301,247,250,116,1],[523,301,209,192,104,1],[736,301,242,336,130,1.02],[982,301,304,338,136,1.02],[0,643,259,328,133,1.02],[263,643,255,293,118,1.02],[522,643,294,263,118,1.02],[820,643,291,266,120,1.02],[1115,643,219,254,112,1.02],[0,975,330,66,165,1.02]],
  e0: [[0,0,237,306,97,1],[241,0,234,304,102,1],[479,0,188,304,46,1],[671,0,201,302,80,1],[876,0,221,311,108,1.07],[0,315,399,254,123,1.07],[403,315,252,259,107,1.07],[659,315,331,111,166,1.07]],
  e1: [[0,0,190,264,69,1],[194,0,249,259,90,1],[447,0,158,262,48,1],[609,0,254,264,104,1],[867,0,246,213,82,1.03],[0,268,394,199,104,1.03],[398,268,232,246,104,1.03],[634,268,294,86,147,1.03]],
  e2: [[0,0,244,311,104,1],[248,0,228,310,98,1],[480,0,181,311,62,1],[665,0,234,311,112,1],[903,0,266,304,112,1.1],[1173,0,238,292,110,1.1],[0,315,245,272,111,1.1],[249,315,302,135,151,1.1]],
  e3: [[0,0,233,281,84,1],[237,0,241,282,104,1],[482,0,214,282,64,1],[700,0,239,281,95,1],[943,0,214,294,118,1.08],[0,298,364,234,110,1.08],[368,298,251,235,86,1.08],[623,298,299,88,150,1.08]],
  b10: [[0,0,218,322,98,1],[222,0,210,319,108,1],[436,0,184,322,86,1],[624,0,221,320,112,1],[849,0,259,332,125,1.05],[0,336,392,262,132,1.05],[396,336,296,251,154,1.05],[696,336,333,136,166,1.05],[1033,336,232,322,105,1.06],[0,662,282,262,106,1.06],[286,662,317,264,96,1.06],[607,662,216,264,99,1.06],[827,662,201,344,97,1.06],[1032,662,263,208,128,1.06],[0,1010,227,250,115,1.06],[231,1010,317,277,188,1.06]],
  it: [[0,0,119,118,60,1],[123,0,100,133,50,1],[227,0,112,116,56,1],[343,0,103,134,52,1],[450,0,110,106,55,1],[564,0,85,114,42,1],[653,0,74,104,37,1],[731,0,74,104,37,1]],
  e4: [[0,0,227,302,113,1],[231,0,236,298,118,1],[471,0,168,293,58,1],[643,0,226,293,115,1],[873,0,211,330,104,1.06],[1088,0,262,274,109,1.06],[0,334,223,256,97,1.06],[227,334,305,82,152,1.06]],
  e5: [[0,0,190,295,95,1],[194,0,264,286,132,1],[462,0,297,282,148,1],[763,0,318,295,159,1],[1085,0,230,291,115,1.04],[0,299,413,196,206,1.04],[417,299,242,290,121,1.04],[663,299,311,126,156,1.04]],
  e6: [[0,0,234,313,80,1],[238,0,256,311,93,1],[498,0,192,314,59,1],[694,0,229,312,86,1],[927,0,231,298,115,1.1],[0,318,391,259,121,1.1],[395,318,213,247,87,1.1],[612,318,310,69,155,1.1]],
  e7: [[0,0,282,196,141,1],[286,0,288,190,144,1],[578,0,325,167,162,1],[907,0,271,194,136,1],[1182,0,293,163,146,1],[0,200,339,208,170,1],[343,200,226,232,113,1],[573,200,300,122,150,1]],
  b11: [[0,0,257,288,114,1],[261,0,286,288,146,1],[551,0,271,278,148,1],[826,0,263,328,124,1],[1093,0,359,264,126,1.03],[0,332,277,341,144,1.03],[281,332,222,294,106,1.03],[507,332,321,116,160,1.03]],
  b13: [[0,0,268,294,144,1],[272,0,298,293,180,1],[574,0,219,293,116,1],[797,0,329,293,194,1],[1130,0,342,246,124,1.06],[0,298,299,241,146,1.06],[303,298,298,227,170,1.06],[605,298,301,136,150,1.06]],
  b14: [[0,0,235,324,127,1],[239,0,257,312,122,1],[500,0,210,314,112,1],[714,0,298,346,137,1],[1016,0,328,267,164,1.05],[0,350,256,313,127,1.05],[260,350,346,279,117,1.05],[610,350,360,134,180,1.05]],
  b12: [[0,0,389,284,202,1],[393,0,384,288,192,1],[781,0,419,306,201,1],[0,310,443,290,204,1],[447,310,374,314,194,1],[825,310,421,280,210,1],[0,628,388,283,202,1],[392,628,391,316,203,1],[787,628,403,257,202,1],[0,948,379,316,197,1],[383,948,405,301,202,1],[792,948,406,162,203,1]],
  r0: [[0,0,300,254,130,1,2],[304,0,294,258,123,1,0],[602,0,281,257,111,1,5],[887,0,276,270,107,1,4],[1167,0,299,254,129,1,3],[0,274,297,253,126,1,0],[301,274,272,258,102,1,1],[577,274,286,262,116,1,1],[867,274,226,206,129,1],[1097,274,283,225,101,1],[0,540,255,301,118,1],[259,540,209,323,98,1],[472,540,222,311,65,1],[698,540,271,258,116,1],[973,540,360,178,180,1],[0,867,239,311,112,1]],
  r1: [[0,0,206,323,90,1,0],[210,0,206,324,83,1,0],[420,0,210,323,96,1,1],[634,0,206,322,97,1,1],[844,0,237,324,114,1,1],[1085,0,187,325,105,1,0],[1276,0,214,329,96,1,0],[0,333,201,323,100,1,5],[205,333,172,319,86,1],[381,333,208,319,86,1],[593,333,298,318,134,1],[895,333,170,320,86,1],[1069,333,228,301,136,1.09],[1301,333,183,340,89,1.09],[0,677,376,235,121,1.09],[380,677,234,290,79,1.09]],
  r2: [[0,0,269,278,108,0.96,7],[273,0,254,283,93,0.96,1],[531,0,254,284,93,0.96,0],[789,0,260,291,99,0.96,0],[1053,0,277,282,116,0.96,4],[0,295,253,282,92,0.96,0],[257,295,249,282,88,0.96,15],[510,295,258,267,97,0.96,16],[772,295,214,258,123,1.02],[990,295,247,258,84,1.02],[0,581,282,259,95,1.02],[286,581,250,266,78,1.02],[540,581,228,225,126,1.04],[772,581,240,240,84,1.04],[1016,581,203,313,60,1.04],[1223,581,172,278,81,1.04]],
  r3: [[0,0,260,285,134,1.04,10],[264,0,263,289,137,1.04,0],[531,0,256,287,130,1.04,8],[791,0,257,301,131,1.04,0],[1052,0,261,296,135,1.04,0],[0,305,265,285,139,1.04,2],[269,305,255,296,129,1.04,0],[528,305,263,296,137,1.04,2],[795,305,242,271,118,1.02],[1041,305,255,295,123,1.02],[0,605,253,304,101,1.02],[257,605,238,284,90,1.02],[499,605,251,303,148,1.03],[754,605,260,311,144,1.03],[1018,605,251,301,130,1.03],[0,920,234,244,101,1.03]],
  pr: [[0,0,165,209,82,1],[169,0,282,152,141,1],[455,0,214,204,107,1],[673,0,267,181,134,1],[944,0,153,234,76,1],[1101,0,259,208,130,1],[0,238,216,229,108,1],[220,238,255,158,128,1]],
  fg: [[0,0,307,263,154,1],[311,0,296,239,148,1],[611,0,298,219,149,1],[913,0,304,235,152,1],[0,267,306,268,153,1],[310,267,299,291,150,1],[613,267,180,304,90,1],[797,267,304,291,152,1]]
};
const SIZE = { h0: .8, h1: .7, h2: .66, h3: .68, r0: .8, r1: .7, r2: .66, r3: .68, pr: .62, fg: 1.25, e0: .66, e1: .66, e2: .65, e3: .86, e4: .66, e5: .7, e6: .72, e7: .84, b10: 1, b11: 1.08, b13: 1.16, b14: 1.12, b12: 1.4, n15: 1, n16: 1, n17: 1, n18: 1 };
const TOP = { 1: 192, 3: 262, 5: 236, 6: 240, 7: 188 };
for(const id of [15,16,17,18]){
 const k='pose'+id;
 META[k]=Array.from({length:8},(_,i)=>[512*i,0,512,480,256,.82]);
 SIZE[k]=1;
}
const ART = {}, FILES = [...Object.keys(META), 'fx', 'fx2', 'fx3', 'fx4', 'cut', 'street', 'floor', 'sky', 'face', 'street1', 'floor1', 'sky1', 'street2', 'floor2', 'street3', 'floor3', 'sky3', 'street4', 'floor4', 'street5', 'floor5', 'sky5', 'street6', 'floor6', 'sky6', 'street7', 'floor7', 'sky7', 'street9', 'floor9', 'sky9']; let artN = 0, artErr = 0;
for (const k of FILES) { const i = new Image(); i.onload = () => artN++; i.onerror = () => { if (i.dataset.r) artErr++; else { i.dataset.r = 1; setTimeout(() => { i.src = `art/${k}.webp?r=1`; }, 800); } }; i.src = `art/${k}.webp?v=9`; ART[k] = i; }
let warm = 0; // 처음 맞는 순간 버벅이지 않도록 번쩍임 그림까지 미리 준비
const artReady = () => { if (artN < FILES.length) return false; if (warm < 2) { warm = 2; const t = mk(8, 8).getContext('2d'); for (const k of Object.keys(META)) { if (k !== 'fg') { t.drawImage(white(k), 0, 0, 8, 8); t.drawImage(dark(k), 0, 0, 8, 8); } t.drawImage(ART[k], 0, 0, 8, 8); } for (const k of ['fx', 'fx2', 'fx3', 'fx4', 'cut']) t.drawImage(ART[k], 0, 0, 8, 8); } return true; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const glows = {}, whites = {};
function glow(c, x, y, r, col, a = 1) {
  if (!glows[col]) { const g = mk(128, 128), k = g.getContext('2d'), d = k.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, col); d.addColorStop(1, 'transparent'); k.fillStyle = d; k.fillRect(0, 0, 128, 128); glows[col] = g; }
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(glows[col], x - r, y - r, r * 2, r * 2); c.restore();
}
// 번쩍임 그림은 절반 크기로, 색 바꾼 적은 지금 스테이지 것만 보관해 메모리를 아낍니다
function white(k) { if (!whites[k]) { const i = ART[k], g = mk(i.width >> 1, i.height >> 1), c = g.getContext('2d'); c.drawImage(i, 0, 0, g.width, g.height); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#fff2dc'; c.fillRect(0, 0, g.width, g.height); whites[k] = g; } return whites[k]; }
const darks = {}; // 드리우는 그림자용: 4분의 1 크기 검은 그림이라 부드럽고 가벼움
function dark(k) { if (!darks[k]) { const i = ART[k], g = mk(i.width >> 2, i.height >> 2), c = g.getContext('2d'); c.drawImage(i, 0, 0, g.width, g.height); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#060206'; c.fillRect(0, 0, g.width, g.height); darks[k] = g; } return darks[k]; }
const TINT = [null, ['#3f8f55', .42], ['#8a4a22', .38], ['#4f8fd8', .5], ['#a01c2c', .46], ['#5a6a8a', .4], ['#a0203a', .45], ['#c25a1c', .45], ['#5a7ab0', .35]], tints = {};
const NEWK = {15:'pose15',16:'pose16',17:'pose17',18:'pose18'};
function newBoss(c,e,k,x,y,big,time) {
  const t=clamp(e.t,0,1), f=e.f, phase=time*3+e.id;
  const mage=e.ty===15||e.ty===18, teleport=mage&&e.mv===3;
  const color=['#62dcff','#fa2335','#ffdc91','#817eff'][e.ty-15];
  const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
  let frame=0, dx=0, dy=0, alpha=1, sy=1, power=0;
  switch(e.st) {
    case 9: alpha=smooth(t*2); dy=-35*(1-smooth(t)); power=Math.sin(t*Math.PI); break;
    case 8:
      frame=t<.22?0:1; dx=-15*smooth(t); sy=1-.04*Math.sin(t*Math.PI);
      power=t; if(teleport)alpha=1-.95*smooth(t);
      break;
    case 2: {
      const rush=!mage&&e.mv===1;
      frame=t<(rush?.84:.46)?2:t<.92?3:0;
      dx=(rush?12:25)*(1-smooth(t)); power=1-smooth(t*1.6);
      if(teleport){frame=0;dx=0;alpha=.05+.95*smooth(t*1.5)}
      break;
    }
    case 5:
      frame=t<.2?4:t<.38?5:t<.52?6:7;
      dx=-22*smooth(t*3); alpha=1-smooth((t-.66)/.34);
      power=Math.sin(Math.PI*t); break;
    default:
      if(mage)dy=-10-6*Math.sin(phase);
      else if(e.st===1)dy=-5*Math.abs(Math.sin(phase*2));
      sy=1+.009*Math.sin(phase);
  }
  if(!CAST&&!REFL&&power)glow(c,x,y-(e.st===5?55:130),175,color,.47*power*alpha);
  sprite(c,k,frame,x+dx*f,y+dy,-f,big,{alpha,sy,flash:e.hit&&e.st!==5});
}
const BOSS_TINT = { 15: ['#8fa6e8', .5], 16: ['#7a0a18', .95] }, bossTints = {};
function bossTint(k, ty) {
  const t = BOSS_TINT[ty]; if (!t) return ART[k];
  if (!bossTints[ty]) { const i = ART[k], g = mk(i.width, i.height), c = g.getContext('2d'); c.drawImage(i, 0, 0); c.globalCompositeOperation = 'color'; c.globalAlpha = t[1] + .2; c.fillStyle = t[0]; c.fillRect(0, 0, i.width, i.height); c.globalCompositeOperation = 'screen'; c.globalAlpha = t[1] * .25; c.fillRect(0, 0, i.width, i.height); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0); bossTints[ty] = g; }
  return bossTints[ty];
}
function tinted(k, st) {
  if (!TINT[st] || !/^e[0-6]$/.test(k) || (k === 'e4' && st === 4) || (k === 'e5' && st === 1) || (k === 'e6' && st === 2)) return ART[k];
  if (tints.st !== st) { for (const q in tints) delete tints[q]; tints.st = st; } if (!tints[k]) { const i = ART[k], g = mk(i.width, i.height), c = g.getContext('2d'), [col, a] = TINT[st]; c.drawImage(i, 0, 0); c.globalCompositeOperation = 'color'; c.globalAlpha = a + .25; c.fillStyle = col; c.fillRect(0, 0, i.width, i.height); c.globalCompositeOperation = 'screen'; c.globalAlpha = a * .32; c.fillRect(0, 0, i.width, i.height); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0); tints[k] = g; } return tints[k];
}
let CAST = null, REFL = 0; // CAST: 바닥에 눕힌 그림자, REFL: 바닥에 비친 모습을 그리는 중
function sprite(c, k, i, x, y, f, z = 1, o = {}) { // 발 위치 (x, y)
  const m = META[k][i], s = SIZE[k] * m[5] * z; if (m[6]) y -= m[6] * s;
  if (CAST) { const g = CAST.y - y, h = Math.max(.12, .34 - g * .0004); c.save(); c.globalAlpha *= (o.alpha ?? 1) * Math.max(.2, .62 - g * .0018); c.transform(f, 0, -CAST.k * h * 1.5, -h, x + CAST.k * g * .3, CAST.y - 3); c.drawImage(dark(k), m[0] / 4, m[1] / 4, m[2] / 4, m[3] / 4, -m[4] * s, -m[3] * s, m[2] * s, m[3] * s); c.restore(); return; }
  if (REFL) { c.save(); c.globalAlpha *= (o.alpha ?? 1) * REFL; c.transform(f, 0, 0, -.62, x, CAST_Y * 2 - y); c.drawImage(o.img || ART[k], m[0], m[1] + m[3] * .35, m[2], m[3] * .65, -m[4] * s, -m[3] * s * .65, m[2] * s, m[3] * s * .65); c.restore(); return; } c.save(); c.translate(x, y); c.scale(f, 1); if (o.rot) { c.translate(0, -m[3] * s / 2); c.rotate(o.rot); c.translate(0, m[3] * s / 2); } if (o.alpha !== undefined) c.globalAlpha *= o.alpha; if (o.sy) c.scale(1, o.sy);
  c.drawImage(o.img || ART[k], m[0], m[1], m[2], m[3], -m[4] * s, -m[3] * s, m[2] * s, m[3] * s);
  if (o.flash) { c.globalAlpha *= k[0] === 'b' ? .26 : .72; c.drawImage(white(k), m[0] / 2, m[1] / 2, m[2] / 2, m[3] / 2, -m[4] * s, -m[3] * s, m[2] * s, m[3] * s); } c.restore();
}
const FX = i => [i % 4 * 320, (i >> 2) * 360, 320, 360];
let CAST_Y = 0;
function fxArt(c, i, x, y, z = 1, o = {}) { // 8번부터 fx2, 16번부터 fx3, 24번부터 fx4
  const im = ART[['fx', 'fx2', 'fx3', 'fx4'][i >> 3]]; i &= 7; const [a, b, w, h] = FX(i); c.save(); c.translate(x, y); if (o.add) c.globalCompositeOperation = 'lighter'; c.scale(o.f || 1, 1); if (o.rot) c.rotate(o.rot); if (o.sy) c.scale(1, o.sy); if (o.alpha !== undefined) c.globalAlpha *= Math.max(0, o.alpha); c.drawImage(im, a, b, w, h, -w / 2 * z, -h / 2 * z, w * z, h * z); c.restore(); }

// ---------- 동작별 프레임 ----------
function unit(c, k, x, y, f, st, t, w, o = {}) {
  const z = o.scale || 1, a = { alpha: o.alpha, flash: o.flash, img: o.img }; let i = 0, dx = 0, dy = 0;
  if (k[0] === 'h') {
    const r = +k[1]; i = Math.floor(w * 2.2) % 2;
    if (st === 1) { k = 'r' + r; i = Math.floor(w * [13, 11, 12, 14][r]) % 8; }
    if (o.air) { i = 6; k = 'h' + r; }
    if (st === 2) { i = t < .2 ? 8 : t < .38 ? 9 : t < .74 ? 10 : 11; k = 'h' + r; if (o.combo) { k = 'r' + r; i += o.combo === 2 ? 4 : 0; } if (t > .3 && t < .55) dx = f * (t - .3) * 40; else if (t >= .55) dx = f * 10 * (1 - t) / .45; }
    if (st === 3) { if (r === 0) { i = Math.floor(t * 9) % 2 ? 13 : 12; f *= Math.floor(t * 4.5) % 2 ? -1 : 1; } else if (r === 2) { i = t < .45 ? 12 : 13; dy = t < .45 ? -Math.sin(t / .45 * Math.PI) * 90 : 0; } else i = t < .42 ? 12 : 13; }
    if (st === 4) { i = 14; dx = -5 * f; } if (st === 5) { i = t < .45 ? 14 : 15; if (t < .45) { a.rot = -.5 * t; dy = -30 * Math.sin(t / .45 * Math.PI); } }
    if (st === 6) { i = 7; a.rot = t * TAU; }
  } else if (k === 'b10') {
    const mv = o.mv || 0; i = 0; if (st === 1) i = [1, 2, 3, 2][Math.floor(w * 5) % 4];
    if (st === 8) i = mv === 1 ? 15 : mv === 2 ? 12 : 8; if (st === 8 && mv === 2) dy = -Math.sin(Math.min(1, t * 1.02) * Math.PI) * 120; if (st === 8) dx = Math.sin(w * 60) * 3 * t;
    if (st === 2) i = mv === 1 ? 6 : mv === 2 ? 13 : t < .2 ? 9 : t < .75 ? 10 : 11; if (st === 2 && mv === 1) dy = -Math.abs(Math.sin(w * 16)) * 12;
    if (st === 9) { i = 15; a.alpha = Math.min(1, t * 2); } if (st === 5) { i = t < .3 ? 14 : 7; a.alpha = t > .75 ? (1 - t) * 4 : 1; }
  } else if (k[0] === 'b') {
    const mv = o.mv || 0, W = { b11: [0, 1, 2, 1], b13: [0, 1, 2, 1], b14: [0, 1, 2, 1], b12: [0, 1, 6, 1] }[k], dead = { b11: [6, 7], b13: [0, 7], b14: [0, 7], b12: [10, 11] }[k];
    if (st === 1) i = W[Math.floor(w * (k === 'b11' ? 3 : 4.5)) % 4];
    if (st === 8) { i = { b11: [3, 3, 5, 5], b13: [3, 0, 3], b14: [3, 0, 5], b12: [2, 4, 9, 7] }[k][mv]; dx = Math.sin(w * 60) * 3 * t; if (k === 'b13' && mv === 2) dy = -Math.sin(Math.min(1, t) * Math.PI) * 110; if (k === 'b11' && mv === 3) a.alpha = 1 - t * .9; }
    if (st === 2) { i = { b11: [4, 4, 5, 0], b13: [4, 5, 6], b14: [4, 6, 2], b12: [3, 5, 9, 8] }[k][mv]; if (k === 'b13' && mv === 1) dy = -Math.abs(Math.sin(w * 15)) * 14; if (k === 'b11' && mv === 3) a.alpha = Math.min(1, .1 + t); }
    if (st === 9) { i = { b11: 5, b13: 6, b14: 5, b12: 9 }[k]; a.alpha = Math.min(1, t * 2); } if (st === 5) { i = t < .3 ? dead[0] : dead[1]; a.alpha = t > .8 ? (1 - t) * 5 : 1; }
    if (k === 'b11' && st !== 5) dy -= 14 + Math.sin(w * 2.4) * 8;
  } else {
    if (st === 1) i = [1, 2, 3, 2][Math.floor(w * (k === 'e1' || k === 'e7' ? 10 : 6)) % 4]; if (st === 8) { i = 4; dx = Math.sin(w * 55) * 2.5 * t; } if (st === 2) i = 5; if (st === 4) { i = 6; dx = -4 * f; }
    if (st === 5) { i = t < .28 ? 6 : 7; if (t < .28) { dy = -34 * Math.sin(t / .28 * Math.PI); a.rot = -t; } a.alpha = t > .7 ? (Math.floor(w * 22) % 2 ? .25 : .9) : 1; }
    if (st === 9) { a.alpha = t; dx = (1 - t) * -30 * f; }
  }
  if (k === 'e5' && st !== 5) dy -= 22 + Math.sin(w * 3) * 9;
  if(k.startsWith('b') && st===5){
 const u=clamp((t-.56)/.44,0,1);
 a.alpha=1-u*u*(3-2*u);
 dx-=f*16*Math.sin(Math.min(1,t/.35)*Math.PI/2);
}
if (!META[k]) return; sprite(c, k, i, x + dx, y + dy, f, z, a);
}

// ---------- 배경 ----------
// 거리, 바닥, 불빛, 그늘을 화면 해상도에 맞춰 한 번만 합성해 두고 매 프레임 그대로 옮깁니다. e: 원본에서 바닥이 시작되는 줄
const SCENE = [
  { e: 800, lit: LIT, lamps: [[90, 640, 230], [868, 560, 190], [1450, 620, 230], [96, 380, 130], [552, 510, 150], [946, 330, 120], [1206, 505, 130], [1735, 500, 160], [1960, 570, 160]], fl: 0, rf: .12, mist: '#7a3a20', fg: [0, 7, 4], mote: ['#ff8a3c', '#ffd27a'] },
  { e: 739, lit: '#6fe07a', lamps: [[304, 370, 170], [1458, 430, 170], [620, 680, 190], [1660, 700, 190]], fl: .12, rf: .1, mist: '#3d6b58', fg: [2, 1, 2, 4], mote: ['#8df08f', '#d6ffc4'] },
  { e: 734, lit: LIT, lamps: [[60, 310, 190], [680, 330, 190], [1240, 340, 190], [1690, 330, 190], [350, 370, 130], [965, 380, 130], [1990, 390, 130]], fl: .1, rf: .2, mist: '#3a3f55', fg: [3, 4, 3, 7], mote: ['#ff8a3c', '#ffb35c'] },
  { e: 714, lit: LIT, lamps: [[208, 480, 200], [1790, 480, 200], [812, 350, 90]], fl: .3, rf: .3, mist: '#7f9cc4', fg: [5, 0, 5, 7], mote: ['#ffffff', '#cfe4ff'], snow: 1 },
  { e: 774, lit: '#ff7a3c', lamps: [[60, 560, 190], [790, 520, 190], [1258, 520, 190], [1990, 540, 190], [336, 610, 120], [1712, 610, 120]], fl: .06, rf: .34, mist: '#5a2338', fg: [6, 4, 6, 7], mote: ['#ff5a48', '#ffc27a'] },
  { e: 800, lit: '#9fc4ff', lamps: [[300, 420, 150], [1100, 420, 150], [1700, 430, 150]], fl: .2, rf: .3, mist: '#3a4f6a', fg: [5, 0, 5, 7], mote: ['#cfe4ff', '#8fb4ff'], snow: 1 },
  { e: 800, lit: '#ff3a4a', lamps: [[240, 560, 170], [1000, 560, 170], [1700, 560, 170]], fl: .15, rf: .3, mist: '#6a1426', fg: [6, 4, 6, 7], mote: ['#ff5a6a', '#ffb0b8'] },
  { e: 800, lit: '#ff7a1c', lamps: [[90, 640, 230], [868, 560, 190], [1450, 620, 230], [1990, 570, 160]], fl: .06, rf: .4, mist: '#8a3010', fg: [6, 4, 0, 7], mote: ['#ff8a3c', '#ffd27a'] },
  { e: 800, lit: '#bfe2ff', lamps: [[200, 620, 170], [900, 600, 170], [1600, 620, 170]], fl: .15, rf: .35, mist: '#9fb6d8', fg: [5, 0, 5, 7], mote: ['#e6f4ff', '#9fc8ff'] },
];
let BG = null, SC = 1;
function bake(st, H, fl) {
  const N = SCENE[st], q = ['', '1', '2', '3', '4', '5', '6', '7', '9'][st], ST = 640 / N.e, SW = 2048 * ST, street = ART['street' + q], floor = ART['floor' + q], sky = ART['sky' + q], sc = SC, w = Math.round(SW * sc), h = Math.round(H * sc), A = mk(w, h), B = mk(w, h); let c = A.getContext('2d'); c.scale(sc, sc); c.imageSmoothingQuality = 'high';
  c.drawImage(floor, 0, fl, SW, Math.max(H - fl, 346)); c.drawImage(street, 0, fl - 640, SW, street.height * ST); if (!sky && fl > 640) { c.fillStyle = '#0c0709'; c.fillRect(0, 0, SW, fl - 640); }
  c.globalCompositeOperation = 'source-atop'; const dk = c.createLinearGradient(0, fl - 640, 0, fl); dk.addColorStop(0, 'rgba(14,5,18,.12)'); dk.addColorStop(1, 'rgba(14,5,18,.46)'); c.fillStyle = dk; c.fillRect(0, 0, SW, fl); if (N.fl) { c.fillStyle = `rgba(10,8,20,${N.fl})`; c.fillRect(0, fl, SW, H - fl); } const g = c.createLinearGradient(0, fl, 0, fl + 60); g.addColorStop(0, 'rgba(12,6,10,.55)'); g.addColorStop(1, 'rgba(12,6,10,0)'); c.fillStyle = g; c.fillRect(0, fl, SW, 60);
  c.globalCompositeOperation = 'source-over'; for (const [x, y, r] of N.lamps) glow(c, x * ST, fl - (N.e - y) * ST, r, N.lit, .2);
  // 위아래 가장자리를 어둡게 눌러 가운데로 시선을 모읍니다
  c.save(); c.globalCompositeOperation = 'source-atop'; { const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(8,3,9,.42)'); v.addColorStop(.3, 'rgba(8,3,9,0)'); v.addColorStop(.8, 'rgba(8,3,9,0)'); v.addColorStop(1, 'rgba(8,3,9,.55)'); c.fillStyle = v; c.fillRect(0, 0, SW, H); } c.restore();
  // 바닥에 비친 건물과 불빛, 비스듬한 빛줄기
  { const rh = Math.min(H - fl, 190), R = mk(w, Math.round(rh * sc)), r = R.getContext('2d'); r.scale(sc, sc); r.save(); r.translate(0, rh); r.scale(1, -1); r.drawImage(A, 0, (fl - rh * 1.7) * sc, w, rh * 1.7 * sc, 0, 0, SW, rh); r.restore(); r.globalCompositeOperation = 'destination-in'; const m = r.createLinearGradient(0, 0, 0, rh); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = m; r.fillRect(0, 0, SW, rh); c.save(); c.globalAlpha = N.rf * 1.5; c.globalCompositeOperation = 'screen'; c.drawImage(R, 0, fl, SW, rh); c.restore(); }
  for (const [x, , r] of N.lamps) if (r > 125) { c.save(); c.translate(x * ST, fl + 26); c.scale(1, .3); glow(c, 0, 0, r * 1.5, N.lit, .3); c.restore(); }
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = SW * (i + .35 + (i * 7 % 5) * .08) / 5, bw = 46 + i * 23 % 50, q = c.createLinearGradient(0, 0, 0, fl + 90); q.addColorStop(0, N.mist); q.addColorStop(1, 'transparent'); c.globalAlpha = .17; c.fillStyle = q; for (const e of [1, .5]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + bw * e, 0); c.lineTo(x + 190 + bw * 2.3 * e, fl + 90); c.lineTo(x + 190, fl + 90); c.fill(); } } c.restore();
  c = B.getContext('2d'); c.translate(w, 0); c.scale(-1, 1); c.drawImage(A, 0, 0);
  const z = Math.max(.86, (fl + 60) / 1152); let S = null; if (sky) { S = mk(Math.round(2048 * z * sc), Math.round(fl * sc) + 2); c = S.getContext('2d', { alpha: false }); c.scale(sc, sc); c.drawImage(sky, 0, Math.min(0, fl - 1152 * z + 300 * z), 2048 * z, 1152 * z); } BG = { st, H, fl, sc, A, B, S, sw: 2048 * z, SW, ST };
}
function backdrop(c, st, cam, H, fl, time) {
  if (!BG || BG.st !== st || BG.H !== H || BG.fl !== fl || BG.sc !== SC) bake(st, H, fl); const { SW, ST } = BG, N = SCENE[st]; if (BG.S) { const sx = Math.min(BG.sw - VW, cam * .075); c.drawImage(BG.S, -sx, 0, BG.S.width / SC, BG.S.height / SC); }
  for (let k = Math.floor(cam / SW); k * SW < cam + VW; k++) c.drawImage(k & 1 ? BG.B : BG.A, k * SW - cam, 0, SW + .6, H);
  for (let k = Math.floor((cam - 200) / SW); k <= (cam + VW + 200) / SW; k++) for (const [px, py, r] of N.lamps.slice(0, 3)) { const x = (k & 1 ? (k + 1) * SW - px * ST : k * SW + px * ST) - cam; if (x > -200 && x < VW + 200) glow(c, x, fl - (N.e - py) * ST, r * .9, N.lit, .1 + .09 * Math.sin(time * 7 + px * 3)); }
}

// 앞 배경, 안개, 어두운 가장자리: 미리 어둡게 만들어 두고 옮기기만 합니다
let FG = null, MIST = {}, LOW = 0; // LOW: 느린 기기에서 안개와 비침을 끔
function foreground(c, st, cam, H) {
  if (!FG) { const i = ART.fg; FG = mk(i.width, i.height); const g = FG.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,5,12,.66)'; g.fillRect(0, 0, i.width, i.height); }
  const L = SCENE[st].fg, P = 1.45, step = 760, off = cam * P; for (let n = Math.floor((off - 300) / step); n * step < off + VW + 300; n++) { const k = L[((n % L.length) + L.length) % L.length], x = n * step + 260 + ((n * 97 % 5) + 5) % 5 * 45 - off; const m = META.fg[k], s = SIZE.fg, vh = m[3] - 128 / s; if (vh > 0 && x > -m[2] * s && x < VW + m[2] * s) { c.save(); c.translate(x, H); c.scale(n & 1 ? -1 : 1, 1); c.drawImage(FG, m[0], m[1], m[2], vh, -m[4] * s, -vh * s, m[2] * s, vh * s); c.restore(); } }
}
function mist(c, st, cam, fl, time) {
  if (LOW) return;
  const col = SCENE[st].mist; if (!MIST[col]) { MIST = {}; const g = mk(512, 96), k = g.getContext('2d'); for (let i = 0; i < 16; i++) { const x = 60 + i * 26.5, y = 48 + (i * 37 % 26) - 13, r = 26 + i * 13 % 20; k.save(); k.translate(x, y); k.scale(2, .8); const d = k.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, col); d.addColorStop(1, 'transparent'); k.globalAlpha = .34; k.fillStyle = d; k.fillRect(-r, -r, r * 2, r * 2); k.restore(); } MIST[col] = g; }
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const w = 900, x = ((i * 640 + time * (12 + i * 7) - cam * (.8 + i * .2)) % 1920 + 1920) % 1920 - 640; c.globalAlpha = .5 - i * .08; c.drawImage(MIST[col], x, fl - 70 + i * 46, w, 120 + i * 26); } c.restore();
}
// 그림자 방향: 가장 가까운 불빛의 반대쪽
function lampSkew(st, wx) { const { SW, ST } = BG, N = SCENE[st], k = Math.floor(wx / SW), u = wx - k * SW; let bd = 1e9, bk = 0; for (const [px, , r] of N.lamps) { if (r < 125) continue; const d = u - (k & 1 ? SW - px * ST : px * ST); if (Math.abs(d) < Math.abs(bd)) bd = d; } bk = clamp(bd / 170, -1.3, 1.3); return bk; }

// ---------- 전리품, 발사체, 효과 ----------
const RC = ['#a99f92', '#9cc4dc', '#d58cff', '#ffc24a']; SIZE.it = .5;
function dropArt(c, d, x, y, w, role) {
  const b = Math.sin(w * 4 + d.id) * 4 - 8, u = Math.min(1, d.t * 3), i = d.k === 0 ? Math.max(0, role) : d.k === 1 ? 4 : d.k === 2 ? 5 : d.k === 3 ? 7 : 6; shade(c, x, y, 24); if (d.k < 3) { glow(c, x, y - 34, 46 + d.r * 16, RC[d.r], .75); if (d.r > 1) { const g = c.createLinearGradient(0, y - 230, 0, y); g.addColorStop(0, 'transparent'); g.addColorStop(1, RC[d.r]); c.globalAlpha = .4; c.fillStyle = g; c.fillRect(x - 5, y - 230, 10, 224); c.globalAlpha = 1; } } else glow(c, x, y - 28, 40, d.k === 4 ? '#ff4a35' : '#4aa8ff', .5);
  sprite(c, 'it', i, x, y - 4 + b - Math.sin(u * 3.14) * 60, 1, d.k > 2 ? .95 : 1.1);
}
// 발밑 접촉 그림자: 가운데는 진하고 가장자리로 갈수록 번지게 해서 바닥에 붙어 있는 느낌을 줍니다
function shade(c, x, y, r) {
  if (LOW) { c.fillStyle = 'rgba(6,2,5,.5)'; c.beginPath(); c.ellipse(x, y + 1, r, r * .27, 0, 0, TAU); c.fill(); return; }
  c.save(); c.translate(x, y + 1); c.scale(1, .27); const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(6,2,5,.78)'); g.addColorStop(.45, 'rgba(6,2,5,.6)'); g.addColorStop(.8, 'rgba(6,2,5,.22)'); g.addColorStop(1, 'rgba(6,2,5,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
}
const parts = [], nums = [], rings = [], booms = [], wreck = [], cuts = [], feet = {}; let shake = 0, punch = 0, flash = null;
function burst(x, z, y, n, col, sp = 200, g = 500, r = 5) { for (let i = 0; i < n && parts.length < 200; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); parts.push({ x, z, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + sp * .4, g, l: .35 + Math.random() * .45, t: 0, c: col, r: r * (.5 + Math.random()) }); } }
const boom = (i, x, z, y, s, l, o = {}) => { if (booms.length < 40) booms.push({ i, x, z, y, s, l, t: 0, rot: 0, ...o }); };
const dust = (x, z, n, f = 0) => { for (let i = 0; i < n && parts.length < 200; i++) parts.push({ x: x + rnd(-16, 16), z, y: 3, vx: rnd(-70, 70) - f * 60, vy: rnd(20, 70), g: -20, l: rnd(.25, .5), t: 0, c: '#9c8a78', r: rnd(4, 8), soft: 1 }); };
const PCOL = ['#a8713a', '#b5803f', '#b8a98c', '#7fe0ff'];
function effect(f, V, me) {
  const [, k, x, z, y, a] = f;
  if (k < 2) { nums.push({ x: x + rnd(-14, 14), z, y, v: a, c: k, t: 0 }); boom(2, x + rnd(-14, 14), z, y - 55 + rnd(-18, 18), k ? .95 : .55, .14, { rot: rnd(6), add: 1 }); if (k) boom(31, x, z, y - 60, .72, .2, { add: 1, rot: rnd(-.4, .4) }); burst(x, z, y - 60, k ? 9 : 5, k ? '#ffd24a' : '#ffe9c0', 280, 800, 3.5); if (k) { shake = Math.max(shake, 6); punch = Math.max(punch, .35); } }
  if (k === 2) { if (a > 1) { for (let i = 0; i < 7; i++) boom(4, x + rnd(-130, 130), z, 60 + rnd(180), 1, .55, { anim: 1, d: i * .13 }); shake = 20; punch = 1; flash = { c: '#fff2dc', t: .22, a: .5 }; } else boom(7, x, z, 50, .6, .5, { grow: .5 }); burst(x, z, y, a > 1 ? 50 : 10, '#e4d7ba', a > 1 ? 480 : 240); }
  if (k === 3) { if (a === 0) { boom(16, x, z, 78, 1.75, .42, { seq: 4 }); boom(16, x, z, 130, 1.3, .4, { seq: 4, d: .1, f: -1 }); burst(x, z, 60, 16, '#ff6a55', 420, 300, 4); shake = 9; }
    if (a === 1) { boom(26, x, z, 14, 1.15, .75, { flat: 1, grow: .1 }); boom(27, x, z, 180, 1.05, .28, { add: 1 }); boom(27, x, z, 180, 1.2, .24, { add: 1, f: -1, d: .16 }); }
    if (a === 2) { boom(20, x, z, 105, 1.45, .55, { seq: 4 }); boom(20, x - 190, z, 70, .95, .5, { seq: 4, d: .08 }); boom(20, x + 190, z, 70, .95, .5, { seq: 4, d: .08, f: -1 }); burst(x, z, 10, 20, '#8a6a52', 420, 900, 7); dust(x, z, 12); shake = 18; punch = 1; }
    if (a === 3) { boom(29, x, z, 105, 1.05, .45, { add: 1, grow: .35 }); boom(30, x, z, 100, .8, .3, { add: 1 }); burst(x, z, 60, 14, '#b8e06a', 320, 60, 4); }
    const own = V?.P.some(p => p.role === a && me?.some(l => idOf(l) === p.id)); if (!cuts.some(q => q.a === a)) cuts.push({ a, own: own && me.length < 2, t: 0 }); if (own) flash = { c: HERO[a], t: .16, a: .2 }; rings.push({ x, z, r: [220, 90, 300, 80][a], c: HERO[a], t: 0 }); }
  if (k === 13) { const v = Math.abs(a), d = a < 0 ? -1 : 1, q = v % 10; burst(x, z, 45, v > 19 || v < 10 ? 14 : 5, PCOL[q], 300, 900, 5); shake = Math.max(shake, 3); if (v > 19 || v < 10) { wreck.push({ k: q, x: x + d * 10, z, t: 0, f: d }); if (wreck.length > 10) wreck.shift(); dust(x, z, 6); boom(2, x, z, 50, .7, .14, { add: 1, rot: rnd(6) }); } return; }
  if (k === 4) { nums.push({ x, z, y: y + 50, v: a, c: 2, t: 0 }); boom(2, x, z, y - 10, .5, .13, { add: 1, rot: rnd(6) }); burst(x, z, y - 10, 7, '#b3261e', 220, 800, 4); }
  if (k === 5) burst(x, z, 20, 12, '#ffe9b8', 170, 100, 3.5);
  if (k === 7 && a >= 1000) { const q = a / 1000 | 0, r = a % 1000; if (q === 1) { boom(9, x, z, r * .92, r / 118, .3); boom(10, x, z, r * .92, r / 118, .34, { d: .28 }); } if (q === 2) { boom(3, x, z, 70, r / 110, .35, { add: 1 }); burst(x, z, 20, 14, '#8a6a52', 340, 800, 7); } if (q === 3) { boom(12, x, z, 60, r / 105, .4, { grow: .5 }); burst(x, z, 20, 10, '#8df08f', 220, -80, 4); } if (q === 4) { boom(25, x, z, r * 1.12, r / 105, .5, { grow: .2 }); boom(4, x, z, 50, r / 110, .42, { anim: 1 }); rings.push({ x, z, r, c: LIT, t: 0 }); burst(x, z, 20, 12, '#ffb35c', 360, 500, 4); shake = Math.max(shake, 11); return; } shake = Math.max(shake, 6); return; }
  if (k === 7) { boom(4, x, z, y + 40 + a * .2, a / 150, .42, { anim: 1 }); if (a > 150) { boom(3, x, z, 90, a / 160, .4, { add: 1 }); } rings.push({ x, z, r: a, c: LIT, t: 0 }); shake = Math.max(shake, a > 150 ? 15 : a > 90 ? 8 : 0); }
  if (k === 12) burst(x, z, 30, 16, '#9fe0a8', 160, -60, 4);
}
function shot(c, r, x, y, w) {
  const f = Math.sign(r.vx) || 1;
  if (r.k === 1) { glow(c, x, y, 80, '#39b8ff', .5); fxArt(c, 1, x - f * 46, y, .5 + .04 * Math.sin(w * 40), { f, add: 1 }); return; }
  if (r.k === 8) { fxArt(c, 28, x - f * 40, y, .62, { f, add: 1 }); return; }
  if (r.k === 2) { fxArt(c, 0, x - f * 30, y, .8, { f, add: 1 }); return; }
  if (r.k === 4) { fxArt(c, 11, x - f * 30, y, .42, { f }); return; } if (r.k === 6 || r.k === 7) { fxArt(c, r.k === 6 ? 13 : 15, x - f * 40, y + Math.sin(w * 20 + r.id) * 8, .62, { f, add: r.k === 6 ? 1 : 0 }); return; }
  c.save(); c.translate(x, y); c.scale(f, 1); const g = c.createLinearGradient(-120, 0, 0, 0); g.addColorStop(0, 'transparent'); g.addColorStop(1, r.k ? 'rgba(255,120,60,.55)' : 'rgba(255,240,200,.65)'); c.fillStyle = g; c.fillRect(-120, -3, 120, 6); c.fillStyle = OUT; c.fillRect(-38, -4, 66, 8); c.fillStyle = '#a8713a'; c.fillRect(-36, -2, 60, 4); c.fillStyle = '#e8c98a'; c.fillRect(-36, -2, 60, 1.6); c.fillStyle = OUT; c.beginPath(); c.moveTo(20, -9); c.lineTo(42, 0); c.lineTo(20, 9); c.fill(); c.fillStyle = '#dfe6ec'; c.beginPath(); c.moveTo(23, -5); c.lineTo(37, 0); c.lineTo(23, 5); c.fill(); c.fillStyle = r.k ? '#7a2a22' : '#6f8f42'; c.fillRect(-40, -8, 16, 5); c.fillRect(-40, 3, 16, 5); c.restore();
}

// 필살기 컷인: 내 영웅은 크게, 동료는 왼쪽에 작게. 게임은 멈추지 않습니다
function cutin(c, H, fl, dt) {
  let oy = 0, sy = 0; for (const q of cuts) {
    q.t += dt; const T = q.own ? .95 : .8, inn = Math.min(1, q.t / .13), out = Math.max(0, (q.t - T + .16) / .16), e = 1 - (1 - inn) ** 3, w = q.own ? 700 : 300, h = q.own ? 150 : 74, sk = h * .32, x = (1 - e) * -(w + 80) + out * -(w + 80) + q.t * 16, y = q.own ? Math.max(96, fl - 330) + oy : Math.max(104, fl - 300) + (cuts.some(v => v.own) ? 172 : 0) + sy; if (q.own) oy += h + 12; else sy += h + 10;
    c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-60, 0); c.lineTo(w, 0); c.lineTo(w - sk, h); c.lineTo(-60, h); c.closePath(); c.save(); c.clip(); const sx = q.a % 2 * 800, s0 = (q.a >> 1) * 450, vh = 800 * h / w; c.drawImage(ART.cut, sx, s0 + [70, 82, 92, 96][q.a], 800, vh, -10 - q.t * 14, 0, w + 24, h); const g = c.createLinearGradient(0, 0, w * .5, 0); g.addColorStop(0, 'rgba(12,5,10,.82)'); g.addColorStop(1, 'rgba(12,5,10,0)'); c.fillStyle = g; c.fillRect(-60, 0, w, h); c.restore(); c.lineWidth = q.own ? 5 : 3; c.strokeStyle = HERO[q.a]; c.beginPath(); c.moveTo(-60, 0); c.lineTo(w, 0); c.lineTo(w - sk, h); c.lineTo(-60, h); c.stroke();
    c.font = `800 ${q.own ? 46 : 22}px Hahmlet,serif`; c.textAlign = 'left'; c.lineWidth = q.own ? 8 : 5; c.strokeStyle = OUT; const ty = h - (q.own ? 22 : 14); c.strokeText(ROLES[q.a].sp, 26, ty); c.fillStyle = '#fff3d6'; c.fillText(ROLES[q.a].sp, 26, ty); c.restore();
  } for (let i = cuts.length; i--;) if (cuts[i].t > (cuts[i].own ? .95 : .8)) cuts.splice(i, 1);
}
// ---------- 한 화면 ----------
const deadBar = (c, x, y, v) => { c.fillStyle = OUT; c.fillRect(x - 34, y, 68, 9); c.fillStyle = '#5a1714'; c.fillRect(x - 32, y + 2, 64, 5); c.fillStyle = '#ff5a3c'; c.fillRect(x - 32, y + 2, 64 * Math.max(0, v), 5); };
function render(c, V, H, time, dt, mine) {
  const fl = H - (H < 640 ? 268 : H > 800 ? 400 : 306); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; shake = Math.max(0, shake - dt * 45); const cam = V.cam; c.save(); if (shake) c.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5); punch = Math.max(0, punch - dt * 5); if (punch) { const q = 1 + punch * .022; c.translate(VW / 2, fl); c.scale(q, q); c.translate(-VW / 2, -fl); }
  backdrop(c, V.stage, cam, H, fl, time); const X = x => x - cam, Y = z => fl + 32 + z, myRole = V.P.find(p => mine.includes(p.id))?.role ?? 0;
  mist(c, V.stage, cam, fl, time);
  for (const z of V.Z) { c.save(); c.translate(X(z.x), Y(z.z)); c.scale(1, .42); c.fillStyle = z.mine ? 'rgba(255,150,60,.16)' : 'rgba(220,40,30,.28)'; c.strokeStyle = z.mine ? '#ffb35c' : '#ff5a48'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, z.r, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, z.r * Math.min(1, z.t), 0, TAU); c.fill(); c.restore(); if (!z.mine && z.k === 2 && z.t > .35) { const k = 1 - (z.t - .35) / .65; fxArt(c, 14, X(z.x), Y(z.z) - 70 - k * 620, .62); } if (!z.mine && z.k === 3) fxArt(c, 12, X(z.x), Y(z.z) - 20, .32 + z.t * .2, { rot: time * 5, alpha: .3 + z.t * .5 }); if (!z.mine && z.k === 1 && z.t > .7) fxArt(c, 8, X(z.x), Y(z.z) - 78, .55); if (z.mine && z.t > .3) { const k = 1 - (z.t - .3) / .7, mx = X(z.x) - k * 190, my = Y(z.z) - k * 620 - 30; fxArt(c, 24, mx - 40, my - 60, .95, { rot: .38 }); glow(c, mx, my, 170, '#ff6a2a', .7); } }
  for (const g of rings) { g.t += dt * 2.6; c.save(); c.translate(X(g.x), Y(g.z)); c.scale(1, .42); c.globalAlpha = Math.max(0, .8 - g.t); c.strokeStyle = g.c; c.lineWidth = 12 * (1 - g.t) + 2; c.beginPath(); c.arc(0, 0, g.r * (.35 + .65 * Math.min(1, g.t * 1.5)), 0, TAU); c.stroke(); c.restore(); } for (let i = rings.length; i--;) if (rings[i].t >= 1) rings.splice(i, 1);
  // 바닥에 비친 모습과 드리운 그림자를 먼저 그리고, 그 위에 캐릭터를 올립니다
  const heroUnit = (p, o) => unit(c, 'h' + p.role, X(p.x), Y(p.z) - p.y, p.f, p.st, p.t, time + p.role * 1.7, { air: p.y > 2, combo: p.combo, ...o }), foeUnit = (e, o) => { const b = e.ty > 9, k = (NEWK[e.ty] || (b ? 'b' : 'e') + (FOE[e.ty].art ?? e.ty)); if (NEWK[e.ty]) newBoss(c, e, k, X(e.x), Y(e.z) - e.y, 1, time); else if (META[k]) unit(c, k, X(e.x), Y(e.z) - e.y, e.f, e.st, e.t, time + e.id * .37, { mv: e.mv, scale: e.el ? 1.2 : 1, ...o }); };
  const ground = () => { for (const e of V.E) if (e.st !== 5 && e.st !== 9 && (CAST || e.ty > 9)) { CAST_Y = Y(e.z); if (CAST) { CAST.y = CAST_Y; CAST.k = lampSkew(V.stage, e.x); } foeUnit(e, {}); } for (const p of V.P) if (p.rd && p.role >= 0 && p.st !== 5) { CAST_Y = Y(p.z); if (CAST) { CAST.y = CAST_Y; CAST.k = lampSkew(V.stage, p.x); } heroUnit(p, { alpha: p.away ? .35 : 1 }); } };
  if (SCENE[V.stage].rf > .25 && !LOW) { REFL = SCENE[V.stage].rf * .7; ground(); REFL = 0; } CAST = { y: 0, k: 0 }; ground(); CAST = null;
  for (const w of wreck) { w.t += dt; const x = X(w.x); if (x > -120 && x < VW + 120) sprite(c, 'pr', w.k * 2 + 1, x, Y(w.z), w.f, 1, { alpha: Math.min(1, (9 - w.t) * .8) }); } for (let i = wreck.length; i--;) if (wreck[i].t >= 8.9) wreck.splice(i, 1);
  for (const p of V.P) if (p.rd && p.role >= 0) { const q = feet[p.id] || (feet[p.id] = { y: 0, s: 0 }); if (q.y > 4 && p.y <= 4) dust(p.x, p.z, 7); q.y = p.y; if ((p.st === 1 || p.st === 6) && p.y < 2 && (q.s -= dt) <= 0) { q.s = p.st === 6 ? .05 : .2; dust(p.x - p.f * 18, p.z, p.st === 6 ? 2 : 1, p.f); } }
  for (const b of booms) if (b.flat && !(b.d > 0)) { const u = b.t / b.l; if (u < 1) fxArt(c, b.i, X(b.x), Y(b.z) - b.y, b.s * (1 + .1 * u), { add: 1, alpha: Math.min(1, u * 6, (1 - u) * 3) }); }
  const Q = [];
  for (const b of V.B || []) { const x = X(b.x); if (x > -120 && x < VW + 120) Q.push([b.z - 1, () => { shade(c, x, Y(b.z), 44); sprite(c, 'pr', b.k * 2, x + (b.hit > 0 ? Math.sin(time * 90) * 4 : 0), Y(b.z), 1, 1, { flash: b.hit > 0 }); }]); }
  for (const d of V.D) Q.push([d.z, () => dropArt(c, d, X(d.x), Y(d.z), time, myRole)]);
  for (const e of V.E) Q.push([e.z, () => { const b = e.ty > 9, k = (NEWK[e.ty] || (b ? 'b' : 'e') + (FOE[e.ty].art ?? e.ty)); if (!META[k]) return; const x = X(e.x), y = Y(e.z), top = (TOP[e.ty] || 222) * (e.el ? 1.2 : 1), big = e.el ? 1.2 : 1; if (e.st !== 5) shade(c, x, y, (e.ty === 12 ? 210 : b ? 100 : e.ty === 7 ? 78 : e.ty === 3 || e.ty === 6 ? 58 : 48) * big); if (e.el && e.st !== 5) { glow(c, x, y - 110, 175, SCENE[V.stage].lit, .34 + .12 * Math.sin(time * 5)); c.strokeStyle = '#ffc24a'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y + 1, 72, 20, 0, 0, TAU); c.stroke(); } if (e.st === 8 && !b) glow(c, x, y - 110, 130, '#ff3a28', .3 * e.t + .1); if (e.st === 2 && (e.ty === 0 || e.ty === 3 || e.ty === 6) && e.t < .6) fxArt(c, 0, x + e.f * 78, y - (e.ty === 3 ? 128 : 112), e.ty === 3 ? .92 : .68, { f: e.f, add: 1, alpha: .75 - e.t }); if (b && e.ty !== 11 && e.st === 2 && e.mv === 0 && e.t > .15 && e.t < .7) fxArt(c, 0, x + e.f * (e.ty === 12 ? 250 : e.ty === 13 ? 170 : 105), y - 175, e.ty === 12 ? 1.6 : 1.3, { f: e.f, add: 1, alpha: .9 - e.t }); if (NEWK[e.ty]) newBoss(c, e, k, x, y - e.y, big, time); else unit(c, k, x, y - e.y, e.f, e.st, e.t, time + e.id * .37, { flash: e.hit, mv: e.mv, scale: big, img: b ? bossTint(k, e.ty) : tinted(k, V.stage) }); if (e.slow) glow(c, x, y - 90, 100, '#39b8ff', .45); if (!b && e.hp < 1 && e.st !== 5) deadBar(c, x, y - top, e.hp); }]);
  for (const p of V.P) if (p.rd && p.role >= 0) Q.push([p.z + .5, () => {
    const x = X(p.x), y = Y(p.z), me = mine.includes(p.id), air = p.y > 2; shade(c, x, y, 50 - Math.min(20, p.y * .12)); if (me && p.st !== 5) { c.strokeStyle = HERO[p.role]; c.lineWidth = 4; c.globalAlpha = .85; c.beginPath(); c.ellipse(x, y + 1, 56, 16, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (p.st === 6) for (let i = 3; i > 0; i--) unit(c, 'h' + p.role, x - p.f * i * 30, y, p.f, 6, Math.max(0, p.t - i * .07), time, { alpha: .13 * (4 - i) });
    unit(c, 'h' + p.role, x, y - p.y, p.f, p.st, p.t, time + p.role * 1.7, { air, combo: p.combo, flash: p.hit, alpha: p.away ? .35 : p.inv && p.st < 3 && Math.sin(time * 45) > .2 ? .5 : 1 });
    if (p.st === 2 && p.t > .3 && p.t < .7) { const u = (p.t - .3) / .4; const cb = p.combo || 0, al = 1.1 - u; if (p.role === 0) { if (cb === 0) fxArt(c, 0, x + p.f * (78 + u * 26), y - p.y - 108, .86 + u * .14, { f: p.f, add: 1, alpha: al }); if (cb === 1) fxArt(c, 0, x + p.f * (72 + u * 20), y - p.y - 130, .92 + u * .14, { f: p.f, sy: -1, rot: -.5 - u * .5, add: 1, alpha: al }); if (cb === 2) { fxArt(c, 0, x + p.f * (96 + u * 40), y - p.y - 100, 1.12 + u * .2, { f: p.f, rot: .35 + u * .4, add: 1, alpha: al }); if (u > .3) fxArt(c, 2, x + p.f * 170, y - p.y - 30, .7, { add: 1, alpha: al }); } } if (p.role === 2) { if (cb === 0 && u > .15) fxArt(c, 3, x + p.f * 118, y - p.y - 62, .78, { add: 1, alpha: 1.2 - u }); if (cb === 1) fxArt(c, 0, x + p.f * (90 + u * 26), y - p.y - 92, .9, { f: p.f, sy: .6, add: 1, alpha: al }); if (cb === 2) { fxArt(c, 0, x + p.f * (74 + u * 16), y - p.y - 140 - u * 30, 1.05, { f: p.f, sy: -1, rot: -.7 - u * .4, add: 1, alpha: al }); if (u > .15) fxArt(c, 21, x + p.f * 110, y - 62, .55, { alpha: al }); } } if (p.role === 1) { glow(c, x + p.f * 150, y - p.y - 158, cb === 2 ? 150 : 90, '#39b8ff', 1 - u); if (cb === 2) fxArt(c, 27, x + p.f * 150, y - p.y - 130, .5, { add: 1, alpha: al }); } if (p.role === 3 && cb === 2) glow(c, x + p.f * 80, y - p.y - 150, 110, '#b8e06a', 1 - u); }
    if (p.st === 3) { if (p.role === 0) fxArt(c, 16 + Math.min(2, Math.floor(p.t * 5)), x, y - 85, 1.25, { f: Math.floor(p.t * 9) % 2 ? 1 : -1, add: 1, alpha: .8 }); else if (p.role !== 2) glow(c, x, y - 130, 190, p.role === 1 ? '#39b8ff' : '#b8e06a', .55 * Math.sin(p.t * Math.PI)); }
    c.font = '600 19px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = OUT; const ty = p.st === 5 ? y - 76 : y - p.y - (p.role === 2 ? 188 : p.role === 1 ? 246 : 222), tx = p.st === 5 ? `${Math.ceil(p.resp)}초 뒤 부활` : me ? (mine.length > 1 ? `패드 ${mine.indexOf(p.id) + 1}` : '나') : ROLES[p.role].n; c.strokeText(tx, x, ty); c.fillStyle = me ? '#fff3d6' : '#d8ccb2'; c.fillText(tx, x, ty);
  }]);
  for (const r of V.R) Q.push([r.z, () => { shade(c, X(r.x), Y(r.z), 20); shot(c, r, X(r.x), Y(r.z) - r.y, time); }]);
  Q.sort((a, b) => a[0] - b[0]); for (const q of Q) q[1]();
  for (const b of booms) { if (b.d > 0) { b.d -= dt; continue; } b.t += dt; const u = b.t / b.l; if (u >= 1 || b.flat) continue; const i = b.anim || b.seq ? b.i + Math.min(3, Math.floor(u * 4)) : b.i; if (b.anim || b.i === 25) { c.save(); c.translate(X(b.x), Y(b.z)); c.scale(1, .35); glow(c, 0, 0, 210 * b.s, LIT, .5 * (1 - u)); c.restore(); } fxArt(c, i, X(b.x), Y(b.z) - b.y - (b.i === 7 ? u * 40 : 0), b.s * (1 + (b.grow || .15) * u), { rot: b.rot, f: b.f, add: b.add, alpha: b.anim || b.seq ? (u > .75 ? (1 - u) * 4 : 1) : 1.15 - u }); } for (let i = booms.length; i--;) if (booms[i].t >= booms[i].l) booms.splice(i, 1);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= p.g * dt; if (p.y < 0 && p.g > 0) { p.y = 0; p.vy *= -.35; p.vx *= .6; } c.globalAlpha = Math.max(0, 1 - p.t / p.l) * (p.soft ? .42 : 1); c.fillStyle = p.c; const q = Math.round(p.r * (p.soft ? 1 + p.t * 3 : 1)) * 1.6; c.fillRect(X(p.x) - q / 2, Y(p.z) - p.y - q / 2, q, q); } c.globalAlpha = 1; for (let i = parts.length; i--;) if (parts[i].t > parts[i].l) parts.splice(i, 1);
  for (const n of nums) { n.t += dt * 1.5; const pop = 1 + Math.max(0, .35 - n.t * 2); c.globalAlpha = Math.min(1, 2 - n.t * 2); c.font = `800 ${Math.round((n.c === 1 ? 44 : 30) * pop)}px Hahmlet,serif`; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = OUT; const y = Y(n.z) - n.y - 50 * n.t; c.strokeText(n.v, X(n.x), y); c.fillStyle = ['#fff3d6', '#ffc24a', '#ff6a55'][n.c]; c.fillText(n.v, X(n.x), y); } c.globalAlpha = 1; for (let i = nums.length; i--;) if (nums[i].t >= 1) nums.splice(i, 1);
  for (let i = 0; i < (SCENE[V.stage].snow ? 60 : 22); i++) { const x = ((i * 137 + time * (18 + i % 5 * 9) - cam * (.5 + i % 3 * .3)) % VW + VW) % VW, sn = SCENE[V.stage].snow, yy = (i * 83 + time * (30 + i % 7 * 12) * (sn ? 2.4 : 1)) % H, y = sn ? yy : H - yy, a = sn ? .8 : .3 + .45 * Math.sin(time * 3 + i); if (a > 0) { c.globalAlpha = a; c.fillStyle = SCENE[V.stage].mote[i % 3 ? 0 : 1]; const s = 2 + i % 3; c.fillRect(x, y, s, s); } } c.globalAlpha = 1; foreground(c, V.stage, cam, H); c.restore(); cutin(c, H, fl, dt); if (V.stage === 5 && !flash && Math.random() < .004) flash = { a: .42, t: .22, c: '#cfe4ff' }; if (flash) { c.globalAlpha = flash.a * Math.max(0, flash.t / .22); c.fillStyle = flash.c; c.fillRect(0, 0, VW, H); c.globalAlpha = 1; if ((flash.t -= dt) <= 0) flash = null; }
  if (V.mode === 'play' && !V.fight && V.enc > 0 && Math.sin(time * 6) > -.3) { c.save(); c.translate(1190, fl - 60); c.beginPath(); for (const [x, y] of [[-46, -13], [4, -13], [4, -34], [48, 0], [4, 34], [4, 13], [-46, 13]]) c.lineTo(x, y); c.closePath(); c.fillStyle = '#ffc24a'; c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.fill(); c.restore(); }
}
