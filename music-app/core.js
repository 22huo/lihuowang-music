/**
 * 核心纯逻辑（无 DOM / 无网络）：文件名元数据解析、曲库过滤排序、歌单操作。
 * 同时支持浏览器全局与 Node require，便于单测。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const AUDIO_EXT = /\.(mp3|m4a|aac|flac|wav|ogg|opus|wma|ape)$/i;
  const SEPARATORS = /\s+[-–—_]\s+|\s{2,}|\s*\/\s*/;

  function isAudioFile(name) { return AUDIO_EXT.test(String(name || '')); }

  function stripExt(name) { return String(name || '').replace(AUDIO_EXT, ''); }

  // 从文件名解析标题/艺术家，支持「艺术家 - 标题」「01. 标题」「[站点] 标题」等常见形态
  function parseFilename(name) {
    const raw = stripExt(name).trim();
    let title = raw, artist = '', album = '', trackNo = 0;
    let m = raw.match(/^\s*(\d{1,2})[\.\s-]+\s*(.+)$/);
    if (m) { trackNo = parseInt(m[1], 10); title = m[2].trim(); }
    title = title.replace(/[\[【(（][^\]】)）]*[\]】)）]/g, '').trim();
    const parts = title.split(SEPARATORS).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const guessArtist = parts[0], guessTitle = parts.slice(1).join(' - ');
      if (guessArtist.length <= 20 && guessTitle.length > 0) {
        artist = guessArtist; title = guessTitle;
      }
    }
    if (!title) title = stripExt(name) || '未命名曲目';
    return { title, artist, album, trackNo };
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = Math.floor(s / 60), ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  function formatSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    if (b < 1024 * 1024 * 1024) return (b / 1048576).toFixed(1) + ' MB';
    return (b / 1073741824).toFixed(2) + ' GB';
  }

  function durationOrder(t) { return Number(t && t.duration) || 0; }

  // 过滤 + 排序。opts: { q, category, sort, order }
  function filterTracks(tracks, opts) {
    opts = opts || {};
    let list = Array.isArray(tracks) ? tracks.slice() : [];
    const q = String(opts.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter(t => [t.title, t.artist, t.album, t.fileName]
        .some(v => String(v || '').toLowerCase().includes(q)));
    }
    if (opts.category && opts.category !== 'all') {
      const c = opts.category;
      list = list.filter(t => {
        if (c === 'lossless') return /^(FLAC|WAV|APE)$/i.test(t.format || '');
        if (c === 'favorites') return !!t.favorite;
        if (c === 'recent') return !!t.lastPlayed;
        return true;
      });
    }
    const sort = opts.sort || 'title';
    const dir = opts.order === 'desc' ? -1 : 1;
    const keyOf = {
      title: t => String(t.title || '').localeCompare(String(t.title || ''), 'zh'),
      artist: t => String(t.artist || '').localeCompare(String(t.artist || ''), 'zh'),
      duration: t => durationOrder(t),
      playCount: t => Number(t.playCount) || 0,
      added: t => Number(t.addedAt) || 0,
      recent: t => Number(t.lastPlayed) || 0
    }[sort] || (t => String(t.title || ''));
    list.sort((a, b) => {
      const av = keyOf(a), bv = keyOf(b);
      if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv, 'zh') * dir;
      return (av - bv) * dir;
    });
    return list;
  }

  function uniqueId(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  // 播放模式：order 顺序 / loop 列表循环 / single 单曲循环 / shuffle 随机
  const PLAY_MODES = ['order', 'loop', 'single', 'shuffle'];
  const PLAY_MODE_LABELS = { order: '顺序播放', loop: '列表循环', single: '单曲循环', shuffle: '随机播放' };

  // 返回下一首的下标；单曲循环返回当前；随机避开当前曲目。
  function nextIndex(mode, current, total, randomFn) {
    if (!total || total < 1) return 0;
    const cur = Math.max(0, Math.min(current | 0, total - 1));
    if (mode === 'single') return cur;
    if (mode === 'shuffle') {
      if (total === 1) return 0;
      const rnd = typeof randomFn === 'function' ? randomFn : Math.random;
      let i = Math.floor(rnd() * total) % total;
      if (i === cur) i = (i + 1) % total;
      return i;
    }
    const next = (cur + 1) % total;
    if (mode === 'order' && cur === total - 1) return -1;
    return next;
  }

  // 上一首：随机模式下退回顺序上一首，保证可预期。
  function prevIndex(mode, current, total) {
    if (!total || total < 1) return 0;
    const cur = Math.max(0, Math.min(current | 0, total - 1));
    return (cur - 1 + total) % total;
  }

  function addToPlaylist(playlist, trackIds) {
    const ids = new Set(Array.isArray(playlist.trackIds) ? playlist.trackIds : []);
    (Array.isArray(trackIds) ? trackIds : [trackIds]).forEach(id => { if (id) ids.add(id); });
    return Object.assign({}, playlist, { trackIds: Array.from(ids) });
  }

  function removeFromPlaylist(playlist, trackIds) {
    const removed = new Set(Array.isArray(trackIds) ? trackIds : [trackIds]);
    const keep = (playlist.trackIds || []).filter(id => !removed.has(id));
    return Object.assign({}, playlist, { trackIds: keep });
  }

  // 生成稳定的封面渐变（不依赖图片，完全离线），基于字符串哈希选卡其蓝粉色板
  const GRADIENTS = [
    ['#8FB8DE', '#A8B8C2'], ['#E0B5C0', '#DDBBB5'], ['#7C96A6', '#9AB0BC'],
    ['#C1A06A', '#D6C2A0'], ['#8FA9A0', '#B8C7B8'], ['#9A8FA8', '#C0B4C6']
  ];
  function hash(str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) >>> 0;
    return h;
  }
  function coverGradient(seed) {
    const pair = GRADIENTS[hash(seed || '') % GRADIENTS.length];
    return `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
  }

  return {
    isAudioFile, stripExt, parseFilename, formatTime, formatSize,
    filterTracks, uniqueId, addToPlaylist, removeFromPlaylist, coverGradient, hash,
    PLAY_MODES, PLAY_MODE_LABELS, nextIndex, prevIndex
  };
});
