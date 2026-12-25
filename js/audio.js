// Âm thanh và nhạc nền tạo hoàn toàn bằng Web Audio, không dùng file ngoài.
// Nhạc được "sáng tác" bằng thuật toán từ thang ngũ cung, có hạt giống cố định nên mỗi bài luôn giống nhau.
const SFX = {
  ac: null, master: null, sfxBus: null, ambBus: null, musBus: null, musFilter: null, musDuck: null, rev: null,
  mode: 0,            // 0: bật hết · 1: tắt nhạc, giữ hiệu ứng · 2: tắt hết
  muted: false,
  noiseBuf: null, timer: null,
  track: null, trackName: '', trackGain: null, step: 0, nextT: 0,
  ambName: '', amb: null, sizzleG: null, lastTick: 0,

  init() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.mode = +localStorage.getItem('banhmi_audio') || 0; } catch (e) { }
      this.muted = this.mode === 2;
      const ac = this.ac = new AC();
      this.master = ac.createGain(); this.master.connect(ac.destination);
      this.sfxBus = ac.createGain(); this.sfxBus.gain.value = 1; this.sfxBus.connect(this.master);
      this.ambBus = ac.createGain(); this.ambBus.gain.value = 0.7; this.ambBus.connect(this.master);
      this.musBus = ac.createGain();
      this.musDuck = ac.createGain();
      this.musFilter = ac.createBiquadFilter(); this.musFilter.type = 'lowpass'; this.musFilter.frequency.value = 18000;
      this.musBus.connect(this.musDuck); this.musDuck.connect(this.musFilter); this.musFilter.connect(this.master);
      // phòng vang nhẹ cho nhạc
      const len = ac.sampleRate * 1.8, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      this.rev = ac.createConvolver(); this.rev.buffer = ir;
      const send = ac.createGain(); send.gain.value = 0.22;
      this.musBus.connect(send); send.connect(this.rev); this.rev.connect(this.musDuck);
      // nhiễu trắng dùng chung
      this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      // tiếng xèo xèo của bếp than (vòng lặp, chỉnh âm lượng theo số món trên bếp)
      const sz = ac.createBufferSource(); sz.buffer = this.noiseBuf; sz.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 0.8;
      const crackle = ac.createGain(); crackle.gain.value = 0.6;
      const lfo = ac.createOscillator(); lfo.frequency.value = 13; const lg = ac.createGain(); lg.gain.value = 0.4;
      lfo.connect(lg); lg.connect(crackle.gain); lfo.start();
      this.sizzleG = ac.createGain(); this.sizzleG.gain.value = 0;
      sz.connect(bp); bp.connect(crackle); crackle.connect(this.sizzleG); this.sizzleG.connect(this.sfxBus); sz.start();
      this.applyMode();
      this.nextT = ac.currentTime + 0.1;
      this.timer = setInterval(() => this.pump(), 25);
    }
    if (this.ac.state === 'suspended') this.ac.resume();
  },
  applyMode() {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.master.gain.setTargetAtTime(this.mode === 2 ? 0 : 0.75, t, 0.05);
    this.musBus.gain.setTargetAtTime(this.mode === 0 ? 0.42 : 0, t, 0.1);
  },
  toggle() {
    this.mode = (this.mode + 1) % 3; this.muted = this.mode === 2;
    try { localStorage.setItem('banhmi_audio', this.mode); } catch (e) { }
    this.applyMode();
  },
  icon() { return ['♪', '🔈', '🔇'][this.mode]; },
  musicOn() { return this.ac && this.mode === 0; },

  // ===== hàm cơ bản =====
  mf(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  osc(type, f, t, end, dest) { const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(end); return o; },
  gain(dest, v) { const g = this.ac.createGain(); g.gain.value = v == null ? 1 : v; g.connect(dest); return g; },
  tone(freq, dur, type, vol, slide, delay, dest) {
    if (!this.ac || this.muted) return;
    type = type || 'square'; vol = vol || 0.06; slide = slide || 0; delay = delay || 0;
    const t = this.ac.currentTime + delay;
    const g = this.gain(dest || this.sfxBus, 0);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o = this.osc(type, freq, t, t + dur + 0.05, g);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  },
  noiseAt(t, dur, vol, ftype, freq, q, dest, fEnd) {
    const src = this.ac.createBufferSource(); src.buffer = this.noiseBuf; src.loop = dur > 0.4;
    const f = this.ac.createBiquadFilter(); f.type = ftype || 'highpass'; f.frequency.setValueAtTime(freq || 1000, t); if (q) f.Q.value = q;
    if (fEnd) f.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    const g = this.gain(dest || this.sfxBus, 0);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  },
  noise(dur, vol, freq, delay) { if (!this.ac || this.muted) return; this.noiseAt(this.ac.currentTime + (delay || 0), dur, vol || 0.05, 'highpass', freq || 1000); },

  // ===== hiệu ứng trong game =====
  click()  { this.tone(880, 0.04, 'triangle', 0.05); this.tone(1320, 0.03, 'sine', 0.03, 0, 0.015); },
  put()    { this.tone(260, 0.1, 'triangle', 0.1, 180); this.noise(0.04, 0.03, 3000); },
  sizzle() { this.noise(0.5, 0.05, 3000); this.noise(0.12, 0.05, 6000, 0.02); },
  coin()   { this.tone(1319, 0.07, 'square', 0.035); this.tone(1976, 0.25, 'square', 0.035, 0, 0.06); this.tone(2637, 0.2, 'sine', 0.03, 0, 0.12); },
  register() { // tiếng két tiền "keng"
    this.noise(0.06, 0.06, 2500); this.tone(2093, 0.5, 'sine', 0.05, 0, 0.05); this.tone(2637, 0.6, 'sine', 0.04, 0, 0.09); this.tone(3136, 0.5, 'sine', 0.025, 0, 0.13);
  },
  bad()    { this.tone(200, 0.22, 'sawtooth', 0.045, -80); this.tone(150, 0.25, 'square', 0.025, -50, 0.08); },
  bell()   { this.tone(1568, 0.5, 'sine', 0.05); this.tone(1568 * 2.76, 0.25, 'sine', 0.012); this.tone(2093, 0.6, 'sine', 0.035, 0, 0.12); this.tone(2093 * 2.76, 0.2, 'sine', 0.008, 0, 0.12); },
  pour()   { this.noise(0.4, 0.03, 900); this.tone(420, 0.35, 'sine', 0.03, 380); this.tone(1800, 0.05, 'sine', 0.02, 0, 0.3); },
  clink()  { this.tone(2400, 0.25, 'sine', 0.04); this.tone(3600, 0.2, 'sine', 0.025, 0, 0.05); },
  trash()  { this.noise(0.2, 0.08, 300); this.tone(110, 0.15, 'triangle', 0.08, -40); },
  ready()  { this.tone(1046, 0.18, 'triangle', 0.05); this.tone(1568, 0.3, 'triangle', 0.045, 0, 0.08); },
  warn()   { this.tone(1400, 0.06, 'square', 0.025); this.tone(1400, 0.06, 'square', 0.025, 0, 0.12); },
  burn()   { this.noise(0.6, 0.06, 1500); this.tone(300, 0.5, 'sawtooth', 0.03, -200); },
  happy()  { this.tone(660, 0.1, 'triangle', 0.04, 200); this.tone(990, 0.16, 'triangle', 0.04, 250, 0.09); },
  angry()  { this.tone(240, 0.18, 'sawtooth', 0.04, -60); this.tone(180, 0.28, 'sawtooth', 0.035, -60, 0.14); },
  tick(hard) { this.tone(hard ? 1800 : 1200, 0.03, 'square', hard ? 0.04 : 0.025); this.noise(0.02, 0.02, 5000); },
  type()   { this.tone(700 + Math.random() * 300, 0.025, 'triangle', 0.012); },
  page()   { if (!this.ac || this.muted) return; this.noiseAt(this.ac.currentTime, 0.18, 0.025, 'bandpass', 800, 0.8, null, 3000); },
  choose() { [784, 988, 1175, 1568].forEach((f, i) => { this.tone(f, 0.5, 'sine', 0.04, 0, i * 0.06); this.tone(f * 2, 0.3, 'sine', 0.012, 0, i * 0.06); }); },
  star(i)  { const f = [1047, 1319, 1568][i] || 1568; this.tone(f, 0.35, 'triangle', 0.06); this.tone(f * 1.5, 0.4, 'sine', 0.03, 0, 0.04); this.noise(0.15, 0.02, 7000); },
  stars(n, delay) { for (let i = 0; i < n; i++) setTimeout(() => this.star(i), (delay || 0) * 1000 + i * 320); },
  fanfare(delay) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { this.tone(f, 0.22, 'square', 0.03, 0, (delay || 0) + i * 0.1); this.tone(f / 2, 0.22, 'triangle', 0.05, 0, (delay || 0) + i * 0.1); }); },
  win()    { this.duck(2.2); [523, 659, 784, 1047].forEach((f, i) => { this.tone(f, 0.35, 'triangle', 0.09, 0, i * 0.12); this.tone(f * 2, 0.2, 'sine', 0.02, 0, i * 0.12); }); this.tone(1047, 0.8, 'triangle', 0.06, 0, 0.5); this.tone(1319, 0.8, 'triangle', 0.05, 0, 0.5); },
  lose()   { this.duck(2.2); [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.08, i === 3 ? -20 : 0, i * 0.22)); },
  duck(sec) {
    if (!this.ac) return; const t = this.ac.currentTime, g = this.musDuck.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.2, t + 0.1);
    g.setValueAtTime(0.2, t + sec); g.linearRampToValueAtTime(1, t + sec + 1);
  },
  setSizzle(n) {
    if (!this.ac) return;
    this.sizzleG.gain.setTargetAtTime(Math.min(3, n) * 0.022, this.ac.currentTime, 0.15);
  },
  setMuffle(on) {
    if (!this.ac || this._muff === on) return; this._muff = on;
    this.musFilter.frequency.setTargetAtTime(on ? 700 : 18000, this.ac.currentTime, 0.2);
  },
  startMusic() { }, // giữ tên cũ cho tương thích

  // ===== nhạc cụ =====
  inst: {
    pluck(S, m, t, d, v, out) { // tiếng gảy như đàn tranh
      const f = S.mf(m), g = S.gain(out, 0); S.env(g, t, 0.004, v, Math.max(0.5, d * 1.6));
      const o = S.osc('triangle', f * 1.012, t, t + d * 1.6 + 0.6, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      const g2 = S.gain(out, 0); S.env(g2, t, 0.002, v * 0.35, 0.25); S.osc('sine', f * 2, t, t + 0.4, g2);
    },
    dan(S, m, t, d, v, out) { // tiếng luyến như đàn bầu
      const f = S.mf(m), g = S.gain(out, 0), end = t + d + 0.3;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setTargetAtTime(v * 0.55, t + 0.05, 0.25); g.gain.setTargetAtTime(0.0001, t + d, 0.1);
      const o = S.osc('sine', f * 0.94, t, end, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      const l = S.ac.createOscillator(); l.frequency.value = 5.5; const lg = S.ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + d * 0.7 + 0.1);
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end);
      const g2 = S.gain(out, 0); S.env(g2, t, 0.01, v * 0.18, d); S.osc('triangle', f * 2, t, end, g2);
    },
    flute(S, m, t, d, v, out) {
      const f = S.mf(m), g = S.gain(out, 0), end = t + d + 0.25;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setTargetAtTime(0.0001, t + d, 0.08);
      const o = S.osc('sine', f, t, end, g);
      const l = S.ac.createOscillator(); l.frequency.value = 5; const lg = S.ac.createGain(); lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end);
      const g2 = S.gain(out, 0); S.env(g2, t, 0.05, v * 0.12, d); S.osc('triangle', f * 2, t, end, g2);
    },
    keys(S, m, t, d, v, out) { // đàn điện êm
      const f = S.mf(m), g = S.gain(out, 0); S.env(g, t, 0.006, v, Math.max(0.8, d * 1.4));
      S.osc('sine', f, t, t + d * 1.4 + 0.9, g);
      const g2 = S.gain(out, 0); S.env(g2, t, 0.004, v * 0.3, 0.35); S.osc('sine', f * 3, t, t + 0.5, g2);
    },
    bell(S, m, t, d, v, out) {
      const f = S.mf(m), g = S.gain(out, 0); S.env(g, t, 0.003, v, 1.4); S.osc('sine', f, t, t + 1.5, g);
      const g2 = S.gain(out, 0); S.env(g2, t, 0.002, v * 0.3, 0.5); S.osc('sine', f * 2.76, t, t + 0.6, g2);
    },
    synth(S, m, t, d, v, out) { // tiếng synth neon cho ReMarket
      const f = S.mf(m), lp = S.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 5;
      lp.frequency.setValueAtTime(3500, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.3); lp.connect(out);
      const g = S.gain(lp, 0); S.env(g, t, 0.005, v, Math.max(0.25, d));
      S.osc('sawtooth', f, t, t + d + 0.4, g); S.osc('sawtooth', f * 1.006, t, t + d + 0.4, g);
    },
    pad(S, ms, t, d, v, out) {
      const lp = S.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(out);
      const g = S.gain(lp, 0), end = t + d + 0.9;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.5); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0.0001, end);
      ms.forEach(m => { const f = S.mf(m); S.osc('triangle', f * 0.997, t, end, g); S.osc('sawtooth', f * 1.003, t, end, S.gain(g, 0.25)); });
    },
    bass(S, m, t, d, v, out) {
      const f = S.mf(m), g = S.gain(out, 0); S.env(g, t, 0.008, v, Math.max(0.2, d * 0.9));
      S.osc('triangle', f, t, t + d + 0.3, g); S.osc('sine', f, t, t + d + 0.3, g);
    }
  },
  drum(k, t, v, out) {
    const S = this;
    if (k === 'k') { const g = S.gain(out, 0); S.env(g, t, 0.002, v, 0.28); const o = S.osc('sine', 130, t, t + 0.35, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); }
    else if (k === 's') { S.noiseAt(t, 0.16, v * 0.5, 'bandpass', 1800, 0.7, out); const g = S.gain(out, 0); S.env(g, t, 0.002, v * 0.35, 0.1); S.osc('triangle', 210, t, t + 0.15, g); }
    else if (k === 'h') S.noiseAt(t, 0.04, v * 0.3, 'highpass', 8000, 0, out);
    else if (k === 'o') S.noiseAt(t, 0.22, v * 0.22, 'highpass', 7000, 0, out);
    else if (k === 'm') { const g = S.gain(out, 0); S.env(g, t, 0.001, v * 0.7, 0.09); S.osc('sine', 1050, t, t + 0.12, g); S.osc('sine', 1650, t, t + 0.1, S.gain(g, 0.3)); } // mõ gỗ
    else if (k === 'c') S.noiseAt(t, 0.5, v * 0.18, 'bandpass', 5000, 1.5, out); // chũm chọe nhỏ
    else if (k === 'x') S.noiseAt(t, 0.05, v * 0.16, 'bandpass', 6000, 2, out); // lắc
  },

  // ===== sáng tác bài nhạc từ thông số =====
  TRACKS: {
    title:   { bpm: 88,  root: 62, sc: 'maj', prog: ['0M', '9m', '5M', '7M'], lead: 'dan',   lv: 0.11, pad: 0.035, bass: 'root',  drums: 'soft', dens: 0.45, seed: 11 },
    day:     { bpm: 116, root: 65, sc: 'maj', prog: ['0M', '5M', '9m', '7M'], lead: 'pluck', lv: 0.1,  pad: 0.025, bass: 'pulse', drums: 'pop',  dens: 0.6,  seed: 23 },
    busy:    { bpm: 124, root: 67, sc: 'maj', prog: ['0M', '7M', '9m', '5M'], lead: 'pluck', lv: 0.1,  pad: 0.022, bass: 'walk',  drums: 'four', dens: 0.65, seed: 37 },
    calm:    { bpm: 96,  root: 64, sc: 'maj', prog: ['0M', '4m', '5M', '7M'], lead: 'flute', lv: 0.08, pad: 0.03,  bass: 'root',  drums: 'soft', dens: 0.45, seed: 41 },
    rain:    { bpm: 78,  root: 60, sc: 'maj', prog: ['9m', '5M', '0M', '7M'], lead: 'keys',  lv: 0.1,  pad: 0.03,  bass: 'root',  drums: 'none', dens: 0.4,  seed: 53 },
    night:   { bpm: 92,  root: 62, sc: 'min', prog: ['0m', '8M', '3M', '10M'], lead: 'keys', lv: 0.1,  pad: 0.03,  bass: 'pulse', drums: 'lofi', dens: 0.5,  seed: 67, swing: 0.18 },
    tet:     { bpm: 126, root: 67, sc: 'maj', prog: ['0M', '5M', '7M', '0M'], lead: 'bell',  lv: 0.08, lead2: 'dan', pad: 0.02, bass: 'walk', drums: 'tet', dens: 0.7, seed: 79 },
    festival:{ bpm: 128, root: 65, sc: 'maj', prog: ['0M', '9m', '5M', '7M'], lead: 'pluck', lv: 0.1,  pad: 0.02,  bass: 'walk',  drums: 'four', dens: 0.75, seed: 83 },
    broken:  { bpm: 70,  root: 57, sc: 'min', prog: ['0m', '8M', '5m', '7m'], lead: 'dan',   lv: 0.1,  pad: 0.035, bass: 'root',  drums: 'none', dens: 0.35, seed: 97 },
    shop:    { bpm: 104, root: 64, sc: 'min', prog: ['0m', '8M', '10M', '7m'], lead: 'synth', lv: 0.05, pad: 0.025, bass: 'pulse', drums: 'four', dens: 0.55, seed: 101, arp: true },
    story:   { bpm: 76,  root: 62, sc: 'maj', prog: ['0M', '7M', '9m', '5M'], lead: 'flute', lv: 0.08, pad: 0.035, bass: 'root',  drums: 'none', dens: 0.4,  seed: 113 },
    choice:  { bpm: 84,  root: 57, sc: 'min', prog: ['0m', '5m', '8M', '7M'], lead: 'keys',  lv: 0.08, pad: 0.04,  bass: 'pulse', drums: 'none', dens: 0.3,  seed: 127 },
    ending:  { bpm: 82,  root: 60, sc: 'maj', prog: ['0M', '9m', '5M', '7M'], lead: 'dan',   lv: 0.11, lead2: 'bell', pad: 0.04, bass: 'root', drums: 'soft', dens: 0.5, seed: 131 }
  },
  DRUMS: {
    pop:  { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    four: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', x: 'xxxxxxxxxxxxxxxx' },
    lofi: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    soft: { k: 'x.......x.......', x: '..x...x...x...x.' },
    tet:  { k: 'x.......x.......', m: 'x..x..x.x..x..x.', c: '....x.......x...', x: 'x.x.x.x.x.x.x.x.' },
    none: {}
  },
  compose(name) {
    const d = this.TRACKS[name]; if (!d) return null;
    let s = d.seed * 9301 + 49297;
    const R = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
    const SC = d.sc === 'maj' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
    const deg = i => d.root + SC[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
    const chords = d.prog.map(c => { const r = parseInt(c), q = c.slice(-1); return { r, pcs: [r, r + (q === 'M' ? 4 : 3), r + 7].map(x => x % 12) }; });
    const isCT = (m, ch) => ch.pcs.includes(((m - d.root) % 12 + 12) % 12);
    // mẫu nhịp cho mỗi ô nhịp (vị trí bước, độ dài)
    const RH = [
      [[0, 4], [4, 2], [6, 2], [8, 6], [14, 2]],
      [[0, 3], [3, 3], [6, 2], [8, 4], [12, 4]],
      [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
      [[0, 6], [6, 2], [8, 8]],
      [[2, 2], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 4], [6, 2], [8, 2], [10, 2], [12, 4]],
      [[0, 8], [8, 4], [12, 4]],
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]]
    ];
    const pickRH = () => { const pool = d.dens < 0.4 ? [3, 6, 1] : d.dens < 0.6 ? [0, 1, 3, 5, 6] : [0, 1, 2, 4, 5, 7]; return RH[pool[Math.floor(R() * pool.length)]]; };
    let cur = 7;
    const bar = (ci, cad) => {
      const ch = chords[ci], rh = cad ? [[0, 4], [4, 4], [8, 8]] : pickRH(), notes = [];
      rh.forEach(([p, l], j) => {
        if (cad && j === rh.length - 1) { // về chủ âm
          let best = 5; for (let k = 3; k <= 12; k++) if (deg(k) % 12 === d.root % 12 && Math.abs(k - cur) < Math.abs(best - cur)) best = k; cur = best;
        } else {
          cur += [-2, -1, -1, 1, 1, 2, 0, -3, 3][Math.floor(R() * 9)];
          cur = Math.max(4, Math.min(13, cur));
          if (p % 8 === 0) { // phách mạnh: ưu tiên nốt của hợp âm
            for (const k of [0, 1, -1, 2, -2]) if (isCT(deg(cur + k), ch)) { cur += k; break; }
          }
        }
        notes.push({ p, l, m: deg(cur) });
      });
      return notes;
    };
    const A = [0, 1, 2, 3].map(i => bar(i, false));
    const B3 = bar(2, false), B4 = bar(3, true);
    const C = [0, 1, 2, 3].map(i => bar(i, false)); // đoạn hai, chơi bằng nhạc cụ phụ nếu có
    const mel = [A[0], A[1], A[2], A[3], A[0], A[1], B3, B4, C[0], C[1], C[2], C[3], A[0], A[1], B3, B4];
    return { d, chords, mel, bars: mel.length, dr: this.DRUMS[d.drums] || {} };
  },
  setMusic(name) {
    if (!this.ac || name === this.trackName) return;
    this.trackName = name;
    const t = this.ac.currentTime;
    if (this.trackGain) { const old = this.trackGain; old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 0.7); setTimeout(() => old.disconnect(), 2500); }
    this.track = name ? this.compose(name) : null;
    this.trackGain = this.gain(this.musBus, 0);
    this.trackGain.gain.setValueAtTime(0, t + 0.3); this.trackGain.gain.linearRampToValueAtTime(1, t + 1.2);
    this.step = 0; this.nextT = t + 0.35;
  },
  playStep(st, t) {
    const tr = this.track; if (!tr) return;
    const d = tr.d, sd = 60 / d.bpm / 4, b = Math.floor(st / 16) % tr.bars, p = st % 16, out = this.trackGain;
    const ch = tr.chords[b % 4], rootM = d.root + ch.r;
    const second = b >= 8 && b < 12;
    // giai điệu
    tr.mel[b].forEach(n => {
      if (n.p !== p) return;
      const ins = this.inst[second && d.lead2 ? d.lead2 : d.lead];
      ins(this, n.m, t, n.l * sd * 0.95, d.lv, out);
    });
    // hợp âm nền
    if (d.pad && p === 0) this.inst.pad(this, [0, 1, 2].map(i => rootM - 12 + [0, ch.pcs.includes((ch.r + 4) % 12) ? 4 : 3, 7][i]), t, 16 * sd, d.pad, out);
    // rải hợp âm (ReMarket)
    if (d.arp && p % 2 === 0) { const ar = [0, 7, 12, ch.pcs.includes((ch.r + 4) % 12) ? 16 : 15]; this.inst.synth(this, rootM + ar[(p / 2) % 4], t, sd * 1.5, d.lv * 0.6, out); }
    // bè trầm
    const bp = { root: { 0: [0, 8], 8: [0, 8] }, pulse: { 0: [0, 3], 6: [0, 2], 8: [7, 3], 14: [12, 2] }, walk: { 0: [0, 4], 4: [7, 4], 8: [12, 4], 12: [7, 4] } }[d.bass];
    if (bp && bp[p]) this.inst.bass(this, rootM - 24 + bp[p][0], t, bp[p][1] * sd, 0.12, out);
    // trống (đoạn cuối bài nghỉ trống ở ô nhịp đầu cho có điểm nhấn)
    const dv = { pop: 0.5, four: 0.5, lofi: 0.4, soft: 0.3, tet: 0.5 }[d.drums] || 0;
    if (dv) Object.keys(tr.dr).forEach(k => { if (tr.dr[k][p] === 'x') this.drum(k, t, dv * (k === 'h' && p % 4 ? 0.6 : 1), out); });
    if (d.drums === 'tet' && p === 0 && b % 4 === 0) this.drum('c', t, 0.7, out);
  },
  pump() {
    if (!this.ac) return;
    const now = this.ac.currentTime;
    if (this.nextT < now - 0.5) this.nextT = now + 0.05; // tab bị ẩn lâu
    while (this.nextT < now + 0.12) {
      if (this.musicOn() && this.track) this.playStep(this.step, this.nextT);
      const tr = this.track, sd = tr ? 60 / tr.d.bpm / 4 : 0.13, sw = tr && tr.d.swing ? tr.d.swing : 0;
      this.nextT += sd * (this.step % 2 === 0 ? 1 + sw : 1 - sw);
      this.step++;
    }
    this.ambTick(0.025);
  },

  // ===== âm thanh môi trường =====
  AMB: {
    hem: ['street', 'birds'], school: ['street', 'birds', 'kids'], site: ['street', 'clank'], market: ['crowd', 'street'],
    bus: ['street', 'horns'], rain: ['rain'], hospital: ['street'], night: ['crowd', 'crickets'], tourist: ['crowd', 'street'],
    tet: ['crowd', 'crackers'], broken: ['wind'], festival: ['crowd', 'crowd2'], home: ['birds', 'leaves'], title: ['street', 'birds']
  },
  setAmbient(name) {
    if (!this.ac || name === this.ambName) return;
    this.ambName = name;
    const t = this.ac.currentTime;
    if (this.amb) { const old = this.amb; old.g.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => { old.srcs.forEach(s => { try { s.stop(); } catch (e) { } }); old.g.disconnect(); }, 2000); }
    this.amb = null;
    const set = this.AMB[name]; if (!set) return;
    const g = this.gain(this.ambBus, 0); g.gain.setTargetAtTime(1, t + 0.3, 0.5);
    const A = this.amb = { g, set, srcs: [], ev: {} };
    const loop = (ftype, f, q, v, lfoF, lfoD) => {
      const src = this.ac.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const fl = this.ac.createBiquadFilter(); fl.type = ftype; fl.frequency.value = f; if (q) fl.Q.value = q;
      const lg = this.gain(g, v); src.connect(fl); fl.connect(lg); src.start(t, Math.random());
      if (lfoF) { const l = this.ac.createOscillator(); l.frequency.value = lfoF; const ld = this.ac.createGain(); ld.gain.value = v * lfoD; l.connect(ld); ld.connect(lg.gain); l.start(t); A.srcs.push(l); }
      A.srcs.push(src);
    };
    set.forEach(k => {
      if (k === 'street') loop('lowpass', 380, 0, 0.05, 0.07, 0.5);
      if (k === 'crowd') loop('bandpass', 650, 0.9, 0.04, 0.3, 0.4);
      if (k === 'crowd2') loop('bandpass', 1100, 1.2, 0.025, 0.5, 0.5);
      if (k === 'rain') { loop('highpass', 900, 0, 0.05, 0.1, 0.3); loop('lowpass', 500, 0, 0.05); }
      if (k === 'wind') loop('bandpass', 400, 2.5, 0.05, 0.12, 0.8);
      if (k === 'leaves') loop('highpass', 3000, 0, 0.008, 0.2, 0.8);
    });
  },
  ambTick(dt) {
    const A = this.amb; if (!A || this.muted) return;
    const t = this.ac.currentTime, o = A.g, S = this;
    const chance = (k, per) => { A.ev[k] = (A.ev[k] || per * Math.random()) - dt; if (A.ev[k] <= 0) { A.ev[k] = per * (0.5 + Math.random()); return true; } return false; };
    A.set.forEach(k => {
      if (k === 'birds' && chance(k, 5)) { // chim hót
        const n = 2 + Math.floor(Math.random() * 4), base = 2800 + Math.random() * 1800;
        for (let i = 0; i < n; i++) { const tt = t + i * 0.11, g = S.gain(o, 0); S.env(g, tt, 0.01, 0.012, 0.08); const os = S.osc('sine', base, tt, tt + 0.12, g); os.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), tt + 0.07); }
      }
      if (k === 'crickets' && chance(k, 2.2)) { // dế kêu
        const f = 4300 + Math.random() * 600;
        for (let i = 0; i < 4; i++) { const tt = t + i * 0.06, g = S.gain(o, 0); S.env(g, tt, 0.005, 0.006, 0.04); S.osc('sine', f, tt, tt + 0.06, g); }
      }
      if ((k === 'street' && chance('bike', 9)) || (k === 'horns' && chance('bike2', 5))) { // xe máy chạy ngang
        S.noiseAt(t, 2.2, 0.035, 'bandpass', 160, 3, o, 420);
        const g = S.gain(o, 0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.012, t + 1); g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
        const os = S.osc('sawtooth', 70, t, t + 2.3, g); os.frequency.linearRampToValueAtTime(95, t + 1); os.frequency.linearRampToValueAtTime(60, t + 2.2);
      }
      if ((k === 'street' && chance('horn', 20)) || (k === 'horns' && chance('horn2', 7))) { // còi xe "bíp bíp"
        const f = 380 + Math.random() * 200, d0 = t + 0.6;
        [0, 0.18].forEach(dd => { const g = S.gain(o, 0); S.env(g, d0 + dd, 0.01, 0.01, 0.12); S.osc('square', f, d0 + dd, d0 + dd + 0.14, g); S.osc('square', f * 1.26, d0 + dd, d0 + dd + 0.14, g); });
      }
      if (k === 'clank' && chance(k, 3.5)) { const f = 600 + Math.random() * 900, g = S.gain(o, 0); S.env(g, t, 0.001, 0.015, 0.3); S.osc('square', f, t, t + 0.3, g); S.osc('sine', f * 2.7, t, t + 0.2, g); }
      if (k === 'kids' && chance(k, 6)) { const f = 600 + Math.random() * 300, g = S.gain(o, 0); S.env(g, t, 0.02, 0.006, 0.25); const os = S.osc('triangle', f, t, t + 0.3, g); os.frequency.linearRampToValueAtTime(f * 1.4, t + 0.12); os.frequency.linearRampToValueAtTime(f * 1.1, t + 0.25); }
      if (k === 'crackers' && chance(k, 9)) { // pháo nổ lách tách
        const n = 6 + Math.floor(Math.random() * 10);
        for (let i = 0; i < n; i++) S.noiseAt(t + i * (0.05 + Math.random() * 0.06), 0.05, 0.05, 'highpass', 1200, 0, o);
      }
      if (k === 'rain' && chance('thunder', 25)) S.noiseAt(t, 2.5, 0.06, 'lowpass', 220, 0, o, 60);
    });
  }
};
