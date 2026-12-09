/**
 * 核心离线 App 的 UI 与交互：导入本地音频、解析元数据、IndexedDB 持久化、播放、歌单。
 * 零网络请求——所有资源本地、所有数据存 IndexedDB。
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const state = {
    tracks: [], playlists: [], current: null, view: 'library',
    query: '', category: 'all', sort: 'title', order: 'asc', playing: false
  };
  const audio = $('audio');
  let objectUrl = null;

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
  }

  async function load() {
    try {
      state.tracks = await Store.getAll('tracks');
      state.playlists = await Store.getAll('playlists');
    } catch (e) { toast('本地存储不可用'); }
    render();
  }

  function render() {
    const titles = { library: '本地曲库', favorites: '我喜欢的', playlists: '我的歌单' };
    $('viewTitle').textContent = titles[state.view] || '本地曲库';
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === state.view));
    $('footStat').textContent = `${state.tracks.length} 首曲目 · ${state.playlists.length} 个歌单`;
    if (state.view === 'playlists') $('content').innerHTML = renderPlaylists();
    else $('content').innerHTML = renderLibrary();
    updatePlayer();
  }

  function renderLibrary() {
    const chips = [['all', '全部'], ['lossless', '无损'], ['favorites', '喜欢'], ['recent', '最近播放']];
    const chipHtml = chips.map(([id, label]) =>
      `<button class="chip ${state.category === id ? 'active' : ''}" data-cat="${id}">${label}</button>`).join('');
    let list = state.view === 'favorites' ? state.tracks.filter(t => t.favorite) : state.tracks;
    list = Core.filterTracks(list, { q: state.query, category: state.category === 'favorites' ? 'favorites' : state.category, sort: state.sort, order: state.order });

    const rows = list.map((t, i) => `
      <div class="track-row" data-id="${esc(t.id)}">
        <div class="idx">${String(i + 1).padStart(2, '0')}</div>
        <div class="tmain">
          <div class="cover" style="background:${Core.coverGradient(t.title + t.artist)}">♪</div>
          <div style="min-width:0">
            <div class="ttitle">${esc(t.title)}${t.favorite ? ' <span class="fav">♥</span>' : ''}</div>
            <div class="tsub">${esc(t.artist || '未知艺术家')} · ${esc(t.format || '')} ${esc(t.bitrate || '')}</div>
          </div>
        </div>
        <div class="cell col-artist">${esc(t.artist || '—')}</div>
        <div class="cell col-album">${esc(t.album || '未归类')}</div>
        <div class="cell right col-count">${t.playCount || 0}</div>
        <div class="cell right">${Core.formatTime(t.duration)}</div>
      </div>`).join('');

    const empty = !list.length ? `<div class="empty">
      <div class="big">♪</div>
      <h3>${state.tracks.length ? '没有匹配的曲目' : '曲库还是空的'}</h3>
      <p>${state.tracks.length ? '试试换个关键词或分类' : '点击「导入音乐」选择设备里的音频文件<br>所有文件只保存在本机，不会上传'}</p>
      ${state.tracks.length ? '' : '<button class="btn" data-action="import">导入本地音乐</button>'}
    </div>` : '';

    return `<div class="page-head"><div><h1>${state.view === 'favorites' ? '我喜欢的' : '本地曲库'}</h1>
      <p>${state.tracks.length} 首曲目 · 完全离线存储于本机</p></div></div>
      <div class="toolbar">
        <input class="search" id="searchInput" placeholder="搜索标题 / 艺术家 / 专辑" value="${esc(state.query)}" />
        ${chipHtml}
        <select class="select" id="sortSelect">
          <option value="title" ${state.sort === 'title' ? 'selected' : ''}>标题</option>
          <option value="artist" ${state.sort === 'artist' ? 'selected' : ''}>艺术家</option>
          <option value="duration" ${state.sort === 'duration' ? 'selected' : ''}>时长</option>
          <option value="playCount" ${state.sort === 'playCount' ? 'selected' : ''}>播放次数</option>
          <option value="added" ${state.sort === 'added' ? 'selected' : ''}>最近添加</option>
        </select>
      </div>
      <div class="track-table">
        <div class="track-row track-head"><div>#</div><div>标题</div><div class="col-artist">艺术家</div><div class="col-album">专辑</div><div class="cell right col-count">播放</div><div class="cell right">时长</div><div></div></div>
        ${rows}
      </div>${empty}`;
  }

  function renderPlaylists() {
    const cards = state.playlists.map(p => {
      const n = (p.trackIds || []).length;
      const titles = (p.trackIds || []).map(id => (state.tracks.find(t => t.id === id) || {}).title).filter(Boolean).slice(0, 3);
      return `<div class="pl" data-pl="${esc(p.id)}">
        <div class="cover" style="background:${Core.coverGradient(p.name)};width:100%;aspect-ratio:1.5;border-radius:12px;font-size:34px">♫</div>
        <div class="ttitle" style="margin-top:9px;font-weight:600">${esc(p.name)}</div>
        <div class="tsub">${n} 首 · ${esc(titles.join(' / ') || '空歌单')}</div>
      </div>`;
    }).join('');
    const grid = state.playlists.length
      ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px">${cards}</div>`
      : `<div class="empty"><div class="big">♫</div><h3>还没有歌单</h3><p>在曲库里点曲目右侧的 ＋ 加入歌单</p></div>`;
    return `<div class="page-head"><div><h1>我的歌单</h1><p>${state.playlists.length} 个歌单 · 存于本机</p></div>
      <div class="spacer"></div><button class="btn ghost" data-action="new-playlist">＋ 新建歌单</button></div>${grid}`;
  }

  function updatePlayer() {
    const t = state.current;
    const cover = t ? Core.coverGradient(t.title + t.artist) : 'linear-gradient(135deg,var(--primary),var(--accent))';
    $('dockCover').style.background = cover;
    $('dockBg').style.background = cover;
    $('miniCover').style.background = cover;
    const title = t ? t.title : '选择一首歌开始播放';
    const artist = t ? (t.artist || '未知艺术家') : '—';
    $('dockTitle').textContent = title;
    $('dockArtist').textContent = artist;
    $('miniTitle').textContent = t ? title : '未播放';
    $('miniArtist').textContent = t ? artist : '选择一首歌';
    $('lyricCard').textContent = t ? `${t.format || '音频'} · ${t.bitrate || '本地文件'} · ${Core.formatSize(t.size)}` : '本地音乐，无需联网';
    $('dockPlay').textContent = state.playing ? '❚❚' : '▶';
    $('miniPlay').textContent = state.playing ? '❚❚' : '▶';
    $('durTime').textContent = Core.formatTime(t ? t.duration : 0);
  }

  async function playTrack(id) {
    const t = state.tracks.find(x => x.id === id);
    if (!t) return;
    state.current = t;
    if (!t.blob) { toast('音频文件已丢失，请重新导入'); return; }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(t.blob);
    audio.src = objectUrl;
    try { await audio.play(); } catch (e) { toast('播放失败：' + e.message); }
    state.playing = true;
    t.playCount = (t.playCount || 0) + 1;
    t.lastPlayed = Date.now();
    await Store.put('tracks', t);
    updatePlayer();
    render();
  }

  function togglePlay() {
    if (!state.current) { if (state.tracks.length) playTrack(state.tracks[0].id); else toast('请先导入音乐'); return; }
    if (audio.paused) { audio.play(); state.playing = true; } else { audio.pause(); state.playing = false; }
    updatePlayer();
  }

  function playNext(dir) {
    if (!state.tracks.length) return;
    const idx = state.current ? state.tracks.findIndex(t => t.id === state.current.id) : -1;
    const next = (idx + dir + state.tracks.length) % state.tracks.length;
    playTrack(state.tracks[next].id);
  }

  async function importFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => Core.isAudioFile(f.name));
    if (!files.length) { toast('没有可导入的音频文件'); return; }
    let ok = 0;
    for (const f of files) {
      const meta = Core.parseFilename(f.name);
      const id = Core.uniqueId('t');
      const item = {
        id, title: meta.title, artist: meta.artist, album: meta.album,
        trackNo: meta.trackNo, fileName: f.name, format: (f.name.split('.').pop() || '').toUpperCase(),
        bitrate: '', duration: 0, size: f.size, blob: f, playCount: 0,
        favorite: false, addedAt: Date.now(), lastPlayed: 0
      };
      await Store.put('tracks', item);
      ok++;
    }
    state.tracks = await Store.getAll('tracks');
    render();
    toast(`已导入 ${ok} 首，仅存于本机`);
  }

  function bind() {
    $('importBtn').onclick = () => $('fileInput').click();
    $('fileInput').onchange = e => { importFiles(e.target.files); e.target.value = ''; };
    document.querySelectorAll('[data-action="import"]').forEach(el => el.onclick = () => $('fileInput').click());

    document.querySelectorAll('[data-nav]').forEach(el => el.onclick = () => { state.view = el.dataset.nav; render(); });
    $('tabPlay').onclick = togglePlay;

    $('dockPlay').onclick = togglePlay;
    $('miniPlay').onclick = togglePlay;
    $('dockPrev').onclick = () => playNext(-1);
    $('dockNext').onclick = () => playNext(1);

    $('content').addEventListener('click', async e => {
      const chip = e.target.closest('[data-cat]');
      if (chip) { state.category = chip.dataset.cat; render(); return; }
      const row = e.target.closest('.track-row[data-id]');
      if (row) { playTrack(row.dataset.id); return; }
      if (e.target.closest('[data-action="import"]')) { $('fileInput').click(); return; }
      if (e.target.closest('[data-action="new-playlist"]')) {
        const name = prompt('歌单名称', '我的新歌单');
        if (name) {
          const p = { id: Core.uniqueId('pl'), name, trackIds: [], createdAt: Date.now() };
          await Store.put('playlists', p);
          state.playlists = await Store.getAll('playlists');
          render(); toast('歌单已创建');
        }
      }
    });
    $('content').addEventListener('input', e => {
      if (e.target.id === 'searchInput') { state.query = e.target.value; render(); $('searchInput').focus(); }
    });
    $('content').addEventListener('change', e => {
      if (e.target.id === 'sortSelect') { state.sort = e.target.value; render(); }
    });

    audio.ontimeupdate = () => {
      const d = audio.duration || 0, c = audio.currentTime || 0;
      $('dockFill').style.width = (d ? (c / d * 100) : 0) + '%';
      $('curTime').textContent = Core.formatTime(c);
    };
    audio.onended = () => playNext(1);
    $('dockBar').onclick = e => {
      if (!audio.duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
    };

    // 拖拽导入（桌面）
    window.addEventListener('dragover', e => { e.preventDefault(); $('dropHint').classList.add('show'); });
    window.addEventListener('dragleave', e => { if (e.relatedTarget === null) $('dropHint').classList.remove('show'); });
    window.addEventListener('drop', e => {
      e.preventDefault(); $('dropHint').classList.remove('show');
      if (e.dataTransfer && e.dataTransfer.files.length) importFiles(e.dataTransfer.files);
    });
  }

  bind();
  load();
})();
