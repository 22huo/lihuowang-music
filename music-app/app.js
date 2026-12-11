/**
 * 李火旺 · 本地音乐 — PWA 应用逻辑（完全离线）
 * 本地上传 -> Core 解析元数据 -> Store(IndexedDB) 持久化音频 Blob -> 本地播放。
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.Core, Store = window.Store;
  if (!C || !Store) throw new Error('Core / Store 未加载');
  // 确认/输入封装：始终实时查找，测试中可注入桩实现，浏览器里走原生对话框。
  const winConfirm = msg => (typeof window !== 'undefined' && typeof window.confirm === 'function') ? window.confirm(msg) : true;
  const winPrompt = (msg, def) => (typeof window !== 'undefined' && typeof window.prompt === 'function') ? window.prompt(msg, def) : null;
  // 根元素 class / 自定义属性的安全封装（测试桩的 documentElement 可能没有 classList/dataset）
  function rootClass(name, on) {
    try { const el = document.documentElement; if (el && el.classList) el.classList.toggle(name, !!on); } catch (e) {}
  }
  function rootData(k, v) {
    try { const el = document.documentElement; if (el && el.dataset) el.dataset[k] = v; } catch (e) {}
  }

  const THEMES = [
    { name: '雾蓝藕粉', blue: '#8FB8DE', blueL: '#B8D0E8', blueD: '#76A5D1', blueSoft: 'rgba(143,184,222,.16)', pink: '#E0B5C0', pinkL: '#EED2D9', pinkD: '#D19AA7', pinkSoft: 'rgba(224,181,192,.18)', c1: '#EEF3F9', c2: '#F6F0F4', c3: '#EDF2F8' },
    { name: '天青浅樱', blue: '#9CC3D6', blueL: '#C4DDE7', blueD: '#7EA9BF', blueSoft: 'rgba(156,195,214,.17)', pink: '#E6BFC8', pinkL: '#F2D9DF', pinkD: '#D19DA9', pinkSoft: 'rgba(230,191,200,.18)', c1: '#EEF5F7', c2: '#F7F0F3', c3: '#EDF3F6' },
    { name: '灰蓝豆沙', blue: '#8FA9C0', blueL: '#BCCBD8', blueD: '#728DA6', blueSoft: 'rgba(143,169,192,.16)', pink: '#DBB3AE', pinkL: '#EBD2CE', pinkD: '#C6948E', pinkSoft: 'rgba(219,179,174,.18)', c1: '#EEF1F6', c2: '#F6F1EF', c3: '#EDF0F5' },
    { name: '藕荷烟紫', blue: '#A3B2D4', blueL: '#C9D2E6', blueD: '#8494BC', blueSoft: 'rgba(163,178,212,.16)', pink: '#DDB9CC', pinkL: '#EED6E2', pinkD: '#C296AE', pinkSoft: 'rgba(221,185,204,.18)', c1: '#F1F0F8', c2: '#F7F1F6', c3: '#F0EFF7' },
    { name: '海盐奶杏', blue: '#93BFC0', blueL: '#BEDADB', blueD: '#75A6A6', blueSoft: 'rgba(147,191,192,.17)', pink: '#DEB9A6', pinkL: '#F0D6C8', pinkD: '#C6937D', pinkSoft: 'rgba(222,185,166,.18)', c1: '#EDF5F5', c2: '#F7F1EC', c3: '#EDF3F3' },
    { name: '薄荷青柠', blue: '#87C7B0', blueL: '#B9E1D2', blueD: '#5FA98E', blueSoft: 'rgba(135,199,176,.17)', pink: '#D6C79A', pinkL: '#EAE1C4', pinkD: '#B7A46A', pinkSoft: 'rgba(214,199,154,.18)', c1: '#EDF6F1', c2: '#F6F4EA', c3: '#EDF4F0' },
    { name: '暖阳蜜橘', blue: '#E8B48A', blueL: '#F2D4B8', blueD: '#CE9063', blueSoft: 'rgba(232,180,138,.18)', pink: '#D99AA8', pinkL: '#EED0D6', pinkD: '#BC7183', pinkSoft: 'rgba(217,154,168,.18)', c1: '#FBF3EC', c2: '#F8EFF1', c3: '#FAF2EC' },
    { name: '深海靛蓝', blue: '#7C93C9', blueL: '#ADBDE0', blueD: '#5B74B2', blueSoft: 'rgba(124,147,201,.17)', pink: '#A68FC4', pinkL: '#CDBBDD', pinkD: '#8369A8', pinkSoft: 'rgba(166,143,196,.18)', c1: '#EDF0F8', c2: '#F2EEF8', c3: '#ECF0F7' },
    { name: '玫瑰豆沙', blue: '#C99AAE', blueL: '#E0BDC9', blueD: '#AC728A', blueSoft: 'rgba(201,154,174,.17)', pink: '#D4A0A0', pinkL: '#EBC9C9', pinkD: '#B87878', pinkSoft: 'rgba(212,160,160,.18)', c1: '#F8F0F2', c2: '#F8EFEF', c3: '#F6EFF2' },
    { name: '雾松墨绿', blue: '#8FB8A6', blueL: '#BCD4C8', blueD: '#6D9C87', blueSoft: 'rgba(143,184,166,.17)', pink: '#B7B79B', pinkL: '#D6D6BE', pinkD: '#93936F', pinkSoft: 'rgba(183,183,155,.18)', c1: '#EEF4F0', c2: '#F4F4EB', c3: '#EDF3EF' }
  ];
  const FONTS = [
    { name: '现代黑体', v: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
    { name: '典雅宋体', v: '"Songti SC","SimSun",serif' },
    { name: '文艺楷体', v: '"Kaiti SC","KaiTi",serif' },
    { name: '圆润字体', v: '"Yuanti SC","Microsoft YaHei UI",sans-serif' },
    { name: '手写行楷', v: '"STXingkai","Xingkai SC","Kaiti SC",cursive' },
    { name: '古典隶书', v: '"LiSu","STLiti","SimLi",serif' },
    { name: '雅黑细体', v: '"Microsoft YaHei Light","PingFang SC","Helvetica Neue",sans-serif' },
    { name: '英文衬线', v: 'Georgia,"Times New Roman","Songti SC",serif' },
    { name: '等宽代码', v: '"SF Mono","Consolas","Menlo","Courier New",monospace' },
    { name: '圆黑幼圆', v: '"YouYuan","Yuanti SC","Microsoft YaHei",sans-serif' }
  ];
  const DEMO_ALBUMS = [
    { name: '城市夜行', c1: '#8FB8DE', c2: '#B8D0E8' }, { name: '海岸线', c1: '#93BFC0', c2: '#BEDADB' },
    { name: '未完成的夏天', c1: '#E0B5C0', c2: '#EED2D9' }, { name: '凌晨四点', c1: '#A3B2D4', c2: '#C9D2E6' },
    { name: 'Midnight Echo', c1: '#7C93C9', c2: '#A68FC4' }, { name: 'Golden Hour', c1: '#E8B48A', c2: '#D99AA8' }
  ];
  const PERSONAS = [
    { name: '墨客', glyph: '李', motif: 'ink' },
    { name: '焰心', glyph: '火', motif: 'flame' },
    { name: '星野', glyph: '旺', motif: 'star' },
    { name: '律动', glyph: '♪', motif: 'beat' },
    { name: '花间', glyph: '花', motif: 'bloom' },
    { name: '极简', glyph: '李', motif: 'mono' }
  ];
  const state = {
    view: 'library', filter: 'all', grid: false, q: '', sort: 'recent',
    idx: 0, playing: false, playMode: 'loop', vol: 70, pos: 0,
    theme: 0, font: 0, colorMode: 'theme', persona: 0,
    local: [], demo: demoTracks(), playlists: [], albums: []
  };
  const audio = new Audio();
  audio.volume = state.vol / 100;
  let simTimer = null, deferredPrompt = null;
  const mood = { raf: 0, t: 0, h1: 208, h2: 338, energy: 0, beat: 0 };

  function demoTracks() {
    return [
      { id: 'd1', title: '霓虹雨', artist: '林间电台', album: '城市夜行', format: 'MP3', dur: 224, plays: 128, fav: true },
      { id: 'd2', title: '海岸线以西', artist: '夏日邮局', album: '海岸线', format: 'FLAC', dur: 198, plays: 96, fav: false },
      { id: 'd3', title: '旧房间', artist: '陈默', album: '海岸线', format: 'MP3', dur: 251, plays: 74, fav: false },
      { id: 'd4', title: '凌晨四点', artist: '纸飞机乐队', album: '凌晨四点', format: 'WAV', dur: 302, plays: 51, fav: true },
      { id: 'd5', title: '未完成的夏天', artist: '玻璃尘埃', album: '未完成的夏天', format: 'FLAC', dur: 186, plays: 143, fav: false },
      { id: 'd6', title: '失重', artist: '低空飞行', album: '凌晨四点', format: 'MP3', dur: 275, plays: 88, fav: true },
      { id: 'd7', title: 'Midnight Echo', artist: 'The Paper Kites', album: 'Midnight Echo', format: 'MP3', dur: 243, plays: 112, fav: false },
      { id: 'd8', title: 'Golden Hour', artist: 'JVKE', album: 'Golden Hour', format: 'FLAC', dur: 201, plays: 167, fav: true },
      { id: 'd9', title: 'Ocean Eyes', artist: 'Billie Eilish', album: 'Midnight Echo', format: 'MP3', dur: 209, plays: 95, fav: false }
    ];
  }
  const all = () => state.local.concat(state.demo);
  const fmt = C.formatTime;
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function grad(seed) { return C.coverGradient(seed); }
  function coverFor(t) { const al = DEMO_ALBUMS.find(a => a.name === t.album); return al ? `linear-gradient(135deg,${al.c1},${al.c2})` : grad(t.title || t.fileName || t.id); }

  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); }

  // ===== 音频律动可视化：Web Audio 真实频谱 + CSS 动画兜底，全程本地 =====
  const viz = { ctx: null, analyser: null, source: null, freq: null, raf: 0, canvas: null, c2d: null, mode: 'off', peak: 0, bassAvg: 0, level: 0 };

  function vizInitAudio() {
    if (viz.analyser) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      viz.ctx = new AC();
      viz.source = viz.ctx.createMediaElementSource(audio);
      viz.analyser = viz.ctx.createAnalyser();
      viz.analyser.fftSize = 256;
      viz.analyser.smoothingTimeConstant = 0.72;
      viz.freq = new Uint8Array(viz.analyser.frequencyBinCount);
      viz.source.connect(viz.analyser);
      viz.analyser.connect(viz.ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function colorPair() {
    if (state.colorMode === 'emotion') return [`hsl(${mood.h1.toFixed(0)} 60% 72%)`, `hsl(${mood.h2.toFixed(0)} 62% 76%)`];
    const th = THEMES[state.theme] || THEMES[0];
    return [th.blue, th.pink];
  }

  function vizDraw() {
    viz.raf = (typeof window.requestAnimationFrame === 'function') ? window.requestAnimationFrame(vizDraw) : 0;
    const cv = viz.canvas, c = viz.c2d;
    if (!cv || !c || !viz.analyser || !viz.freq) return;
    const w = cv.width || 320, h = cv.height || 104;
    if (typeof c.clearRect === 'function') c.clearRect(0, 0, w, h);
    viz.analyser.getByteFrequencyData(viz.freq);
    const f = viz.freq, n = f.length;

    // 节拍检测：低频（前 20%）能量相对连续均值的突增 → 触发脉冲
    const bn = Math.max(2, Math.floor(n * 0.2));
    let bass = 0, all = 0;
    for (let i = 0; i < n; i++) { all += f[i]; if (i < bn) bass += f[i]; }
    bass /= bn; all /= n;
    viz.level = all / 255;
    viz.bassAvg = viz.bassAvg * 0.88 + bass * 0.12;
    if (bass > viz.bassAvg * 1.28 && bass > 24) viz.peak = 1;
    else viz.peak *= 0.88;
    const beat = viz.peak;

    const [c1, c2] = colorPair();
    const half = h * 0.56;                       // 上半为柱，下半为镜像倒影
    const bars = 40, gap = 2.5, bw = (w - gap * (bars - 1)) / bars;
    const span = Math.max(1, Math.floor(n * 0.62));
    const baseGrad = (typeof c.createLinearGradient === 'function')
      ? (() => { const g = c.createLinearGradient(0, half, 0, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; })()
      : null;

    for (let i = 0; i < bars; i++) {
      const v = (f[Math.floor(i * span / bars)] || 0) / 255;
      const bh = Math.max(2.5, v * (half - 8) * (1 + beat * 0.35));
      const x = i * (bw + gap), y = half - bh;
      const r = Math.min(3, bw / 2);
      c.fillStyle = baseGrad || c1;
      if (typeof c.shadowBlur === 'number') { c.shadowBlur = 6 + beat * 14; c.shadowColor = c2; }
      if (typeof c.beginPath === 'function' && typeof c.roundRect === 'function') {
        c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill();
      } else if (typeof c.fillRect === 'function') c.fillRect(x, y, bw, bh);
      // 倒影（更淡、渐隐）
      if (typeof c.globalAlpha === 'number') c.globalAlpha = 0.22;
      if (typeof c.beginPath === 'function' && typeof c.roundRect === 'function') {
        c.beginPath(); c.roundRect(x, h - bh * 0.5, bw, bh * 0.5, r); c.fill();
      } else if (typeof c.fillRect === 'function') c.fillRect(x, h - bh * 0.5, bw, bh * 0.5);
      if (typeof c.globalAlpha === 'number') c.globalAlpha = 1;
    }
    if (typeof c.shadowBlur === 'number') c.shadowBlur = 0;
    if (typeof c.textAlign === 'string') {
      c.globalAlpha = 0.06 + beat * 0.22;
      c.fillStyle = c2;
      c.beginPath(); c.arc(w / 2, half, half * (0.5 + beat * 0.4), 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
    // 同步给封面/律动容器的脉冲（设在 dock 上，舞台与封面共同继承）
    const box = $('lyric');
    if (box) box.style.setProperty('--beat', beat.toFixed(2));
    const dock = $('dock');
    if (dock) dock.style.setProperty('--beat', beat.toFixed(2));
    mood.beat = beat;
  }

  function vizStopRaf() {
    if (viz.raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(viz.raf);
    viz.raf = 0;
  }
  function vizSizeCanvas(cv) {
    try {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(120, Math.round((cv.clientWidth || cv.width || 320) * dpr));
      const h = Math.max(60, Math.round((cv.clientHeight || cv.height || 104) * dpr));
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
    } catch (e) {}
  }
  function vizStart(realAudio) {
    const box = $('lyric'); if (!box) return 'off';
    const cv = $('vizCanvas');
    let live = false;
    if (realAudio && cv && typeof cv.getContext === 'function' && typeof window.requestAnimationFrame === 'function') {
      try {
        viz.canvas = cv; viz.c2d = cv.getContext('2d');
        if (viz.c2d && vizInitAudio()) { live = true; vizSizeCanvas(cv); }
      } catch (e) { live = false; }
    }
    if (live) {
      viz.mode = 'live';
      box.classList.add('live'); box.classList.remove('playing');
      if (viz.ctx && viz.ctx.state === 'suspended' && typeof viz.ctx.resume === 'function') { const p = viz.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      if (!viz.raf) vizDraw();
    } else {
      viz.mode = 'css'; vizStopRaf();
      box.classList.remove('live'); box.classList.add('playing');
    }
    return viz.mode;
  }
  function vizStop() {
    vizStopRaf(); viz.peak = 0;
    const box = $('lyric'); if (box) { box.classList.remove('playing'); box.style.setProperty('--beat', '0'); }
    const dock = $('dock'); if (dock) dock.style.setProperty('--beat', '0');
  }
  function vizUpdate() {
    const t = all()[state.idx], box = $('lyric');
    if (box) box.classList.toggle('has-track', !!t);
    if (!state.playing || !t) { vizStop(); return; }
    vizStart(!!t.url);
  }

  function applyTheme() {
    const t = THEMES[state.theme], s = document.documentElement.style;
    const map = { '--blue': t.blue, '--blue-l': t.blueL, '--blue-d': t.blueD, '--blue-soft': t.blueSoft, '--pink': t.pink, '--pink-l': t.pinkL, '--pink-d': t.pinkD, '--pink-soft': t.pinkSoft, '--c1': t.c1, '--c2': t.c2, '--c3': t.c3 };
    for (const k in map) s.setProperty(k, map[k]);
    rootClass('emotion', state.colorMode === 'emotion');
  }
  function applyFont() { document.documentElement.style.setProperty('--font', FONTS[state.font].v); }

  // ===== 情绪配色：静默时缓慢流动，播放时随低频能量/频谱中心实时渐变（低饱和） =====
  function setMoodVars(h1, h2) {
    const s = document.documentElement.style;
    s.setProperty('--blue', `hsl(${h1} 46% 74%)`);
    s.setProperty('--blue-l', `hsl(${h1} 50% 84%)`);
    s.setProperty('--blue-d', `hsl(${h1} 44% 62%)`);
    s.setProperty('--blue-soft', `hsla(${h1} 50% 74% / .16)`);
    s.setProperty('--pink', `hsl(${h2} 48% 78%)`);
    s.setProperty('--pink-l', `hsl(${h2} 52% 87%)`);
    s.setProperty('--pink-d', `hsl(${h2} 46% 66%)`);
    s.setProperty('--pink-soft', `hsla(${h2} 50% 78% / .18)`);
    s.setProperty('--c1', `hsl(${h1} 38% 96%)`);
    s.setProperty('--c2', `hsl(${h2} 38% 96%)`);
    s.setProperty('--c3', `hsl(${h1} 34% 96%)`);
  }
  function emotionTick() {
    if (state.colorMode !== 'emotion') { mood.raf = 0; return; }
    mood.raf = (typeof window.requestAnimationFrame === 'function') ? window.requestAnimationFrame(emotionTick) : 0;
    mood.t += 0.016;
    let h1, h2;
    if (viz.analyser && viz.freq) {
      viz.analyser.getByteFrequencyData(viz.freq);
      const n = viz.freq.length, bn = Math.max(1, Math.floor(n * 0.25));
      let all = 0, low = 0;
      for (let i = 0; i < n; i++) { all += viz.freq[i]; if (i < bn) low += viz.freq[i]; }
      all /= n * 255; low /= bn * 255;
      mood.energy = Math.min(1, all * 1.7);
      h1 = 192 + low * 86 + Math.sin(mood.t * 0.55) * 18;
      h2 = h1 + 118 + all * 70;
    } else {
      h1 = 200 + Math.sin(mood.t * 0.22) * 46;
      h2 = h1 + 128 + Math.sin(mood.t * 0.33) * 26;
      mood.energy = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(mood.t * 0.9));
    }
    mood.h1 = ((h1 % 360) + 360) % 360;
    mood.h2 = ((h2 % 360) + 360) % 360;
    setMoodVars(mood.h1.toFixed(1), mood.h2.toFixed(1));
  }
  function startEmotion() {
    if (mood.raf || typeof window.requestAnimationFrame !== 'function') return;
    emotionTick();
  }
  function stopEmotion() { if (mood.raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(mood.raf); mood.raf = 0; }
  function setColorMode(mode) {
    state.colorMode = mode === 'emotion' ? 'emotion' : 'theme';
    rootClass('emotion', state.colorMode === 'emotion');
    if (state.colorMode === 'emotion') startEmotion();
    else { stopEmotion(); applyTheme(); }
    const mb = $('moodBtn'); if (mb) mb.classList.toggle('on', state.colorMode === 'emotion');
  }

  // ===== 个性（logo 字形 + 视觉母题），点击循环切换 =====
  function applyPersona() {
    const p = PERSONAS[state.persona] || PERSONAS[0];
    rootData('persona', p.motif);
    try { const l = document.querySelector('.logo'); if (l) l.textContent = p.glyph; } catch (e) {}
    const pb = $('personaBtn'); if (pb) { if (typeof pb.setAttribute === 'function') pb.setAttribute('title', '切换个性 · ' + p.name); else pb.title = '切换个性 · ' + p.name; }
  }

  function savePrefs() {
    try { localStorage.setItem('lm-prefs', JSON.stringify({ theme: state.theme, font: state.font, playMode: state.playMode, colorMode: state.colorMode, persona: state.persona })); } catch (e) {}
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem('lm-settings') || localStorage.getItem('lm-prefs') || '{}');
      if (typeof p.theme === 'number') state.theme = p.theme % THEMES.length;
      if (typeof p.font === 'number') state.font = p.font % FONTS.length;
      if (C.PLAY_MODES.includes(p.playMode)) state.playMode = p.playMode;
      if (p.colorMode === 'emotion') state.colorMode = 'emotion';
      if (typeof p.persona === 'number') state.persona = p.persona % PERSONAS.length;
    } catch (e) {}
  }

  // 从 IndexedDB 恢复本地曲库（音频 Blob 一并恢复）
  function loadLibrary() {
    return Store.allTracks().then(list => {
      state.local = (list || []).map(t => {
        const url = t.blob ? URL.createObjectURL(t.blob) : '';
        Object.assign(t, { url, format: t.format || (t.fileName ? t.fileName.split('.').pop().toUpperCase() : 'MP3'), dur: t.dur || 0, plays: t.plays || 0, fav: !!t.fav });
        return t;
      }).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
      return Promise.all([Store.getPlaylists(), Store.getAlbums(), Store.getMeta('hiddenAlbums')]);
    }).then(([pls, albs, hidden]) => {
      if (pls && pls.length) state.playlists = pls;
      if (albs && albs.length) state.albums = albs;
      state.hiddenAlbums = Array.isArray(hidden) ? hidden : [];
      return Store.getMeta('albumRenames');
    }).then(renames => {
      state.albumRenames = (renames && typeof renames === 'object') ? renames : {};
    })
      .catch(() => {}).then(() => render());
  }

  function tracks() {
    let list = all().slice();
    if (state.view === 'favorites') list = list.filter(t => t.fav);
    if (state.q) { const q = state.q.toLowerCase(); list = list.filter(t => [t.title, t.artist, t.album].some(v => String(v || '').toLowerCase().includes(q))); }
    if (state.filter === 'lossless') list = list.filter(t => /^(FLAC|WAV|APE)$/i.test(t.format || ''));
    if (state.filter === 'chinese') list = list.filter(t => /[\u4e00-\u9fa5]/.test(t.title));
    if (state.filter === 'recent') list = list.slice(0, 6);
    list = C.filterTracks(list, { sort: state.sort === 'plays' ? 'playCount' : state.sort === 'title' ? 'title' : state.sort === 'dur' ? 'duration' : 'added', order: 'desc' });
    return list;
  }

  function statCard(icon, v, l, c) { return `<div class="stat glass"><div class="si" style="background:${c}">${icon}</div><div><div class="sv">${v}</div><div class="sl">${l}</div></div></div>`; }
  function renderList(list) {
    if (!list.length) return `<div class="empty"><b>曲库还是空的</b>点击右上角「导入音乐」或把音频文件拖进来<br/>文件只保存在本机，不会上传</div>`;
    return `<div class="track-head"><div>#</div><div>标题</div><div>艺术家</div><div>专辑</div><div>格式</div><div style="text-align:right">时长</div><div></div><div></div></div>` +
      list.map((t, i) => {
        const realIdx = all().indexOf(t);
        const active = realIdx === state.idx;
        return `<div class="track ${active ? 'active' : ''}" data-play="${realIdx}">
          <div class="tidx">${active && state.playing ? '▶' : String(i + 1).padStart(2, '0')}</div>
          <div class="tmain"><div class="cover" style="background:${coverFor(t)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></div>
            <div style="min-width:0"><div class="tt">${esc(t.title)}${t.url ? ' <span class="q-badge">本地</span>' : ''}</div><div class="ts">${esc(t.artist)}</div></div></div>
          <div class="cell">${esc(t.artist)}</div><div class="cell">${esc(albumName(t.album) || '—')}</div>
          <div><span class="q-badge">${esc(t.format)}</span></div><div class="cell" style="text-align:right">${t.dur ? fmt(t.dur) : '--:--'}</div>
          <div class="heart ${t.fav ? 'on' : ''}" data-fav="${realIdx}">${t.fav ? '♥' : '♡'}</div>
          <div class="del-btn ${t.url ? '' : 'disabled'}" data-del="${realIdx}" title="删除">${t.url ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>' : ''}</div></div>`;
      }).join('');
  }
  function renderContent() {
    const list = tracks();
    let body = '';
    if (state.view === 'playlists') {
      body = state.playlists.length
        ? `<div class="plist">${state.playlists.map(p => `<div class="pl" data-pl="${p.id}"><div class="pa" style="background:linear-gradient(135deg,${p.c1},${p.c2})"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></div><div><div class="pn">${esc(p.name)}</div><div class="pd">${esc(p.desc || '')} · ${(p.trackIds || []).length} 首</div></div></div>`).join('')}</div>`
        : `<div class="empty"><b>还没有歌单</b>导入本地音乐后可在曲库中管理</div>`;
    } else if (state.grid || (state.view === 'library' && state.filter === 'albums')) {
      const albs = dedupAlbums();
      const cnt = name => all().filter(t => albumName(t.album || '未归类') === name).length;
      body = `<div class="album-bar"><button class="album-new" data-newalbum>＋ 新建专辑</button><span class="album-tip">共 ${albs.length} 张专辑</span></div>` +
        `<div class="grid">${albs.map(a => `<div class="card album-card" data-album="${esc(a.name)}"><div class="alb-acts"><div class="edit-album" data-renamealbum="${esc(a.name)}" title="重命名专辑"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20h4L20 8l-4-4L4 16v4zM14 6l4 4"/></svg></div><div class="del-album" data-delalbum="${esc(a.name)}" title="删除专辑"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg></div></div><div class="art" style="background:linear-gradient(135deg,${a.c1},${a.c2})"><svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></div><div class="ct">${esc(a.name)}</div><div class="cs">${esc(a.artist)} · ${cnt(a.name)} 首${a.custom ? ' · 自建' : ''}</div></div>`).join('')}</div>`;
    } else body = renderList(list);
    const totalSec = all().reduce((s, t) => s + (t.dur || 0), 0);
    $('content').innerHTML = `
      <div class="stats">
        ${statCard('♪', state.local.length, '本地曲目', 'linear-gradient(135deg,var(--blue),var(--blue-d))')}
        ${statCard('◉', dedupAlbums().length, '专辑', 'linear-gradient(135deg,var(--blue-l),var(--pink))')}
        ${statCard('♥', all().filter(t => t.fav).length, '我喜欢的', 'linear-gradient(135deg,var(--pink),var(--pink-d))')}
        ${statCard('◷', Math.round(totalSec / 60) + '′', '总时长', 'linear-gradient(135deg,var(--blue),var(--pink))')}
      </div>
      <div class="section glass">
        <div class="sec-head"><h2>${state.view === 'favorites' ? '我喜欢的' : state.view === 'playlists' ? '我的歌单' : '本地曲库'}</h2><span class="more">共 ${list.length} 项</span></div>
        ${state.view === 'playlists' ? '' : `<div class="chips">${[['all', '全部'], ['recent', '最近常听'], ['lossless', '无损'], ['chinese', '华语'], ['albums', '专辑']].map(([id, n]) => `<div class="chip ${state.filter === id ? 'active' : ''}" data-filter="${id}">${n}</div>`).join('')}</div>`}
        ${state.view === 'playlists' ? '' : `<div class="toolbar"><div class="seg"><button class="${!state.grid ? 'active' : ''}" data-mode="list">歌曲</button><button class="${state.grid ? 'active' : ''}" data-mode="grid">专辑</button></div><div class="spacer"></div>
          <select id="sort"><option value="recent">最近添加</option><option value="plays">按播放次数</option><option value="title">按标题</option><option value="dur">按时长</option></select></div>`}
        ${body}
      </div>`;
    const sel = $('sort'); if (sel) { sel.value = state.sort; sel.onchange = e => { state.sort = e.target.value; renderContent(); }; }
  }
  function albumName(n) { const m = state.albumRenames || {}; return m[n] || n; }
  function dedupAlbums() {
    const hidden = (state.hiddenAlbums || []).map(albumName);
    const map = new Map();
    const add = a => {
      if (!a || !a.name) return;
      const name = albumName(a.name);
      if (hidden.includes(name)) return;
      if (!map.has(name)) map.set(name, Object.assign({}, a, { name }));
    };
    DEMO_ALBUMS.forEach(add);
    (state.albums || []).forEach(add);
    all().forEach(t => {
      const base = t.album || '未归类';
      const n = albumName(base);
      if (!map.has(n)) add({ name: base, artist: t.artist || '', c1: '#8FB8DE', c2: '#E0B5C0' });
    });
    return Array.from(map.values());
  }

  function renderPlayer() {
    const list = all(), t = list[state.idx];
    const title = t ? t.title : '还没有曲目', artist = t ? (t.artist + ' · ' + (t.album || '本地音乐')) : '导入本地音乐开始播放';
    $('dockTitle').textContent = title; $('dockArtist').textContent = artist;
    $('miniTitle').textContent = title; $('miniArtist').textContent = artist;
    if (t) { const g = coverFor(t); $('dockCover').style.background = g; $('miniCover').style.background = g; }
    $('dock').classList.toggle('playing', state.playing);
    $('play').innerHTML = state.playing ? pauseIcon() : playIcon();
    $('miniPlay').innerHTML = state.playing ? playIcon(13) : playIcon(13);
    const lyricBox = $('lyric');
    if (lyricBox) lyricBox.classList.toggle('has-track', !!t);
    const dur = t && t.dur ? t.dur : 0;
    $('curTime').textContent = fmt(state.pos); $('durTime').textContent = dur ? fmt(dur) : '--:--';
    const pct = dur ? state.pos / dur * 100 : 0;
    $('progress').value = pct; $('progress').style.setProperty('--pct', pct + '%');
    const volEl = $('volume'); if (volEl) { volEl.value = state.vol; volEl.style.setProperty('--pct', state.vol + '%'); }
    audio.volume = state.vol / 100;
    if ($('modeLabel')) {
      $('modeLabel').textContent = C.PLAY_MODE_LABELS[state.playMode];
      $('modeIcon').textContent = ({ order: '→', loop: '↻', single: '①', shuffle: '⤨' })[state.playMode] || '↻';
      $('shuffle').classList.toggle('on', state.playMode !== 'order');
      $('repeat').classList.toggle('on', state.playMode === 'single');
    }
    const order = (state.playMode === 'shuffle' ? shuffleOrder(list.length, state.idx) : [state.idx, state.idx + 1, state.idx + 2].filter(i => i < list.length)).slice(0, 5);
    $('queueList').innerHTML = order.map(i => { const q = list[i]; return q ? `<div class="qrow ${i === state.idx ? 'on' : ''}" data-q="${i}"><span class="qn">${i + 1}</span><span class="qt">${esc(q.title)}</span><span class="qd">${q.dur ? fmt(q.dur) : '--:--'}</span></div>` : ''; }).join('');
  }
  function shuffleOrder(n, cur) { const r = [cur]; const rest = Array.from({ length: n }, (_, i) => i).filter(i => i !== cur); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } return r.concat(rest); }
  function playIcon(s) { const w = s || 22; return `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`; }
  function pauseIcon() { return `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>`; }

  function render() {
    renderContent(); renderPlayer();
    $('navCount').textContent = all().length;
    $('plCount').textContent = state.playlists.length;
    $('footStat').innerHTML = state.local.length + ' 首本地曲目<br/>本地存储 · 重启保留';
    $('viewTitle').textContent = state.view === 'favorites' ? '我喜欢的' : state.view === 'playlists' ? '我的歌单' : '本地曲库';
    $('viewSub').textContent = state.view === 'library' ? '整理你的本地音乐' : '专属音乐收藏';
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === state.view));
  }

  function startSim() { stopSim(); simTimer = setInterval(() => { const t = all()[state.idx]; state.pos += 1; if (t && t.dur && state.pos >= t.dur) { next(); return; } renderPlayer(); }, 1000); }
  function stopSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }
  function play(i) {
    if (typeof i === 'number') state.idx = i;
    const t = all()[state.idx];
    if (t && t.url) { audio.src = t.url; audio.play().catch(() => {}); stopSim(); }
    else startSim();
    state.playing = true;
    if (t) { t.plays = (t.plays || 0) + 1; if (t.url) Store.putTrack(t).catch(() => {}); }
    vizUpdate();
    renderPlayer();
  }
  function pause() { audio.pause(); stopSim(); state.playing = false; vizStop(); renderPlayer(); }
  function toggle() { state.playing ? pause() : play(); }
  function next() {
    const n = all().length; if (!n) return;
    const i = C.nextIndex(state.playMode, state.idx, n);
    if (i < 0) { pause(); toast('列表已播放完毕'); return; }
    state.pos = 0; play(i); renderContent();
  }
  function prev() {
    const n = all().length; if (!n) return;
    const i = C.prevIndex(state.playMode, state.idx, n);
    state.pos = 0; play(i); renderContent();
  }
  function cycleMode() {
    const modes = C.PLAY_MODES;
    state.playMode = modes[(modes.indexOf(state.playMode) + 1) % modes.length];
    renderPlayer(); savePrefs();
    toast('播放方式：' + C.PLAY_MODE_LABELS[state.playMode]);
  }

  // 本地导入：解析元数据 + 音频 Blob 存 IndexedDB
  function importFiles(files) {
    const arr = Array.from(files || []).filter(f => C.isAudioFile(f.name) || String(f.type || '').startsWith('audio/'));
    if (!arr.length) { toast('没有识别到音频文件'); return Promise.resolve(0); }
    const jobs = arr.map(f => {
      const meta = C.parseFilename(f.name);
      return new Promise(resolve => {
        const probe = new Audio();
        const url = URL.createObjectURL(f);
        let dur = 0, done = false;
        const finish = () => {
          if (done) return; done = true;
          const track = {
            id: C.uniqueId('local'), title: meta.title, artist: meta.artist || '本地音乐',
            album: meta.album || '本地导入', fileName: f.name, format: (f.name.split('.').pop() || 'MP3').toUpperCase(),
            dur, size: f.size, plays: 0, fav: false, addedAt: Date.now(), blob: f, url
          };
          resolve(Store.putTrack(track).then(() => 1).catch(() => 0));
        };
        probe.preload = 'metadata';
        probe.onloadedmetadata = () => { dur = Math.floor(probe.duration) || 0; URL.revokeObjectURL(probe.src); finish(); };
        probe.onerror = finish;
        probe.src = url;
        setTimeout(finish, 2500);
      });
    });
    return Promise.all(jobs).then(counts => {
      const added = counts.reduce((a, b) => a + b, 0);
      return loadLibrary().then(() => { toast('已导入 ' + added + ' 首本地音乐'); return added; });
    });
  }

  function toggleFav(i) {
    const t = all()[i]; if (!t) return;
    t.fav = !t.fav;
    if (t.url) Store.putTrack(t).catch(() => {});
    render(); toast(t.fav ? '已加入我喜欢的' : '已取消喜欢');
  }

  // 删除曲目：仅能删本地导入的曲目；同步清理歌单引用，正在播放则切到下一首。
  function deleteTrack(i) {
    const t = all()[i];
    if (!t) return Promise.resolve(0);
    if (!t.url) { toast('示例曲目不能删除'); return Promise.resolve(0); }
    return Promise.resolve()
      .then(() => { if (t.url) URL.revokeObjectURL(t.url); return Store.deleteTrack(t.id); })
      .then(() => {
        const pos = state.local.indexOf(t);
        if (pos >= 0) state.local.splice(pos, 1);
        state.playlists.forEach(p => { p.trackIds = (p.trackIds || []).filter(id => id !== t.id); Store.putPlaylist(p).catch(() => {}); });
        if (state.idx >= all().length) state.idx = Math.max(0, all().length - 1);
        if (!all().length) { pause(); state.idx = 0; }
        render(); toast('已删除：' + t.title);
        return 1;
      }).catch(() => { toast('删除失败'); return 0; });
  }

  function createAlbum(name) {
    name = String(name || '').trim();
    if (!name) { toast('请输入专辑名称'); return Promise.resolve(null); }
    if (dedupAlbums().some(a => a.name === name)) { toast('已存在同名专辑'); return Promise.resolve(null); }
    const album = { id: C.uniqueId('alb'), name, artist: '自建专辑',
      c1: '#8FB8DE', c2: '#E0B5C0', custom: true, addedAt: Date.now() };
    state.albums.push(album);
    const hidden = (state.hiddenAlbums || []).filter(n => n !== name);
    state.hiddenAlbums = hidden;
    return Promise.all([Store.putAlbum(album), Store.setMeta('hiddenAlbums', hidden)])
      .then(() => { render(); toast('已创建专辑：' + name); return album; })
      .catch(() => { toast('创建失败'); return null; });
  }

  // 删除专辑：自建专辑直接移除；内置/自动生成的专辑加入隐藏列表。
  function deleteAlbum(name) {
    if (!name) return Promise.resolve(0);
    const custom = (state.albums || []).find(a => a.name === name);
    const jobs = [];
    if (custom) {
      state.albums = state.albums.filter(a => a.name !== name);
      jobs.push(Store.deleteAlbum(custom.id));
    }
    const hidden = Array.from(new Set((state.hiddenAlbums || []).concat([name])));
    state.hiddenAlbums = hidden;
    jobs.push(Store.setMeta('hiddenAlbums', hidden));
    return Promise.all(jobs)
      .then(() => { render(); toast('已删除专辑：' + name); return 1; })
      .catch(() => { toast('删除失败'); return 0; });
  }

  // 重命名专辑：记录旧→新映射（持久化，兼容内置示例专辑），并同步迁移曲目归属。
  function renameAlbum(oldName, newName) {
    oldName = String(oldName || ''); newName = String(newName || '').trim();
    if (!newName) { toast('请输入新专辑名'); return Promise.resolve(0); }
    if (newName === oldName) return Promise.resolve(0);
    if (dedupAlbums().some(a => a.name === newName)) { toast('已存在同名专辑'); return Promise.resolve(0); }
    const jobs = [];
    // 记录映射（旧名 → 新名），内置专辑也能正确显示为新名
    state.albumRenames = state.albumRenames || {};
    state.albumRenames[oldName] = newName;
    // 清理历史上的反向映射，避免链式错乱
    Object.keys(state.albumRenames).forEach(k => { if (k !== oldName && state.albumRenames[k] === newName) delete state.albumRenames[k]; });
    jobs.push(Store.setMeta('albumRenames', state.albumRenames));
    // 自建专辑直接改名
    const custom = (state.albums || []).find(a => a.name === oldName || albumName(a.name) === oldName);
    if (custom) { custom.name = newName; jobs.push(Store.putAlbum(custom)); }
    // 曲目归属迁移
    all().forEach(t => {
      const base = t.album || '未归类';
      if (base === oldName || albumName(base) === oldName) {
        t.album = newName;
        if (t.url) jobs.push(Store.putTrack(t));
      }
    });
    // 取消新名的隐藏状态，保留旧名隐藏（若曾隐藏）
    const hidden = (state.hiddenAlbums || []).filter(n => n !== newName);
    state.hiddenAlbums = hidden;
    jobs.push(Store.setMeta('hiddenAlbums', hidden));
    return Promise.all(jobs)
      .then(() => { render(); toast('专辑已改名：' + newName); return 1; })
      .catch(() => { toast('改名失败'); return 0; });
  }

  function openPlayer() {
    $('dock').classList.add('show');
    rootClass('player-open', true);
    const cv = $('vizCanvas');
    if (cv && viz.mode === 'live') vizSizeCanvas(cv);
  }
  function closePlayer() {
    $('dock').classList.remove('show');
    rootClass('player-open', false);
  }

  // 事件绑定
  $('play').onclick = toggle; $('miniPlay').onclick = e => { e.stopPropagation(); toggle(); };
  $('next').onclick = next; $('miniNext').onclick = e => { e.stopPropagation(); next(); };
  $('prev').onclick = prev; $('dockClose').onclick = closePlayer;
  $('mini').onclick = openPlayer;
  $('themeBtn').onclick = () => {
    if (state.colorMode === 'emotion') { setColorMode('theme'); savePrefs(); toast('已切回主题配色'); return; }
    state.theme = (state.theme + 1) % THEMES.length; applyTheme(); savePrefs(); toast('配色：' + THEMES[state.theme].name);
  };
  $('moodBtn').onclick = () => {
    const on = state.colorMode !== 'emotion';
    setColorMode(on ? 'emotion' : 'theme'); savePrefs();
    toast(on ? '情绪配色：随音乐渐变' : '已切回主题配色');
  };
  $('fontBtn').onclick = () => { state.font = (state.font + 1) % FONTS.length; applyFont(); savePrefs(); toast('字体：' + FONTS[state.font].name); };
  $('personaBtn').onclick = () => {
    state.persona = (state.persona + 1) % PERSONAS.length; applyPersona(); savePrefs();
    toast('个性：' + PERSONAS[state.persona].name);
  };
  $('shuffle').onclick = cycleMode;
  $('repeat').onclick = () => { state.playMode = state.playMode === 'single' ? 'loop' : 'single'; renderPlayer(); savePrefs(); toast('播放方式：' + C.PLAY_MODE_LABELS[state.playMode]); };
  $('search').oninput = e => { state.q = e.target.value; renderContent(); };
  $('volume').oninput = e => { state.vol = +e.target.value; renderPlayer(); };
  $('progress').oninput = e => { const pct = +e.target.value, t = all()[state.idx]; state.pos = pct / 100 * (t && t.dur ? t.dur : 0); if (t && t.url) audio.currentTime = state.pos; $('curTime').textContent = fmt(state.pos); e.target.style.setProperty('--pct', pct + '%'); };
  $('file').onchange = e => { importFiles(e.target.files); e.target.value = ''; };
  audio.addEventListener('timeupdate', () => { const t = all()[state.idx]; if (t && t.url && state.playing) { state.pos = audio.currentTime; renderPlayer(); } });
  audio.addEventListener('ended', () => {
    if (state.playMode === 'single') { state.pos = 0; play(state.idx); return; }
    next();
  });

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]'); if (nav) { state.view = nav.dataset.nav; state.filter = 'all'; render(); return; }
    const imp = e.target.closest('[data-action="import"]'); if (imp) { $('file').click(); return; }
    if (e.target.closest('[data-action="openplayer"]')) { openPlayer(); return; }
    const chip = e.target.closest('[data-filter]'); if (chip) { state.filter = chip.dataset.filter; renderContent(); return; }
    const mode = e.target.closest('[data-mode]'); if (mode) { state.grid = mode.dataset.mode === 'grid'; renderContent(); return; }
    const fav = e.target.closest('[data-fav]'); if (fav) { e.stopPropagation(); toggleFav(+fav.dataset.fav); return; }
    const delAlbum = e.target.closest('[data-delalbum]'); if (delAlbum) { e.stopPropagation(); const n = delAlbum.dataset.delalbum; if (winConfirm('确定删除专辑「' + n + '」吗？曲目本身不会删除。')) deleteAlbum(n); return; }
    const renAlbum = e.target.closest('[data-renamealbum]'); if (renAlbum) { e.stopPropagation(); const n = renAlbum.dataset.renamealbum; const nn = winPrompt('输入新的专辑名（原：' + n + '）：', n); if (nn && nn.trim() && nn.trim() !== n) renameAlbum(n, nn); return; }
    if (e.target.closest('[data-newalbum]')) { const n = winPrompt('输入新专辑名称：', ''); if (n) createAlbum(n); return; }
    const del = e.target.closest('[data-del]'); if (del) { e.stopPropagation(); const i = +del.dataset.del; const t = all()[i]; if (t && t.url && winConfirm('确定删除「' + t.title + '」吗？此操作不可恢复。')) deleteTrack(i); return; }
    const q = e.target.closest('[data-q]'); if (q) { play(+q.dataset.q); renderContent(); openPlayer(); return; }
    const track = e.target.closest('[data-play]'); if (track) { const i = +track.dataset.play; if (i === state.idx && state.playing) { openPlayer(); } else { play(i); renderContent(); openPlayer(); } return; }
  });

  // 拖拽导入
  let dragDepth = 0;
  document.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('dropHint').classList.add('show'); });
  document.addEventListener('dragleave', e => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; $('dropHint').classList.remove('show'); } });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('dropHint').classList.remove('show'); if (e.dataTransfer && e.dataTransfer.files) importFiles(e.dataTransfer.files); });

  // PWA 安装（桌面侧栏按钮 + 手机顶栏按钮）
  function revealInstall() {
    for (const id of ['installMini', 'installTop']) { const b = $(id); if (b) b.hidden = false; }
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; revealInstall(); });
  function doInstall() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.then(() => { deferredPrompt = null; }); }
    else toast('请用浏览器菜单中的「安装应用 / 添加到主屏幕」');
  }
  $('installMini').onclick = doInstall;
  $('installTop').onclick = doInstall;
  window.addEventListener('resize', () => { const cv = $('vizCanvas'); if (cv && viz.mode === 'live') vizSizeCanvas(cv); });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

  // 启动
  loadPrefs(); applyTheme(); applyFont(); applyPersona(); setColorMode(state.colorMode);
  render(); loadLibrary();

  window.__app = {
    state, THEMES, FONTS, PERSONAS, all, tracks, render, play, pause, toggle, next, prev,
    importFiles, toggleFav, applyTheme, applyFont, applyPersona, openPlayer, closePlayer, doInstall,
    loadLibrary, grad, deleteTrack, createAlbum, deleteAlbum, renameAlbum, dedupAlbums, cycleMode,
    viz, vizStart, vizStop, vizUpdate, vizInitAudio, vizDraw, setColorMode, colorPair, mood
  };
})();
