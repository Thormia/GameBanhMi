// ===== Vẽ bằng canvas: hình cơ bản, nguyên liệu, bánh mì, nhân vật, phông nền =====

function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fillRR(c, x, y, w, h, r, col) { rr(c, x, y, w, h, r); c.fillStyle = col; c.fill(); }
function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); c.fill(); }
function circ(c, x, y, r, col) { ell(c, x, y, r, r, col); }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(hex, a) {
  const f = v => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)));
  const [r, g, b] = hexRgb(hex);
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}
function mix(h1, h2, t) {
  t = Math.max(0, Math.min(1, t));
  const a = hexRgb(h1), b = hexRgb(h2);
  return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
}
function srand(seed) {
  let s = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  r(); r();
  return r;
}
function FONT(s, b) { return (b ? '700 ' : '500 ') + s + 'px "Baloo 2", "Segoe UI", Tahoma, Arial, sans-serif'; }
function toHex(rgb) { const m = rgb.match(/\d+/g); return '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''); }
function mixHex(h1, h2, t) { return toHex(mix(h1, h2, t)); }
const OL = 'rgba(52,28,14,0.62)';
function olw(c, w, col) { c.strokeStyle = col || OL; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); }
// Gradient dọc tiện dụng
function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function hgrad(c, x0, x1, stops) { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function rgrad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function txt(c, s, x, y, size, col, align, bold) {
  c.font = FONT(size, bold); c.fillStyle = col; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function txtO(c, s, x, y, size, col, outline, align, lw) {
  c.font = FONT(size, true); c.textAlign = align || 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = lw || 5; c.strokeStyle = outline; c.strokeText(s, x, y);
  c.fillStyle = col; c.fillText(s, x, y);
}
function wrapLines(c, s, maxW, size, bold) {
  c.font = FONT(size, bold);
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function wrap(c, s, x, y, maxW, lh, size, col, align, bold) {
  const lines = wrapLines(c, s, maxW, size, bold);
  lines.forEach((l, i) => txt(c, l, x, y + i * lh, size, col, align || 'left', bold));
  return lines.length;
}
function star(c, x, y, r, col, stroke) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = col; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function lockIcon(c, x, y, s) {
  c.strokeStyle = '#3a3029'; c.lineWidth = 3 * s;
  c.beginPath(); c.arc(x, y - 4 * s, 7 * s, Math.PI, 0); c.stroke();
  fillRR(c, x - 10 * s, y - 4 * s, 20 * s, 16 * s, 3 * s, '#3a3029');
  circ(c, x, y + 3 * s, 2.5 * s, '#b8a998');
}

// ===== Nguyên liệu (vẽ trong ô 24x24 rồi phóng to) =====
function drawIng(c, k, x, y, s) {
  c.save(); c.translate(x, y); const u = s / 24; c.scale(u, u);
  if (k !== '?') ell(c, 0, 10.5, 10, 2.4, 'rgba(0,0,0,0.13)');
  switch (k) {
    case 'pate': {
      // hộp pate thiếc đã mở nắp
      rr(c, -10, -3, 20, 13, 3); c.fillStyle = hgrad(c, -10, 10, ['#9aa3ad', '#e4e8ee', '#aab2bc', '#7d8792']); c.fill(); olw(c, 1.2);
      c.fillStyle = '#c0392b'; c.fillRect(-10, 2, 20, 4);
      ell(c, 0, -3, 10, 3.6, '#c3c9d1'); ell(c, 0, -3, 8.6, 2.8, '#7d3f22');
      ell(c, -2.5, -3.6, 3.6, 1, 'rgba(255,200,160,0.45)');
      break;
    }
    case 'bo':
      c.fillStyle = '#d9a92c'; c.beginPath(); c.moveTo(-11, -2); c.lineTo(5, -2); c.lineTo(11, -7); c.lineTo(-5, -7); c.closePath(); c.fill();
      rr(c, -11, -2, 16, 10, 2); c.fillStyle = vgrad(c, -2, 8, ['#fbe9a6', '#ecc24a']); c.fill(); olw(c, 1.1);
      c.fillStyle = '#e8b93a'; c.beginPath(); c.moveTo(5, -2); c.lineTo(11, -7); c.lineTo(11, 3); c.lineTo(5, 8); c.closePath(); c.fill(); olw(c, 1.1);
      ell(c, -4, 1, 4, 1.2, 'rgba(255,255,255,0.55)');
      break;
    case 'cha':
      [[4, 2], [-4, -2]].forEach(([px, py], i) => {
        c.beginPath(); c.arc(px, py, 9, 0, Math.PI * 2); c.fillStyle = '#b98a5f'; c.fill(); olw(c, 1);
        c.beginPath(); c.arc(px, py, 7.6, 0, Math.PI * 2); c.fillStyle = rgrad(c, px - 2, py - 2, 1, 8, [i ? '#fff3e6' : '#fbeadb', '#ecd0b3']); c.fill();
        [[-2, -2], [2, 1], [-1, 3], [3, -3]].forEach(([dx, dy]) => circ(c, px + dx, py + dy, 0.7, '#8a6a4c'));
      });
      break;
    case 'xiumai':
      ell(c, 0, 5, 12, 5, '#b8381e'); ell(c, -2, 4, 8, 2.5, 'rgba(255,140,90,0.45)');
      [[-6, 2, '#a5532b'], [6, 2, '#a5532b'], [0, -4, '#b45f33']].forEach(([px, py, col]) => {
        c.beginPath(); c.arc(px, py, 5.2, 0, Math.PI * 2); c.fillStyle = rgrad(c, px - 2, py - 2, 0.5, 6, ['#d88a5a', col, '#6f2e13']); c.fill(); olw(c, 1);
        circ(c, px - 1.6, py - 1.8, 1.3, 'rgba(255,230,200,0.7)');
      });
      circ(c, 2, -1, 0.9, '#5fb24e'); circ(c, -3, 5, 0.9, '#5fb24e');
      break;
    case 'thit':
      c.beginPath(); c.moveTo(-12, -4); c.quadraticCurveTo(-8, -9, 2, -8); c.quadraticCurveTo(12, -7, 12, 0); c.quadraticCurveTo(11, 8, 0, 7); c.quadraticCurveTo(-11, 8, -12, -4); c.closePath();
      c.fillStyle = rgrad(c, -3, -3, 1, 14, ['#c46a35', '#9a4219', '#5e2309']); c.fill(); olw(c, 1.2);
      c.strokeStyle = '#2e1004'; c.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 7 - 3, -6); c.lineTo(i * 7 + 3, 5); c.stroke(); }
      ell(c, -4, -4, 4.5, 1.3, 'rgba(255,210,160,0.45)');
      [[-6, 2], [3, -3], [7, 3]].forEach(([dx, dy]) => ell(c, dx, dy, 1, 0.6, '#f6ecd6'));
      break;
    case 'trung':
      c.beginPath(); c.moveTo(-11, 1); c.bezierCurveTo(-12, -8, -2, -10, 4, -8); c.bezierCurveTo(12, -7, 13, 2, 8, 6); c.bezierCurveTo(3, 10, -9, 9, -11, 1); c.closePath();
      c.fillStyle = rgrad(c, -2, -2, 2, 13, ['#ffffff', '#fbf5e6', '#efe3c8']); c.fill(); olw(c, 1, 'rgba(150,120,80,0.5)');
      c.beginPath(); c.arc(0, -0.5, 5, 0, Math.PI * 2); c.fillStyle = rgrad(c, -1.5, -2, 0.5, 5.5, ['#ffe27a', '#f6b21c', '#e08a0c']); c.fill(); olw(c, 0.8, 'rgba(180,100,10,0.6)');
      circ(c, -1.8, -2.4, 1.4, 'rgba(255,255,255,0.85)');
      break;
    case 'duaLeo':
      [[-4, 2], [4, -2]].forEach(([px, py]) => {
        c.beginPath(); c.arc(px, py, 7.5, 0, Math.PI * 2); c.fillStyle = '#2f7a28'; c.fill(); olw(c, 1);
        c.beginPath(); c.arc(px, py, 6.2, 0, Math.PI * 2); c.fillStyle = rgrad(c, px, py, 0.5, 6.2, ['#f0fbe0', '#c7e8a2', '#9fd47a']); c.fill();
        for (let a = 0; a < 6; a++) ell(c, px + Math.cos(a * 1.05) * 2.6, py + Math.sin(a * 1.05) * 2.6, 0.9, 0.6, '#e6f5d3');
      });
      break;
    case 'doChua':
      c.save(); c.rotate(0.35);
      [[-11, -6, 21, '#f08a24'], [-9, 1, 20, '#f39237'], [-10, -2.6, 20, '#f7f1e2'], [-8, 4.6, 18, '#fbf6ea']].forEach(([x0, y0, w, col]) => {
        rr(c, x0, y0, w, 2.8, 1.4); c.fillStyle = col; c.fill(); olw(c, 0.7, 'rgba(120,60,20,0.45)');
      });
      c.restore(); break;
    case 'ngo': {
      c.strokeStyle = '#3d7a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -1); c.moveTo(0, 3); c.lineTo(-5, -2); c.moveTo(0, 3); c.lineTo(5, -2); c.stroke();
      const leaf = (px, py, r, col) => { for (let a = 0; a < 3; a++) circ(c, px + Math.cos(a * 2.1 - 1.6) * r * 0.55, py + Math.sin(a * 2.1 - 1.6) * r * 0.55, r * 0.62, col); };
      leaf(-6, -3, 6, '#2f8f3a'); leaf(6, -3, 6, '#2f8f3a'); leaf(0, -8, 6.5, '#3aa449');
      circ(c, -2, -9, 1.5, 'rgba(255,255,255,0.3)');
      break;
    }
    case 'hanh':
      [[-6, -3], [4, -5], [6, 4], [-3, 5]].forEach(p => {
        c.beginPath(); c.arc(p[0], p[1], 3.8, 0, Math.PI * 2); c.strokeStyle = '#3f8f32'; c.lineWidth = 3.4; c.stroke();
        c.beginPath(); c.arc(p[0], p[1], 3.8, 0, Math.PI * 2); c.strokeStyle = '#8fd17a'; c.lineWidth = 1.6; c.stroke();
      });
      break;
    case 'ot':
      c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(7, -7, 10, 9); c.quadraticCurveTo(0, 2, -9, -1); c.closePath();
      c.fillStyle = rgrad(c, -2, -4, 1, 14, ['#ff6b5b', '#d6262b', '#8f1116']); c.fill(); olw(c, 1);
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-5, -4.5); c.quadraticCurveTo(3, -4.5, 6, 2); c.stroke();
      c.strokeStyle = '#2f8f3a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(-11, -8, -9, -11); c.stroke();
      break;
    case 'xiDau':
      rr(c, -6, -4, 12, 15, 3); c.fillStyle = hgrad(c, -6, 6, ['#2a1508', '#5a3218', '#2a1508']); c.fill(); olw(c, 1);
      rr(c, -2.5, -10, 5, 7, 1); c.fillStyle = '#3a2212'; c.fill(); olw(c, 0.8);
      fillRR(c, -3.5, -12.5, 7, 3.2, 1, '#d63a2b');
      fillRR(c, -6, 0.5, 12, 6, 1, '#f3e2b8'); c.fillStyle = '#c0392b'; c.fillRect(-6, 2.4, 12, 1.6);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-4.5, -3, 1.6, 12);
      break;
    case 'tra': case 'mia': case 'cafe': {
      const liq = k === 'tra' ? ['#e0a54a', '#b0701f'] : k === 'mia' ? ['#e6f2a8', '#b9d26a'] : ['#8a5530', '#4a2a14'];
      c.beginPath(); c.moveTo(-8, -10); c.lineTo(8, -10); c.lineTo(6, 11); c.lineTo(-6, 11); c.closePath();
      c.fillStyle = 'rgba(215,238,255,0.75)'; c.fill(); olw(c, 1, 'rgba(70,100,130,0.6)');
      c.beginPath(); c.moveTo(-7.4, -5); c.lineTo(7.4, -5); c.lineTo(5.8, 10); c.lineTo(-5.8, 10); c.closePath();
      c.fillStyle = vgrad(c, -5, 10, liq); c.fill();
      if (k === 'cafe') { c.beginPath(); c.moveTo(-6.4, 4); c.lineTo(6.4, 4); c.lineTo(5.8, 10); c.lineTo(-5.8, 10); c.closePath(); c.fillStyle = '#e2c29b'; c.fill(); }
      [[-5, -4, 0.2], [1, -1, -0.3], [-2, 3, 0.1]].forEach(([ix, iy, a]) => { c.save(); c.translate(ix + 2.5, iy + 2.5); c.rotate(a); fillRR(c, -2.5, -2.5, 5, 5, 1.2, 'rgba(255,255,255,0.62)'); c.restore(); });
      if (k === 'mia') { circ(c, 7, -10, 4, '#6cb33a'); circ(c, 7, -10, 2.8, '#dff3a6'); }
      c.strokeStyle = k === 'cafe' ? '#e63946' : '#2a9d8f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(1, -6); c.lineTo(5, -15); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -10); c.lineTo(8, -10); c.stroke();
      [[-7, 0], [6.5, 4], [-6, 7]].forEach(([dx, dy]) => circ(c, dx, dy, 0.9, 'rgba(255,255,255,0.8)'));
      break;
    }
    case '?':
      circ(c, 0, 0, 10, '#d9cbb3'); olw(c, 1); txt(c, '?', 0, 1, 15, '#6b5844', 'center', true); break;
  }
  c.restore();
}

// ===== Bánh mì =====
function breadCol(t) {
  if (t <= 1) return mix('#f3dba6', '#d68b35', t);
  return mix('#d68b35', '#2e1d12', t - 1);
}
function breadPath(c, x, y, len, h) {
  c.beginPath();
  c.moveTo(x - len * 0.5, y + h * 0.1);
  c.bezierCurveTo(x - len * 0.47, y - h * 1.15, x + len * 0.47, y - h * 1.15, x + len * 0.5, y + h * 0.1);
  c.bezierCurveTo(x + len * 0.46, y + h * 1.05, x - len * 0.46, y + h * 1.05, x - len * 0.5, y + h * 0.1);
  c.closePath();
}
function drawBread(c, x, y, len, t, open, items) {
  const h = len * 0.16;
  const top = breadCol(Math.max(0, t - 0.35)), mid = breadCol(t), bot = breadCol(Math.min(2, t + 0.45));
  ell(c, x, y + h * 0.9, len * 0.46, h * 0.33, 'rgba(0,0,0,0.2)');
  breadPath(c, x, y, len, h);
  c.fillStyle = vgrad(c, y - h, y + h, [top, mid, bot]); c.fill();
  olw(c, Math.max(1.2, len / 85), 'rgba(80,40,10,0.55)');
  if (!open) {
    const crumb = t > 1.6 ? '#3a2416' : mix('#f8e7bd', '#e8b971', Math.min(1, t));
    for (let i = -2; i <= 2; i++) {
      const cx = x + i * len * 0.16;
      c.beginPath(); c.moveTo(cx - len * 0.055, y - h * 0.05); c.quadraticCurveTo(cx - len * 0.01, y - h * 0.75, cx + len * 0.06, y - h * 0.55);
      c.quadraticCurveTo(cx + len * 0.005, y - h * 0.4, cx - len * 0.055, y - h * 0.05); c.closePath();
      c.fillStyle = crumb; c.fill(); olw(c, Math.max(0.8, len / 140), 'rgba(110,60,15,0.6)');
    }
    c.save(); breadPath(c, x, y, len, h); c.clip();
    ell(c, x - len * 0.08, y - h * 0.62, len * 0.32, h * 0.2, 'rgba(255,255,255,0.22)');
    c.restore();
    if (t > 1.6) for (let i = 0; i < 4; i++) circ(c, x - len * 0.3 + i * len * 0.2, y + h * 0.2, len * 0.03, 'rgba(0,0,0,0.25)');
  } else {
    // ruột bánh
    c.beginPath(); c.ellipse(x, y - h * 0.15, len * 0.43, h * 0.5, 0, 0, Math.PI * 2);
    c.fillStyle = rgrad(c, x, y - h * 0.2, 2, len * 0.45, ['#fff6dc', '#f6e3b5', '#e9c98a']); c.fill();
    const r = srand(7);
    for (let i = 0; i < 22; i++) circ(c, x - len * 0.38 + r() * len * 0.76, y - h * 0.5 + r() * h * 0.7, 1.2, 'rgba(200,160,90,0.45)');
    if (items) items.forEach((k, i) => {
      for (let j = 0; j < 5; j++) {
        const px = x - len * 0.32 + j * (len * 0.64 / 4) + (i % 2) * 7;
        drawIng(c, k, px, y - h * 0.15 - i * 3.2, h * 0.95);
      }
    });
    // mép vỏ trên
    c.beginPath(); c.ellipse(x, y - h * 0.15, len * 0.43, h * 0.5, 0, Math.PI * 1.05, Math.PI * 1.95);
    c.strokeStyle = top; c.lineWidth = Math.max(2, len / 45); c.stroke();
  }
}

// ===== Nhân vật =====
function makeLook(typeKey, seed) {
  const r = srand(seed * 7919 + 13);
  const pick = a => a[Math.floor(r() * a.length)];
  const L = {
    skin: pick(['#f1c9a0', '#e8b98f', '#d9a06e', '#c68863', '#f5d2b0']),
    hairCol: pick(['#1d1a19', '#2b211c', '#3b2a20', '#14110f', '#4a3226']),
    hair: pick(['short', 'spiky', 'long', 'bun', 'slick', 'short']),
    shirt: pick(['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#8ab17d', '#f4a261', '#6d597a', '#457b9d', '#d1495b']),
    seed: r() * 10
  };
  switch (typeKey) {
    case 'hocsinh': L.shirt = '#f8f9fa'; L.scarf = true; L.backpack = true; break;
    case 'tho': L.hat = 'helmet'; L.vest = true; L.shirt = '#5c677d'; L.hair = 'short'; break;
    case 'voi': L.shirt = '#2b2d42'; L.tie = true; L.hair = 'slick'; break;
    case 'quen': if (r() < 0.5) L.hat = 'nonla'; break;
    case 'kieng': L.glasses = true; L.shirt = '#7b2cbf'; break;
    case 'tay': L.hat = 'sunhat'; L.hairCol = pick(['#e9c46a', '#d4a373', '#a0522d']); L.skin = pick(['#f8d9c0', '#f3c6a5']); L.camera = true; break;
    case 'tet': L.shirt = '#c1121f'; L.aodai = true; break;
    case 'bian': L.hat = 'fedora'; L.sunglasses = true; L.shirt = '#1b1b1b'; L.hair = 'short'; break;
  }
  return L;
}

// (x, y) là tâm đầu; s là tỉ lệ; act: 'wave' (vẫy tay), 'cross' (khoanh tay), mặc định đứng thường
function drawPerson(c, x, y, s, L, mood, t, act) {
  t = t || 0;
  c.save(); c.translate(x, y); c.scale(s, s);
  const sleeve = shade(L.shirt, -0.1), skinD = shade(L.skin, -0.14);
  if (L.hair === 'long') { rr(c, -31, -24, 62, 74, 24); c.fillStyle = L.hairCol; c.fill(); olw(c, 2); }
  if (L.backpack) { rr(c, -44, 32, 88, 72, 18); c.fillStyle = vgrad(c, 32, 104, ['#4f72a0', '#2e4a70']); c.fill(); olw(c, 2.2); }
  const arm = (side, ang) => {
    c.save(); c.translate(side * 32, 38); c.rotate(ang);
    rr(c, -8, 0, 16, 56, 8); c.fillStyle = hgrad(c, -8, 8, [shade(L.shirt, 0.08), sleeve]); c.fill(); olw(c, 2);
    c.beginPath(); c.arc(0, 60, 7, 0, Math.PI * 2); c.fillStyle = L.skin; c.fill(); olw(c, 1.8);
    c.restore();
  };
  if (act !== 'cross') { arm(-1, act === 'wave' ? 2.5 + Math.sin(t * 11) * 0.35 : 0.1); arm(1, -0.1); }
  // thân
  rr(c, -36, 28, 72, 120, 24);
  c.fillStyle = hgrad(c, -36, 36, [shade(L.shirt, 0.14), L.shirt, shade(L.shirt, -0.22)]); c.fill(); olw(c, 2.5);
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 30); c.lineTo(0, 44); c.lineTo(14, 30); c.stroke();
  if (L.aodai) { for (let i = 0; i < 6; i++) { circ(c, -20 + (i % 3) * 20, 62 + Math.floor(i / 3) * 30, 4.5, '#ffd166'); circ(c, -20 + (i % 3) * 20, 62 + Math.floor(i / 3) * 30, 2, '#f4a261'); } fillRR(c, -12, 28, 24, 7, 3, '#ffd166'); }
  if (L.vest) {
    [[-36, 26], [10, 26]].forEach(([vx, vw]) => { rr(c, vx, 28, vw, 120, 10); c.fillStyle = vgrad(c, 28, 148, ['#ff9a3c', '#f2700a']); c.fill(); olw(c, 1.6); });
    c.fillStyle = '#e9ff70'; c.fillRect(-36, 75, 26, 6); c.fillRect(10, 75, 26, 6);
  }
  if (L.apron) {
    rr(c, -24, 50, 48, 100, 8); c.fillStyle = vgrad(c, 50, 150, ['#ffffff', '#e8e8e8']); c.fill(); olw(c, 1.8);
    c.strokeStyle = '#f2f2f2'; c.lineWidth = 4; c.beginPath(); c.moveTo(-20, 52); c.lineTo(-14, 30); c.moveTo(20, 52); c.lineTo(14, 30); c.stroke();
    fillRR(c, -12, 80, 24, 16, 4, 'rgba(0,0,0,0.07)');
  }
  if (L.tie) {
    c.fillStyle = '#fafafa'; c.beginPath(); c.moveTo(-12, 28); c.lineTo(0, 46); c.lineTo(12, 28); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-4, 32); c.lineTo(4, 32); c.lineTo(6, 70); c.lineTo(0, 78); c.lineTo(-6, 70); c.closePath(); c.fillStyle = vgrad(c, 32, 78, ['#e74c3c', '#a93226']); c.fill(); olw(c, 1.2);
  }
  if (L.scarf) { c.beginPath(); c.moveTo(-16, 28); c.lineTo(16, 28); c.lineTo(4, 58); c.lineTo(0, 44); c.lineTo(-4, 58); c.closePath(); c.fillStyle = '#d62828'; c.fill(); olw(c, 1.4); }
  if (L.camera) { c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, 30); c.lineTo(0, 62); c.lineTo(16, 30); c.stroke(); fillRR(c, -12, 58, 24, 16, 3, '#2b2b2b'); circ(c, 0, 66, 5.5, '#555'); circ(c, 0, 66, 3, '#8ecae6'); circ(c, -1, 65, 1, '#fff'); }
  if (act === 'cross') {
    [[-30, 64, 1], [-22, 76, -1]].forEach(([ax, ay, d]) => {
      rr(c, ax, ay, 52, 15, 7.5); c.fillStyle = vgrad(c, ay, ay + 15, [shade(L.shirt, 0.05), sleeve]); c.fill(); olw(c, 2);
      c.beginPath(); c.arc(d > 0 ? ax + 50 : ax + 2, ay + 7, 6.5, 0, Math.PI * 2); c.fillStyle = L.skin; c.fill(); olw(c, 1.6);
    });
  }
  // cổ
  c.fillStyle = skinD; c.fillRect(-9, 16, 18, 14);
  if (L.hair === 'bun') { c.beginPath(); c.arc(0, -30, 12, 0, Math.PI * 2); c.fillStyle = L.hairCol; c.fill(); olw(c, 2); }
  // tai + đầu
  [-25, 25].forEach(ex => { c.beginPath(); c.arc(ex, 4, 5.8, 0, Math.PI * 2); c.fillStyle = L.skin; c.fill(); olw(c, 1.8); circ(c, ex, 4, 2.4, skinD); });
  c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2);
  c.fillStyle = rgrad(c, -8, -10, 3, 32, [shade(L.skin, 0.14), L.skin, shade(L.skin, -0.12)]); c.fill(); olw(c, 2.5);
  // tóc
  if (L.hair !== 'bald') {
    c.fillStyle = L.hairCol;
    c.beginPath(); c.arc(0, -1, 27.5, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); c.fill(); olw(c, 2);
    if (L.hair === 'spiky') { c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * 9 - 6, -20); c.lineTo(i * 9, -34); c.lineTo(i * 9 + 6, -20); } c.fillStyle = L.hairCol; c.fill(); olw(c, 1.6); }
    if (L.hair === 'slick') { c.beginPath(); c.ellipse(-8, -20, 20, 9, -0.3, 0, Math.PI * 2); c.fillStyle = L.hairCol; c.fill(); olw(c, 1.6); }
    if (L.hair === 'long' || L.hair === 'bun') { c.beginPath(); c.ellipse(0, -16, 25, 10, 0, 0, Math.PI * 2); c.fillStyle = L.hairCol; c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -1, 21, Math.PI * 1.2, Math.PI * 1.45); c.stroke();
  }
  // má hồng
  circ(c, -15, 9, 5, mood === 'angry' ? 'rgba(235,60,60,0.45)' : 'rgba(255,120,120,0.25)');
  circ(c, 15, 9, 5, mood === 'angry' ? 'rgba(235,60,60,0.45)' : 'rgba(255,120,120,0.25)');
  // mắt
  const blink = Math.sin(t * 1.7 + (L.seed || 0) * 3) > 0.97;
  if (L.sunglasses) {
    [-11, 11].forEach(ex => { rr(c, ex - 8, -5, 16, 10, 3); c.fillStyle = '#111'; c.fill(); fillRR(c, ex - 6, -3.5, 5, 2.5, 1, 'rgba(255,255,255,0.35)'); });
    c.fillStyle = '#111'; c.fillRect(-4, -2, 8, 2);
  } else if (blink) {
    c.strokeStyle = '#2a1d16'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-13, 1); c.quadraticCurveTo(-9, 3, -5, 1); c.moveTo(5, 1); c.quadraticCurveTo(9, 3, 13, 1); c.stroke(); c.lineCap = 'butt';
  } else {
    [-9, 9].forEach(ex => {
      c.beginPath(); c.ellipse(ex, 1, 4.6, 5.4, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); olw(c, 1, 'rgba(60,35,20,0.5)');
      circ(c, ex + 0.5, 1.8, 3.4, '#2a1d16'); circ(c, ex + 1.6, 0.2, 1.3, '#fff');
    });
  }
  if (L.glasses) { c.strokeStyle = '#333'; c.lineWidth = 1.8; c.beginPath(); c.arc(-9, 1, 7.5, 0, Math.PI * 2); c.moveTo(16.5, 1); c.arc(9, 1, 7.5, 0, Math.PI * 2); c.moveTo(-1.5, 0); c.lineTo(1.5, 0); c.stroke(); }
  // lông mày
  c.strokeStyle = '#2a1d16'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath();
  if (mood === 'angry') { c.moveTo(-15, -11); c.lineTo(-4, -6); c.moveTo(15, -11); c.lineTo(4, -6); }
  else if (mood === 'sad') { c.moveTo(-14, -6); c.lineTo(-4, -10); c.moveTo(14, -6); c.lineTo(4, -10); }
  else { c.moveTo(-14, -9); c.quadraticCurveTo(-9, -12, -5, -10); c.moveTo(14, -9); c.quadraticCurveTo(9, -12, 5, -10); }
  c.stroke();
  if (L.mustache) { c.fillStyle = L.hairCol === '#c9c4bd' ? '#9a948c' : '#2a1d16'; c.beginPath(); c.ellipse(-5, 10, 7, 3, 0.2, 0, Math.PI * 2); c.ellipse(5, 10, 7, 3, -0.2, 0, Math.PI * 2); c.fill(); }
  // miệng
  if (mood === 'happy') {
    c.beginPath(); c.arc(0, 9, 8, 0.1 * Math.PI, 0.9 * Math.PI); c.closePath(); c.fillStyle = '#8a2f25'; c.fill();
    c.save(); c.clip(); ell(c, 0, 16, 5, 3, '#e8806e'); c.restore(); olw(c, 1.4, '#5e1f18');
  } else {
    c.strokeStyle = '#7a2b22'; c.lineWidth = 2.4; c.beginPath();
    if (mood === 'angry' || mood === 'sad') c.arc(0, 21, 8, 1.22 * Math.PI, 1.78 * Math.PI);
    else { c.moveTo(-6, 15); c.quadraticCurveTo(0, 16.5, 6, 15); }
    c.stroke();
  }
  c.lineCap = 'butt';
  // mũ
  switch (L.hat) {
    case 'cap':
      c.beginPath(); c.arc(0, -8, 27, Math.PI, 0); c.closePath(); c.fillStyle = vgrad(c, -35, -8, ['#ef4444', '#c81e1e']); c.fill(); olw(c, 2);
      rr(c, 0, -12, 40, 7, 3); c.fillStyle = '#a51919'; c.fill(); olw(c, 1.6); circ(c, 0, -34, 3, '#a51919'); break;
    case 'helmet':
      c.beginPath(); c.arc(0, -8, 29, Math.PI, 0); c.closePath(); c.fillStyle = rgrad(c, -10, -28, 2, 34, ['#ffe066', '#ffc300', '#d99a00']); c.fill(); olw(c, 2);
      rr(c, -36, -11, 72, 7, 3); c.fillStyle = '#e0a800'; c.fill(); olw(c, 1.6); c.fillStyle = '#e0a800'; c.fillRect(-3, -36, 6, 26); break;
    case 'nonla':
      c.beginPath(); c.moveTo(-48, -10); c.lineTo(0, -46); c.lineTo(48, -10); c.quadraticCurveTo(0, -4, -48, -10); c.closePath();
      c.fillStyle = hgrad(c, -48, 48, ['#f6e9c0', '#e9d8a6', '#cdb67e']); c.fill(); olw(c, 2);
      c.strokeStyle = 'rgba(150,120,60,0.55)'; c.lineWidth = 1.2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-48 + i * 12, -10 - i * 9); c.lineTo(48 - i * 12, -10 - i * 9); c.stroke(); } break;
    case 'sunhat':
      c.beginPath(); c.ellipse(0, -14, 44, 9, 0, 0, Math.PI * 2); c.fillStyle = '#efdfae'; c.fill(); olw(c, 1.8);
      c.beginPath(); c.arc(0, -14, 22, Math.PI, 0); c.fillStyle = '#f6e7bc'; c.fill(); olw(c, 1.8);
      c.fillStyle = '#e76f51'; c.fillRect(-22, -20, 44, 5); break;
    case 'fedora':
      c.beginPath(); c.ellipse(0, -14, 40, 8, 0, 0, Math.PI * 2); c.fillStyle = '#111'; c.fill();
      rr(c, -22, -40, 44, 28, 8); c.fillStyle = vgrad(c, -40, -12, ['#3a3a3a', '#141414']); c.fill(); olw(c, 1.6, '#000'); c.fillStyle = '#7a1f1f'; c.fillRect(-22, -20, 44, 5); break;
  }
  c.restore();
}

// ===== Phông nền đường phố (vùng y 0..300) =====
const THEMES = {
  hem:      { sky: ['#8fd3f4', '#d8f1fb'], ground: '#a39a8c', houses: ['#f4d58d', '#f2a65a', '#8ecae6', '#e5989b', '#b5e48c', '#ffcad4'] },
  school:   { sky: ['#7cc6f2', '#dff3fb'], ground: '#b9a98f', houses: ['#f4d58d', '#e5989b', '#bde0fe'] },
  site:     { sky: ['#f6c28b', '#fbe7c6'], ground: '#a8875e', houses: ['#d8c3a5', '#c2b8a3', '#e0d6c3'] },
  market:   { sky: ['#9ed8f0', '#eef9fd'], ground: '#a6967f', houses: ['#f4d58d', '#f2a65a', '#90be6d', '#f9c74f'] },
  bus:      { sky: ['#33415c', '#f4a261'], ground: '#7d7a75', houses: ['#5c677d', '#7d8597', '#4a4e69'] },
  rain:     { sky: ['#5c6b78', '#9aa7b1'], ground: '#5d646b', houses: ['#8d99ae', '#a3a8b5', '#7f8c99', '#9aa5b1'] },
  hospital: { sky: ['#a7d8f0', '#e9f6fb'], ground: '#a9a9a2', houses: ['#e0e1dd', '#cfd8dc'] },
  night:    { sky: ['#0b1630', '#2a2350'], ground: '#2b2430', houses: ['#2e2a48', '#3a3354', '#272240'] },
  tourist:  { sky: ['#86c9ef', '#f7f1d8'], ground: '#b59b72', houses: ['#e9c46a', '#f4c95d', '#e0b04f'] },
  tet:      { sky: ['#ffd29d', '#fff3dc'], ground: '#b7967a', houses: ['#f4d58d', '#f28482', '#f6bd60', '#f7ede2'] },
  broken:   { sky: ['#9a8f8a', '#cfc3b8'], ground: '#77706a', houses: ['#b5a99a', '#a39589', '#c2b6a8'] },
  festival: { sky: ['#7ec8e3', '#fdf3c4'], ground: '#a58d6a', houses: ['#f4d58d', '#bde0fe', '#ffafcc'] },
  home:     { sky: ['#f08a5d', '#fbd38d'], ground: '#9e8572', houses: ['#f4b183', '#e99a6b', '#f6c28b', '#d98c6a', '#eaa57b'] }
};

const HOUSE_CACHE = {};
const SHOP_NAMES = ['TẠP HÓA', 'CÀ PHÊ', 'PHỞ BÒ', 'SỬA XE', 'NHÀ THUỐC', 'TIỆM MAY', 'HỚT TÓC', 'CƠM TẤM', 'BÚN BÒ', 'TRÀ SỮA', 'NƯỚC MÍA', 'HỦ TIẾU'];
function drawHouses(c, colors, seed, dark, lit) {
  const key = colors.join(',') + '|' + seed + '|' + (dark || 0) + '|' + (lit ? 1 : 0);
  let cv = HOUSE_CACHE[key];
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = 960; cv.height = 300;
    renderHouses(cv.getContext('2d'), colors, seed, dark, lit);
    HOUSE_CACHE[key] = cv;
  }
  c.drawImage(cv, 0, 0);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const k in HOUSE_CACHE) delete HOUSE_CACHE[k]; });
function renderHouses(c, colors, seed, dark, lit) {
  const r = srand(seed);
  let x = -20;
  while (x < 980) {
    const w = Math.round(74 + r() * 50), h = Math.round(130 + r() * 90), raw = colors[Math.floor(r() * colors.length)];
    const base = dark ? mixHex(raw, '#1a1a2e', dark) : raw, top = 262 - h;
    // thân nhà
    c.fillStyle = vgrad(c, top, 262, [shade(base, 0.1), base, shade(base, -0.12)]); c.fillRect(x, top, w, h);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5; c.strokeRect(x + 0.5, top + 0.5, w - 1, h);
    // mái
    if (r() < 0.3) {
      c.beginPath(); c.moveTo(x - 4, top + 2); c.lineTo(x + w * 0.5, top - 24); c.lineTo(x + w + 4, top + 2); c.closePath();
      c.fillStyle = vgrad(c, top - 24, top, ['#c0603a', '#8f3d22']); c.fill(); olw(c, 1.2, 'rgba(0,0,0,0.35)');
    } else {
      c.fillStyle = shade(base, -0.28); c.fillRect(x - 3, top - 7, w + 6, 9);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - 3, top - 7, w + 6, 2);
      if (r() < 0.35) { const tx = x + w * 0.65; fillRR(c, tx, top - 26, 18, 19, 5, '#cfd6de'); c.fillStyle = '#9aa5b1'; c.fillRect(tx, top - 19, 18, 2); c.fillRect(tx + 3, top - 8, 2, 4); c.fillRect(tx + 13, top - 8, 2, 4); }
    }
    // các tầng
    for (let fy = top + 16; fy < 196; fy += 46) {
      const wx = x + w * 0.18, ww = w * 0.64;
      fillRR(c, wx - 3, fy - 3, ww + 6, 28, 2, shade(base, 0.22));
      const on = lit && r() < 0.7;
      c.fillStyle = on ? vgrad(c, fy, fy + 22, ['#ffe6a3', '#f5b04a']) : vgrad(c, fy, fy + 22, ['#6d8aa8', '#34495e']); c.fillRect(wx, fy, ww, 22);
      if (on) { c.fillStyle = rgrad(c, wx + ww / 2, fy + 11, 4, ww, ['rgba(255,210,120,0.35)', 'rgba(255,210,120,0)']); c.fillRect(wx - ww * 0.4, fy - 14, ww * 1.8, 50); }
      else { c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(wx, fy); c.lineTo(wx + ww * 0.35, fy); c.lineTo(wx, fy + 18); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(wx + ww / 2 - 1, fy, 2, 22);
      // ban công
      c.fillStyle = shade(base, -0.32); c.fillRect(wx - 8, fy + 28, ww + 16, 4);
      c.strokeStyle = 'rgba(30,30,30,0.55)'; c.lineWidth = 1.5; c.beginPath();
      c.moveTo(wx - 8, fy + 22); c.lineTo(wx + ww + 8, fy + 22);
      for (let k = 0; k <= 6; k++) { const bx = wx - 8 + k * (ww + 16) / 6; c.moveTo(bx, fy + 28); c.lineTo(bx, fy + 22); }
      c.stroke();
      if (r() < 0.45 && !dark) {
        [wx - 2, wx + ww - 6].forEach(px => { fillRR(c, px, fy + 22, 8, 6, 1, '#b5532e'); circ(c, px + 4, fy + 19, 6, '#3a8f3a'); circ(c, px + 1, fy + 17, 3.5, '#4caf50'); circ(c, px + 6, fy + 16, 1.8, '#ff7aa8'); });
      }
      if (r() < 0.3) { fillRR(c, x + w - 18, fy + 4, 14, 10, 2, '#eef1f4'); c.fillStyle = '#b0b8c0'; for (let g = 0; g < 3; g++) c.fillRect(x + w - 16, fy + 6 + g * 3, 10, 1); }
    }
    // tầng trệt
    const gy = 212;
    if (r() < 0.5) {
      c.fillStyle = vgrad(c, gy, 262, ['#b7bec6', '#8b949e']); c.fillRect(x + 6, gy, w - 12, 50);
      c.fillStyle = 'rgba(0,0,0,0.18)'; for (let l = gy + 4; l < 262; l += 4) c.fillRect(x + 6, l, w - 12, 1);
    } else {
      c.fillStyle = lit ? '#5a3d22' : '#3a2a22'; c.fillRect(x + 8, gy + 8, w - 16, 42);
      if (lit) { c.fillStyle = 'rgba(255,200,120,0.35)'; c.fillRect(x + 8, gy + 8, w - 16, 42); }
      const sc = ['#c0392b', '#1d6fa5', '#2a9d8f', '#e67e22', '#8e44ad'][Math.floor(r() * 5)];
      fillRR(c, x + 4, gy - 8, w - 8, 15, 2, sc); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.strokeRect(x + 4.5, gy - 7.5, w - 9, 14);
      txt(c, SHOP_NAMES[Math.floor(r() * SHOP_NAMES.length)], x + w / 2, gy, 9, '#fff', 'center', true);
    }
    // bóng giữa các nhà
    c.fillStyle = vgrad(c, top, 262, ['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.22)']); c.fillRect(x + w - 7, top, 7, h);
    x += w;
  }
}
function drawClouds(c, t, dark) {
  for (let i = 0; i < 6; i++) {
    const r = srand(i * 977 + 3), sp = 4 + r() * 8, cy = 30 + r() * 70, sc = 0.6 + r() * 0.7;
    const cx = ((r() * 1200 + t * sp) % 1240) - 140;
    const col = dark ? 'rgba(90,100,115,0.85)' : 'rgba(255,255,255,0.88)';
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    ell(c, 0, 8, 56, 12, dark ? 'rgba(60,70,85,0.5)' : 'rgba(200,220,235,0.6)');
    [[-30, 2, 18], [-10, -8, 24], [14, -4, 20], [34, 4, 15]].forEach(([dx, dy, rr0]) => circ(c, dx, dy, rr0, col));
    c.restore();
  }
}
function drawSky(c, th, theme, t) {
  const g = c.createLinearGradient(0, 0, 0, 262);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, 960, 300);
  if (theme === 'night') return;
  if (theme !== 'rain' && theme !== 'bus') { c.fillStyle = rgrad(c, theme === 'home' ? 760 : 840, theme === 'home' ? 210 : 56, 10, 160, ['rgba(255,245,200,0.55)', 'rgba(255,245,200,0)']); c.fillRect(0, 0, 960, 300); }
  drawClouds(c, t || 0, theme === 'rain' || theme === 'broken');
}
function drawGround(c, th) {
  c.fillStyle = vgrad(c, 258, 300, [shade(th.ground, 0.08), th.ground, shade(th.ground, -0.1)]); c.fillRect(0, 258, 960, 42);
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, 258, 960, 5);
  c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 1.5;
  c.beginPath();
  for (let x = -40; x < 1000; x += 46) { c.moveTo(x, 263); c.lineTo(x - 12, 300); }
  c.moveTo(0, 280); c.lineTo(960, 280);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 0; x < 960; x += 92) c.fillRect(x + 4, 265, 36, 13);
}
function drawWires(c, t) {
  c.strokeStyle = 'rgba(30,30,30,0.55)'; c.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, 60 + i * 9); c.quadraticCurveTo(480, 100 + i * 12 + Math.sin(t + i) * 2, 960, 55 + i * 10); c.stroke(); }
}
function drawLanterns(c, t, y0, cols) {
  c.strokeStyle = 'rgba(60,30,20,0.7)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(480, y0 + 50, 960, y0); c.stroke();
  for (let i = 0; i < 14; i++) {
    const x = 30 + i * 70, k = x / 960, y = y0 + 4 * 50 * k * (1 - k) * 0.5 + 6;
    const col = cols[i % cols.length], sw = Math.sin(t * 2 + i) * 2;
    circ(c, x + sw, y + 12, 18, 'rgba(255,200,80,0.15)');
    ell(c, x + sw, y + 12, 10, 12, col);
    c.fillStyle = '#ffd166'; c.fillRect(x + sw - 4, y - 1, 8, 3); c.fillRect(x + sw - 1, y + 24, 2, 6);
  }
}
function drawSign(c, x, y, w, h, text, bg, fg) {
  fillRR(c, x, y, w, h, 6, bg); txt(c, text, x + w / 2, y + h / 2 + 1, Math.min(18, h * 0.55), fg, 'center', true);
}
function drawBackground(c, theme, t) {
  const th = THEMES[theme] || THEMES.hem;
  drawSky(c, th, theme, t);
  switch (theme) {
    case 'school':
      circ(c, 820, 60, 26, '#fff3b0');
      drawHouses(c, th.houses, 11, 0.35);
      fillRR(c, 60, 90, 840, 172, 4, '#f4d35e'); c.fillStyle = '#c1121f'; c.fillRect(50, 82, 860, 14);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { c.fillStyle = '#5c8dbf'; c.fillRect(84 + i * 68, 112 + r * 60, 40, 34); }
      drawSign(c, 360, 50, 240, 34, 'TRƯỜNG THCS HOA SEN', '#1d3557', '#fff');
      c.fillStyle = '#6c757d'; c.fillRect(920, 20, 4, 240); c.fillStyle = '#da2121'; c.fillRect(924, 22 + Math.sin(t * 3) * 1, 40, 26);
      break;
    case 'site':
      drawHouses(c, th.houses, 21, 0.15);
      c.fillStyle = 'rgba(120,120,120,0.9)';
      for (let i = 0; i < 6; i++) c.fillRect(300 + i * 70, 70, 10, 192);
      for (let j = 0; j < 4; j++) c.fillRect(300, 70 + j * 48, 360, 8);
      c.fillStyle = '#ffb703'; c.fillRect(760, 20, 12, 242); c.fillRect(560, 20, 330, 10);
      c.strokeStyle = '#333'; c.lineWidth = 2; const hx = 640 + Math.sin(t * 0.7) * 40;
      c.beginPath(); c.moveTo(hx, 30); c.lineTo(hx, 120); c.stroke(); c.fillStyle = '#555'; c.fillRect(hx - 25, 120, 50, 16);
      break;
    case 'market':
      drawHouses(c, th.houses, 31, 0);
      for (let i = 0; i < 8; i++) {
        const x = i * 122, cols = i % 2 ? ['#e63946', '#f1faee'] : ['#2a9d8f', '#f1faee'];
        for (let k = 0; k < 6; k++) { c.fillStyle = cols[k % 2]; c.beginPath(); c.moveTo(x + k * 20, 180); c.lineTo(x + k * 20 + 20, 180); c.lineTo(x + k * 20 + 20, 205); c.lineTo(x + k * 20 + 10, 214); c.lineTo(x + k * 20, 205); c.closePath(); c.fill(); }
        fillRR(c, x + 8, 228, 100, 30, 4, '#8d5a2b');
        for (let k = 0; k < 6; k++) circ(c, x + 20 + k * 15, 228, 7, ['#f94144', '#f9c74f', '#90be6d', '#f8961e'][(k + i) % 4]);
      }
      break;
    case 'bus':
      drawHouses(c, th.houses, 41, 0.2, true);
      drawSign(c, 380, 40, 200, 38, 'BẾN XE', '#e63946', '#fff');
      [[60, '#2a9d8f'], [560, '#e9c46a']].forEach(([bx, col], i) => {
        const x = bx + Math.sin(t * 0.3 + i) * 4;
        fillRR(c, x, 160, 320, 92, 12, col);
        for (let k = 0; k < 6; k++) fillRR(c, x + 16 + k * 50, 172, 40, 30, 4, '#bde0fe');
        circ(c, x + 60, 252, 16, '#222'); circ(c, x + 260, 252, 16, '#222'); circ(c, x + 60, 252, 7, '#888'); circ(c, x + 260, 252, 7, '#888');
      });
      break;
    case 'rain':
      drawHouses(c, th.houses, 51, 0.15);
      drawWires(c, t);
      break;
    case 'hospital':
      drawHouses(c, th.houses, 61, 0.1);
      fillRR(c, 250, 50, 460, 212, 6, '#f8f9fa');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { c.fillStyle = '#90caf9'; c.fillRect(272 + i * 62, 110 + r * 48, 40, 30); }
      fillRR(c, 440, 58, 80, 44, 6, '#fff'); c.fillStyle = '#e63946'; c.fillRect(472, 62, 16, 36); c.fillRect(462, 72, 36, 16);
      [120, 820].forEach(x => { c.fillStyle = '#6d4c41'; c.fillRect(x - 6, 170, 12, 92); circ(c, x, 160, 44, '#43a047'); circ(c, x - 26, 182, 28, '#388e3c'); circ(c, x + 26, 182, 28, '#4caf50'); });
      break;
    case 'night':
      for (let i = 0; i < 40; i++) { const r = srand(i + 5); const a = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); circ(c, r() * 960, r() * 120, 1.3, 'rgba(255,255,255,' + a.toFixed(2) + ')'); }
      circ(c, 120, 60, 22, '#fdf0c4');
      drawHouses(c, th.houses, 71, 0, true);
      drawLanterns(c, t, 40, ['#e63946', '#f4a261', '#ffd166', '#e76f51']);
      break;
    case 'tourist':
      drawHouses(c, th.houses, 81, 0);
      c.fillStyle = '#8c4a2f'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 110 - 10, 80); c.lineTo(i * 110 + 55, 55); c.lineTo(i * 110 + 120, 80); c.closePath(); c.fill(); }
      drawLanterns(c, t, 92, ['#e63946', '#2a9d8f', '#ffd166', '#9b5de5', '#f15bb5']);
      break;
    case 'tet':
      drawHouses(c, th.houses, 91, 0);
      drawSign(c, 330, 54, 300, 34, 'CHÚC MỪNG NĂM MỚI', '#c1121f', '#ffd166');
      drawLanterns(c, t, 70, ['#d00000', '#e5383b']);
      [[40, 262], [900, 262]].forEach(([x, y]) => {
        c.strokeStyle = '#6b3e26'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y - 120); c.moveTo(x + 6, y - 60); c.lineTo(x + 40, y - 110); c.moveTo(x + 8, y - 90); c.lineTo(x - 26, y - 140); c.stroke();
        const r = srand(x); for (let i = 0; i < 26; i++) circ(c, x - 30 + r() * 80, y - 150 + r() * 100, 4, '#ffd60a');
      });
      break;
    case 'festival':
      drawHouses(c, th.houses, 101, 0.1);
      for (let i = 0; i < 6; i++) {
        const x = i * 170 - 10, col = ['#e63946', '#2a9d8f', '#f4a261', '#9b5de5', '#118ab2', '#ef476f'][i];
        c.fillStyle = '#fff'; c.fillRect(x + 10, 170, 140, 90);
        c.fillStyle = col; c.beginPath(); c.moveTo(x, 172); c.lineTo(x + 80, 120); c.lineTo(x + 160, 172); c.closePath(); c.fill();
      }
      c.strokeStyle = '#555'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(480, 80, 960, 30); c.stroke();
      for (let i = 0; i < 24; i++) { const x = i * 40 + 10, k = x / 960, y = 30 + 4 * 25 * k * (1 - k); c.fillStyle = ['#e63946', '#ffd166', '#06d6a0', '#118ab2'][i % 4]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y); c.lineTo(x + 9, y + 18); c.closePath(); c.fill(); }
      drawSign(c, 330, 70, 300, 38, 'LỄ HỘI ẨM THỰC', '#073b4c', '#ffd166');
      break;
    default: // hem, broken, home
      if (theme === 'home') circ(c, 760, 210, 50, '#ffcf70');
      else circ(c, 840, 56, 26, '#fff3b0');
      drawHouses(c, th.houses, theme === 'home' ? 3 : 7, 0);
      drawWires(c, t);
  }
  if (theme === 'broken') drawRemarketSign(c, 640, 120, 1);
  drawGround(c, th);
  if (theme === 'broken') { c.fillStyle = 'rgba(70,60,55,0.25)'; c.fillRect(0, 0, 960, 300); }
  if (theme === 'home') { c.fillStyle = 'rgba(255,140,60,0.12)'; c.fillRect(0, 0, 960, 300); }
  c.fillStyle = rgrad(c, 480, 160, 260, 620, ['rgba(0,0,0,0)', 'rgba(20,10,0,0.28)']); c.fillRect(0, 0, 960, 300);
}
function drawRain(c, t, h) {
  c.strokeStyle = 'rgba(200,220,240,0.55)'; c.lineWidth = 1.3; c.beginPath();
  for (let i = 0; i < 90; i++) {
    const r = srand(i * 31 + 7); const x = (r() * 1100 + t * 120) % 1100 - 70, y = (r() * h + t * 600) % h;
    c.moveTo(x, y); c.lineTo(x - 6, y + 16);
  }
  c.stroke();
}

// Tấm bảng ReMarket (chợ đồ cũ)
function drawRemarketSign(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  fillRR(c, 0, 4, 250, 76, 10, 'rgba(0,0,0,0.35)');
  fillRR(c, 0, 0, 250, 76, 10, '#1a1030');
  c.strokeStyle = '#ff2e93'; c.lineWidth = 2.5; rr(c, 3, 3, 244, 70, 8); c.stroke();
  // logo: túi đồ với mũi tên vòng
  fillRR(c, 14, 20, 34, 34, 7, '#ff2e93');
  c.strokeStyle = '#1a1030'; c.lineWidth = 3; c.beginPath(); c.arc(31, 37, 9, 0.3, Math.PI * 1.7); c.stroke();
  c.fillStyle = '#1a1030'; c.beginPath(); c.moveTo(38, 24); c.lineTo(42, 32); c.lineTo(33, 31); c.closePath(); c.fill();
  c.shadowColor = '#ff2e93'; c.shadowBlur = 10;
  txt(c, 'ReMarket', 60, 28, 26, '#ff7ab8', 'left', true);
  c.shadowBlur = 0;
  txt(c, 'Chợ đồ cũ · remarketvn.work', 60, 56, 13, '#c6ff3d', 'left', true);
  c.restore();
}

// Xe bánh mì cho màn hình chính
function drawCart(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  ell(c, 0, 128, 170, 14, 'rgba(0,0,0,0.25)');
  fillRR(c, -150, 20, 300, 90, 10, '#c0392b');
  fillRR(c, -150, 20, 300, 20, 8, '#e74c3c');
  c.fillStyle = '#ffd84d'; c.font = FONT(24, true); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BÁNH MÌ NGOẠI TƯ', 0, 72);
  fillRR(c, -140, -70, 280, 92, 8, 'rgba(220,240,255,0.55)');
  c.strokeStyle = '#8d99ae'; c.lineWidth = 4; rr(c, -140, -70, 280, 92, 8); c.stroke();
  for (let i = 0; i < 4; i++) drawBread(c, -95 + i * 64, -2, 70, 1, false);
  for (let i = 0; i < 3; i++) drawBread(c, -64 + i * 64, -36, 70, 0.8, false);
  fillRR(c, -160, -86, 320, 18, 6, '#f6bd60');
  c.fillStyle = '#6c757d'; c.fillRect(-150, -70, 6, 90); c.fillRect(144, -70, 6, 90);
  circ(c, -100, 116, 22, '#2b2d42'); circ(c, -100, 116, 9, '#adb5bd'); circ(c, 100, 116, 22, '#2b2d42'); circ(c, 100, 116, 9, '#adb5bd');
  c.restore();
}
