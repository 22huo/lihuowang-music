/* 跨端本地音乐播放器 · 视觉原型交互逻辑 */

/* ---------------- 图标 ---------------- */
const ICONS = {
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  album: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3a9 9 0 0 1 9 9"/>',
  artist: '<path d="M12 15a4 4 0 0 0 4-4V5a4 4 0 0 0-8 0v6a4 4 0 0 0 4 4Z"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4M8 22h8"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  playlist: '<path d="M4 6h12M4 12h12M4 18h8"/><path d="m17 15 4 3-4 3Z"/>',
  sync: '<path d="M20 7h-5V2"/><path d="M4 17h5v5"/><path d="M20 7a8 8 0 0 0-14-2L4 7"/><path d="M4 17a8 8 0 0 0 14 2l2-2"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="8" cy="18" r="2" fill="currentColor" stroke="none"/>',
  play: '<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  prev: '<path d="M18 5v14L8 12Z" fill="currentColor" stroke="none"/><rect x="5" y="5" width="2.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  next: '<path d="M6 5v14l10-7Z" fill="currentColor" stroke="none"/><rect x="16.5" y="5" width="2.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="m4 4 5 5"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  download: '<path d="M12 4v12m0 0 5-5m-5 5-5-5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  drive: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8" cy="15" r="1" fill="currentColor" stroke="none"/><path d="M13 15h5"/>',
  wifi: '<path d="M2 8.5a15 15 0 0 1 20 0"/><path d="M5 12a10 10 0 0 1 14 0"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z"/><path d="m9 12 2 2 4-4"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="2" y="14" width="4" height="6" rx="2"/><rect x="18" y="14" width="4" height="6" rx="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  scan: '<path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/><path d="M4 12h16"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14 5l2-2"/><path d="M20 20v-4h-4"/>',
  grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 19h2v2h-2zM14 20h2M20 14v2"/>',
  sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 16v5M16.5 18.5h5"/>',
  arrowLeft: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>',
  flag: '<path d="M4 22V4m0 0h12l-2 4 2 4H4"/>'
};

function icon(name, size = 20) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ---------------- 工具 ---------------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const PALETTE = [['#7C96A6', '#A8B8C2'], ['#8FA9A0', '#B8C7B8'], ['#C1A06A', '#D6C2A0'], ['#C89B98', '#DDBBB5'], ['#6F8CA0', '#9AB0BC'], ['#7A7F8C', '#A6A9B3'], ['#8FA38E', '#BCC9B4'], ['#9A8FA8', '#C0B4C6']];

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) | 0;
  return Math.abs(h);
}

function coverFor(name, size = 300) {
  const a = ALBUMS.find(x => x.name === name || x.id === name);
  const pair = a ? [a.c1, a.c2] : PALETTE[hashStr(name) % PALETTE.length];
  const initial = esc(String(name || '音').trim().charAt(0) || '音');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${pair[0]}"/><stop offset="1" stop-color="${pair[1]}"/></linearGradient><radialGradient id="r" cx=".72" cy=".24" r=".78"><stop stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="300" height="300" fill="url(#g)"/><rect width="300" height="300" fill="url(#r)"/><circle cx="238" cy="64" r="88" fill="#fff" opacity=".10"/><circle cx="52" cy="254" r="112" fill="#000" opacity=".08"/><path d="M-20 226 Q 90 138 200 218 T 340 184" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="3"/><path d="M-20 254 Q 90 166 200 246 T 340 212" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><text x="26" y="274" font-family="sans-serif" font-size="34" font-weight="700" fill="#fff" fill-opacity=".84">${initial}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function playlistArt(pl) {
  return `linear-gradient(135deg, ${pl.c1}, ${pl.c2})`;
}

/* ---------------- 状态 ---------------- */
const storedTheme = (() => { try { return localStorage.getItem('resonance-theme'); } catch (e) { return null; } })();
const storedSettings = (() => { try { return JSON.parse(localStorage.getItem('resonance-settings') || 'null'); } catch (e) { return null; } })();

const state = {
  currentView: 'library',
  params: {},
  theme: storedTheme === 'dark' ? 'dark' : 'light',
  settings: Object.assign({ scanOnStartup: true, autoSync: true, downloadAudio: false, gapless: false, crossfade: true }, storedSettings || {}),
  libraryTab: 'songs',
  category: 'all',
  previewMode: 'desktop',
  sort: 'recent',
  showAllTracks: false,
  searchQuery: '',
  selectedArtist: null,
  expandedFolders: new Set(['D:/音乐']),
  removedTracks: new Set(),
  pendingIds: new Set(PENDING.map(p => p.id)),
  conflictIds: new Set(CONFLICTS.map(c => c.id)),
  playlists: PLAYLISTS.map(p => ({ ...p, trackIds: [...p.trackIds] })),
  tagTrackId: 't001',
  currentTrackId: 't001',
  queue: TRACKS.filter(t => t.status === 'ok').map(t => t.id),
  isPlaying: false,
  progress: 78,
  volume: 72,
  shuffle: false,
  repeat: false,
  playerTab: 'lyrics',
  syncProgress: 0,
  syncing: false,
  synced: false,
  scanDismissed: false,
  toastTimer: null,
  syncTimer: null
};

document.documentElement.dataset.theme = state.theme;

const VIEW_META = {
  library: ['曲库首页', '整理好的本地音乐，一眼看见'],
  albums: ['专辑视图', '按专辑浏览，封面与曲目一眼可见'],
  albumDetail: ['专辑详情', '整张播放、编辑信息与加入歌单'],
  artists: ['艺术家视图', '按艺术家聚合你的本地收藏'],
  folders: ['文件夹视图', '按磁盘目录核对扫描结果'],
  search: ['搜索', '在标题、艺术家与专辑中快速查找'],
  player: ['正在播放', '封面、歌词与播放队列'],
  playlists: ['歌单', '把不同来源的曲目组织在一起'],
  playlistDetail: ['歌单详情', '拖动排序、增删曲目'],
  tagEdit: ['标签编辑', '单曲与批量编辑，保留修改来源'],
  pending: ['待确认区', '低置信度记录集中处理'],
  sync: ['跨端同步', '局域网配对、增量同步与冲突处理'],
  settings: ['设置', '扫描、音效、主题、备份与关于']
};

const NAV_MAIN = [
  ['library', '曲库首页', 'home'],
  ['albums', '专辑', 'album'],
  ['artists', '艺术家', 'artist'],
  ['folders', '文件夹', 'folder'],
  ['search', '搜索', 'search'],
  ['player', '播放页', 'music'],
  ['playlists', '歌单', 'playlist']
];
const NAV_MANAGE = [
  ['pending', '待确认', 'sparkle'],
  ['tagEdit', '标签编辑', 'edit'],
  ['sync', '跨端同步', 'sync'],
  ['settings', '设置', 'settings']
];
const NAV_BOTTOM = [
  ['library', '曲库', 'home'],
  ['albums', '专辑', 'album'],
  ['playlists', '歌单', 'playlist'],
  ['sync', '同步', 'sync'],
  ['settings', '设置', 'settings']
];

function allTracks() { return TRACKS.filter(t => !state.removedTracks.has(t.id)); }
function currentTrack() { return allTracks().find(t => t.id === state.currentTrackId) || allTracks()[0]; }

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------- 通用片段 ---------------- */
function statCard(iconName, label, value, color, trend) {
  return `<div class="card stat-card">
    <div class="stat-icon" style="background:${color}22;color:${color}">${icon(iconName, 20)}</div>
    <div><div class="stat-label">${label}</div><div class="stat-value">${value}${trend ? `<span class="stat-trend">${trend}</span>` : ''}</div></div>
  </div>`;
}

function renderTrackTable(tracks, options = {}) {
  const list = tracks.filter(t => !state.removedTracks.has(t.id));
  const body = list.map((t, i) => {
    const active = state.currentTrackId === t.id && state.isPlaying;
    const source = t.source === 'filename' ? '文件名推断' : t.source === 'guess' ? '规则推断' : '内嵌标签';
    return `<div class="track-row ${active ? 'playing' : ''}" data-play="${t.id}">
      <div class="track-index">${active ? `<span class="eq"><i></i><i></i><i></i></span>` : String(i + 1).padStart(2, '0')}</div>
      <div class="track-main">
        <span class="cover-box"><img class="cover sm" src="${coverFor(t.album || t.title, 96)}" alt="" /><span class="cover-hover">${icon('play', 15)}</span></span>
        <div style="min-width:0">
          <div class="track-title">${esc(t.title)}${t.status === 'pending' ? ' <span class="tag-pill">待确认</span>' : ''}</div>
          <div class="track-sub">${esc(t.bitrate)} · ${source} · ${t.playCount > 40 ? '常听' : '本地'}</div>
        </div>
      </div>
      <div class="cell-text col-artist">${esc(t.artist || '未知艺术家')}</div>
      <div class="cell-text col-album">${esc(t.album || '未归类')}</div>
      <div class="col-format"><span class="format-pill">${esc(t.format)}</span></div>
      <div class="cell-text cell-right">${formatTime(t.duration)}</div>
      <div class="cell-text cell-right col-count">${t.playCount}</div>
      <button class="row-action" data-action="track-menu" data-id="${t.id}" title="更多操作">${icon('more', 16)}</button>
    </div>`;
  }).join('');
  const empty = `<div class="empty">${icon('search', 42)}<div>没有匹配的曲目</div></div>`;
  return `<div class="card track-table">
    <div class="track-row track-head"><div>#</div><div>标题</div><div class="col-artist">艺术家</div><div class="col-album">专辑</div><div class="col-format">格式</div><div class="cell-right">时长</div><div class="cell-right col-count">播放</div><div></div></div>
    ${body || empty}
    ${options.more ? `<div style="padding:13px;text-align:center;border-top:1px solid var(--border)"><button class="btn sm" data-action="toggle-more">${state.showAllTracks ? '收起列表' : `显示全部 ${allTracks().length} 首`}</button></div>` : ''}
  </div>`;
}

function albumCard(a) {
  const count = allTracks().filter(t => t.albumId === a.id).length;
  return `<div class="card media-card" data-album="${a.id}">
    <div class="cover-wrap"><img src="${coverFor(a.name, 400)}" alt="${esc(a.name)}" /><button class="cover-play" data-action="play-album" data-id="${a.id}">${icon('play', 16)}</button></div>
    <div class="media-title">${esc(a.name)}</div>
    <div class="media-sub">${esc(a.artist)} · ${a.year} · ${count} 首</div>
  </div>`;
}

function playlistCard(pl) {
  return `<div class="card playlist-card" data-playlist="${pl.id}">
    <div class="playlist-art" style="background:${playlistArt(pl)}">${icon('playlist', 28)}</div>
    <div style="min-width:0"><div class="playlist-name">${esc(pl.name)}</div><div class="playlist-desc">${esc(pl.desc)}</div><div class="playlist-count">${pl.trackIds.length} 首曲目</div></div>
  </div>`;
}

/* ---------------- 页面 ---------------- */
function renderLibrary() {
  const tabs = [
    ['songs', '歌曲', 'list'], ['albums', '专辑', 'grid'], ['artists', '艺术家', 'artist'], ['folders', '文件夹', 'folder']
  ].map(([id, label, ico]) => `<button class="tab ${state.libraryTab === id ? 'active' : ''}" data-action="library-tab" data-tab="${id}">${icon(ico, 15)}${label}</button>`).join('');
  const categories = [
    ['all', '全部歌曲'], ['recent', '最近常听'], ['lossless', '无损专区'], ['chinese', '华语'], ['night', '深夜']
  ].map(([id, label]) => `<button class="category-chip ${state.category === id ? 'active' : ''}" data-action="set-category" data-cat="${id}">${label}</button>`).join('');

  let content = '';
  if (state.libraryTab === 'albums') {
    content = `<div class="grid-cards">${ALBUMS.map(albumCard).join('')}</div>`;
  } else if (state.libraryTab === 'artists') {
    content = renderArtists(true);
  } else if (state.libraryTab === 'folders') {
    content = renderFolders(true);
  } else {
    const q = state.searchQuery.trim().toLowerCase();
    let list = allTracks();
    if (state.category === 'recent') list = list.filter(t => t.playCount >= 30);
    if (state.category === 'lossless') list = list.filter(t => ['FLAC', 'WAV'].includes(t.format));
    if (state.category === 'chinese') list = list.filter(t => /[\u4e00-\u9fa5]/.test(t.artist + t.album));
    if (state.category === 'night') list = list.filter(t => ['t001', 't002', 't014', 't015', 't022'].includes(t.id));
    if (q) list = list.filter(t => [t.title, t.artist, t.album].some(v => String(v || '').toLowerCase().includes(q)));
    if (state.sort === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'zh'));
    if (state.sort === 'duration') list = [...list].sort((a, b) => b.duration - a.duration);
    if (state.sort === 'playCount') list = [...list].sort((a, b) => b.playCount - a.playCount);
    const visible = state.showAllTracks ? list : list.slice(0, 12);
    content = `<div class="toolbar">
      <div class="select-wrap"><select id="sort-select" aria-label="排序方式">
        <option value="recent" ${state.sort === 'recent' ? 'selected' : ''}>最近添加</option>
        <option value="title" ${state.sort === 'title' ? 'selected' : ''}>按标题</option>
        <option value="playCount" ${state.sort === 'playCount' ? 'selected' : ''}>按播放次数</option>
        <option value="duration" ${state.sort === 'duration' ? 'selected' : ''}>按时长</option>
      </select>${icon('chevronDown', 14)}</div>
      <div class="spacer"></div>
      <span style="font-size:11px;color:var(--muted)">显示 ${visible.length} / ${list.length} 首</span>
    </div>${renderTrackTable(visible, { more: list.length > 12 })}`;
  }

  return `<div class="page-head">
    <div><h1>曲库首页</h1><p>${allTracks().length} 首曲目 · ${ALBUMS.length} 张专辑 · ${new Set(allTracks().map(t => t.artist).filter(Boolean)).size} 位艺术家</p></div>
    <div class="spacer"></div>
    <button class="btn" data-action="add-folder">${icon('plus', 16)}添加目录</button>
    <button class="btn primary" data-action="scan">${icon('scan', 16)}重新扫描</button>
  </div>
  ${state.scanDismissed ? '' : `<div class="scan-banner">
    <div class="stat-icon" style="background:var(--primary-soft);color:var(--primary)">${icon('scan', 20)}</div>
    <div><strong>正在整理曲库</strong><br/><span>扫描 D:/音乐 · 已入库 1,284 首，发现 5 项待确认</span></div>
    <div class="spacer"></div><div class="progress"><i style="width:87%"></i></div>
    <button class="btn sm" data-action="scan-detail">查看详情</button>
    <button class="btn sm ghost" data-action="dismiss-scan">${icon('x', 14)}</button>
  </div>`}
  <div class="stat-grid">
    ${statCard('music', '本地曲目', allTracks().length.toLocaleString(), '#7C96A6', '+18')}
    ${statCard('album', '专辑', ALBUMS.length.toString(), '#8FA9A0')}
    ${statCard('artist', '艺术家', new Set(allTracks().map(t => t.artist).filter(Boolean)).size.toString(), '#C1A06A')}
    ${statCard('sparkle', '待确认', state.pendingIds.size.toString(), '#C89B98')}
  </div>
  <div class="tabs">${tabs}</div>
  <div class="category-chips">${categories}</div>
  ${content}`;
}

function renderAlbums() {
  return `<div class="page-head"><div><h1>专辑视图</h1><p>按专辑名、专辑艺术家与年份归并，封面与曲目数一目了然</p></div><div class="spacer"></div><button class="btn" data-action="upload-cover">${icon('upload', 16)}上传封面</button></div>
  <div class="grid-cards">${ALBUMS.map(albumCard).join('')}</div>`;
}

function renderAlbumDetail() {
  const a = ALBUMS.find(x => x.id === state.params.albumId) || ALBUMS[0];
  const tracks = allTracks().filter(t => t.albumId === a.id);
  return `<button class="btn ghost" data-view="albums" style="margin-bottom:14px">${icon('chevronLeft', 16)}返回专辑</button>
  <div class="card detail-hero">
    <img class="cover lg" src="${coverFor(a.name, 500)}" alt="" />
    <div class="hero-info">
      <div class="hero-kicker">专辑</div><h1 class="hero-title">${esc(a.name)}</h1>
      <div class="hero-desc">${esc(a.desc)}</div>
      <div class="hero-meta"><span>${esc(a.artist)}</span><span>${a.year}</span><span>${tracks.length} 首</span><span>本地文件 · 未上传</span></div>
      <div class="hero-actions">
        <button class="btn primary" data-action="play-album" data-id="${a.id}">${icon('play', 16)}播放全部</button>
        <button class="btn" data-action="add-album-playlist" data-id="${a.id}">${icon('plus', 16)}加入歌单</button>
        <button class="btn" data-action="edit-album">${icon('edit', 16)}编辑信息</button>
      </div>
    </div>
  </div>
  ${renderTrackTable(tracks)}`;
}

function artistListHtml(embed = false) {
  const map = new Map();
  allTracks().filter(t => t.artist).forEach(t => {
    if (!map.has(t.artist)) map.set(t.artist, { name: t.artist, tracks: 0, albums: new Set() });
    const v = map.get(t.artist); v.tracks++; if (t.album) v.albums.add(t.album);
  });
  const cards = [...map.values()].map((a, i) => `<div class="card artist-card" data-artist="${esc(a.name)}">
    <div class="artist-avatar" style="background:${PALETTE[i % PALETTE.length][0]}">${esc(a.name.charAt(0))}</div>
    <div><div class="artist-name">${esc(a.name)}</div><div class="artist-meta">${a.albums.size} 张专辑 · ${a.tracks} 首曲目</div></div>
  </div>`).join('');
  return embed ? `<div class="artist-list">${cards}</div>` : cards;
}

function renderArtists(embed = false) {
  if (state.selectedArtist) {
    const name = state.selectedArtist;
    const tracks = allTracks().filter(t => t.artist === name);
    return `<button class="btn ghost" data-action="clear-artist" style="margin-bottom:14px">${icon('chevronLeft', 16)}返回艺术家列表</button>
    <div class="card detail-hero" style="align-items:center">
      <div class="artist-avatar" style="width:112px;height:112px;font-size:38px;background:${PALETTE[hashStr(name) % PALETTE.length][0]}">${esc(name.charAt(0))}</div>
      <div class="hero-info"><div class="hero-kicker">艺术家</div><h1 class="hero-title">${esc(name)}</h1><div class="hero-desc">共 ${tracks.length} 首曲目，来自 ${new Set(tracks.map(t => t.album).filter(Boolean)).size} 张专辑</div>
      <div class="hero-actions"><button class="btn primary" data-action="play-artist" data-name="${esc(name)}">${icon('play', 16)}播放全部</button></div></div>
    </div>${renderTrackTable(tracks)}`;
  }
  return `${embed ? '' : `<div class="page-head"><div><h1>艺术家视图</h1><p>点击艺术家查看聚合页</p></div></div>`}<div class="artist-list">${artistListHtml()}</div>`;
}

function renderFolders(embed = false) {
  const rows = FOLDERS.map(f => {
    const open = state.expandedFolders.has(f.path);
    const children = open ? (f.children || []).map(c => `<div class="folder-item child" data-action="browse-folder" data-path="${esc(c.path)}">
      ${icon('folder', 17)}<span class="folder-name">${esc(c.name)}</span><span class="folder-meta">${c.count} 首 · ${c.size}</span></div>`).join('') : '';
    return `<div class="folder-item" data-action="toggle-folder" data-path="${esc(f.path)}">
      ${icon('chevronRight', 14)} ${icon('folder', 17)}<span class="folder-name">${esc(f.name)}</span><span class="folder-meta">${f.count} 首 · ${f.size}</span></div>${children}`;
  }).join('');
  return `${embed ? '' : `<div class="page-head"><div><h1>文件夹视图</h1><p>按磁盘目录浏览，用于核对扫描结果</p></div></div>`}<div class="card folder-tree">${rows}</div>`;
}

function renderSearch() {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) {
    return `<div class="page-head"><div><h1>搜索</h1><p>输入关键词，在标题、艺术家与专辑中查找</p></div></div>
    <div class="card search-hero">${icon('search', 20)}<span style="color:var(--muted)">例如：霓虹雨、林间电台、FLAC</span></div>
    <div class="section-head"><h2>热门搜索</h2></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">${['霓虹雨', '林间电台', 'FLAC', '凌晨四点', '陈默'].map(k => `<button class="btn sm" data-action="quick-search" data-q="${k}">${k}</button>`).join('')}</div>`;
  }
  const tracks = allTracks().filter(t => [t.title, t.artist, t.album, t.format].some(v => String(v || '').toLowerCase().includes(q)));
  const albums = ALBUMS.filter(a => [a.name, a.artist, a.desc].some(v => String(v || '').toLowerCase().includes(q)));
  const artists = [...new Set(allTracks().map(t => t.artist).filter(v => v && v.toLowerCase().includes(q)))];
  return `<div class="page-head"><div><h1>搜索结果</h1><p>“${esc(state.searchQuery)}” · ${tracks.length + albums.length + artists.length} 条结果</p></div><div class="spacer"></div><button class="btn" data-action="clear-search">${icon('x', 16)}清空</button></div>
  <div class="card search-hero">${icon('search', 20)}<span>${esc(state.searchQuery)}</span></div>
  ${tracks.length ? `<div class="result-group"><h3>歌曲 · ${tracks.length}</h3>${renderTrackTable(tracks.slice(0, 8))}</div>` : ''}
  ${albums.length ? `<div class="result-group"><h3>专辑 · ${albums.length}</h3><div class="grid-cards">${albums.map(albumCard).join('')}</div></div>` : ''}
  ${artists.length ? `<div class="result-group"><h3>艺术家 · ${artists.length}</h3><div class="artist-list">${artists.map((n, i) => `<div class="card artist-card" data-artist="${esc(n)}"><div class="artist-avatar" style="background:${PALETTE[i % PALETTE.length][0]}">${esc(n.charAt(0))}</div><div><div class="artist-name">${esc(n)}</div><div class="artist-meta">查看艺术家聚合页</div></div></div>`).join('')}</div></div>` : ''}
  ${!tracks.length && !albums.length && !artists.length ? `<div class="card empty">${icon('search', 42)}<div>没有找到相关内容，换个关键词试试</div></div>` : ''}`;
}

function renderPlayer() {
  const t = currentTrack();
  const a = ALBUMS.find(x => x.name === t.album);
  const lyrics = LYRICS.map((line, i) => {
    const m = line.match(/^\[(\d+):(\d+)\]/);
    const sec = m ? Number(m[1]) * 60 + Number(m[2]) : 0;
    return `<div class="lyric-line" data-lyric-line="${sec}" data-lyric-index="${i}">${esc(line.replace(/^\[\d+:\d+\]\s*/, ''))}</div>`;
  }).join('');
  const cover = coverFor(t.album || t.title, 700);
  return `<div class="player-stage"><div class="stage-bg" style="background-image:url('${cover}')"></div><div class="stage-content"><div class="player-page">
    <div><img class="player-cover" src="${cover}" alt="封面" /></div>
    <div class="player-center">
      <div class="player-kicker">正在播放 · 本地文件</div>
      <h1 class="player-title">${esc(t.title)}</h1>
      <div class="player-artist">${esc(t.artist || '未知艺术家')} · ${esc(t.album || '未归类专辑')}</div>
      <div class="player-progress-wrap">
        <div class="progress player-progress" data-seek="player"><i data-progress-bar style="width:${(state.progress / t.duration) * 100}%"></i></div>
        <div class="time-row"><span data-current-time>${formatTime(state.progress)}</span><span data-total-time>${formatTime(t.duration)}</span></div>
      </div>
      <div class="player-controls">
        <button class="ctrl small ${state.shuffle ? 'active' : ''}" data-action="shuffle" title="随机">${icon('shuffle', 20)}</button>
        <button class="ctrl" data-action="prev" title="上一首">${icon('prev', 24)}</button>
        <button class="ctrl main" data-action="toggle-play" title="播放/暂停"><span data-play-icon>${icon(state.isPlaying ? 'pause' : 'play', 26)}</span></button>
        <button class="ctrl" data-action="next" title="下一首">${icon('next', 24)}</button>
        <button class="ctrl small ${state.repeat ? 'active' : ''}" data-action="repeat" title="单曲循环">${icon('repeat', 20)}</button>
      </div>
      <div class="player-extra">
        <button data-action="show-queue">${icon('list', 16)}播放队列</button>
        <button data-action="track-menu" data-id="${t.id}">${icon('more', 16)}曲目操作</button>
        <button data-action="open-album" data-id="${a ? a.id : ''}">${icon('album', 16)}查看专辑</button>
        <button data-action="toggle-volume">${icon('volume', 16)}音量 ${state.volume}%</button>
      </div>
      <div class="card lyric-box" style="margin-top:18px">
        <div class="lyric-empty" style="padding:6px 0 14px;text-align:left">${t.id === 't001' ? '同目录歌词 · 已同步' : '未找到同目录歌词文件'}</div>
        ${t.id === 't001' ? lyrics : `<div class="lyric-empty">该曲目暂无歌词，可在同目录放置同名 .lrc 文件</div>`}
      </div>
    </div>
  </div></div></div>`;
}

function renderPlaylists() {
  return `<div class="page-head"><div><h1>歌单</h1><p>歌单在两端保持一致，可导入导出为 M3U 与 JSON</p></div><div class="spacer"></div><button class="btn primary" data-action="create-playlist">${icon('plus', 16)}新建歌单</button></div>
  <div class="playlist-grid">${state.playlists.map(playlistCard).join('')}</div>`;
}

function renderPlaylistDetail() {
  const pl = state.playlists.find(p => p.id === state.params.playlistId) || state.playlists[0];
  const tracks = pl.trackIds.map(id => allTracks().find(t => t.id === id)).filter(Boolean);
  return `<button class="btn ghost" data-view="playlists" style="margin-bottom:14px">${icon('chevronLeft', 16)}返回歌单</button>
  <div class="card detail-hero">
    <div class="playlist-art" style="width:150px;height:150px;border-radius:16px;font-size:48px;background:${playlistArt(pl)}">${icon('playlist', 48)}</div>
    <div class="hero-info"><div class="hero-kicker">歌单</div><h1 class="hero-title">${esc(pl.name)}</h1><div class="hero-desc">${esc(pl.desc)}</div>
      <div class="hero-meta"><span>${tracks.length} 首曲目</span><span>在本机与 2 台设备间同步</span><span>最后修改 今天 14:32</span></div>
      <div class="hero-actions"><button class="btn primary" data-action="play-playlist" data-id="${pl.id}">${icon('play', 16)}播放全部</button><button class="btn" data-action="export-playlist">${icon('download', 16)}导出歌单</button><button class="btn" data-action="track-menu" data-id="${tracks[0] ? tracks[0].id : ''}">${icon('more', 16)}更多</button></div>
    </div>
  </div>
  ${renderTrackTable(tracks)}`;
}

function renderTagEdit() {
  const t = allTracks().find(x => x.id === state.tagTrackId) || allTracks()[0];
  const options = allTracks().map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.title)} — ${esc(x.artist || '未知艺术家')}</option>`).join('');
  const src = t.source === 'filename' ? '文件名推断' : t.source === 'guess' ? '规则推断' : '内嵌标签';
  return `<div class="page-head"><div><h1>标签编辑</h1><p>修改写入本地文件，并保留字段来源与撤销记录</p></div><div class="spacer"></div><button class="btn" data-action="undo-tags">${icon('refresh', 16)}撤销上次修改</button></div>
  <div class="card panel">
    <h3 class="panel-title">选择曲目</h3><p class="panel-desc">可逐首编辑，也可在曲库首页勾选多首批量修改。</p>
    <div class="select-wrap" style="width:100%"><select id="tag-track-select" style="width:100%;height:40px">${options}</select>${icon('chevronDown', 14)}</div>
  </div>
  <div style="height:18px"></div>
  <div class="card panel">
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:20px">
      <img class="cover md" src="${coverFor(t.album || t.title, 160)}" alt="" />
      <div><div style="font-weight:700">${esc(t.title)}</div><div class="artist-meta">${esc(t.path)}</div><div style="margin-top:6px"><span class="tag-pill ok">${esc(t.format)}</span> <span class="source-badge">来源：${src}</span></div></div>
    </div>
    <form id="tag-form">
      <input type="hidden" name="trackId" value="${t.id}" />
      <div class="form-grid">
        <div class="field"><label>标题</label><input name="title" value="${esc(t.title)}" /><div class="field-hint">当前来源：${src}</div></div>
        <div class="field"><label>艺术家</label><input name="artist" value="${esc(t.artist)}" /><div class="field-hint">多艺术家请用 / 分隔</div></div>
        <div class="field"><label>专辑</label><input name="album" value="${esc(t.album)}" /><div class="field-hint">修改后可重新触发归并</div></div>
        <div class="field"><label>专辑艺术家</label><input name="albumArtist" value="${esc(t.artist)}" /></div>
        <div class="field"><label>年份</label><input name="year" value="${t.year || ''}" /></div>
        <div class="field"><label>音轨号 / 碟号</label><input name="trackNo" value="${t.trackNo || ''}" placeholder="例如 3 / 1" /></div>
      </div>
      <div class="field" style="margin-top:18px"><label>备注</label><textarea name="note" placeholder="记录修改原因，便于跨端冲突时判断"></textarea></div>
      <div style="display:flex;gap:10px;margin-top:20px"><button class="btn primary" type="submit">${icon('check', 16)}保存修改</button><button class="btn" type="button" data-action="reset-tags">恢复原值</button></div>
    </form>
  </div>`;
}

function renderPending() {
  const items = [...PENDING].filter(p => state.pendingIds.has(p.id)).map(p => `<div class="pending-item">
    <div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">${icon('alert', 18)}</div>
    <div class="pending-main"><div class="pending-title">${esc(p.title)}</div><div class="pending-reason">${esc(p.reason)} · 建议：${esc(p.suggestion)} · ${esc(p.source)}</div></div>
    <div class="confidence"><div class="confidence-value">置信度 ${p.confidence}%</div><div class="progress"><i style="width:${p.confidence}%"></i></div></div>
    <button class="btn sm" data-action="pending-edit" data-id="${p.id}">${icon('edit', 14)}修改</button>
    <button class="btn sm primary" data-action="pending-confirm" data-id="${p.id}">${icon('check', 14)}确认</button>
    <button class="btn sm ghost" data-action="pending-skip" data-id="${p.id}" title="忽略">${icon('x', 14)}</button>
  </div>`).join('');
  return `<div class="page-head"><div><h1>待确认区</h1><p>${state.pendingIds.size} 项低置信度记录 · 集中处理后曲库即可使用</p></div><div class="spacer"></div><button class="btn" data-action="pending-skip-all">全部忽略</button><button class="btn primary" data-action="pending-confirm-all">${icon('check', 16)}全部确认</button></div>
  <div class="card">${items || `<div class="empty">${icon('check', 42)}<div>所有记录都已处理完成</div></div>`}</div>
  <p style="font-size:12px;color:var(--muted);margin-top:14px">说明：确认操作会按建议写入标签，并可在标签编辑页撤销；忽略的记录仍保留原始标签。</p>`;
}

function renderSync() {
  const devices = DEVICES.map(d => `<div class="device-card" style="border-bottom:1px solid var(--border)">
    <div class="device-icon">${icon(d.type, 21)}</div>
    <div style="flex:1"><div class="device-name">${esc(d.name)} ${d.paired ? '' : '<span class="status-pill offline">未配对</span>'}</div><div class="device-meta">${esc(d.ip)} · 上次同步 ${esc(d.lastSync)}</div></div>
    <span class="status-pill ${d.status}">${d.status === 'online' ? '在线' : '离线'}</span>
    <button class="btn sm ${d.paired ? '' : 'primary'}" data-action="pair-device" data-id="${d.id}">${d.paired ? '同步' : '配对'}</button>
  </div>`).join('');
  const conflicts = [...CONFLICTS].filter(c => state.conflictIds.has(c.id)).map(c => `<div class="conflict-item">
    <div class="conflict-head"><span class="tag-pill">${esc(c.type)}</span><strong>${esc(c.entity)}</strong></div>
    <div class="conflict-options">
      <button class="conflict-opt" data-action="resolve-conflict" data-id="${c.id}"><strong>保留本机</strong><br/>${esc(c.local)}</button>
      <button class="conflict-opt" data-action="resolve-conflict" data-id="${c.id}"><strong>保留远端</strong><br/>${esc(c.remote)}</button>
    </div>
  </div>`).join('');
  return `<div class="page-head"><div><h1>跨端同步</h1><p>同一局域网内配对，只同步歌单、标签、封面与播放进度的变更</p></div><div class="spacer"></div><button class="btn" data-action="manual-pair">${icon('link', 16)}手动输入地址</button><button class="btn primary" data-action="sync-start">${icon('sync', 16)}${state.syncing ? '同步中…' : '立即同步'}</button></div>
  <div class="stat-grid">
    ${statCard('wifi', '在线设备', '2', '#7fa597')}
    ${statCard('database', '待同步变更', '37', '#7c96a6')}
    ${statCard('music', '已缓存音频', '184 首', '#c1a06a')}
    ${statCard('alert', '冲突项', String(state.conflictIds.size), '#c89b98')}
  </div>
  <div class="card" style="margin-bottom:20px">${devices}</div>
  <div class="card panel" style="margin-bottom:20px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
    <div style="background:var(--surface-2);padding:14px 18px;border-radius:14px"><div class="pair-code">829314</div><div class="artist-meta">一次性配对码 · 5 分钟内有效</div></div>
    <div style="flex:1;min-width:220px"><h3 class="panel-title">配对已加密</h3><p class="panel-desc">双方确认后交换公钥，未配对设备无法读取曲库信息。扫码配对适用于手机。</p><div style="display:flex;gap:10px"><button class="btn sm" data-action="show-qr">${icon('qr', 15)}显示二维码</button><button class="btn sm" data-action="copy-code">复制配对码</button></div></div>
  </div>
  <div class="card panel" style="margin-bottom:20px">
    <h3 class="panel-title">同步进度</h3><p class="panel-desc" data-sync-status>${state.synced ? '同步完成 · 两端歌单与进度一致' : '等待开始 · 上次同步 12 分钟前'}</p>
    <div class="progress"><i data-sync-progress style="width:${state.syncProgress}%"></i></div>
    <div class="time-row"><span>歌单与标签</span><span data-sync-percent>${state.syncProgress}%</span></div>
  </div>
  <div class="section-head"><h2>冲突项</h2><div class="spacer"></div><span style="font-size:12px;color:var(--muted)">需逐条选择，不会静默覆盖</span></div>
  <div class="card">${conflicts || `<div class="empty">${icon('check', 42)}<div>没有待处理的冲突</div></div>`}</div>`;
}

function renderSettings() {
  const toggle = (key, iconName, name, desc) => `<div class="setting-row">${icon(iconName, 18)}<div class="setting-main"><div class="setting-name">${name}</div><div class="setting-desc">${desc}</div></div><button class="switch ${state.settings[key] ? 'on' : ''}" data-action="toggle-setting" data-key="${key}" aria-label="${name}"></button></div>`;
  return `<div class="page-head"><div><h1>设置</h1><p>所有设置仅保存在本机，随同步迁移到另一设备</p></div></div>
  <div class="settings-group"><h3>曲库与扫描</h3><div class="card settings-card">
    ${toggle('scanOnStartup', 'scan', '启动时扫描', '后台增量更新，扫描期间可正常浏览曲库')}
    <div class="setting-row">${icon('folder', 18)}<div class="setting-main"><div class="setting-name">音乐目录</div><div class="setting-desc">D:/音乐、D:/下载 · 已排除临时目录</div></div><button class="btn sm" data-action="add-folder">管理</button></div>
    <div class="setting-row">${icon('database', 18)}<div class="setting-main"><div class="setting-name">库一致性校验</div><div class="setting-desc">列出磁盘已不存在的记录与重复项</div></div><button class="btn sm" data-action="library-check">开始校验</button></div>
  </div></div>
  <div class="settings-group"><h3>播放与音效</h3><div class="card settings-card">
    ${toggle('gapless', 'music', '无缝播放', '在支持的格式间减少切歌间隙')}
    ${toggle('crossfade', 'sparkle', '切换淡入淡出', '切歌时平滑过渡，避免爆音')}
    <div class="setting-row">${icon('settings', 18)}<div class="setting-main"><div class="setting-name">均衡器</div><div class="setting-desc">10 段均衡器 · 当前预设：流行</div></div><button class="btn sm" data-action="open-eq">调节</button></div>
  </div></div>
  <div class="settings-group"><h3>跨端同步</h3><div class="card settings-card">
    ${toggle('autoSync', 'sync', '自动同步', '同一局域网设备在线时自动增量同步')}
    ${toggle('downloadAudio', 'download', '音频按需下载', '关闭时未下载曲目使用局域网推流')}
    <div class="setting-row">${icon('shield', 18)}<div class="setting-main"><div class="setting-name">配对设备</div><div class="setting-desc">2 台已授权设备 · 凭证仅保存在本机</div></div><button class="btn sm" data-view="sync">查看</button></div>
  </div></div>
  <div class="settings-group"><h3>外观</h3><div class="card settings-card">
    <div class="setting-row">${icon('sun', 18)}<div class="setting-main"><div class="setting-name">主题</div><div class="setting-desc">跟随当前选择，重启后保留</div></div><div class="segmented"><button class="${state.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-theme="light">浅色</button><button class="${state.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-theme="dark">深色</button></div></div>
  </div></div>
  <div class="settings-group"><h3>备份与关于</h3><div class="card settings-card">
    <div class="setting-row">${icon('download', 18)}<div class="setting-main"><div class="setting-name">导出备份包</div><div class="setting-desc">包含歌单、标签、封面与播放状态，不含音频文件</div></div><button class="btn sm" data-action="backup-export">导出</button></div>
    <div class="setting-row">${icon('upload', 18)}<div class="setting-main"><div class="setting-name">导入备份包</div><div class="setting-desc">在新设备上完整还原曲库元数据</div></div><button class="btn sm" data-action="backup-import">导入</button></div>
    <div class="setting-row">${icon('info', 18)}<div class="setting-main"><div class="setting-name">关于共鸣</div><div class="setting-desc">V1.0 · 本地音乐，跨端共用一份曲库</div></div><span class="tag-pill ok">隐私优先</span></div>
  </div></div>`;
}

/* ---------------- 外壳渲染 ---------------- */
function renderNav() {
  const item = ([view, label, ico]) => `<button class="nav-item ${state.currentView === view || (state.currentView === 'albumDetail' && view === 'albums') || (state.currentView === 'playlistDetail' && view === 'playlists') ? 'active' : ''}" data-view="${view}">${icon(ico, 18)}<span>${label}</span>${view === 'pending' && state.pendingIds.size ? `<span class="nav-badge">${state.pendingIds.size}</span>` : ''}</button>`;
  document.getElementById('nav-main').innerHTML = NAV_MAIN.map(item).join('');
  document.getElementById('nav-manage').innerHTML = NAV_MANAGE.map(item).join('');
  document.getElementById('bottom-nav').innerHTML = NAV_BOTTOM.map(([view, label, ico]) => `<button class="${state.currentView === view || (state.currentView === 'albumDetail' && view === 'albums') || (state.currentView === 'playlistDetail' && view === 'playlists') ? 'active' : ''}" data-view="${view}">${icon(ico, 20)}<span>${label}</span></button>`).join('');
  document.getElementById('brand-mark').innerHTML = icon('music', 20);
  document.getElementById('search-icon').innerHTML = icon('search', 16);
  document.getElementById('theme-btn').innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon', 17);
  document.getElementById('sync-btn').innerHTML = icon('sync', 17);
  const desktopBtn = document.querySelectorAll('[data-action="preview-desktop"]')[0];
  const mobileBtn = document.querySelectorAll('[data-action="preview-mobile"]')[0];
  if (desktopBtn) desktopBtn.innerHTML = icon('laptop', 15);
  if (mobileBtn) mobileBtn.innerHTML = icon('phone', 15);
  document.getElementById('sidebar-sync-text').textContent = state.syncing ? '正在同步变更…' : '2 台设备已配对 · 同步正常';
  document.getElementById('sidebar-dot').classList.toggle('offline', state.syncing);
}

function renderMini() {
  const t = currentTrack();
  const pct = Math.min(100, (state.progress / t.duration) * 100);
  document.getElementById('mini-player').innerHTML = `<div class="mini-track" data-view="player">
    <img class="cover sm" src="${coverFor(t.album || t.title, 96)}" alt="" />
    <div style="min-width:0"><div class="track-title">${esc(t.title)}</div><div class="track-sub">${esc(t.artist || '未知艺术家')}</div></div>
  </div>
  <div class="mini-center">
    <div class="mini-controls">
      <button class="ctrl small ${state.shuffle ? 'active' : ''}" data-action="shuffle">${icon('shuffle', 18)}</button>
      <button class="ctrl" data-action="prev">${icon('prev', 18)}</button>
      <button class="ctrl main" data-action="toggle-play"><span data-play-icon>${icon(state.isPlaying ? 'pause' : 'play', 16)}</span></button>
      <button class="ctrl" data-action="next">${icon('next', 18)}</button>
      <button class="ctrl small ${state.repeat ? 'active' : ''}" data-action="repeat">${icon('repeat', 18)}</button>
    </div>
    <div class="mini-progress"><span data-current-time>${formatTime(state.progress)}</span><div class="progress" data-seek="mini"><i data-progress-bar style="width:${pct}%"></i></div><span data-total-time>${formatTime(t.duration)}</span></div>
  </div>
  <div class="mini-right">
    <div class="volume-wrap" style="display:flex;align-items:center;gap:8px;color:var(--muted)">${icon('volume', 17)}<input class="volume-slider" type="range" min="0" max="100" value="${state.volume}" data-volume aria-label="音量" /></div>
    <button class="icon-btn" data-action="show-queue" title="播放队列">${icon('list', 17)}</button>
  </div>`;
}

function renderPlayerDock() {
  const t = currentTrack();
  const cover = coverFor(t.album || t.title, 700);
  const pct = Math.min(100, (state.progress / t.duration) * 100);
  const lines = LYRICS.slice(0, 5).map(line => {
    const m = line.match(/^\[(\d+):(\d+)\]/);
    const sec = m ? Number(m[1]) * 60 + Number(m[2]) : 0;
    return { sec, text: line.replace(/^\[\d+:\d+\]\s*/, '') };
  });
  let activeIdx = 0;
  lines.forEach((l, i) => { if (state.progress >= l.sec) activeIdx = i; });
  const lyricHtml = lines.map((l, i) => `<div class="dock-lyric ${i === activeIdx ? 'active' : ''}" data-lyric-line="${l.sec}">${esc(l.text)}</div>`).join('');
  document.getElementById('player-dock').innerHTML = `<div class="dock-bg" style="background-image:url('${cover}')"></div><div class="dock-sheen"></div>
    <div class="dock-body">
      <div class="dock-top"><span class="dock-kicker">NOW PLAYING · 本地播放</span><button data-action="show-queue" title="播放队列">${icon('list', 16)}</button></div>
      <div class="dock-art"><div class="dock-art-inner"><img src="${cover}" alt="封面" /></div><span class="dock-art-ring"></span></div>
      <div class="dock-meta"><h2>${esc(t.title)}</h2><p>${esc(t.artist || '未知艺术家')} · ${esc(t.album || '未归类专辑')}</p>
        <div class="dock-tags"><span class="tag-pill ok">${esc(t.format)}</span><span class="tag-pill">${esc(t.bitrate)}</span></div>
      </div>
      <div class="dock-progress-wrap">
        <div class="progress dock-progress" data-seek="dock"><i data-progress-bar style="width:${pct}%"></i></div>
        <div class="time-row"><span data-current-time>${formatTime(state.progress)}</span><span data-total-time>${formatTime(t.duration)}</span></div>
      </div>
      <div class="dock-controls">
        <button class="ctrl small ${state.shuffle ? 'active' : ''}" data-action="shuffle" title="随机">${icon('shuffle', 16)}</button>
        <button class="ctrl" data-action="prev" title="上一首">${icon('prev', 18)}</button>
        <button class="ctrl main" data-action="toggle-play" title="播放/暂停"><span data-play-icon>${icon(state.isPlaying ? 'pause' : 'play', 20)}</span></button>
        <button class="ctrl" data-action="next" title="下一首">${icon('next', 18)}</button>
        <button class="ctrl small ${state.repeat ? 'active' : ''}" data-action="repeat" title="单曲循环">${icon('repeat', 16)}</button>
      </div>
      <div class="dock-lyric-card"><div class="dock-lyric-title">歌词 · 随播放滚动</div>${lyricHtml}</div>
      <div class="dock-foot"><button data-view="player">${icon('music', 15)}完整播放页</button><button data-action="track-menu" data-id="${t.id}">${icon('more', 15)}曲目操作</button></div>
    </div>`;
}

const VIEWS = {
  library: renderLibrary,
  albums: renderAlbums,
  albumDetail: renderAlbumDetail,
  artists: renderArtists,
  folders: renderFolders,
  search: renderSearch,
  player: renderPlayer,
  playlists: renderPlaylists,
  playlistDetail: renderPlaylistDetail,
  tagEdit: renderTagEdit,
  pending: renderPending,
  sync: renderSync,
  settings: renderSettings
};

function render() {
  const meta = VIEW_META[state.currentView] || VIEW_META.library;
  document.body.classList.toggle('preview-mobile', state.previewMode === 'mobile');
  document.getElementById('topbar-title').textContent = meta[0];
  document.getElementById('topbar-sub').textContent = meta[1];
  document.getElementById('view').innerHTML = (VIEWS[state.currentView] || renderLibrary)();
  document.querySelectorAll('[data-action="preview-desktop"]').forEach(el => el.classList.toggle('active', state.previewMode === 'desktop'));
  document.querySelectorAll('[data-action="preview-mobile"]').forEach(el => el.classList.toggle('active', state.previewMode === 'mobile'));
  renderNav();
  renderMini();
  renderPlayerDock();
  updateProgressUI();
}

function navigate(view, params = {}) {
  state.currentView = view;
  state.params = params;
  const search = document.getElementById('global-search');
  if (search && view !== 'search') search.value = '';
  closeModal();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- 播放器 ---------------- */
function playTrack(id) {
  if (!allTracks().some(t => t.id === id)) return;
  state.currentTrackId = id;
  state.progress = 0;
  state.isPlaying = true;
  if (!state.queue.includes(id)) state.queue.push(id);
  render();
  toast(`正在播放 · ${currentTrack().title}`);
}
function togglePlay() {
  state.isPlaying = !state.isPlaying;
  renderMini();
  updatePlayIcons();
  toast(state.isPlaying ? '继续播放' : '已暂停');
}
function nextTrack() {
  const i = state.queue.indexOf(state.currentTrackId);
  playTrack(state.queue[(i + 1 + state.queue.length) % state.queue.length]);
}
function prevTrack() {
  const i = state.queue.indexOf(state.currentTrackId);
  if (state.progress > 5) { state.progress = 0; updateProgressUI(); return; }
  playTrack(state.queue[(i - 1 + state.queue.length) % state.queue.length]);
}
function updatePlayIcons() {
  document.querySelectorAll('[data-play-icon]').forEach(el => {
    const size = el.closest('.mini-controls') ? 16 : el.closest('.dock-controls') ? 20 : 26;
    el.innerHTML = icon(state.isPlaying ? 'pause' : 'play', size);
  });
}
function updateProgressUI() {
  const t = currentTrack();
  const pct = Math.max(0, Math.min(100, (state.progress / t.duration) * 100));
  document.querySelectorAll('[data-progress-bar]').forEach(el => { el.style.width = pct + '%'; });
  document.querySelectorAll('[data-current-time]').forEach(el => { el.textContent = formatTime(state.progress); });
  document.querySelectorAll('[data-total-time]').forEach(el => { el.textContent = formatTime(t.duration); });
  document.querySelectorAll('[data-lyric-line]').forEach(el => {
    const sec = Number(el.dataset.lyricLine);
    const next = el.nextElementSibling ? Number(el.nextElementSibling.dataset.lyricLine || 0) : Infinity;
    el.classList.toggle('active', state.progress >= sec && state.progress < next);
  });
  updatePlayIcons();
}

setInterval(() => {
  if (!state.isPlaying) return;
  state.progress += 1;
  if (state.progress >= currentTrack().duration) {
    if (state.repeat) state.progress = 0;
    else { nextTrack(); return; }
  }
  const miniBar = document.querySelector('.mini-progress [data-progress-bar]');
  if (miniBar) updateProgressUI();
}, 1000);

/* ---------------- 弹层 ---------------- */
function openModal(html) {
  document.getElementById('modal-root').innerHTML = `<div class="modal-overlay" data-action="close-modal"><div class="modal" data-modal>${html}</div></div>`;
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

function openTrackMenu(id) {
  const t = allTracks().find(x => x.id === id);
  if (!t) return;
  openModal(`<div class="modal-head"><h3>${esc(t.title)}</h3><button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <div class="modal-list">
      <button data-action="add-to-playlist" data-id="${id}">${icon('plus', 17)}加入歌单</button>
      <button data-action="edit-track" data-id="${id}">${icon('edit', 17)}编辑标签</button>
      <button data-action="copy-path" data-id="${id}">${icon('link', 17)}复制本地路径</button>
      <button data-action="remove-track" data-id="${id}">${icon('trash', 17)}从曲库移除记录</button>
    </div>
    <p class="artist-meta" style="margin:14px 2px 0">${esc(t.path)}</p>`);
}

function openAddToPlaylist(id) {
  openModal(`<div class="modal-head"><h3>加入歌单</h3><button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <div class="modal-list">${state.playlists.map(p => `<button data-action="confirm-add-playlist" data-id="${p.id}" data-track="${id}"><span class="playlist-art" style="width:28px;height:28px;border-radius:7px;background:${playlistArt(p)}">${icon('playlist', 15)}</span>${esc(p.name)}</button>`).join('')}</div>
    <button class="btn primary" style="width:100%;margin-top:14px" data-action="create-playlist">${icon('plus', 16)}新建歌单</button>`);
}

function openCreatePlaylist() {
  openModal(`<div class="modal-head"><h3>新建歌单</h3><button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <div class="field"><label>歌单名称</label><input id="new-playlist-name" placeholder="例如：通勤 · 地铁到公司" /></div>
    <div class="field" style="margin-top:14px"><label>描述（可选）</label><input id="new-playlist-desc" placeholder="这个歌单适合什么场景？" /></div>
    <button class="btn primary" style="width:100%;margin-top:18px" data-action="confirm-create-playlist">创建歌单</button>`);
}

function openQueue() {
  const tracks = state.queue.map(id => allTracks().find(t => t.id === id)).filter(Boolean);
  openModal(`<div class="modal-head"><h3>播放队列 · ${tracks.length} 首</h3><button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <div class="modal-list">${tracks.map((t, i) => `<button data-action="queue-track" data-id="${t.id}"><span style="color:var(--muted);width:22px">${String(i + 1).padStart(2, '0')}</span><span style="flex:1;min-width:0"><span class="track-title">${esc(t.title)}</span><br/><span class="artist-meta">${esc(t.artist)}</span></span><span style="color:var(--muted);font-size:11px">${formatTime(t.duration)}</span></button>`).join('')}</div>`);
}

function openEq() {
  openModal(`<div class="modal-head"><h3>10 段均衡器</h3><button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <p class="panel-desc">当前预设：流行 · 调节实时生效，切换无爆音</p>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:6px;height:150px;padding:10px 0;border-bottom:1px solid var(--border)">
      ${[4, 3, 1, -1, -2, 0, 2, 3, 2, 1].map((v, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1"><div style="height:${50 + v * 12}px;width:10px;border-radius:6px;background:${v >= 0 ? 'var(--primary)' : 'var(--surface-3)'}"></div><span style="font-size:9px;color:var(--muted)">${[31, 62, 125, 250, 500, '1k', '2k', '4k', '8k', '16k'][i]}</span></div>`).join('')}
    </div>
    <div style="display:flex;gap:10px;margin-top:18px"><button class="btn primary" data-action="close-modal">保存预设</button><button class="btn" data-action="close-modal">导入 / 导出</button></div>`);
}

/* ---------------- 同步 ---------------- */
function startSync() {
  if (state.syncing) return;
  state.syncing = true;
  state.syncProgress = 0;
  state.synced = false;
  renderNav();
  render();
  clearInterval(state.syncTimer);
  state.syncTimer = setInterval(() => {
    state.syncProgress = Math.min(100, state.syncProgress + 4);
    const bar = document.querySelector('[data-sync-progress]');
    const label = document.querySelector('[data-sync-percent]');
    const status = document.querySelector('[data-sync-status]');
    if (bar) bar.style.width = state.syncProgress + '%';
    if (label) label.textContent = state.syncProgress + '%';
    if (status) status.textContent = state.syncProgress < 45 ? '正在同步歌单与标签…' : state.syncProgress < 85 ? '正在同步封面与播放进度…' : '即将完成…';
    if (state.syncProgress >= 100) {
      clearInterval(state.syncTimer);
      state.syncing = false;
      state.synced = true;
      render();
      toast('同步完成 · 两端数据一致');
    }
  }, 140);
}

/* ---------------- 事件 ---------------- */
document.addEventListener('click', e => {
  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    const id = actionEl.dataset.id;
    e.stopPropagation();
    switch (action) {
      case 'toggle-theme':
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = state.theme;
        try { localStorage.setItem('resonance-theme', state.theme); } catch (err) {}
        render(); toast(state.theme === 'dark' ? '已切换到深色主题' : '已切换到浅色主题'); return;
      case 'set-theme':
        state.theme = actionEl.dataset.theme;
        document.documentElement.dataset.theme = state.theme;
        try { localStorage.setItem('resonance-theme', state.theme); } catch (err) {}
        render(); return;
      case 'preview-desktop': state.previewMode = 'desktop'; render(); toast('已切换到桌面端预览'); return;
      case 'preview-mobile': state.previewMode = 'mobile'; render(); toast('已切换到移动端预览'); return;
      case 'set-category': state.category = actionEl.dataset.cat; state.libraryTab = 'songs'; render(); return;
      case 'library-tab': state.libraryTab = actionEl.dataset.tab; render(); return;
      case 'toggle-more': state.showAllTracks = !state.showAllTracks; render(); return;
      case 'dismiss-scan': state.scanDismissed = true; render(); return;
      case 'scan': state.scanDismissed = false; render(); toast('已在后台启动增量扫描'); return;
      case 'scan-detail': navigate('pending'); return;
      case 'add-folder': toast('原型演示：此处将打开系统目录选择器'); return;
      case 'upload-cover': toast('原型演示：可上传并裁剪专辑封面'); return;
      case 'toggle-play': togglePlay(); return;
      case 'next': nextTrack(); return;
      case 'prev': prevTrack(); return;
      case 'shuffle': state.shuffle = !state.shuffle; render(); toast(state.shuffle ? '随机播放已开启' : '随机播放已关闭'); return;
      case 'repeat': state.repeat = !state.repeat; render(); toast(state.repeat ? '单曲循环已开启' : '顺序播放'); return;
      case 'play-album': {
        const a = ALBUMS.find(x => x.id === id);
        const ids = allTracks().filter(t => t.albumId === id).map(t => t.id);
        state.queue = ids.length ? ids : state.queue;
        playTrack(state.queue[0]); if (a) toast(`正在播放专辑 · ${a.name}`); return;
      }
      case 'play-artist': {
        const name = actionEl.dataset.name;
        const ids = allTracks().filter(t => t.artist === name).map(t => t.id);
        state.queue = ids; playTrack(ids[0]); return;
      }
      case 'add-album-playlist': openAddToPlaylist(allTracks().find(t => t.albumId === id)?.id || 't001'); return;
      case 'edit-album': toast('原型演示：专辑信息将进入待确认区'); return;
      case 'clear-artist': state.selectedArtist = null; render(); return;
      case 'toggle-folder': {
        const p = actionEl.dataset.path;
        if (state.expandedFolders.has(p)) state.expandedFolders.delete(p); else state.expandedFolders.add(p);
        render(); return;
      }
      case 'browse-folder': toast(`原型演示：浏览目录 ${actionEl.dataset.path}`); return;
      case 'quick-search': state.searchQuery = actionEl.dataset.q; document.getElementById('global-search').value = state.searchQuery; render(); return;
      case 'clear-search': state.searchQuery = ''; document.getElementById('global-search').value = ''; render(); return;
      case 'show-queue': openQueue(); return;
      case 'toggle-volume': toast(`当前音量 ${state.volume}%`); return;
      case 'track-menu': openTrackMenu(id); return;
      case 'close-modal':
        if (actionEl.classList.contains('modal-overlay') && e.target !== actionEl) return;
        closeModal(); return;
      case 'add-to-playlist': openAddToPlaylist(id); return;
      case 'confirm-add-playlist': {
        const pl = state.playlists.find(p => p.id === id);
        const tid = actionEl.dataset.track;
        if (pl && tid && !pl.trackIds.includes(tid)) { pl.trackIds.push(tid); toast(`已加入「${pl.name}」`); }
        closeModal(); render(); return;
      }
      case 'create-playlist': openCreatePlaylist(); return;
      case 'confirm-create-playlist': {
        const nameInput = document.getElementById('new-playlist-name');
        const name = nameInput && nameInput.value.trim();
        if (!name) { toast('请输入歌单名称'); return; }
        const pl = { id: 'pl-' + Date.now(), name, desc: (document.getElementById('new-playlist-desc') || {}).value?.trim() || '自定义歌单', trackIds: [], c1: '#7C96A6', c2: '#C89B98' };
        state.playlists.unshift(pl); closeModal(); navigate('playlistDetail', { playlistId: pl.id }); toast('歌单已创建'); return;
      }
      case 'edit-track': state.tagTrackId = id; closeModal(); navigate('tagEdit'); return;
      case 'copy-path': {
        const t = allTracks().find(x => x.id === id);
        if (t && navigator.clipboard) navigator.clipboard.writeText(t.path).catch(() => {});
        closeModal(); toast('已复制本地路径'); return;
      }
      case 'remove-track': state.removedTracks.add(id); closeModal(); render(); toast('已从曲库移除记录，磁盘文件未删除'); return;
      case 'play-playlist': {
        const pl = state.playlists.find(p => p.id === id);
        state.queue = (pl ? pl.trackIds : []).filter(tid => allTracks().some(t => t.id === tid));
        if (state.queue.length) playTrack(state.queue[0]); return;
      }
      case 'export-playlist': toast('已导出 M3U 与 JSON 歌单文件'); return;
      case 'undo-tags': toast('已恢复上一次标签修改'); return;
      case 'reset-tags': render(); return;
      case 'pending-confirm': state.pendingIds.delete(id); render(); toast('已按建议确认并写入标签'); return;
      case 'pending-skip': state.pendingIds.delete(id); render(); toast('已忽略该记录'); return;
      case 'pending-edit': state.tagTrackId = 't023'; navigate('tagEdit'); return;
      case 'pending-confirm-all': state.pendingIds.clear(); render(); toast('全部记录已确认'); return;
      case 'pending-skip-all': state.pendingIds.clear(); render(); toast('已忽略全部记录'); return;
      case 'sync-start': startSync(); return;
      case 'pair-device': toast(id === 'dev-03' ? '已发起配对请求' : '已开始与设备同步变更'); return;
      case 'manual-pair': toast('原型演示：输入对方 IP 与配对码'); return;
      case 'show-qr': toast('原型演示：显示手机扫码配对二维码'); return;
      case 'copy-code': if (navigator.clipboard) navigator.clipboard.writeText('829314').catch(() => {}); toast('配对码已复制'); return;
      case 'resolve-conflict': state.conflictIds.delete(id); render(); toast('冲突已解决'); return;
      case 'toggle-setting': {
        const key = actionEl.dataset.key;
        state.settings[key] = !state.settings[key];
        try { localStorage.setItem('resonance-settings', JSON.stringify(state.settings)); } catch (err) {}
        render(); toast('设置已保存'); return;
      }
      case 'open-eq': openEq(); return;
      case 'backup-export': toast('已生成备份包：歌单、标签、封面与播放状态'); return;
      case 'backup-import': toast('原型演示：选择备份包文件'); return;
      case 'library-check': toast('校验完成：2 条记录指向已不存在的磁盘文件'); return;
      case 'queue-track': closeModal(); playTrack(id); return;
      case 'open-album': if (id) navigate('albumDetail', { albumId: id }); return;
      default: return;
    }
  }

  const albumEl = e.target.closest('[data-album]');
  if (albumEl && !e.target.closest('[data-action]')) { navigate('albumDetail', { albumId: albumEl.dataset.album }); return; }
  const artistEl = e.target.closest('[data-artist]');
  if (artistEl) { state.selectedArtist = artistEl.dataset.artist; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const playlistEl = e.target.closest('[data-playlist]');
  if (playlistEl && !e.target.closest('[data-action]')) { navigate('playlistDetail', { playlistId: playlistEl.dataset.playlist }); return; }
  const viewEl = e.target.closest('[data-view]');
  if (viewEl) { navigate(viewEl.dataset.view); return; }
  const playEl = e.target.closest('[data-play]');
  if (playEl) { playTrack(playEl.dataset.play); return; }
  const seekEl = e.target.closest('[data-seek]');
  if (seekEl) {
    const rect = seekEl.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    state.progress = Math.floor(pct * currentTrack().duration);
    updateProgressUI(); return;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'global-search') {
    state.searchQuery = e.target.value;
    if (state.currentView !== 'search') navigate('search');
    else render();
  }
  if (e.target.id === 'sort-select') { state.sort = e.target.value; render(); }
  if (e.target.id === 'volume') { state.volume = Number(e.target.value); }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'tag-form') {
    e.preventDefault();
    const f = new FormData(e.target);
    const t = allTracks().find(x => x.id === f.get('trackId'));
    if (t) {
      t.title = f.get('title') || t.title;
      t.artist = f.get('artist') || '';
      t.album = f.get('album') || '';
      t.year = Number(f.get('year')) || 0;
      t.status = 'ok';
      state.pendingIds.delete(t.id);
      toast('标签已保存到本地文件');
      render();
    }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'tag-track-select') { state.tagTrackId = e.target.value; render(); }
});

/* ---------------- 启动 ---------------- */
render();
