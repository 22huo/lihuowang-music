// Express REST API：跨端本地音乐播放器后端
const express = require('express');
const path = require('path');
const { db, seedIfEmpty } = require('./db');

seedIfEmpty();

const app = express();
app.use(express.json());

// 命名参数(@name)整对象绑定；位置参数(?)按数组/对象值展开
function bindings(sql, params) {
  if (/@\w+/.test(sql)) return [params];
  return Array.isArray(params) ? params : Object.values(params);
}
function row(sql, params = {}) { return db.prepare(sql).get(...bindings(sql, params)); }
function all(sql, params = {}) { return db.prepare(sql).all(...bindings(sql, params)); }
function run(sql, params = {}) { return db.prepare(sql).run(...bindings(sql, params)); }
function logChange(entity, entityId, action, device) {
  run('INSERT INTO sync_changes (entity,entity_id,action,device,created_at) VALUES (?,?,?,?,?)',
    [entity, entityId, action, device || 'local', new Date().toISOString()]);
}
function trackShape(t) {
  if (!t) return null;
  return {
    ...t,
    year: t.year || undefined, trackNo: t.track_no, discNo: t.disc_no,
    playCount: t.play_count, albumId: t.album_id,
    tags: all('SELECT t.name FROM tags t JOIN track_tags tt ON tt.tag_id=t.id WHERE tt.track_id=?', { id: t.id }).map(r => r.name)
  };
}

// 健康检查
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'music-player-api', time: new Date().toISOString() }));

// 统计
app.get('/api/stats', (req, res) => {
  res.json({
    tracks: row('SELECT COUNT(*) n FROM tracks').n,
    albums: row('SELECT COUNT(*) n FROM albums').n,
    playlists: row('SELECT COUNT(*) n FROM playlists').n,
    tags: row('SELECT COUNT(*) n FROM tags').n,
    pending: row('SELECT COUNT(*) n FROM pending_items WHERE resolved=0').n,
    devices: row('SELECT COUNT(*) n FROM devices WHERE paired=1').n
  });
});

// 曲目：列表 / 搜索 / 过滤 / 排序
app.get('/api/tracks', (req, res) => {
  const { q, albumId, status, format, sort, order } = req.query;
  let sql = 'SELECT * FROM tracks WHERE 1=1';
  const p = {};
  if (q) { sql += ' AND (title LIKE @q OR artist LIKE @q OR album LIKE @q)'; p.q = `%${q}%`; }
  if (albumId) { sql += ' AND album_id=@albumId'; p.albumId = albumId; }
  if (status) { sql += ' AND status=@status'; p.status = status; }
  if (format) { sql += ' AND format=@format'; p.format = format; }
  const allowed = { title: 'title', duration: 'duration', playCount: 'play_count', recent: 'id' };
  sql += ` ORDER BY ${allowed[sort] || 'id'} ${order === 'desc' ? 'DESC' : 'ASC'}`;
  res.json(all(sql, p).map(trackShape));
});

app.get('/api/tracks/:id', (req, res) => {
  const t = row('SELECT * FROM tracks WHERE id=?', { id: req.params.id });
  if (!t) return res.status(404).json({ error: '曲目不存在' });
  res.json(trackShape(t));
});

app.patch('/api/tracks/:id', (req, res) => {
  const t = row('SELECT * FROM tracks WHERE id=?', { id: req.params.id });
  if (!t) return res.status(404).json({ error: '曲目不存在' });
  const map = { title: 'title', artist: 'artist', album: 'album', year: 'year', status: 'status' };
  const sets = [], p = { id: req.params.id };
  for (const [k, col] of Object.entries(map)) {
    if (k in req.body) { sets.push(`${col}=@${k}`); p[k] = req.body[k]; }
  }
  if (!sets.length) return res.status(400).json({ error: '没有可更新的字段' });
  run(`UPDATE tracks SET ${sets.join(',')} WHERE id=@id`, p);
  logChange('track', req.params.id, 'update', req.body.device);
  res.json(trackShape(row('SELECT * FROM tracks WHERE id=?', { id: req.params.id })));
});

app.post('/api/tracks/:id/play', (req, res) => {
  const t = row('SELECT * FROM tracks WHERE id=?', { id: req.params.id });
  if (!t) return res.status(404).json({ error: '曲目不存在' });
  run('UPDATE tracks SET play_count=play_count+1 WHERE id=?', { id: req.params.id });
  run('INSERT INTO play_history (track_id,played_at) VALUES (?,?)', [req.params.id, new Date().toISOString()]);
  res.json({ ok: true, playCount: row('SELECT play_count n FROM tracks WHERE id=?', { id: req.params.id }).n });
});

// 专辑
app.get('/api/albums', (req, res) => {
  const albums = all('SELECT * FROM albums ORDER BY year DESC, id');
  res.json(albums.map(a => ({
    ...a, description: a.description,
    trackCount: row('SELECT COUNT(*) n FROM tracks WHERE album_id=?', { id: a.id }).n
  })));
});
app.get('/api/albums/:id', (req, res) => {
  const a = row('SELECT * FROM albums WHERE id=?', { id: req.params.id });
  if (!a) return res.status(404).json({ error: '专辑不存在' });
  res.json({ ...a, tracks: all('SELECT * FROM tracks WHERE album_id=? ORDER BY track_no', { id: a.id }).map(trackShape) });
});

// 歌单 CRUD
app.get('/api/playlists', (req, res) => {
  res.json(all('SELECT * FROM playlists ORDER BY id').map(p => ({
    ...p, trackIds: all('SELECT track_id FROM playlist_tracks WHERE playlist_id=? ORDER BY position', { id: p.id }).map(r => r.track_id)
  })));
});
app.post('/api/playlists', (req, res) => {
  const { id, name, description, c1, c2, trackIds } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id 和 name 必填' });
  if (row('SELECT id FROM playlists WHERE id=?', { id })) return res.status(409).json({ error: '歌单 id 已存在' });
  run('INSERT INTO playlists (id,name,description,c1,c2) VALUES (?,?,?,?,?)', [id, name, description || '', c1 || '', c2 || '']);
  (trackIds || []).forEach((tid, i) => run('INSERT OR IGNORE INTO playlist_tracks (playlist_id,track_id,position) VALUES (?,?,?)', [id, tid, i]));
  logChange('playlist', id, 'create', req.body.device);
  res.status(201).json({ id, name, trackIds: trackIds || [] });
});
app.get('/api/playlists/:id', (req, res) => {
  const p = row('SELECT * FROM playlists WHERE id=?', { id: req.params.id });
  if (!p) return res.status(404).json({ error: '歌单不存在' });
  const tracks = all(`SELECT t.* FROM tracks t JOIN playlist_tracks pt ON pt.track_id=t.id
    WHERE pt.playlist_id=? ORDER BY pt.position`, { id: req.params.id }).map(trackShape);
  res.json({ ...p, tracks, trackIds: tracks.map(t => t.id) });
});
app.put('/api/playlists/:id', (req, res) => {
  const p = row('SELECT * FROM playlists WHERE id=?', { id: req.params.id });
  if (!p) return res.status(404).json({ error: '歌单不存在' });
  const { name, description, c1, c2, trackIds } = req.body;
  run('UPDATE playlists SET name=?,description=?,c1=?,c2=? WHERE id=?',
    [name || p.name, description ?? p.description, c1 ?? p.c1, c2 ?? p.c2, req.params.id]);
  if (Array.isArray(trackIds)) {
    run('DELETE FROM playlist_tracks WHERE playlist_id=?', { id: req.params.id });
    trackIds.forEach((tid, i) => run('INSERT OR IGNORE INTO playlist_tracks (playlist_id,track_id,position) VALUES (?,?,?)', [req.params.id, tid, i]));
  }
  logChange('playlist', req.params.id, 'update', req.body.device);
  res.json({ ok: true });
});
app.delete('/api/playlists/:id', (req, res) => {
  const info = run('DELETE FROM playlists WHERE id=?', { id: req.params.id });
  if (info.changes === 0) return res.status(404).json({ error: '歌单不存在' });
  logChange('playlist', req.params.id, 'delete', req.query.device);
  res.json({ ok: true });
});
app.post('/api/playlists/:id/tracks', (req, res) => {
  const p = row('SELECT id FROM playlists WHERE id=?', { id: req.params.id });
  if (!p) return res.status(404).json({ error: '歌单不存在' });
  const { trackId } = req.body;
  const t = row('SELECT id FROM tracks WHERE id=?', { id: trackId });
  if (!t) return res.status(404).json({ error: '曲目不存在' });
  const pos = row('SELECT COALESCE(MAX(position),-1)+1 n FROM playlist_tracks WHERE playlist_id=?', { id: req.params.id }).n;
  run('INSERT OR IGNORE INTO playlist_tracks (playlist_id,track_id,position) VALUES (?,?,?)', [req.params.id, trackId, pos]);
  logChange('playlist', req.params.id, 'add-track', req.body.device);
  res.status(201).json({ ok: true });
});
app.delete('/api/playlists/:id/tracks/:trackId', (req, res) => {
  run('DELETE FROM playlist_tracks WHERE playlist_id=? AND track_id=?', [req.params.id, req.params.trackId]);
  logChange('playlist', req.params.id, 'remove-track', req.query.device);
  res.json({ ok: true });
});

// 标签
app.get('/api/tags', (req, res) => res.json(all('SELECT * FROM tags ORDER BY name')));
app.post('/api/tags', (req, res) => {
  const { id, name } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id 和 name 必填' });
  if (row('SELECT id FROM tags WHERE id=? OR name=?', [id, name])) return res.status(409).json({ error: '标签已存在' });
  run('INSERT INTO tags (id,name) VALUES (?,?)', [id, name]);
  res.status(201).json({ id, name });
});
app.post('/api/tracks/:id/tags', (req, res) => {
  const t = row('SELECT id FROM tracks WHERE id=?', { id: req.params.id });
  if (!t) return res.status(404).json({ error: '曲目不存在' });
  const tag = row('SELECT id FROM tags WHERE name=?', { name: req.body.name });
  if (!tag) return res.status(404).json({ error: '标签不存在' });
  run('INSERT OR IGNORE INTO track_tags (track_id,tag_id) VALUES (?,?)', [req.params.id, tag.id]);
  logChange('track', req.params.id, 'tag', req.body.device);
  res.json({ ok: true });
});
app.delete('/api/tracks/:id/tags/:name', (req, res) => {
  run('DELETE FROM track_tags WHERE track_id=? AND tag_id IN (SELECT id FROM tags WHERE name=?)', [req.params.id, req.params.name]);
  res.json({ ok: true });
});

// 播放历史
app.get('/api/history', (req, res) => res.json(all(`SELECT h.*, t.title, t.artist FROM play_history h
  JOIN tracks t ON t.id=h.track_id ORDER BY h.id DESC LIMIT 100`)));
app.delete('/api/history', (req, res) => { run('DELETE FROM play_history'); res.json({ ok: true }); });

// 设备
app.get('/api/devices', (req, res) => res.json(all('SELECT * FROM devices ORDER BY id')));
app.patch('/api/devices/:id', (req, res) => {
  const d = row('SELECT * FROM devices WHERE id=?', { id: req.params.id });
  if (!d) return res.status(404).json({ error: '设备不存在' });
  const sets = [], p = { id: req.params.id };
  for (const k of ['name', 'status', 'last_sync', 'paired']) {
    if (k in req.body) { sets.push(`${k}=@${k}`); p[k] = k === 'paired' ? (req.body[k] ? 1 : 0) : req.body[k]; }
  }
  if (!sets.length) return res.status(400).json({ error: '没有可更新的字段' });
  run(`UPDATE devices SET ${sets.join(',')} WHERE id=@id`, p);
  res.json(row('SELECT * FROM devices WHERE id=?', { id: req.params.id }));
});

// 待确认区
app.get('/api/pending', (req, res) => res.json(all('SELECT * FROM pending_items WHERE resolved=0 ORDER BY id')));
app.post('/api/pending/:id/resolve', (req, res) => {
  const item = row('SELECT * FROM pending_items WHERE id=?', { id: req.params.id });
  if (!item) return res.status(404).json({ error: '待确认项不存在' });
  run('UPDATE pending_items SET resolved=1 WHERE id=?', { id: req.params.id });
  logChange('pending', req.params.id, req.body.action || 'resolve', req.body.device);
  res.json({ ok: true });
});

// 同步变更日志（跨端）
app.get('/api/changes', (req, res) => {
  const since = req.query.since;
  const rows = since
    ? all('SELECT * FROM sync_changes WHERE created_at>? ORDER BY id', { since })
    : all('SELECT * FROM sync_changes ORDER BY id DESC LIMIT 100');
  res.json(rows);
});
app.post('/api/changes', (req, res) => {
  const { entity, entityId, action, device } = req.body;
  if (!entity || !entityId || !action) return res.status(400).json({ error: 'entity/entityId/action 必填' });
  logChange(entity, entityId, action, device);
  res.status(201).json({ ok: true });
});

// 搜索聚合
app.get('/api/search', (req, res) => {
  const q = `%${req.query.q || ''}%`;
  res.json({
    tracks: all('SELECT id,title,artist,album FROM tracks WHERE title LIKE ? OR artist LIKE ? OR album LIKE ? LIMIT 20', [q, q, q]),
    albums: all('SELECT id,name,artist FROM albums WHERE name LIKE ? OR artist LIKE ? LIMIT 20', [q, q]),
    playlists: all('SELECT id,name FROM playlists WHERE name LIKE ? LIMIT 20', [q])
  });
});

// 静态托管前端
const FRONTEND = path.join(__dirname, '..');
app.use(express.static(FRONTEND, { index: 'index.html' }));

// 统一错误处理
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: '服务器内部错误' });
});

module.exports = app;
