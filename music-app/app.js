/**
 * 李火旺 · 本地音乐 — PWA 应用逻辑（完全离线）
 * 本地上传 -> Core 解析元数据 -> Store(IndexedDB) 持久化音频 Blob -> 本地播放。
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.Core, Store = window.Store;
  if (!C || !Store) throw new Error('Core / Store 未加载');

  const THEMES = [
    { name: '雾蓝藕粉', blue: '#8FB8DE', blueL: '#B8D0E8', blueD: '#76A5D1', blueSoft: 'rgba(143,184,222,.16)', pink: '#E0B5C0', pinkL: '#EED2D9', pinkD: '#D19AA7', pinkSoft: 'rgba(224,181,192,.18)', c1: '#EEF3F9', c2: '#F6F0F4', c3: '#EDF2F8' },
    { name: '天青浅樱', blue: '#9CC3D6', blueL: '#C4DDE7', blueD: '#7EA9BF', blueSoft: 'rgba(156,195,214,.17)', pink: '#E6BFC8', pinkL: '#F2D9DF', pinkD: '#D19DA9', pinkSoft: 'rgba(230,191,200,.18)', c1: '#EEF5F7', c2: '#F7F0F3', c3: '#EDF3F6' },
    { name: '灰蓝豆沙', blue: '#8FA9C0', blueL: '#BCCBD8', blueD: '#728DA6', blueSoft: 'rgba(143,169,192,.16)', pink: '#DBB3AE', pinkL: '#EBD2CE', pinkD: '#C6948E', pinkSoft: 'rgba(219,179,174,.18)', c1: '#EEF1F6', c2: '#F6F1EF', c3: '#EDF0F5' },
    { name: '藕荷烟紫', blue: '#A3B2D4', blueL: '#C9D2E6', blueD: '#8494BC', blueSoft: 'rgba(163,178,212,.16)', pink: '#DDB9CC', pinkL: '#EED6E2', pinkD: '#C296AE', pinkSoft: 'rgba(221,185,204,.18)', c1: '#F1F0F8', c2: '#F7F1F6', c3: '#F0EFF7' },
    { name: '海盐奶杏', blue: '#93BFC0', blueL: '#BEDADB', blueD: '#75A6A6', blueSoft: 'rgba(147,191,192,.17)', pink: '#DEB9A6', pinkL: '#F0D6C8', pinkD: '#C6937D', pinkSoft: 'rgba(222,185,166,.18)', c1: '#EDF5F5', c2: '#F7F1EC', c3: '#EDF3F3' }
  ];
  const FONTS = [
    { name: '现代黑体', v: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
    { name: '典雅宋体', v: '"Songti SC","SimSun",serif' },
    { name: '文艺楷体', v: '"Kaiti SC","KaiTi",serif' },
    { name: '圆润字体', v: '"Yuanti SC","Microsoft YaHei UI",sans-serif' }
  ];
  const DEMO_ALBUMS = [
    { name: '城市夜行', c1: '#8FB8DE', c2: '#B8D0E8' }, { name: '海岸线', c1: '#93BFC0', c2: '#BEDADB' },
    { name: '未完成的夏天', c1: '#E0B5C0', c2: '#EED2D9' }, { name: '凌晨四点', c1: '#A3B2D4', c2: '#C9D2E6' }
  ];
  const DEMO_LYRICS = ['本地音乐', '每一首歌都留在你的设备', '不上传 不联网', '只在需要响起的时候', '安静地陪伴', '把喜欢的声音收进曲库'];

  const state = {
    view: 'library', filter: 'all', grid: false, q: '', sort: 'recent',
    idx: 0, playing: false, shuffle: false, repeat: true, vol: 70, pos: 0,
    theme: 0, font: 0, local: [], demo: demoTracks(), playlists: []
  };
  const audio = new Audio();
  audio.volume = state.vol / 100;
  let simTimer = null, deferredPrompt = null;

  function demoTracks() {
    return [
      { id: 'd1', title: '霓虹雨', artist: '林间电台', album: '城市夜行', format: 'MP3', dur: 224, plays: 128, fav: true },
      { id: 'd2', title: '海岸线以西', artist: '夏日邮局', album: '海岸线', format: 'FLAC', dur: 198, plays: 96, fav: false },
      { id: 'd3', title: '旧房间', artist: '陈默', album: '海岸线', format: 'MP3', dur: 251, plays: 74, fav: false },
      { id: 'd4', title: '凌晨四点', artist: '纸飞机乐队', album: '凌晨四点', format: 'WAV', dur: 302, plays: 51, fav: true },
      { id: 'd5', title: '未完成的夏天', artist: '玻璃尘埃', album: '未完成的夏天', format: 'FLAC', dur: 186, plays: 143, fav: false },
      { id: 'd6', title: '失重', artist: '低空飞行', album: '凌晨四点', format: 'MP3', dur: 275, plays: 88, fav: true }
    ];
  }
  const all = () => state.local.concat(state.demo);
  const fmt = C.formatTime;
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function grad(seed) { return C.coverGradient(seed); }
  function coverFor(t) { const al = DEMO_ALBUMS.find(a => a.name === t.album); return al ? `linear-gradient(135deg,${al.c1},${al.c2})` : grad(t.title || t.fileName || t.id); }

  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); }

  function applyTheme() {
    const t = THEMES[state.theme], s = document.documentElement.style;
    const map = { '--blue': t.blue, '--blue-l': t.blueL, '--blue-d': t.blueD, '--blue-soft': t.blueSoft, '--pink': t.pink, '--pink-l': t.pinkL, '--pink-d': t.pinkD, '--pink-soft': t.pinkSoft, '--c1': t.c1, '--c2': t.c2, '--c3': t.c3 };
    for (const k in map) s.setProperty(k, map[k]);
  }
  function applyFont() { document.documentElement.style.setProperty('--font', FONTS[state.font].v); }

  function savePrefs() {
    try { localStorage.setItem('lm-prefs', JSON.stringify({ theme: state.theme, font: state.font })); } catch (e) {}
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem('lm-settings') || localStorage.getItem('lm-prefs') || '{}');
      if (typeof p.theme === 'number') state.theme = p.theme % THEMES.length;
      if (typeof p.font === 'number') state.font = p.font % FONTS.length;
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
      return Store.getPlaylists();
    }).then(pls => { if (pls && pls.length) state.playlists = pls; })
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
    return `<div class="track-head"><div>#</div><div>标题</div><div>艺术家</div><div>专辑</div><div>格式</div><div style="text-align:right">时长</div><div></div></div>` +
      list.map((t, i) => {
        const realIdx = all().indexOf(t);
        const active = realIdx === state.idx;
        return `<div class="track ${active ? 'active' : ''}" data-play="${realIdx}">
          <div class="tidx">${active && state.playing ? '▶' : String(i + 1).padStart(2, '0')}</div>
          <div class="tmain"><div class="cover" style="background:${coverFor(t)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></div>
            <div style="min-width:0"><div class="tt">${esc(t.title)}${t.url ? ' <span class="q-badge">本地</span>' : ''}</div><div class="ts">${esc(t.artist)}</div></div></div>
          <div class="cell">${esc(t.artist)}</div><div class="cell">${esc(t.album || '—')}</div>
          <div><span class="q-badge">${esc(t.format)}</span></div><div class="cell" style="text-align:right">${t.dur ? fmt(t.dur) : '--:--'}</div>
          <div class="heart ${t.fav ? 'on' : ''}" data-fav="${realIdx}">${t.fav ? '♥' : '♡'}</div></div>`;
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
      body = `<div class="grid">${albs.map(a => `<div class="card" data-album="${esc(a.name)}"><div class="art" style="background:linear-gradient(135deg,${a.c1},${a.c2})"><svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></div><div class="ct">${esc(a.name)}</div><div class="cs">${esc(a.artist)}</div></div>`).join('')}</div>`;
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
  function dedupAlbums() {
    const map = new Map();
    all().forEach(t => { const n = t.album || '未归类'; if (!map.has(n)) map.set(n, { name: n, artist: t.artist || '', c1: '#8FB8DE', c2: '#E0B5C0' }); });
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
    const lyric = t && t.url ? DEMO_LYRICS : DEMO_LYRICS;
    $('lyric').innerHTML = lyric.map((l, i) => `<div class="${state.playing && i === Math.floor(state.pos / 12) % lyric.length ? 'hl' : ''}">${l}</div>`).join('');
    const dur = t && t.dur ? t.dur : 0;
    $('curTime').textContent = fmt(state.pos); $('durTime').textContent = dur ? fmt(dur) : '--:--';
    const pct = dur ? state.pos / dur * 100 : 0;
    $('progress').value = pct; $('progress').style.setProperty('--pct', pct + '%');
    $('volume').style.setProperty('--pct', state.vol + '%'); audio.volume = state.vol / 100;
    const order = (state.shuffle ? shuffleOrder(list.length, state.idx) : [state.idx, state.idx + 1, state.idx + 2].filter(i => i < list.length)).slice(0, 5);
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
    renderPlayer();
  }
  function pause() { audio.pause(); stopSim(); state.playing = false; renderPlayer(); }
  function toggle() { state.playing ? pause() : play(); }
  function next() { const n = all().length; if (!n) return; const i = state.shuffle ? Math.floor(Math.random() * n) : (state.idx + 1) % n; state.pos = 0; play(i); renderContent(); }
  function prev() { const n = all().length; if (!n) return; const i = state.shuffle ? Math.floor(Math.random() * n) : (state.idx - 1 + n) % n; state.pos = 0; play(i); renderContent(); }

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
  function openPlayer() { $('dock').classList.add('show'); }
  function closePlayer() { $('dock').classList.remove('show'); }

  // 事件绑定
  $('play').onclick = toggle; $('miniPlay').onclick = e => { e.stopPropagation(); toggle(); };
  $('next').onclick = next; $('miniNext').onclick = e => { e.stopPropagation(); next(); };
  $('prev').onclick = prev; $('dockClose').onclick = closePlayer;
  $('mini').onclick = openPlayer;
  $('themeBtn').onclick = () => { state.theme = (state.theme + 1) % THEMES.length; applyTheme(); savePrefs(); toast('配色：' + THEMES[state.theme].name); };
  $('fontBtn').onclick = () => { state.font = (state.font + 1) % FONTS.length; applyFont(); savePrefs(); toast('字体：' + FONTS[state.font].name); };
  $('shuffle').onclick = () => { state.shuffle = !state.shuffle; $('shuffle').classList.toggle('on', state.shuffle); };
  $('repeat').onclick = () => { state.repeat = !state.repeat; $('repeat').classList.toggle('on', state.repeat); };
  $('search').oninput = e => { state.q = e.target.value; renderContent(); };
  $('volume').oninput = e => { state.vol = +e.target.value; renderPlayer(); };
  $('progress').oninput = e => { const pct = +e.target.value, t = all()[state.idx]; state.pos = pct / 100 * (t && t.dur ? t.dur : 0); if (t && t.url) audio.currentTime = state.pos; $('curTime').textContent = fmt(state.pos); e.target.style.setProperty('--pct', pct + '%'); };
  $('file').onchange = e => { importFiles(e.target.files); e.target.value = ''; };
  audio.addEventListener('timeupdate', () => { const t = all()[state.idx]; if (t && t.url && state.playing) { state.pos = audio.currentTime; renderPlayer(); } });
  audio.addEventListener('ended', () => state.repeat ? play(state.idx) : next());

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]'); if (nav) { state.view = nav.dataset.nav; state.filter = 'all'; render(); return; }
    const imp = e.target.closest('[data-action="import"]'); if (imp) { $('file').click(); return; }
    if (e.target.closest('[data-action="openplayer"]')) { openPlayer(); return; }
    const chip = e.target.closest('[data-filter]'); if (chip) { state.filter = chip.dataset.filter; renderContent(); return; }
    const mode = e.target.closest('[data-mode]'); if (mode) { state.grid = mode.dataset.mode === 'grid'; renderContent(); return; }
    const fav = e.target.closest('[data-fav]'); if (fav) { toggleFav(+fav.dataset.fav); return; }
    const q = e.target.closest('[data-q]'); if (q) { play(+q.dataset.q); renderContent(); return; }
    const track = e.target.closest('[data-play]'); if (track) { const i = +track.dataset.play; if (i === state.idx) toggle(); else play(i); renderContent(); return; }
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
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

  // 启动
  loadPrefs(); applyTheme(); applyFont();
  render(); loadLibrary();

  window.__app = {
    state, THEMES, FONTS, all, tracks, render, play, pause, toggle, next, prev,
    importFiles, toggleFav, applyTheme, applyFont, openPlayer, closePlayer, doInstall,
    loadLibrary, grad
  };
})();
