// ===== Xe Bánh Mì Của Ngoại: logic chính =====
const W = 960, H = 600;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let T = 0, scene = 'title', buttons = [], mouse = { x: -999, y: -999 };
let G = null, story = null, result = null, selCh = 1, resetArm = 0, helpBack = 'title', shopBack = 'map';
let choiceState = null, endView = null, fadeA = 0, lastScene = '';
if (document.fonts) { document.fonts.load('700 20px "Baloo 2"'); document.fonts.load('500 20px "Baloo 2"'); }

// Thời gian nướng (giây)
const TOAST = 3, TOAST_OK = 8;
const COOK = { thit: 4.5, trung: 3 }, COOK_OK = 7;

// ===== Lưu game =====
const SAVE_KEY = 'banhmi_ngoai_tu_v1';
function defSave() { return { money: 0, stars: {}, up: { oven: 0, grill: 0, fan: 0, sign: 0, speed: 0, juice: 0 }, seen: {}, sale: null, noSale: 0, choice: {}, endings: {}, fails: 0, lastEnding: null }; }
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.stars) { const d = defSave(); return Object.assign(d, s, { up: Object.assign(d.up, s.up || {}), seen: s.seen || {}, choice: s.choice || {}, endings: s.endings || {} }); }
  } catch (e) { }
  return defSave();
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
let save = loadSave();

// ===== Nút bấm kiểu immediate-mode =====
function hit(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
function hov(x, y, w, h) { return hit(mouse.x, mouse.y, x, y, w, h); }
function zone(x, y, w, h, cb) { buttons.push({ x, y, w, h, cb }); }
function btn(x, y, w, h, label, cb, o) {
  o = o || {};
  const dis = !!o.disabled, hv = !dis && hov(x, y, w, h);
  const base = dis ? '#8d8478' : (o.color || '#e9a23b');
  const oy = hv ? -2 : 0, r = Math.min(14, h / 2);
  fillRR(ctx, x + 1, y + 6, w, h, r, 'rgba(0,0,0,0.22)');
  fillRR(ctx, x, y + 4, w, h, r, shade(base, -0.34));
  rr(ctx, x, y + oy, w, h, r); ctx.fillStyle = vgrad(ctx, y + oy, y + oy + h, [shade(base, hv ? 0.32 : 0.2), base, shade(base, -0.06)]); ctx.fill();
  olw(ctx, 2, shade(base, -0.48));
  rr(ctx, x + 4, y + oy + 3, w - 8, h * 0.4, r - 3); ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fill();
  txt(ctx, label, x + w / 2, y + h / 2 + oy + 2, o.size || 18, o.textCol || '#3b1f0e', 'center', true);
  if (!dis) zone(x, y, w, h, () => { SFX.click(); cb(); });
}
function handleClick(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (hit(x, y, b.x, b.y, b.w, b.h)) { b.cb(); return; }
  }
}
function toLocal(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointermove', e => { const p = toLocal(e); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('pointerdown', e => { e.preventDefault(); const p = toLocal(e); mouse.x = p.x; mouse.y = p.y; SFX.init(); handleClick(p.x, p.y); });
window.addEventListener('keydown', e => {
  if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && scene === 'play' && G && G.ready && !G.done) G.paused = !G.paused;
  if ((e.key === ' ' || e.key === 'Enter') && scene === 'story') { e.preventDefault(); advanceStory(); }
  if (e.key === 'm' || e.key === 'M') { SFX.init(); SFX.toggle(); }
});

// ===== Tiến trình =====
function nDays(c) { return BONUS_CH.includes(c) ? 5 : 4; }
// Độ khó dựa trên vị trí ngày; ngày thứ 5 khó ngang ngày 4
function lvlIndex(c, l) { return (c - 1) * 4 + (Math.min(l, 4) - 1); }
function starsOf(c, l) { return save.stars[c + '-' + l] || 0; }
function prevLevel(c, l) { if (l > 1) return [c, l - 1]; if (c > 1) return [c - 1, nDays(c - 1)]; return null; }
function isUnlocked(c, l) { const p = prevLevel(c, l); return !p || starsOf(p[0], p[1]) > 0; }
function chStars(c) { let s = 0; for (let l = 1; l <= nDays(c); l++) s += starsOf(c, l); return s; }
function totalStars() { let s = 0; for (let c = 1; c <= 13; c++) s += chStars(c); return s; }
function maxStars() { let s = 0; for (let c = 1; c <= 13; c++) s += nDays(c) * 3; return s; }

// ===== Lựa chọn và hướng đi =====
function choiceOf(c) { const i = save.choice[c]; return i == null ? null : CHOICES[c - 1].opts[i]; }
function bonusOf(c) { const o = choiceOf(c); return (o && o.bonus) || CHOICES[c - 1].opts.find(x => x.bonus).bonus; }
function dayName(c, l) { return l === 5 ? bonusOf(c).name : CH[c - 1].days[l - 1]; }
function pathScores() {
  const s = { home: 0, empire: 0, remarket: 0, quit: 0 };
  for (let c = 1; c <= 13; c++) { const o = choiceOf(c); if (o) s[o.path] += o.pts || 1; }
  s.quit += Math.floor((save.fails || 0) / FAILS_PER_QUIT);
  return s;
}
function endingPath() {
  const s = pathScores(), last = choiceOf(13);
  let best = null;
  PATH_KEYS.forEach(k => { if (best === null || s[k] > s[best] || (s[k] === s[best] && last && last.path === k)) best = k; });
  return best;
}
function endingsCount() { return PATH_KEYS.filter(k => save.endings[k]).length; }
// ===== KPI =====
function kpiCur(k, g) {
  switch (k.type) {
    case 'wrong': return g.wrong; case 'lost': return g.lost; case 'served': return g.served;
    case 'stype': return g.typeDone[k.t] || 0; case 'drinks': return g.drinksSold; case 'tips': return g.tips;
  }
  return 0;
}
function kpiOk(k, g) { const v = kpiCur(k, g); return (k.type === 'wrong' || k.type === 'lost') ? v <= k.target : v >= k.target; }
function kpiLabel(k) {
  switch (k.type) {
    case 'wrong': return k.target === 0 ? 'Không giao sai ổ bánh nào' : 'Giao sai không quá ' + k.target + ' ổ';
    case 'lost': return 'Không để quá ' + k.target + ' khách bỏ đi';
    case 'served': return 'Bán ít nhất ' + k.target + ' ổ bánh';
    case 'stype': return 'Phục vụ xong ' + k.target + ' ' + CTYPES[k.t].name.toLowerCase();
    case 'drinks': return 'Bán ít nhất ' + k.target + ' ly nước';
    case 'tips': return 'Tiền boa ít nhất ' + k.target + 'k';
  }
  return '';
}
function kpiShort(k, g) {
  const v = kpiCur(k, g);
  switch (k.type) {
    case 'wrong': return 'Giao sai ' + v + '/' + k.target;
    case 'lost': return 'Bỏ đi ' + v + '/' + k.target;
    case 'served': return 'Ổ bánh ' + v + '/' + k.target;
    case 'stype': return CTYPES[k.t].name + ' ' + v + '/' + k.target;
    case 'drinks': return 'Ly nước ' + v + '/' + k.target;
    case 'tips': return 'Tiền boa ' + v + '/' + k.target + 'k';
  }
  return '';
}
function latestChapter() { let c = 1; for (let i = 1; i <= 13; i++) if (isUnlocked(i, 1)) c = i; return c; }
function newIngredients(c) { return ING_ORDER.filter(k => UNLOCK[k] === c); }
function newItems(c) { return newIngredients(c).concat(c === DRINK_UNLOCK ? DRINK_KEYS : []); }
function itemName(k) { return ING[k] ? ING[k].name : DRINK[k].name; }

// ===== Cấu hình từng ngày =====
function levelCfg(c, l, optOverride) {
  const ch = CH[c - 1], k = lvlIndex(c, l);
  const opt = optOverride != null ? CHOICES[c - 1].opts[optOverride] : choiceOf(c);
  let mods = Object.assign({}, opt && opt.mods), kpi = opt && opt.kpi ? Object.assign({}, opt.kpi) : null;
  let types = Object.assign({}, ch.types);
  if (l === 5) {
    const b = (opt && opt.bonus) || bonusOf(c);
    types = Object.assign({}, b.types); mods = Object.assign({}, mods, b.mods || {});
    kpi = b.kpi ? Object.assign({}, b.kpi) : null;
  }
  if (mods.boost) for (const t in mods.boost) types[t] = (types[t] || 0) + mods.boost[t];
  let duration = Math.min(150, 80 + k * 1.4) * (mods.durMul || 1);
  let spawn = Math.max(3.8, 8.5 - k * 0.1) * (mods.spawnMul || 1);
  let patience = Math.max(16, 34 - k * 0.35) * (mods.patienceMul || 1);
  const slots = c === 1 ? 3 : 4;
  const complexity = Math.min(6, 2 + Math.floor(k / 6));
  let factor = 0.64 - k * 0.0065;
  if (ch.rain) { spawn *= 1.35; patience *= 1.2; factor *= 0.95; }
  if (ch.broken) { spawn *= 1.2; factor *= 0.8; }
  // ước lượng số ổ / khách
  let wsum = 0, qsum = 0;
  for (const t in types) { wsum += types[t]; qsum += types[t] * CTYPES[t].qty; }
  const avgQty = qsum / wsum, effQty = 1 + (avgQty - 1) * 0.35;
  const dc = c >= DRINK_UNLOCK ? (mods.drinkChance != null ? mods.drinkChance : DRINK_CHANCE) : 0;
  const avgPrice = 8 + 3 + complexity * 2.2 + dc * 5;
  const exp = duration / spawn;
  const CH_MUL = [1, 1, 1.1, 1.1, 1.1, 1.15, 1, 1, 0.95, 0.78, 1, 0.8, 0.85];
  const goal = Math.max(40, Math.round(exp * avgPrice * effQty * factor * CH_MUL[c - 1] * (mods.goalMul || 1) / 5) * 5);
  const challenge = !!(ch.challenge && ch.challenge.includes(l));
  let maxLost = 0;
  if (ch.rain) maxLost = 3;
  if (ch.finalMaxLost && l === 4) maxLost = ch.finalMaxLost;
  if (kpi) {
    if (kpi.type === 'wrong' || kpi.type === 'lost') kpi.target = kpi.max;
    else if (kpi.type === 'served') kpi.target = Math.max(4, Math.round(exp * avgQty * kpi.frac));
    else if (kpi.type === 'stype') kpi.target = Math.max(2, Math.round(exp * (types[kpi.t] || 0) / wsum * kpi.frac));
    else if (kpi.type === 'drinks') kpi.target = Math.max(2, Math.round(exp * dc * kpi.frac));
    else if (kpi.type === 'tips') kpi.target = Math.max(5, Math.round(goal * kpi.frac / 5) * 5);
    if (kpi.type === 'lost') maxLost = maxLost ? Math.min(maxLost, kpi.max) : kpi.max;
  }
  return { duration, spawn, patience, slots, complexity, goal, rival: challenge ? goal * 1.12 / duration : 0, maxLost,
    types, kpi, drinkChance: dc, priceMul: mods.priceMul || 1, tipMul: mods.tipMul || 1,
    ovenBonus: mods.ovenBonus || 0, grillBonus: mods.grillBonus || 0 };
}

function rnd(a, b) { return a + Math.random() * (b - a); }
function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
function weighted(obj) {
  let s = 0; for (const k in obj) s += obj[k];
  let r = Math.random() * s;
  for (const k in obj) { r -= obj[k]; if (r <= 0) return k; }
  return Object.keys(obj)[0];
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function avail(k, c) { return UNLOCK[k] <= c; }

function genOrder(c, cx) {
  const items = new Set();
  const fresh = newIngredients(c);
  if (Math.random() < 0.85) items.add('pate');
  if (avail('bo', c) && Math.random() < 0.35) items.add('bo');
  const fills = CAT.fill.filter(k => avail(k, c));
  const freshFill = fills.filter(k => fresh.includes(k));
  items.add(freshFill.length && Math.random() < 0.55 ? pickOne(freshFill) : pickOne(fills));
  if (cx >= 4 && fills.length > 1 && Math.random() < 0.35) items.add(pickOne(fills));
  const extras = shuffle(CAT.extra.filter(k => avail(k, c)));
  const n = 1 + Math.floor(Math.random() * cx);
  extras.slice(0, n).forEach(k => items.add(k));
  fresh.forEach(k => { if (!ING[k].grill && CAT.extra.includes(k) && Math.random() < 0.45) items.add(k); });
  return ING_ORDER.filter(k => items.has(k));
}
function priceOf(order) { return 8 + order.reduce((s, k) => s + ING[k].price, 0); }
function sameOrder(a, b) { return a.length === b.length && a.every(k => b.includes(k)); }

// ===== Bắt đầu ngày bán =====
function startFlow(c, l) {
  const ch = CH[c - 1];
  const go = () => { if (save.choice[c] == null) showChoice(c, () => startLevel(c, l)); else startLevel(c, l); };
  if (l === 1 && !save.seen['in' + c]) {
    save.seen['in' + c] = 1; writeSave();
    showStory(ch.intro, ch.theme, go);
  } else go();
}
function showChoice(c, then) { choiceState = { c, then }; scene = 'choice'; }
function pickChoice(i) {
  const c = choiceState.c, then = choiceState.then, o = CHOICES[c - 1].opts[i];
  save.choice[c] = i; writeSave(); SFX.choose();
  choiceState = null;
  showStory(o.lines, CH[c - 1].theme, then);
}
function startLevel(c, l) {
  const ch = CH[c - 1], cfg = levelCfg(c, l);
  const ovenN = (ch.broken ? 1 : 2 + save.up.oven) + cfg.ovenBonus, grillN = (ch.broken ? 1 : 2 + save.up.grill) + cfg.grillBonus;
  G = {
    c, l, ch, cfg, time: cfg.duration, money: 0, rival: 0, lost: 0, served: 0,
    cust: new Array(cfg.slots).fill(null), leaving: [], spawnT: 1.2,
    oven: new Array(ovenN).fill(null), grill: new Array(grillN).fill(null), board: null,
    fx: [], ready: false, paused: false, done: false, failed: false, endT: 0, seed: 1,
    drinks: { tra: null, mia: null, cafe: null },
    usedGrill: false, usedEgg: false, usedDrink: false,
    wrong: 0, tips: 0, drinksSold: 0, typeDone: {}
  };
  scene = 'play';
}
function slotX(i) { return W / G.cust.length * (i + 0.5); }
function makeCustomer(i) {
  const tk = weighted(G.cfg.types), ty = CTYPES[tk];
  const order = genOrder(G.c, G.cfg.complexity);
  const drink = G.c >= DRINK_UNLOCK && Math.random() < G.cfg.drinkChance ? weighted(DRINK_PREF[tk] || { tra: 1, mia: 1, cafe: 1 }) : null;
  const maxP = (G.cfg.patience * ty.patience + order.length * 1.2 + (drink ? 4 : 0)) * (1 + 0.12 * save.up.fan) + (ty.qty - 1) * 6;
  G.seed++;
  return { tk, ty, order, drink, drinkDone: false, paid: 0, qty: ty.qty, done: 0, p: maxP, maxP, x: W + 70, tx: slotX(i), state: 'walk', t: 0,
    look: makeLook(tk, G.seed * 13 + G.c * 101 + G.l * 7 + Math.floor(Math.random() * 1000)), reveal: 3.5, shake: 0 };
}

// ===== Hiệu ứng =====
function msg(text, x, y, col, size) { G.fx.push({ k: 'text', text, x, y, vy: -32, t: 0, life: 1.4, col: col || '#fff', size: size || 18 }); }
function coins(x, y) { for (let i = 0; i < 7; i++) G.fx.push({ k: 'coin', x, y, vx: rnd(-80, 80), vy: rnd(-160, -60), t: 0, life: 0.9 }); }
function smoke(x, y, dark) { G.fx.push({ k: 'smoke', x: x + rnd(-10, 10), y, vx: rnd(-8, 8), vy: rnd(-40, -25), t: 0, life: 1.4, dark }); }

// ===== Trạng thái nướng =====
function breadState(o) { return o.t < TOAST ? 'raw' : o.t < TOAST + TOAST_OK ? 'ok' : 'burnt'; }
function grillState(g) { const ck = COOK[g.kind]; return g.t < ck ? 'raw' : g.t < ck + COOK_OK ? 'ok' : 'burnt'; }
function penalty(x, y) { G.money = Math.max(0, G.money - 2); msg('Cháy rồi! -2k', x, y, '#ff8a8a'); SFX.trash(); }

// ===== Thao tác người chơi =====
function clickBin() {
  const i = G.oven.findIndex(o => !o);
  if (i < 0) { msg('Lò đầy rồi!', 120, 420, '#ffd7a8'); SFX.bad(); return; }
  G.oven[i] = { t: 0 }; SFX.put();
}
function clickOven(i) {
  const o = G.oven[i]; if (!o) return;
  const st = breadState(o), p = ovenSlotPos(i);
  if (st === 'raw') { msg('Bánh chưa giòn!', p.x + 47, p.y, '#ffd7a8'); return; }
  if (st === 'burnt') { G.oven[i] = null; penalty(p.x + 47, p.y); return; }
  if (G.board) { msg('Thớt đang có bánh!', p.x + 47, p.y, '#ffd7a8'); SFX.bad(); return; }
  G.board = { items: [] }; G.oven[i] = null; SFX.put();
}
function clickIng(k) {
  if (!avail(k, G.c)) { msg('Chưa mở khóa', 445, 450, '#ffd7a8'); return; }
  if (!G.board) { msg('Lấy bánh từ lò lên thớt trước!', 400, 400, '#ffd7a8'); SFX.bad(); return; }
  if (G.board.items.includes(k)) { msg('Có ' + ING[k].name + ' rồi!', 405, 380, '#ffd7a8'); return; }
  G.board.items.push(k); SFX.put();
}
function clickTray(kind) {
  if (!avail(kind, G.c)) { msg('Chưa mở khóa', kind === 'thit' ? 732 : 876, 520, '#ffd7a8'); return; }
  const i = G.grill.findIndex(g => !g);
  if (i < 0) { msg('Bếp đầy rồi!', 804, 400, '#ffd7a8'); SFX.bad(); return; }
  G.grill[i] = { kind, t: 0 }; SFX.sizzle();
  if (kind === 'thit') G.usedGrill = true; else G.usedEgg = true;
}
function clickGrill(i) {
  const g = G.grill[i]; if (!g) return;
  const st = grillState(g), p = grillSlotPos(i);
  if (st === 'raw') { msg('Chưa chín!', p.x + 63, p.y, '#ffd7a8'); return; }
  if (st === 'burnt') { G.grill[i] = null; penalty(p.x + 63, p.y); return; }
  if (!G.board) { msg('Cần bánh trên thớt!', p.x + 63, p.y, '#ffd7a8'); SFX.bad(); return; }
  if (G.board.items.includes(g.kind)) { msg('Có ' + ING[g.kind].name + ' rồi!', p.x + 63, p.y, '#ffd7a8'); return; }
  G.board.items.push(g.kind); G.grill[i] = null; SFX.put();
}
function clickTrash() { if (G.board) { G.board = null; SFX.trash(); } }
function drinkReady(k) { const m = G.drinks[k]; return !!m && m.t >= DRINK[k].time; }
function drinkPos(k) { return { x: 578, y: 360 + DRINK_KEYS.indexOf(k) * 77 }; }
function clickDrink(k) {
  const p = drinkPos(k);
  if (G.c < DRINK_UNLOCK) { msg('Mở ở chương ' + DRINK_UNLOCK, 615, p.y + 10, '#ffd7a8'); return; }
  const m = G.drinks[k];
  if (!m) { G.drinks[k] = { t: 0 }; G.usedDrink = true; SFX.pour(); return; }
  if (!drinkReady(k)) { msg('Đang pha...', 615, p.y + 10, '#ffd7a8', 15); return; }
  msg('Xong rồi! Bấm vào khách', 600, p.y + 10, '#9be7ff', 14);
}
// Còn cần bánh? Còn cần nước?
function needBread(c) { return c.done < c.qty; }
function needDrink(c) { return !!c.drink && !c.drinkDone; }
function serve(i) {
  const c = G.cust[i]; if (!c || c.state !== 'wait') return;
  let gaveBread = false, gaveDrink = false;
  if (needBread(c) && G.board) {
    if (!sameOrder(G.board.items, c.order)) {
      SFX.bad(); c.shake = 0.4; G.wrong++;
      if (c.ty.strict) { msg('Sai món! Tôi đi đây!', c.x, 170, '#ff8a8a'); SFX.angry(); leave(i, false, true); }
      else { msg('Không phải món tôi gọi!', c.x, 170, '#ff8a8a'); c.p -= c.maxP * 0.2; }
      return;
    }
    const p = Math.max(1, Math.round(priceOf(c.order) * G.cfg.priceMul));
    G.money += p; c.paid += p; c.done++; G.board = null; G.served++; gaveBread = true;
    SFX.coin(); msg('+' + p + 'k', c.x, 190, '#ffe066', 22); coins(c.x, 210);
  }
  if (needDrink(c) && drinkReady(c.drink)) {
    const d = DRINK[c.drink];
    G.money += d.price; c.paid += d.price; c.drinkDone = true; G.drinks[c.drink] = null; gaveDrink = true; G.drinksSold++;
    SFX.pour(); msg(d.short + ' +' + d.price + 'k', c.x, 222, '#9be7ff', 17);
  }
  if (!gaveBread && !gaveDrink) {
    if (!needBread(c)) msg('Tôi đang chờ ' + DRINK[c.drink].name.toLowerCase() + '!', c.x, 200, '#9be7ff');
    else msg('Chưa có bánh trên thớt!', c.x, 200, '#fff');
    SFX.bad(); return;
  }
  if (!needBread(c) && !needDrink(c)) {
    const ratio = Math.max(0, c.p / c.maxP);
    const tip = Math.round(c.paid * 0.4 * ratio * c.ty.tip * (1 + 0.25 * save.up.sign) * G.cfg.tipMul);
    G.typeDone[c.tk] = (G.typeDone[c.tk] || 0) + 1;
    if (tip > 0) { G.money += tip; G.tips += tip; SFX.register(); msg('Boa +' + tip + 'k', c.x, 160, '#9effa0', 20); }
    SFX.happy();
    leave(i, true);
    return;
  }
  if (gaveBread) c.p = Math.min(c.maxP, c.p + c.maxP * 0.15);
  if (needBread(c)) msg('Còn ' + (c.qty - c.done) + ' ổ nữa!', c.x, 160, '#fff');
  else msg('Còn thiếu ' + DRINK[c.drink].name.toLowerCase() + '!', c.x, 160, '#9be7ff');
}
function leave(i, happy, quiet) {
  const c = G.cust[i]; if (!c) return;
  G.cust[i] = null; c.state = 'leave'; c.happy = happy; c.dir = happy ? -1 : 1;
  if (!happy) { G.lost++; if (!quiet) { SFX.angry(); msg('Khách bỏ đi!', c.x, 200, '#ff6b6b'); } }
  G.leaving.push(c);
}
function endLevel(failed) {
  if (G.done) return;
  G.done = true; G.failed = !!failed; G.endT = 1.6;
  G.cust.forEach((c, i) => { if (c) { G.cust[i] = null; c.state = 'leave'; c.happy = false; c.dir = 1; G.leaving.push(c); } });
  msg(failed ? 'Quá nhiều khách bỏ đi!' : 'HẾT GIỜ!', W / 2, 160, failed ? '#ff6b6b' : '#ffe066', 34);
}
function finishLevel() {
  if (G.finished) return;
  G.finished = true;
  const cfg = G.cfg;
  const kOk = !cfg.kpi || kpiOk(cfg.kpi, G);
  const win = !G.failed && kOk && G.money >= cfg.goal && (!cfg.rival || G.money > G.rival) && (!cfg.maxLost || G.lost <= cfg.maxLost);
  if (!win) save.fails = (save.fails || 0) + 1;
  let stars = 0;
  if (win) { stars = 1; if (G.money >= cfg.goal * 1.3) stars = 2; if (G.money >= cfg.goal * 1.6) stars = 3; }
  const key = G.c + '-' + G.l, prev = save.stars[key] || 0;
  if (stars > prev) save.stars[key] = stars;
  save.money += G.money;
  const newSale = tickSale();
  writeSave();
  result = { newSale, c: G.c, l: G.l, win, stars, money: G.money, goal: cfg.goal, rival: cfg.rival ? Math.round(G.rival) : null,
    lost: G.lost, served: G.served, maxLost: cfg.maxLost, failed: G.failed,
    kpi: cfg.kpi ? { label: kpiLabel(cfg.kpi), short: kpiShort(cfg.kpi, G), ok: kOk } : null };
  scene = 'result';
  if (win) { SFX.win(); SFX.stars(stars, 0.9); } else SFX.lose();
  if (newSale) SFX.fanfare(win ? 0.9 + stars * 0.32 + 0.2 : 1.2);
}

// ===== ReMarket SALE =====
function saleOn() { return !!(save.sale && save.sale.left > 0); }
function salePrice(cost) { return saleOn() ? Math.round(cost * (1 - save.sale.off) / 5) * 5 : cost; }
// Gọi sau mỗi ngày bán; trả về true nếu vừa mở đợt sale mới
function tickSale() {
  if (saleOn()) { save.sale.left--; if (save.sale.left <= 0) save.sale = null; return false; }
  if (!starsOf(1, 4)) return false; // ReMarket được giới thiệu ở cuối chương 1
  save.noSale = (save.noSale || 0) + 1;
  if (save.noSale >= SALE_MAX_WAIT || Math.random() < SALE_CHANCE) {
    save.noSale = 0;
    save.sale = { left: SALE_DAYS, off: pickOne(SALE_OFFS), r: Math.floor(Math.random() * SALE_REASONS.length) };
    return true;
  }
  return false;
}
function drawSaleBanner(y, isNew) {
  const s = save.sale, pulse = 0.5 + 0.5 * Math.sin(T * 5);
  fillRR(ctx, 130, y, 700, 40, 20, '#1a1030');
  ctx.strokeStyle = 'rgba(255,46,147,' + (0.6 + 0.4 * pulse).toFixed(2) + ')'; ctx.lineWidth = 3; rr(ctx, 130, y, 700, 40, 20); ctx.stroke();
  fillRR(ctx, 140, y + 7, 92, 26, 13, '#ff2e93');
  txt(ctx, 'SALE -' + Math.round(s.off * 100) + '%', 186, y + 21, 14, '#fff', 'center', true);
  txt(ctx, (isNew ? 'MỚI! ' : '') + 'ReMarket · ' + SALE_REASONS[s.r] + ' · còn ' + s.left + ' ngày', 242, y + 21, 13, '#c6ff3d', 'left', true);
}

// ===== Cập nhật =====
function updatePlay(dt) {
  const sp = 1 / (1 - 0.18 * save.up.speed);
  if (!G.done) {
    const sec0 = Math.ceil(G.time);
    G.time -= dt;
    if (G.time > 0 && G.time <= 10 && Math.ceil(G.time) !== sec0) SFX.tick(G.time <= 5);
    if (G.cfg.rival) G.rival += G.cfg.rival * dt * (0.6 + 0.8 * (0.5 + 0.5 * Math.sin(T * 0.8 + G.c)));
    if (G.time > 5) {
      G.spawnT -= dt;
      if (G.spawnT <= 0) {
        const i = G.cust.findIndex(c => !c);
        if (i >= 0) { G.cust[i] = makeCustomer(i); SFX.bell(); }
        G.spawnT = G.cfg.spawn * rnd(0.75, 1.25);
      }
    }
  }
  G.cust.forEach((c, i) => {
    if (!c) return;
    c.t += dt; if (c.shake > 0) c.shake -= dt;
    if (c.state === 'walk') { c.x -= 340 * dt; if (c.x <= c.tx) { c.x = c.tx; c.state = 'wait'; } }
    else { c.p -= dt; if (c.reveal > 0) c.reveal -= dt; if (c.p <= 0) leave(i, false); }
  });
  G.leaving.forEach(c => { c.x += c.dir * 300 * dt; c.t += dt; });
  G.leaving = G.leaving.filter(c => c.x > -120 && c.x < W + 120);
  G.oven.forEach((o, i) => { if (o) { const s0 = breadState(o), w0 = o.t > TOAST + TOAST_OK - 2.5; o.t += dt * sp; const s1 = breadState(o); if (s0 !== s1) { if (s1 === 'ok') SFX.ready(); else SFX.burn(); } else if (s1 === 'ok' && !w0 && o.t > TOAST + TOAST_OK - 2.5) SFX.warn(); if (breadState(o) === 'burnt' && Math.random() < dt * 5) { const p = ovenSlotPos(i); smoke(p.x + 47, p.y + 20, true); } } });
  const dsp = 1 / (1 - 0.3 * save.up.juice);
  DRINK_KEYS.forEach(k => { const m = G.drinks[k]; if (m) { const was = drinkReady(k); m.t += dt * dsp; if (!was && drinkReady(k)) SFX.clink(); } });
  G.grill.forEach((g, i) => {
    if (!g) return;
    const ck = COOK[g.kind], s0 = grillState(g), w0 = g.t > ck + COOK_OK - 2.5;
    g.t += dt * sp;
    const s1 = grillState(g);
    if (s0 !== s1) { if (s1 === 'ok') SFX.ready(); else SFX.burn(); } else if (s1 === 'ok' && !w0 && g.t > ck + COOK_OK - 2.5) SFX.warn();
    if (Math.random() < dt * 4) { const p = grillSlotPos(i); smoke(p.x + 63, p.y + 10, grillState(g) === 'burnt'); }
  });
  G.fx.forEach(f => { f.t += dt; f.x += (f.vx || 0) * dt; f.y += f.vy * dt; if (f.k === 'coin') f.vy += 400 * dt; });
  G.fx = G.fx.filter(f => f.t < f.life);
  if (!G.done) {
    if (G.cfg.maxLost && G.lost > G.cfg.maxLost) endLevel(true);
    else if (G.time <= 0) { G.time = 0; endLevel(false); }
  } else {
    G.endT -= dt;
    if (G.endT <= 0) finishLevel();
  }
}

// ===== Bố cục khu làm việc =====
function ovenSlotPos(i) {
  if (G.oven.length === 1) return { x: 72, y: 474 };
  return { x: 24 + (i % 2) * 101, y: 456 + Math.floor(i / 2) * 64 };
}
function grillSlotPos(i) {
  if (G.grill.length === 1) return { x: 741, y: 392 };
  return { x: 674 + (i % 2) * 134, y: 366 + Math.floor(i / 2) * 58 };
}
function tilePos(i) { return { x: 240 + (i % 5) * 66, y: 456 + Math.floor(i / 5) * 68 }; }

// ===== Vẽ màn chơi =====
function moodOf(c) {
  if (c.state === 'leave') return c.happy ? 'happy' : 'angry';
  const r = c.p / c.maxP;
  return r > 0.6 ? 'happy' : r > 0.3 ? 'ok' : 'angry';
}
function drawCustomer(c) {
  const sx = c.shake > 0 ? Math.sin(c.shake * 60) * 4 : 0;
  const bob = c.state === 'wait' ? Math.sin(T * 2 + c.tx) * 1.5 : Math.abs(Math.sin(c.t * 10)) * -4;
  let act;
  if (c.state === 'leave' && c.happy) act = 'wave';
  else if (c.state === 'wait' && c.p / c.maxP < 0.3) act = 'cross';
  else if (c.state === 'walk') act = 'wave';
  ell(ctx, c.x + sx, 292, 40, 7, 'rgba(0,0,0,0.18)');
  drawPerson(ctx, c.x + sx, 188 + bob, 0.95, c.look, moodOf(c), T + c.tx, act);
}
function drawBubble(c, i) {
  const icons = c.drink ? c.order.concat([c.drink]) : c.order;
  const n = icons.length, cols = Math.min(6, n), rows = Math.ceil(n / 6);
  const bw = cols * 24 + 14, bh = rows * 24 + 24, bx = c.x - bw / 2, by = 142 - bh;
  const hover = hov(c.x - 55, 62, 110, 238);
  const hidden = c.ty.hidden && c.reveal <= 0 && !hover;
  const match = !c.ty.hidden && ((needBread(c) && G.board && sameOrder(G.board.items, c.order)) || (!needBread(c) && needDrink(c) && drinkReady(c.drink)));
  fillRR(ctx, bx + 2, by + 4, bw, bh, 9, 'rgba(0,0,0,0.18)');
  fillRR(ctx, bx, by, bw, bh, 9, '#fffdf6');
  ctx.beginPath(); ctx.moveTo(c.x - 7, by + bh - 1); ctx.lineTo(c.x, by + bh + 9); ctx.lineTo(c.x + 7, by + bh - 1); ctx.fillStyle = '#fffdf6'; ctx.fill();
  ctx.strokeStyle = match ? '#2ecc71' : 'rgba(0,0,0,0.25)'; ctx.lineWidth = match ? 3 : 1.5; rr(ctx, bx, by, bw, bh, 9); ctx.stroke();
  icons.forEach((k, j) => {
    const ix = bx + 19 + (j % 6) * 24, iy = by + 15 + Math.floor(j / 6) * 24;
    const isDrink = !!DRINK[k];
    if (isDrink && !hidden) fillRR(ctx, ix - 11, iy - 11, 22, 22, 5, '#dff1fb');
    const doneIt = isDrink ? c.drinkDone : !needBread(c);
    if (doneIt) ctx.globalAlpha = 0.35;
    drawIng(ctx, hidden ? '?' : k, ix, iy, 22);
    ctx.globalAlpha = 1;
    if (doneIt) txt(ctx, '✓', ix, iy, 16, '#2ecc71', 'center', true);
  });
  const r = Math.max(0, c.p / c.maxP);
  fillRR(ctx, bx + 7, by + bh - 11, bw - 14, 6, 3, '#e5e5e5');
  fillRR(ctx, bx + 7, by + bh - 11, (bw - 14) * r, 6, 3, r > 0.6 ? '#2ecc71' : r > 0.3 ? '#f1c40f' : '#e74c3c');
  if (c.qty > 1 && needBread(c)) { circ(ctx, bx + bw - 2, by + 2, 13, '#e63946'); txt(ctx, 'x' + (c.qty - c.done), bx + bw - 2, by + 3, 13, '#fff', 'center', true); }
  if (c.ty.strict) { circ(ctx, bx + 2, by + 2, 11, '#7b2cbf'); txt(ctx, '!', bx + 2, by + 3, 15, '#fff', 'center', true); }
}
function drawWork() {
  ctx.drawImage(counterTex(), 0, 300);
  fillRR(ctx, -10, 292, W + 20, 36, 6, vgrad(ctx, 292, 328, ['#ef5a48', '#c0392b', '#8e2a20']));
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, 326, W, 4);
  for (let i = 0; i < 24; i++) {
    const bx = 20 + i * 40, on = G.ch.broken ? i % 5 === 0 : (Math.floor(T * 3) + i) % 3 !== 0;
    if (on) circ(ctx, bx, 297, 7, 'rgba(255,230,150,0.3)');
    circ(ctx, bx, 297, 3.4, on ? '#fff1b8' : '#8a6a3a');
  }
  txtO(ctx, G.ch.broken ? 'BÁNH MÌ NGOẠI TƯ  (xe đang hỏng)' : 'BÁNH MÌ NGOẠI TƯ  ·  GIÒN - NÓNG - NGON', W / 2, 314, 16, '#ffd84d', '#6e1a12', 'center', 4);

  // Thùng bánh
  const bh = hov(16, 338, 210, 80);
  rr(ctx, 16, 338, 210, 80, 12); ctx.fillStyle = vgrad(ctx, 338, 418, [bh ? '#b07a45' : '#a06c3c', '#6b4226']); ctx.fill(); olw(ctx, 2.5);
  ctx.save(); rr(ctx, 16, 338, 210, 80, 12); ctx.clip(); ctx.strokeStyle = 'rgba(60,30,10,0.25)'; ctx.lineWidth = 2;
  for (let k = -80; k < 230; k += 12) { ctx.beginPath(); ctx.moveTo(16 + k, 338); ctx.lineTo(16 + k + 80, 418); ctx.moveTo(16 + k + 80, 338); ctx.lineTo(16 + k, 418); ctx.stroke(); }
  ctx.restore();
  rr(ctx, 24, 352, 194, 58, 8); ctx.fillStyle = vgrad(ctx, 352, 410, ['#2e1a0c', '#4a2c17']); ctx.fill();
  for (let i = 0; i < 4; i++) drawBread(ctx, 62 + i * 40 - (i % 2) * 6, 386 - (i % 2) * 8, 70, 0.05, false);
  txtO(ctx, 'THÙNG BÁNH MÌ', 121, 346, 13, '#fff', '#3b1f0e', 'center', 4);
  zone(16, 338, 210, 80, clickBin);

  // Lò nướng
  rr(ctx, 16, 428, 210, 162, 12); ctx.fillStyle = hgrad(ctx, 16, 226, ['#4a4f55', '#8d949c', '#6a7077', '#3e4247']); ctx.fill(); olw(ctx, 2.5);
  fillRR(ctx, 22, 432, 198, 20, 6, vgrad(ctx, 432, 452, ['#2e3236', '#1d2023']));
  txt(ctx, 'LÒ NƯỚNG', 121, 443, 12, '#ffd7a8', 'center', true);
  circ(ctx, 34, 442, 4, (Math.sin(T * 4) > 0) ? '#ff5a3c' : '#7a2a1a');
  G.oven.forEach((o, i) => {
    const p = ovenSlotPos(i), w = 95, h = 56;
    const fl = 0.75 + 0.25 * Math.sin(T * 9 + i * 2);
    fillRR(ctx, p.x, p.y, w, h, 6, vgrad(ctx, p.y, p.y + h, ['#1e120c', 'rgba(' + Math.round(150 + 60 * fl) + ',70,25,1)']));
    for (let f = 0; f < 6; f++) {
      const fx = p.x + 10 + f * 15, fh = 7 + 4 * Math.sin(T * 12 + f * 1.7 + i);
      ctx.beginPath(); ctx.moveTo(fx - 4, p.y + h - 2); ctx.quadraticCurveTo(fx - 3, p.y + h - 2 - fh * 0.6, fx, p.y + h - 2 - fh); ctx.quadraticCurveTo(fx + 3, p.y + h - 2 - fh * 0.6, fx + 4, p.y + h - 2); ctx.closePath();
      ctx.fillStyle = f % 2 ? 'rgba(255,200,60,0.85)' : 'rgba(255,120,30,0.8)'; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; rr(ctx, p.x, p.y, w, h, 6); ctx.stroke();
    if (o) {
      const st = breadState(o);
      const tv = st === 'raw' ? o.t / TOAST : st === 'ok' ? 1 + (o.t - TOAST) / TOAST_OK * 0.25 : 2;
      drawBread(ctx, p.x + w / 2, p.y + 26, 78, tv, false);
      const prog = st === 'raw' ? o.t / TOAST : st === 'ok' ? 1 - (o.t - TOAST) / TOAST_OK : 0;
      fillRR(ctx, p.x + 6, p.y + h - 9, w - 12, 5, 2, '#222');
      fillRR(ctx, p.x + 6, p.y + h - 9, (w - 12) * Math.max(0, Math.min(1, prog)), 5, 2, st === 'raw' ? '#f1c40f' : '#2ecc71');
      if (st === 'ok' && o.t > TOAST + TOAST_OK - 2.5 && Math.sin(T * 20) > 0) { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 3; rr(ctx, p.x, p.y, w, h, 6); ctx.stroke(); }
      if (st === 'ok') { ctx.strokeStyle = '#7CFC00'; ctx.lineWidth = 2; rr(ctx, p.x + 1, p.y + 1, w - 2, h - 2, 6); ctx.stroke(); }
    }
    if (hov(p.x, p.y, w, h)) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, p.x, p.y, w, h, 6); ctx.fill(); }
    zone(p.x, p.y, w, h, () => clickOven(i));
  });

  // Thớt
  fillRR(ctx, 242, 341, 326, 110, 14, 'rgba(0,0,0,0.25)');
  rr(ctx, 240, 336, 326, 110, 14); ctx.fillStyle = vgrad(ctx, 336, 446, ['#efc792', '#dcaa6c', '#c48d50']); ctx.fill(); olw(ctx, 2.5);
  rr(ctx, 246, 342, 314, 98, 10); ctx.fillStyle = vgrad(ctx, 342, 440, ['#f5d3a3', '#e8bd85']); ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,50,0.25)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(256, 356 + i * 18); ctx.quadraticCurveTo(400, 350 + i * 18, 550, 358 + i * 18); ctx.stroke(); }
  if (G.board) {
    drawBread(ctx, 392, 396, 248, 1, true, G.board.items);
    if (G.board.items.length) txt(ctx, G.board.items.map(k => ING[k].name).join(' · '), 400, 435, 11, '#5a3a1a', 'center', true);
  } else txt(ctx, 'THỚT', 392, 391, 22, 'rgba(120,80,40,0.35)', 'center', true);

  // Thùng rác (góc thớt)
  const th = hov(520, 340, 44, 52);
  rr(ctx, 526, 352, 32, 38, 5); ctx.fillStyle = hgrad(ctx, 526, 558, th ? ['#9aa7a8', '#c3cccd', '#8a9798'] : ['#6c7a7b', '#9aa7a8', '#5e6b6c']); ctx.fill(); olw(ctx, 1.6);
  rr(ctx, 522, 345, 40, 9, 3); ctx.fillStyle = vgrad(ctx, 345, 354, ['#c3cccd', '#8a9798']); ctx.fill(); olw(ctx, 1.4);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(533 + i * 9, 358); ctx.lineTo(533 + i * 9, 384); ctx.stroke(); }
  txtO(ctx, 'BỎ', 542, 371, 12, '#fff', '#333', 'center', 3);
  zone(520, 340, 44, 52, clickTrash);

  // Ô nguyên liệu
  COUNTER_ING.forEach((k, i) => {
    const p = tilePos(i), ok = avail(k, G.c), hv = ok && hov(p.x, p.y, 62, 64);
    fillRR(ctx, p.x, p.y + 4, 62, 64, 9, 'rgba(0,0,0,0.3)');
    if (hv) fillRR(ctx, p.x - 3, p.y - 5, 68, 70, 11, 'rgba(255,214,102,0.55)');
    rr(ctx, p.x, p.y - (hv ? 2 : 0), 62, 64, 9); ctx.fillStyle = vgrad(ctx, p.y, p.y + 64, hv ? ['#ffffff', '#fbecd0'] : ['#fff8ea', '#efdcb8']); ctx.fill(); olw(ctx, 1.6, 'rgba(110,70,30,0.45)');
    fillRR(ctx, p.x + 4, p.y + 44 - (hv ? 2 : 0), 54, 17, 6, 'rgba(120,80,40,0.1)');
    if (ok) {
      drawIng(ctx, k, p.x + 31, p.y + 24 - (hv ? 2 : 0), 30);
      txt(ctx, ING[k].name, p.x + 31, p.y + 53 - (hv ? 2 : 0), 11, '#4a2c17', 'center', true);
    } else {
      ctx.fillStyle = 'rgba(80,70,60,0.5)'; rr(ctx, p.x, p.y, 62, 64, 8); ctx.fill();
      lockIcon(ctx, p.x + 31, p.y + 24, 1); txt(ctx, 'Chương ' + UNLOCK[k], p.x + 31, p.y + 53, 10, '#fff', 'center', true);
    }
    zone(p.x, p.y, 62, 64, () => clickIng(k));
  });

  // Quầy nước
  rr(ctx, 574, 336, 84, 254, 12); ctx.fillStyle = vgrad(ctx, 336, 590, ['#3a8fbf', '#2a6f97', '#1d5577']); ctx.fill(); olw(ctx, 2.5);
  fillRR(ctx, 578, 340, 76, 16, 5, vgrad(ctx, 340, 356, ['#5aa9d6', '#3d85b0']));
  txt(ctx, 'QUẦY NƯỚC', 616, 348, 11, '#fff', 'center', true);
  const drinkOn = G.c >= DRINK_UNLOCK;
  DRINK_KEYS.forEach(k => {
    const p = drinkPos(k), m = G.drinks[k], d = DRINK[k], ready = drinkReady(k), hv = drinkOn && hov(p.x, p.y, 76, 72);
    rr(ctx, p.x, p.y - (hv ? 2 : 0), 76, 72, 8); ctx.fillStyle = vgrad(ctx, p.y, p.y + 72, hv ? ['#ffffff', '#e1f3fc'] : ['#eaf7fd', '#c5e3f2']); ctx.fill(); olw(ctx, 1.4, 'rgba(20,60,90,0.45)');
    const oy = hv ? -2 : 0;
    if (!m) ctx.globalAlpha = 0.45;
    if (m && !ready) {
      // đang pha: nước dâng dần
      const f = m.t / d.time;
      drawIng(ctx, k, p.x + 38, p.y + 26 + oy, 32);
      ctx.fillStyle = 'rgba(212,236,247,0.85)'; ctx.fillRect(p.x + 24, p.y + 9 + oy, 28, 24 * (1 - f));
      fillRR(ctx, p.x + 8, p.y + 46 + oy, 60, 5, 2, '#9bb7c6'); fillRR(ctx, p.x + 8, p.y + 46 + oy, 60 * Math.min(1, f), 5, 2, '#3498db');
    } else drawIng(ctx, k, p.x + 38, p.y + 26 + oy, 32);
    ctx.globalAlpha = 1;
    txt(ctx, d.short, p.x + 38, p.y + 61 + oy, 11, '#12384f', 'center', true);
    if (!m && drinkOn) txt(ctx, 'bấm để pha', p.x + 38, p.y + 48 + oy, 9, '#3d6a85', 'center');
    if (ready) { ctx.strokeStyle = '#2ecc71'; ctx.lineWidth = 3; rr(ctx, p.x + 1, p.y + 1 + oy, 74, 70, 8); ctx.stroke(); txt(ctx, 'XONG', p.x + 62, p.y + 10 + oy, 9, '#1e8449', 'center', true); }
    zone(p.x, p.y, 76, 72, () => clickDrink(k));
  });
  if (!drinkOn) { ctx.fillStyle = 'rgba(60,60,70,0.6)'; rr(ctx, 574, 336, 84, 254, 10); ctx.fill(); lockIcon(ctx, 616, 450, 1.3); txt(ctx, 'Chương ' + DRINK_UNLOCK, 616, 480, 12, '#fff', 'center', true); }

  // Bếp than
  rr(ctx, 664, 336, 280, 150, 12); ctx.fillStyle = vgrad(ctx, 336, 486, ['#4a4a4a', '#2a2a2a', '#1a1a1a']); ctx.fill(); olw(ctx, 2.5);
  fillRR(ctx, 668, 340, 272, 20, 6, vgrad(ctx, 340, 360, ['#5a5a5a', '#3a3a3a']));
  txt(ctx, 'BẾP THAN', 804, 351, 12, '#ffd7a8', 'center', true);
  G.grill.forEach((g, i) => {
    const p = grillSlotPos(i), w = 126, h = 52;
    fillRR(ctx, p.x, p.y, w, h, 6, '#1c110c');
    ctx.save(); rr(ctx, p.x, p.y, w, h, 6); ctx.clip();
    const cr = srand(i * 53 + 11);
    ctx.fillStyle = vgrad(ctx, p.y, p.y + h, ['#140b07', '#3a1609']); ctx.fillRect(p.x, p.y, w, h);
    for (let k = 0; k < 34; k++) {
      const cx = p.x + cr() * w, cy = p.y + 22 + cr() * (h - 22), rad = 3 + cr() * 3.5, glow = 0.5 + 0.5 * Math.sin(T * 2.5 + k * 1.3);
      circ(ctx, cx, cy, rad, 'rgb(' + Math.round(60 + 150 * glow) + ',' + Math.round(22 + 60 * glow) + ',' + Math.round(10 + 10 * glow) + ')');
      if (glow > 0.6) circ(ctx, cx, cy, rad * 0.45, 'rgba(255,210,120,' + ((glow - 0.6) * 1.6).toFixed(2) + ')');
    }
    ctx.fillStyle = vgrad(ctx, p.y, p.y + h, ['rgba(255,120,30,0)', 'rgba(255,120,30,0.18)']); ctx.fillRect(p.x, p.y, w, h);
    ctx.restore();
    ctx.strokeStyle = '#8d949c'; ctx.lineWidth = 2.5;
    for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.moveTo(p.x + k * 16, p.y + 3); ctx.lineTo(p.x + k * 16, p.y + h - 3); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.moveTo(p.x + k * 16 - 0.8, p.y + 3); ctx.lineTo(p.x + k * 16 - 0.8, p.y + h - 3); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; rr(ctx, p.x, p.y, w, h, 6); ctx.stroke();
    if (g) {
      const st = grillState(g), ck = COOK[g.kind];
      drawGrillItem(g.kind, p.x + w / 2, p.y + 22, st, Math.min(1, g.t / ck));
      const prog = st === 'raw' ? g.t / ck : st === 'ok' ? 1 - (g.t - ck) / COOK_OK : 0;
      fillRR(ctx, p.x + 6, p.y + h - 8, w - 12, 5, 2, '#222');
      fillRR(ctx, p.x + 6, p.y + h - 8, (w - 12) * Math.max(0, Math.min(1, prog)), 5, 2, st === 'raw' ? '#f1c40f' : '#2ecc71');
      if (st === 'ok') { ctx.strokeStyle = (g.t > ck + COOK_OK - 2.5 && Math.sin(T * 20) > 0) ? '#ff4d4d' : '#7CFC00'; ctx.lineWidth = 2.5; rr(ctx, p.x + 1, p.y + 1, w - 2, h - 2, 6); ctx.stroke(); }
    }
    if (hov(p.x, p.y, w, h)) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, p.x, p.y, w, h, 6); ctx.fill(); }
    zone(p.x, p.y, w, h, () => clickGrill(i));
  });

  // Khay thịt sống, khay trứng
  [['thit', 664, 'THỊT SỐNG'], ['trung', 808, 'TRỨNG']].forEach(([kind, x, label]) => {
    const ok = avail(kind, G.c), hv = ok && hov(x, 496, 136, 94);
    fillRR(ctx, x, 500, 136, 94, 10, 'rgba(0,0,0,0.3)');
    if (hv) fillRR(ctx, x - 3, 491, 142, 100, 12, 'rgba(255,214,102,0.5)');
    rr(ctx, x, 496 - (hv ? 2 : 0), 136, 94, 10); ctx.fillStyle = hgrad(ctx, x, x + 136, hv ? ['#d9dde1', '#ffffff', '#c9ced3'] : ['#b9bec4', '#eef0f2', '#aab0b6']); ctx.fill(); olw(ctx, 2);
    if (kind === 'thit') {
      rr(ctx, x + 8, 520, 120, 50, 6); ctx.fillStyle = vgrad(ctx, 520, 570, ['#8f969d', '#b5bbc1']); ctx.fill(); olw(ctx, 1.2);
      for (let k = 0; k < 3; k++) {
        const mx = x + 14 + k * 38, my = 530 + (k % 2) * 6;
        rr(ctx, mx, my, 32, 20, 7); ctx.fillStyle = rgrad(ctx, mx + 12, my + 7, 2, 22, ['#f4a5a0', '#d9706c', '#b2524f']); ctx.fill(); olw(ctx, 1.2);
        ctx.strokeStyle = 'rgba(255,240,235,0.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(mx + 5, my + 6); ctx.quadraticCurveTo(mx + 16, my + 13, mx + 27, my + 7); ctx.stroke();
      }
    } else {
      rr(ctx, x + 8, 520, 120, 50, 6); ctx.fillStyle = vgrad(ctx, 520, 570, ['#e3cfa4', '#c9ad78']); ctx.fill(); olw(ctx, 1.2);
      for (let k = 0; k < 4; k++) {
        const ex = x + 26 + k * 28;
        ctx.beginPath(); ctx.ellipse(ex, 545, 11, 14, 0, 0, Math.PI * 2); ctx.fillStyle = rgrad(ctx, ex - 4, 539, 1, 16, ['#ffffff', '#fbf1dc', '#e6d2ac']); ctx.fill(); olw(ctx, 1.2, 'rgba(120,90,50,0.55)');
        ell(ctx, ex - 4, 538, 3, 4, 'rgba(255,255,255,0.8)');
      }
    }
    txt(ctx, label, x + 68, 508, 12, '#333', 'center', true);
    txt(ctx, kind === 'thit' ? 'bấm để nướng' : 'bấm để chiên', x + 68, 582, 10, '#555', 'center');
    if (!ok) { ctx.fillStyle = 'rgba(80,70,60,0.6)'; rr(ctx, x, 496, 136, 94, 10); ctx.fill(); lockIcon(ctx, x + 68, 536, 1.2); txt(ctx, 'Chương ' + UNLOCK[kind], x + 68, 572, 12, '#fff', 'center', true); }
    zone(x, 496, 136, 94, () => clickTray(kind));
  });
}
function drawGrillItem(kind, x, y, st, prog) {
  if (kind === 'thit') {
    const col = st === 'raw' ? mix('#d77a7a', '#b0603a', prog) : st === 'ok' ? '#8f3f1d' : '#2a1a12';
    fillRR(ctx, x - 30, y - 12, 60, 24, 8, col);
    if (st !== 'raw') { ctx.strokeStyle = st === 'ok' ? '#4d1f0c' : '#111'; ctx.lineWidth = 3; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 16 - 6, y - 10); ctx.lineTo(x + k * 16 + 6, y + 10); ctx.stroke(); } }
  } else {
    const white = st === 'raw' ? 'rgba(255,255,255,' + (0.4 + 0.6 * prog).toFixed(2) + ')' : st === 'ok' ? '#fffaf0' : '#4a3b2e';
    ell(ctx, x - 4, y, 26, 14, white); ell(ctx, x + 12, y - 3, 16, 11, white);
    circ(ctx, x, y - 1, 8, st === 'burnt' ? '#3a2a12' : '#f5b521');
  }
}
function tutorialHint() {
  if (G.c === 1 && G.l === 1) {
    if (G.board) {
      if (G.cust.some(c => c && c.state === 'wait' && sameOrder(G.board.items, c.order))) return '④ Bánh đã đúng đơn (viền xanh)! Bấm vào KHÁCH để giao.';
      return '③ Bấm NGUYÊN LIỆU giống trong bong bóng đơn của khách. Làm sai thì bấm BỎ.';
    }
    if (G.oven.some(o => o && breadState(o) === 'ok')) return '② Bánh đã giòn (viền xanh)! Bấm vào bánh trong lò để đưa lên THỚT.';
    if (G.oven.some(o => o)) return '② Đợi bánh nướng vàng giòn... đừng để quá lâu kẻo cháy!';
    if (G.cust.some(c => c)) return '① Bấm THÙNG BÁNH MÌ để bỏ bánh vào lò nướng.';
    return 'Chờ khách tới...';
  }
  if (G.c === DRINK_UNLOCK && G.l === 1 && !G.usedDrink && G.cust.some(c => c && c.state === 'wait' && c.drink)) return 'Khách gọi thêm NƯỚC! Bấm máy ở QUẦY NƯỚC để pha, xong rồi bấm vào khách để giao.';
  if (G.c === 3 && G.l === 1 && !G.usedGrill) return 'Bấm khay THỊT SỐNG để nướng. Thịt chín nâu thì bấm vào để kẹp vào bánh.';
  if (G.c === 8 && G.l === 1 && !G.usedEgg) return 'Bấm khay TRỨNG để chiên. Trứng chín thì bấm vào để thêm vào bánh.';
  if (G.c === 9 && G.l === 1 && G.time > G.cfg.duration - 30) return 'Du khách giấu đơn sau vài giây. Rê chuột lên khách để xem lại.';
  return '';
}
function fmtTime(s) { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawHUD() {
  fillRR(ctx, 0, 0, W, 48, 0, vgrad(ctx, 0, 48, ['rgba(70,36,18,0.94)', 'rgba(32,16,8,0.9)']));
  ctx.fillStyle = 'rgba(233,162,59,0.8)'; ctx.fillRect(0, 47, W, 2);
  txt(ctx, 'Chương ' + G.c + ': ' + G.ch.name, 14, 15, 15, '#ffd84d', 'left', true);
  let sub = 'Ngày ' + G.l, warn = G.cfg.maxLost && G.lost >= G.cfg.maxLost;
  if (G.cfg.kpi && G.cfg.kpi.type !== 'lost') {
    sub += ' · KPI: ' + kpiShort(G.cfg.kpi, G);
    if (G.cfg.kpi.type === 'wrong' && G.wrong > G.cfg.kpi.target) warn = true;
  } else if (!G.cfg.maxLost) sub += ' · ' + dayName(G.c, G.l);
  if (G.cfg.maxLost) sub += ' · Bỏ đi: ' + G.lost + '/' + G.cfg.maxLost;
  const kDone = G.cfg.kpi && G.cfg.kpi.type !== 'wrong' && G.cfg.kpi.type !== 'lost' && kpiOk(G.cfg.kpi, G);
  txt(ctx, sub + (kDone ? ' ✓' : ''), 14, 35, 12, warn ? '#ff8a8a' : kDone ? '#9effa0' : '#f5e6c8', 'left');
  // đồng hồ
  const tr = G.time / G.cfg.duration;
  fillRR(ctx, 330, 12, 150, 24, 12, '#3b2a1f'); fillRR(ctx, 330, 12, 150 * tr, 24, 12, tr > 0.25 ? '#5dade2' : '#e74c3c');
  txt(ctx, '⏱ ' + fmtTime(G.time), 405, 25, 14, '#fff', 'center', true);
  // tiền
  circ(ctx, 510, 24, 11, '#f4c430'); txt(ctx, 'đ', 510, 24, 13, '#8a5a00', 'center', true);
  const reach = G.money >= G.cfg.goal;
  txt(ctx, G.money + 'k / ' + G.cfg.goal + 'k', 528, 18, 16, reach ? '#7CFC00' : '#fff', 'left', true);
  fillRR(ctx, 528, 31, 120, 6, 3, '#3b2a1f'); fillRR(ctx, 528, 31, 120 * Math.min(1, G.money / G.cfg.goal), 6, 3, reach ? '#7CFC00' : '#f4c430');
  if (G.cfg.rival) {
    txt(ctx, 'Hoàng Gia', 668, 16, 11, '#ffb3b3', 'left', true);
    txt(ctx, Math.round(G.rival) + 'k', 668, 33, 15, G.money > G.rival ? '#ffb3b3' : '#ff5c5c', 'left', true);
  }
  btn(806, 8, 44, 32, SFX.icon(), () => SFX.toggle(), { size: 16, color: '#c9a27a' });
  btn(858, 8, 90, 32, 'Tạm dừng', () => { if (!G.done) G.paused = true; }, { size: 14, color: '#c9a27a' });
}
function drawFx() {
  G.fx.forEach(f => {
    const a = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = a;
    if (f.k === 'text') txtO(ctx, f.text, f.x, f.y, f.size, f.col, '#2b1a0e', 'center', 4);
    else if (f.k === 'coin') { const sx = Math.abs(Math.cos(f.t * 14)); ctx.beginPath(); ctx.ellipse(f.x, f.y, 6.5 * sx + 1, 6.5, 0, 0, Math.PI * 2); ctx.fillStyle = rgrad(ctx, f.x - 2, f.y - 2, 0.5, 8, ['#fff3b0', '#f4c430', '#c98a10']); ctx.fill(); olw(ctx, 1, '#8a5a00'); if (f.t < 0.3) star(ctx, f.x + 6, f.y - 6, 4, 'rgba(255,255,255,0.9)'); }
    else if (f.k === 'smoke') circ(ctx, f.x, f.y, 6 + f.t * 14, f.dark ? 'rgba(40,40,40,0.5)' : 'rgba(230,230,230,0.35)');
    ctx.globalAlpha = 1;
  });
}
function panel(x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  fillRR(ctx, x, y, w, h, 18, '#fbf0d9'); ctx.restore();
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = vgrad(ctx, y, y + h, ['#fffaf0', '#fbf0d9', '#f2dfbc']); ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; rr(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(233,162,59,0.75)'; ctx.lineWidth = 1.5; rr(ctx, x + 8, y + 8, w - 16, h - 16, 12); ctx.stroke();
  [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([cx, cy]) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#e9a23b'; ctx.fillRect(-4, -4, 8, 8); ctx.restore(); });
}
let COUNTER_TEX = null;
function counterTex() {
  if (COUNTER_TEX) return COUNTER_TEX;
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = 300; const c = cv2.getContext('2d');
  for (let i = 0; i < 6; i++) {
    const y = i * 50, r = srand(i * 31 + 5);
    c.fillStyle = vgrad(c, y, y + 50, i % 2 ? ['#9a6640', '#80522e'] : ['#8e5c36', '#76492a']); c.fillRect(0, y, W, 50);
    c.strokeStyle = 'rgba(60,30,10,0.18)'; c.lineWidth = 1.2;
    for (let k = 0; k < 7; k++) { const gy = y + 6 + r() * 38; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W; x += 40) c.lineTo(x, gy + Math.sin(x * 0.015 + k * 2 + i) * 2.5); c.stroke(); }
    for (let k = 0; k < 2; k++) { const kx = r() * W, ky = y + 12 + r() * 26; ell(c, kx, ky, 10, 4, 'rgba(70,35,12,0.3)'); ell(c, kx, ky, 5, 2, 'rgba(50,25,8,0.35)'); }
    c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(0, y, W, 2); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, y + 48, W, 2);
  }
  COUNTER_TEX = cv2; return cv2;
}
function dim(a) { ctx.fillStyle = 'rgba(15,8,4,' + a + ')'; ctx.fillRect(0, 0, W, H); }
function drawPlay() {
  drawBackground(ctx, G.ch.theme, T);
  G.leaving.forEach(drawCustomer);
  G.cust.forEach(c => { if (c) drawCustomer(c); });
  if (G.ch.rain) drawRain(ctx, T, 300);
  G.cust.forEach((c, i) => { if (c && c.state === 'wait') { drawBubble(c, i); zone(c.x - 55, 62, 110, 238, () => serve(i)); } });
  drawWork();
  const h = G.ready && !G.done ? tutorialHint() : '';
  if (h) { fillRR(ctx, W / 2 - 330, 262, 660, 28, 14, 'rgba(20,12,6,0.8)'); txt(ctx, h, W / 2, 276, 14, '#ffe9b0', 'center', true); }
  drawFx();
  drawHUD();

  if (!G.ready) {
    zone(0, 0, W, H, () => { });
    dim(0.55); panel(200, 90, 560, 420);
    txt(ctx, 'Chương ' + G.c + ' · Ngày ' + G.l, W / 2, 128, 16, '#9a5b2c', 'center', true);
    txt(ctx, dayName(G.c, G.l), W / 2, 158, 28, '#c0392b', 'center', true);
    let y = 214;
    txt(ctx, 'Mục tiêu: kiếm ít nhất ' + G.cfg.goal + 'k', W / 2, y, 18, '#3b1f0e', 'center', true); y += 28;
    if (G.cfg.kpi && G.cfg.kpi.type !== 'lost') { txt(ctx, 'KPI: ' + kpiLabel(G.cfg.kpi), W / 2, y, 16, '#1d6f42', 'center', true); y += 26; }
    if (G.cfg.rival) { txt(ctx, '⚔ Thách đấu: kiếm nhiều tiền hơn xe Hoàng Gia', W / 2, y, 16, '#b5179e', 'center', true); y += 28; }
    if (G.cfg.maxLost) { txt(ctx, (G.cfg.kpi && G.cfg.kpi.type === 'lost' ? 'KPI: ' : '') + 'Không để quá ' + G.cfg.maxLost + ' khách bỏ đi', W / 2, y, 16, '#1d3557', 'center', true); y += 26; }
    txt(ctx, 'Thời gian: ' + fmtTime(G.cfg.duration) + '   ·   ⭐⭐ ' + Math.round(G.cfg.goal * 1.3) + 'k   ·   ⭐⭐⭐ ' + Math.round(G.cfg.goal * 1.6) + 'k', W / 2, y, 14, '#5a3a1a', 'center'); y += 34;
    const fresh = newItems(G.c);
    if (fresh.length && G.l === 1) {
      const sx = W / 2 - 40 * fresh.length + 30;
      txt(ctx, 'Món mới:', sx - 30, y, 15, '#3b1f0e', 'right', true);
      fresh.forEach((k, i) => { drawIng(ctx, k, sx + i * 80, y, 30); txt(ctx, itemName(k), sx + i * 80, y + 24, 11, '#3b1f0e', 'center', true); });
      y += 46;
    }
    wrap(ctx, G.l === 5 ? 'Ngày đặc biệt: ' + bonusOf(G.c).desc : 'Mẹo: ' + G.ch.tip, 240, y, 480, 20, 14, '#5a3a1a', 'left');
    btn(W / 2 - 100, 440, 200, 50, 'Bắt đầu!', () => { G.ready = true; SFX.bell(); }, { size: 22, color: '#2ecc71' });
  } else if (G.paused) {
    zone(0, 0, W, H, () => { });
    dim(0.6); panel(330, 160, 300, 280);
    txt(ctx, 'TẠM DỪNG', W / 2, 200, 26, '#c0392b', 'center', true);
    btn(380, 236, 200, 46, 'Chơi tiếp', () => { G.paused = false; });
    btn(380, 292, 200, 46, 'Chơi lại ngày này', () => startLevel(G.c, G.l), { color: '#f6bd60' });
    btn(380, 348, 200, 46, 'Về bản đồ', () => { selCh = G.c; scene = 'map'; }, { color: '#c9a27a' });
  }
}

// ===== Truyện =====
function showStory(lines, theme, then) { story = { lines, theme, then, i: 0, shown: 0 }; scene = 'story'; }
function advanceStory() {
  if (!story) return;
  const full = story.lines[story.i][1].length;
  if (story.shown < full) { story.shown = full; return; }
  story.i++; story.shown = 0; SFX.page();
  if (story.i >= story.lines.length) { const f = story.then; story = null; f(); }
}
function drawStory() {
  drawBackground(ctx, story.theme, T);
  if (story.theme === 'rain') drawRain(ctx, T, 300);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.3);
  zone(0, 0, W, H, () => { SFX.click(); advanceStory(); });
  const line = story.lines[story.i], sp = line[0], text = line[1].slice(0, Math.floor(story.shown));
  if (sp && PORTRAITS[sp]) {
    const left = ['Đức', 'Tèo'].includes(sp);
    drawPerson(ctx, left ? 200 : 760, 270, 2.6, PORTRAITS[sp], line[2] || 'happy', T);
  }
  fillRR(ctx, 40, 410, 880, 166, 16, 'rgba(251,240,217,0.97)');
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; rr(ctx, 40, 410, 880, 166, 16); ctx.stroke();
  if (sp) {
    ctx.font = FONT(18, true); const nw = ctx.measureText(sp).width + 36;
    fillRR(ctx, 64, 392, nw, 36, 10, '#c0392b'); txt(ctx, sp, 64 + nw / 2, 410, 18, '#ffd84d', 'center', true);
    wrap(ctx, text, 72, 450, 816, 30, 21, '#3b1f0e', 'left');
  } else {
    const lines = wrapLines(ctx, line[1], 800, 21, false);
    const shownLines = wrapLines(ctx, text, 800, 21, false);
    shownLines.forEach((l, i) => { ctx.font = 'italic ' + FONT(21, false); ctx.fillStyle = '#5a3a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l, W / 2, 493 - (lines.length - 1) * 15 + i * 30); });
  }
  if (story.shown >= line[1].length && Math.sin(T * 6) > -0.3) txt(ctx, 'Bấm để tiếp ▶', 896, 556, 13, '#9a5b2c', 'right', true);
  txt(ctx, (story.i + 1) + '/' + story.lines.length, 60, 556, 12, '#9a5b2c', 'left');
  if (line[1].indexOf('ReMarket') >= 0) {
    btn(40, 14, 225, 38, 'Ghé ReMarket ↗', openRemarket, { color: '#ff7ab8', size: 16 });
  }
  btn(820, 14, 120, 36, 'Bỏ qua ▸▸', () => { const f = story.then; story = null; f(); }, { size: 15, color: '#c9a27a' });
}

function openRemarket() { try { window.open(REMARKET_URL, '_blank', 'noopener'); } catch (e) { } }

// ===== Kết quả =====
function continueAfter(r) {
  const ch = CH[r.c - 1];
  if (r.l === nDays(r.c)) {
    if (r.c === 13) { playEnding(endingPath(), true); return; }
    const go = () => { selCh = r.c + 1; scene = 'map'; };
    if (!save.seen['out' + r.c]) { save.seen['out' + r.c] = 1; writeSave(); showStory(ch.outro, ch.theme, go); }
    else go();
  } else startFlow(r.c, r.l + 1);
}
// Phát đoạn kết của một hướng đi; unlock = true khi vừa phá đảo
function playEnding(path, unlock) {
  if (unlock) { save.endings[path] = 1; save.lastEnding = path; save.seen.out13 = 1; writeSave(); }
  endView = path;
  const lines = (unlock ? CH[12].outro : []).concat(ENDINGS[path].lines);
  showStory(lines, ENDINGS[path].theme, () => { scene = 'ending'; });
}
function drawResult() {
  drawBackground(ctx, CH[result.c - 1].theme, T);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.5); panel(230, 50, 500, 520);
  if (saleOn()) {
    drawSaleBanner(4, result.newSale);
    zone(130, 4, 700, 40, () => { SFX.click(); shopBack = 'result'; scene = 'shop'; });
  }
  const r = result;
  txt(ctx, 'Chương ' + r.c + ' · Ngày ' + r.l + ' · ' + dayName(r.c, r.l), W / 2, 84, 15, '#9a5b2c', 'center', true);
  txt(ctx, r.win ? 'THÀNH CÔNG!' : 'CHƯA ĐẠT...', W / 2, 118, 34, r.win ? '#2a9d8f' : '#c0392b', 'center', true);
  for (let i = 0; i < 3; i++) {
    const on = i < r.stars, sc = on ? 1 + 0.08 * Math.sin(T * 4 + i) : 1;
    star(ctx, W / 2 - 70 + i * 70, 172, 28 * sc, on ? '#ffd166' : '#d9cbb3', on ? '#e09f3e' : '#bfae94');
  }
  let y = 222;
  const row = (a, b, col) => { txt(ctx, a, 290, y, 17, '#5a3a1a', 'left'); txt(ctx, b, 670, y, 17, col || '#3b1f0e', 'right', true); y += 29; };
  row('Doanh thu', r.money + 'k', r.money >= r.goal ? '#2a9d8f' : '#c0392b');
  row('Mục tiêu', r.goal + 'k');
  if (r.rival !== null) row('Xe Hoàng Gia', r.rival + 'k', r.money > r.rival ? '#2a9d8f' : '#c0392b');
  if (r.kpi) row('KPI: ' + r.kpi.label, r.kpi.short.replace(/^[^0-9]*/, ''), r.kpi.ok ? '#2a9d8f' : '#c0392b');
  row('Ổ bánh đã bán', '' + r.served);
  row('Khách bỏ đi', r.lost + (r.maxLost ? ' / tối đa ' + r.maxLost : ''), r.maxLost && r.lost > r.maxLost ? '#c0392b' : null);
  row('Tiền dành dụm', save.money + 'k', '#b5179e');
  if (!r.win) {
    let why = 'Chưa kiếm đủ tiền mục tiêu.';
    if (r.failed || (r.maxLost && r.lost > r.maxLost)) why = 'Quá nhiều khách bỏ đi.';
    else if (r.rival !== null && r.money >= r.goal && r.money <= r.rival) why = 'Xe Hoàng Gia bán được nhiều hơn!';
    else if (r.kpi && !r.kpi.ok && r.money >= r.goal) why = 'Chưa đạt KPI.';
    txt(ctx, why + ' Thử săn đồ nâng cấp trên ReMarket nhé!', W / 2, y, 14, '#c0392b', 'center', true);
  }
  if (r.win) btn(W / 2 - 110, 444, 220, 48, r.l === nDays(r.c) ? 'Tiếp tục câu chuyện' : 'Ngày tiếp theo', () => continueAfter(r), { color: '#2ecc71', size: 19 });
  btn(r.win ? 260 : W / 2 - 110, r.win ? 504 : 444, r.win ? 200 : 220, 44, 'Chơi lại', () => startLevel(r.c, r.l), { color: '#f6bd60' });
  btn(r.win ? 500 : W / 2 - 110, 504, r.win ? 200 : 220, 44, 'Về bản đồ', () => { selCh = r.c; scene = 'map'; }, { color: '#c9a27a' });
}

// ===== Màn hình chính =====
function drawTitle() {
  drawBackground(ctx, 'hem', T);
  ctx.drawImage(counterTex(), 0, 300);
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; for (let y = 330; y < 600; y += 44) ctx.fillRect(0, y, W, 2);
  drawPerson(ctx, 150, 250, 1.3, PORTRAITS['Ngoại'], 'happy', T);
  drawPerson(ctx, 810, 250, 1.3, PORTRAITS['Tèo'], 'happy', T);
  drawCart(ctx, W / 2, 238 + Math.sin(T * 2) * 2, 1.05);
  txtO(ctx, 'XE BÁNH MÌ', W / 2, 62, 58, '#ffd84d', '#7a1f12', 'center', 10);
  txtO(ctx, 'CỦA NGOẠI', W / 2, 118, 42, '#fff', '#7a1f12', 'center', 8);
  txt(ctx, '13 chương · 4 hướng đi · 4 kết thúc · một bí mật bốn mươi năm', W / 2, 385, 16, '#ffe9b0', 'center', true);
  btn(W / 2 - 120, 412, 240, 54, totalStars() > 0 ? 'CHƠI TIẾP' : 'BẮT ĐẦU', () => { selCh = latestChapter(); scene = 'map'; }, { size: 24, color: '#2ecc71' });
  btn(W / 2 - 120, 476, 240, 42, 'Hướng dẫn', () => { helpBack = 'title'; scene = 'help'; }, { color: '#f6bd60' });
  const armed = resetArm > T;
  btn(W / 2 - 120, 528, 240, 40, armed ? 'Bấm lần nữa để XÓA' : 'Xóa dữ liệu chơi', () => {
    if (resetArm > T) { save = defSave(); writeSave(); resetArm = 0; } else resetArm = T + 3;
  }, { size: 15, color: armed ? '#e74c3c' : '#c9a27a' });
  btn(16, 548, 44, 36, SFX.icon(), () => SFX.toggle(), { size: 16, color: '#c9a27a' });
}

// ===== Bản đồ chương =====
function drawMap() {
  const ch = CH[selCh - 1];
  drawBackground(ctx, ch.theme, T);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.45);
  txtO(ctx, 'HÀNH TRÌNH XE BÁNH MÌ', 166, 28, 20, '#ffd84d', '#3b1f0e', 'center', 5);
  for (let i = 0; i < 13; i++) {
    const c = i + 1, y = 52 + i * 41, un = isUnlocked(c, 1), sel = c === selCh, hv = un && hov(16, y, 300, 37);
    fillRR(ctx, 16, y, 300, 37, 8, sel ? '#e9a23b' : un ? (hv ? '#fff6e2' : '#f5e6c8') : '#6e655c');
    txt(ctx, c + '. ' + CH[i].name, 28, y + 19, 15, un ? '#3b1f0e' : '#bdb2a6', 'left', true);
    if (un) { star(ctx, 258, y + 18, 8, '#ffd166', '#e09f3e'); txt(ctx, chStars(c) + '/' + nDays(c) * 3, 306, y + 19, 13, '#3b1f0e', 'right', true); }
    else lockIcon(ctx, 296, y + 18, 0.7);
    if (un) zone(16, y, 300, 37, () => { SFX.click(); selCh = c; });
  }
  panel(336, 52, 608, 532);
  txt(ctx, 'Chương ' + selCh, 360, 80, 14, '#9a5b2c', 'left', true);
  txt(ctx, ch.name, 360, 108, 28, '#c0392b', 'left', true);
  circ(ctx, 830, 82, 12, '#f4c430'); txt(ctx, 'đ', 830, 82, 13, '#8a5a00', 'center', true);
  txt(ctx, save.money + 'k', 848, 82, 17, '#3b1f0e', 'left', true);
  wrap(ctx, ch.desc, 360, 142, 560, 20, 15, '#5a3a1a', 'left');
  // món mới & loại khách
  const fresh = newItems(selCh);
  let x = 360;
  if (fresh.length) {
    txt(ctx, 'Món mới:', x, 184, 13, '#3b1f0e', 'left', true); x += 64;
    fresh.forEach(k => { drawIng(ctx, k, x + 10, 184, 22); txt(ctx, itemName(k), x + 24, 184, 12, '#3b1f0e', 'left'); x += 30 + ctx.measureText(itemName(k)).width; });
    x += 16;
  }
  const types = Object.keys(ch.types).map(k => CTYPES[k].name).join(', ');
  txt(ctx, 'Khách: ' + types, x, 184, 12, '#5a3a1a', 'left');
  // hướng đã chọn + tổng sao
  const op = choiceOf(selCh);
  star(ctx, 712, 82, 10, '#ffd166', '#e09f3e'); txt(ctx, totalStars() + '/' + maxStars(), 726, 82, 14, '#3b1f0e', 'left', true);
  // các ngày
  const nd = nDays(selCh), cw = nd === 5 ? 110 : 136, gap = nd === 5 ? 8 : 10;
  for (let l = 1; l <= nd; l++) {
    const cx = 356 + (l - 1) * (cw + gap), cy = 206, un = isUnlocked(selCh, l), hv = un && hov(cx, cy, cw, 170);
    const chall = ch.challenge && ch.challenge.includes(l), bonus = l === 5;
    const bcol = bonus ? '#2a9d8f' : '#b5179e';
    fillRR(ctx, cx, cy + 4, cw, 170, 12, 'rgba(0,0,0,0.2)');
    fillRR(ctx, cx, cy - (hv ? 3 : 0), cw, 170, 12, un ? (hv ? '#fff' : '#fff8ea') : '#cfc5b6');
    ctx.strokeStyle = chall || bonus ? bcol : '#e0c9a0'; ctx.lineWidth = chall || bonus ? 3 : 2; rr(ctx, cx, cy - (hv ? 3 : 0), cw, 170, 12); ctx.stroke();
    const oy = hv ? -3 : 0, mid = cx + cw / 2;
    txt(ctx, 'NGÀY ' + l, mid, cy + 24 + oy, 20, un ? '#c0392b' : '#8d8478', 'center', true);
    const lines = wrapLines(ctx, dayName(selCh, l), cw - 14, 13, true);
    lines.slice(0, 3).forEach((ln, j) => txt(ctx, ln, mid, cy + 54 + j * 17 + oy, 13, un ? '#3b1f0e' : '#8d8478', 'center', true));
    if (chall || bonus) { fillRR(ctx, mid - 48, cy + 106 + oy, 96, 20, 10, bcol); txt(ctx, chall ? 'THÁCH ĐẤU' : 'NGÀY RIÊNG', mid, cy + 116 + oy, 11, '#fff', 'center', true); }
    if (un) for (let s2 = 0; s2 < 3; s2++) star(ctx, mid - 30 + s2 * 30, cy + 146 + oy, 11, s2 < starsOf(selCh, l) ? '#ffd166' : '#e6dccb', s2 < starsOf(selCh, l) ? '#e09f3e' : '#cbbca5');
    else lockIcon(ctx, mid, cy + 146, 1.1);
    if (un) zone(cx, cy, cw, 170, () => { SFX.click(); startFlow(selCh, l); });
  }
  btn(356, 400, 280, 46, saleOn() ? 'ReMarket · SALE -' + Math.round(save.sale.off * 100) + '%!' : 'ReMarket · mua nâng cấp', () => { shopBack = 'map'; scene = 'shop'; }, { color: saleOn() && Math.sin(T * 6) > 0 ? '#ff2e93' : '#ff7ab8' });
  btn(652, 400, 278, 46, op ? 'Chọn lại hướng đi' : 'Chọn hướng đi', () => { const c = selCh; showChoice(c, () => { selCh = c; scene = 'map'; }); }, { color: '#f6bd60', disabled: !save.seen['in' + selCh], size: 17 });
  btn(356, 458, 280, 44, 'Xem truyện mở đầu', () => showStory(ch.intro, ch.theme, () => { scene = 'map'; }), { color: '#c9a27a', disabled: !save.seen['in' + selCh], size: 16 });
  btn(652, 458, 278, 44, 'Xem truyện kết chương', () => showStory(selCh === 13 ? CH[12].outro.concat(ENDINGS[save.lastEnding || 'home'].lines) : ch.outro, ch.theme, () => { scene = 'map'; }), { color: '#c9a27a', disabled: !save.seen['out' + selCh], size: 16 });
  btn(356, 516, 280, 44, 'Màn hình chính', () => { scene = 'title'; }, { color: '#c9a27a', size: 16 });
  btn(652, 516, 278, 44, 'Những cái kết (' + endingsCount() + '/4)', () => { scene = 'endings'; }, { color: '#ffd166', size: 16 });
}

// ===== Màn chọn hướng đi =====
function drawChoice() {
  const c = choiceState.c, ch = CH[c - 1], C = CHOICES[c - 1];
  drawBackground(ctx, ch.theme, T);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.5);
  drawPerson(ctx, 140, 230, 1.6, PORTRAITS['Đức'], 'ok', T);
  txtO(ctx, 'Chương ' + c + ' · Lựa chọn của Đức', 610, 30, 16, '#ffd84d', '#3b1f0e', 'center', 4);
  txtO(ctx, C.q, 610, 60, 22, '#fff', '#3b1f0e', 'center', 5);
  const n = C.opts.length, top = 86, hh = Math.min(118, (500 - (n - 1) * 10) / n);
  C.opts.forEach((o, i) => {
    const y = top + i * (hh + 10), x = 290, w = 650, hv = hov(x, y, w, hh);
    const cfg = levelCfg(c, 1, i);
    fillRR(ctx, x, y + 4, w, hh, 14, 'rgba(0,0,0,0.3)');
    fillRR(ctx, x, y - (hv ? 2 : 0), w, hh, 14, hv ? '#fffaf0' : '#fbf0d9');
    ctx.strokeStyle = hv ? '#e09f3e' : '#c9a27a'; ctx.lineWidth = hv ? 4 : 2.5; rr(ctx, x, y - (hv ? 2 : 0), w, hh, 14); ctx.stroke();
    const oy = hv ? -2 : 0;
    fillRR(ctx, x + 14, y + 9 + oy, 22, 20, 10, '#e09f3e'); txt(ctx, String.fromCharCode(65 + i), x + 25, y + 19 + oy, 12, '#fff', 'center', true);
    txt(ctx, o.label, x + 44, y + 19 + oy, 17, '#3b1f0e', 'left', true);
    txt(ctx, o.desc, x + 16, y + 44 + oy, 13, '#5a3a1a', 'left');
    let info = 'Mục tiêu ngày 1: ' + cfg.goal + 'k';
    if (cfg.kpi) info += '   ·   KPI: ' + kpiLabel(cfg.kpi);
    else if (cfg.maxLost) info += '   ·   Không để quá ' + cfg.maxLost + ' khách bỏ đi';
    if (hh > 70) txt(ctx, info, x + 16, y + 68 + oy, 13, '#1d6f42', 'left', true);
    if (save.choice[c] === i) txt(ctx, '✓ đang chọn', x + w - 14, y + 19 + oy, 12, '#2a9d8f', 'right', true);
    zone(x, y, w, hh, () => { SFX.click(); pickChoice(i); });
  });
}

// ===== Những cái kết =====
function drawEndings() {
  drawBackground(ctx, 'home', T);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.55);
  txtO(ctx, 'NHỮNG CÁI KẾT', W / 2, 36, 30, '#ffd84d', '#7a1f12', 'center', 7);
  txt(ctx, 'Đã mở ' + endingsCount() + '/4 · Mỗi lựa chọn của Đức đều để lại dấu vết. Hãy tự tìm ra cả 4 cái kết.', W / 2, 70, 13, '#ffe9b0', 'center', true);
  PATH_KEYS.forEach((k, i) => {
    const x = 40 + (i % 2) * 450, y = 92 + Math.floor(i / 2) * 200, w = 430, h = 186, open = !!save.endings[k], pc = PATHS[k];
    fillRR(ctx, x, y + 4, w, h, 14, 'rgba(0,0,0,0.3)');
    fillRR(ctx, x, y, w, h, 14, open ? '#fbf0d9' : '#4a4038');
    ctx.strokeStyle = open ? pc.col : '#8d8478'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 14); ctx.stroke();
    fillRR(ctx, x + 16, y + 14, 110, 22, 11, open ? pc.col : '#6b6158'); txt(ctx, 'Kết thúc ' + (i + 1), x + 71, y + 25, 12, '#fff', 'center', true);
    if (open) {
      txt(ctx, ENDINGS[k].title, x + 140, y + 25, 17, '#3b1f0e', 'left', true);
      wrap(ctx, ENDINGS[k].tagline, x + 18, y + 64, w - 36, 20, 14, '#5a3a1a', 'left');
      btn(x + w - 150, y + h - 50, 134, 36, 'Xem lại', () => playEnding(k, false), { color: pc.col === '#6c757d' ? '#adb5bd' : '#f6bd60', size: 15 });
    } else {
      txt(ctx, '???', x + 140, y + 25, 17, '#cfc5b6', 'left', true);
      wrap(ctx, 'Chưa mở. Thử chọn khác đi ở vài chương rồi chơi lại tới cuối xem sao.', x + 18, y + 64, w - 36, 20, 14, '#cfc5b6', 'left');
      lockIcon(ctx, x + w - 40, y + h - 34, 1.3);
    }
  });
  txt(ctx, 'Kết thúc mở ra sau khi qua chương 13.', 52, 545, 14, '#ffe9b0', 'left', true);
  btn(500, 520, 200, 50, 'Về bản đồ', () => { scene = 'map'; }, { color: '#2ecc71' });
  btn(716, 520, 200, 50, 'Màn hình chính', () => { scene = 'title'; }, { color: '#c9a27a' });
}

// ===== ReMarket: nơi mua đồ nâng cấp =====
function drawShop() {
  drawBackground(ctx, 'night', T);
  ctx.fillStyle = '#2b2430'; ctx.fillRect(0, 300, W, 300);
  dim(0.45);
  fillRR(ctx, 130, 36, 700, 545, 18, 'rgba(0,0,0,0.4)');
  fillRR(ctx, 130, 30, 700, 545, 18, '#1a1030');
  ctx.strokeStyle = '#ff2e93'; ctx.lineWidth = 3; rr(ctx, 130, 30, 700, 545, 18); ctx.stroke();
  // logo + tên
  fillRR(ctx, 300, 44, 40, 40, 8, '#ff2e93');
  ctx.strokeStyle = '#1a1030'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(320, 64, 11, 0.3, Math.PI * 1.7); ctx.stroke();
  ctx.fillStyle = '#1a1030'; ctx.beginPath(); ctx.moveTo(328, 49); ctx.lineTo(333, 58); ctx.lineTo(322, 57); ctx.closePath(); ctx.fill();
  ctx.shadowColor = '#ff2e93'; ctx.shadowBlur = 14;
  txt(ctx, 'ReMarket', 352, 64, 34, '#ff7ab8', 'left', true);
  ctx.shadowBlur = 0;
  if (saleOn()) txt(ctx, 'SALE -' + Math.round(save.sale.off * 100) + '% · ' + SALE_REASONS[save.sale.r] + ' · còn ' + save.sale.left + ' ngày', W / 2, 100, 13, '#ffd166', 'center', true);
  else txt(ctx, 'Chợ đồ cũ · săn đồ nâng cấp cho xe bánh mì', W / 2, 100, 14, '#c6ff3d', 'center', true);
  circ(ctx, 380, 126, 10, '#f4c430'); txt(ctx, 'đ', 380, 126, 11, '#8a5a00', 'center', true);
  txt(ctx, 'Tiền dành dụm của Đức: ' + save.money + 'k', 396, 126, 16, '#fff', 'left', true);
  UPG.forEach((u, i) => {
    const y = 146 + i * 62, lv = save.up[u.key], maxed = lv >= u.max, full = maxed ? 0 : u.cost[lv], cost = salePrice(full);
    fillRR(ctx, 160, y, 640, 54, 10, '#2a1b47');
    ctx.strokeStyle = 'rgba(255,46,147,0.35)'; ctx.lineWidth = 1.5; rr(ctx, 160, y, 640, 54, 10); ctx.stroke();
    fillRR(ctx, 172, y + 8, 38, 16, 8, '#c6ff3d'); txt(ctx, 'ĐỒ CŨ', 191, y + 16, 9, '#1a1030', 'center', true);
    txt(ctx, u.name, 218, y + 17, 16, '#fff', 'left', true);
    txt(ctx, u.desc, 174, y + 39, 13, '#d9c8f0', 'left');
    for (let s = 0; s < u.max; s++) fillRR(ctx, 472 + s * 22, y + 19, 16, 14, 4, s < lv ? '#c6ff3d' : '#4a3a6a');
    if (!maxed && cost < full) {
      txt(ctx, full + 'k', 590, y + 26, 13, '#bfb0d9', 'right', true);
      ctx.font = FONT(13, true); const tw = ctx.measureText(full + 'k').width;
      ctx.strokeStyle = '#ff2e93'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(590 - tw - 2, y + 26); ctx.lineTo(592, y + 26); ctx.stroke();
    }
    btn(600, y + 7, 180, 40, maxed ? 'Đã mua đủ' : 'Mua ' + cost + 'k', () => {
      if (save.money >= cost) { save.money -= cost; save.up[u.key]++; writeSave(); SFX.register(); }
    }, { disabled: maxed || save.money < cost, color: '#ff7ab8', size: 16 });
  });
  txt(ctx, 'Tiền kiếm được mỗi ngày (kể cả khi chưa đạt) đều cộng vào tiền dành dụm.', W / 2, 526, 12, '#bfb0d9', 'center');
  btn(190, 540, 270, 32, 'Ghé ReMarket thật ↗', openRemarket, { color: '#c6ff3d', size: 15 });
  btn(500, 540, 270, 32, 'Quay lại', () => { scene = shopBack; }, { color: '#c9a27a', size: 15 });
}

// ===== Hướng dẫn =====
function drawHelp() {
  drawBackground(ctx, 'hem', T);
  ctx.drawImage(counterTex(), 0, 300);
  dim(0.5); panel(100, 24, 760, 556);
  txt(ctx, 'CÁCH CHƠI', W / 2, 60, 28, '#c0392b', 'center', true);
  const L = [
    '1. Khách tới xe, bong bóng trên đầu là đơn họ gọi. Thanh màu là độ kiên nhẫn.',
    '2. Bấm THÙNG BÁNH MÌ để bỏ bánh vào LÒ. Khi bánh có viền xanh (giòn), bấm vào để đưa lên THỚT.',
    '3. Bấm các ô NGUYÊN LIỆU để thêm vào bánh. Thịt nướng và trứng phải nướng trên BẾP THAN trước.',
    '4. Bánh đúng đơn thì bong bóng có viền xanh. Bấm vào KHÁCH để giao. Làm sai thì bấm BỎ.',
    '5. Đồ trong lò và trên bếp để lâu sẽ cháy (viền nhấp nháy đỏ là sắp cháy). Đồ cháy bị trừ 2k.',
    '6. Giao càng nhanh thì tiền boa càng nhiều. Đủ tiền mục tiêu là qua ngày, đạt mốc cao được 2 hoặc 3 sao.',
    '7. Khách có dấu "!" là khách kỹ tính, đưa sai là bỏ đi. "x2", "x3" là số ổ khách cần.',
    '8. Từ chương 4 có QUẦY NƯỚC: khách gọi nước thì bấm máy để pha, xong bấm vào khách để giao (giao cùng bánh hoặc riêng).',
    '9. Dùng tiền dành dụm lên ReMarket (chợ đồ cũ) săn đồ nâng cấp cho xe. Lâu lâu có đợt SALE khi sinh viên chuyển trọ, đồ cũ giá rẻ hơn hẳn.',
    '10. Đầu mỗi chương Đức phải chọn hướng đi. Mỗi lựa chọn đổi mục tiêu, KPI và lời thoại. Các lựa chọn cộng dồn, dẫn tới 1 trong 4 kết thúc.',
    'Phím tắt: Esc hoặc P để tạm dừng. Space hoặc Enter để qua lời thoại. M (hoặc nút ♪) để đổi: bật hết / tắt nhạc / tắt hết âm thanh.'
  ];
  let y = 100;
  L.forEach(s => { const n = wrap(ctx, s, 130, y, 700, 21, 15, '#3b1f0e', 'left'); y += n * 21 + 11; });
  btn(W / 2 - 100, 520, 200, 44, 'Quay lại', () => { scene = helpBack; }, { color: '#f6bd60' });
}

// ===== Đoạn kết (4 phiên bản) =====
function drawEnding() {
  const path = endView || save.lastEnding || 'home', E = ENDINGS[path], pc = PATHS[path];
  drawBackground(ctx, E.theme, T);
  ctx.drawImage(counterTex(), 0, 300);
  const cast = { home: ['Ngoại', 'Đức', 'Tèo', 'Cô Sáu', 'Chú Bảy'], empire: ['Ngoại', 'Đức', 'Ông Hoàng', 'Vy', 'Tèo'],
    remarket: ['Vy', 'Đức', 'Tèo', 'Ngoại', 'Cô Sáu'], quit: ['Ngoại', 'Tèo'] }[path];
  if (path === 'remarket') drawRemarketSign(ctx, 655, 150, 1);
  drawCart(ctx, path === 'remarket' ? 400 : W / 2, 230, 0.9);
  if (path === 'quit') { // tấm bạt phủ xe
    fillRR(ctx, W / 2 - 150, 140, 300, 120, 20, '#6b7a8f'); ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(W / 2 - 130 + i * 65, 145); ctx.quadraticCurveTo(W / 2 - 120 + i * 65, 200, W / 2 - 135 + i * 65, 255); ctx.stroke(); }
  }
  if (path === 'empire') { [[50, '#e63946'], [750, '#2a9d8f']].forEach(([x, col]) => { fillRR(ctx, x, 170, 160, 40, 8, col); txt(ctx, 'BÁNH MÌ NGOẠI TƯ', x + 80, 190, 13, '#fff', 'center', true); }); }
  cast.forEach((n, i) => {
    const xs = cast.length === 2 ? [300, 660] : [110, 295, 480, 665, 850];
    drawPerson(ctx, xs[i], 358 + (i % 2) * 8, 0.85, PORTRAITS[n], E.mood, T);
  });
  if (path === 'quit') { ctx.fillStyle = 'rgba(30,30,40,0.45)'; ctx.fillRect(0, 0, W, H); }
  dim(0.12);
  txtO(ctx, 'HẾT', W / 2, 46, 46, '#ffd84d', '#7a1f12', 'center', 8);
  ctx.font = FONT(15, true); const pw = ctx.measureText('Kết thúc: ' + E.title).width + 30;
  fillRR(ctx, W / 2 - pw / 2, 76, pw, 28, 14, pc.col); txt(ctx, 'Kết thúc: ' + E.title, W / 2, 90, 15, '#fff', 'center', true);
  txtO(ctx, E.tagline, W / 2, 124, 15, '#fff', '#3b1f0e', 'center', 5);
  txtO(ctx, 'Đã mở ' + endingsCount() + '/4 kết thúc · Tổng sao: ' + totalStars() + '/' + maxStars(), W / 2, 506, 17, '#ffd166', '#3b1f0e', 'center', 5);
  btn(W / 2 - 340, 534, 220, 48, 'Những cái kết', () => { scene = 'endings'; }, { color: '#ffd166' });
  btn(W / 2 - 110, 534, 220, 48, 'Về bản đồ', () => { selCh = 13; scene = 'map'; }, { color: '#2ecc71' });
  btn(W / 2 + 120, 534, 220, 48, 'Ghé ReMarket ↗', openRemarket, { color: '#ff7ab8' });
}

// ===== Nhạc nền và âm thanh môi trường theo cảnh =====
const PLAY_MUSIC = { hem: 'day', school: 'day', home: 'calm', site: 'busy', market: 'busy', bus: 'busy', hospital: 'calm',
  rain: 'rain', night: 'night', tourist: 'festival', festival: 'festival', tet: 'tet', broken: 'broken' };
function audioScene() {
  if (!SFX.ac) return;
  let mus = 'title', amb = null, muff = false, siz = 0;
  if ((scene === 'play' || scene === 'result') && G) {
    const th = G.ch.theme; mus = PLAY_MUSIC[th] || 'day'; amb = th;
    muff = scene === 'result' || G.paused || !G.ready;
    if (scene === 'play' && G.ready && !G.paused) siz = G.grill.filter(g => g).length;
  } else if (scene === 'story' && story) {
    const th = story.theme; mus = { tet: 'tet', rain: 'rain', broken: 'broken', night: 'night' }[th] || 'story'; amb = th;
  } else if (scene === 'choice' && choiceState) { mus = 'choice'; amb = CH[choiceState.c - 1].theme; }
  else if (scene === 'ending') { const E = ENDINGS[endView || save.lastEnding || 'home']; mus = E.mood === 'sad' ? 'broken' : 'ending'; amb = E.theme; }
  else if (scene === 'shop') mus = 'shop';
  else if (scene === 'title') amb = 'title';
  SFX.setMusic(mus); SFX.setAmbient(amb); SFX.setMuffle(muff); SFX.setSizzle(siz);
}

// ===== Vòng lặp =====
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  T += dt;
  if (scene === 'play' && G && G.ready && !G.paused) updatePlay(dt);
  if (scene === 'story' && story) {
    const c0 = Math.floor(story.shown / 3); story.shown += dt * 45;
    const ln = story.lines[story.i];
    if (ln && Math.floor(story.shown / 3) !== c0 && story.shown < ln[1].length) SFX.type();
  }
  audioScene();
  buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (scene !== lastScene) { fadeA = 1; lastScene = scene; }
  switch (scene) {
    case 'title': drawTitle(); break;
    case 'map': drawMap(); break;
    case 'play': drawPlay(); break;
    case 'story': drawStory(); break;
    case 'result': drawResult(); break;
    case 'shop': drawShop(); break;
    case 'help': drawHelp(); break;
    case 'ending': drawEnding(); break;
    case 'choice': drawChoice(); break;
    case 'endings': drawEndings(); break;
  }
  if (fadeA > 0) { ctx.fillStyle = 'rgba(20,10,5,' + (fadeA * 0.75).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); fadeA = Math.max(0, fadeA - dt * 4); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
