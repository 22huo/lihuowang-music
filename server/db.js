// SQLite 数据层：基于前端 data.js 的模拟数据初始化真实数据库
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const seed = require('../data.js');

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = process.env.MUSIC_DB_PATH || path.join(DATA_DIR, 'music.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, artist TEXT, year INTEGER,
  c1 TEXT, c2 TEXT, description TEXT
);
CREATE TABLE IF NOT EXISTS tracks (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, artist TEXT, album TEXT, album_id TEXT,
  year INTEGER, track_no INTEGER, disc_no INTEGER, duration INTEGER,
  format TEXT, bitrate TEXT, path TEXT, play_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'ok', source TEXT,
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS playlists (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, c1 TEXT, c2 TEXT
);
CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id TEXT NOT NULL, track_id TEXT NOT NULL, position INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, track_id),
  FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
  FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS track_tags (
  track_id TEXT NOT NULL, tag_id TEXT NOT NULL,
  PRIMARY KEY (track_id, tag_id),
  FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS play_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT, track_id TEXT NOT NULL, played_at TEXT NOT NULL,
  FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT, ip TEXT,
  status TEXT, last_sync TEXT, paired INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pending_items (
  id TEXT PRIMARY KEY, track_id TEXT, title TEXT, reason TEXT,
  confidence INTEGER, suggestion TEXT, source TEXT, resolved INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sync_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, entity TEXT NOT NULL, entity_id TEXT NOT NULL,
  action TEXT NOT NULL, device TEXT, created_at TEXT NOT NULL
);
`);

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM tracks').get().n;
  if (count > 0) return false;
  const insertAlbum = db.prepare('INSERT INTO albums (id,name,artist,year,c1,c2,description) VALUES (?,?,?,?,?,?,?)');
  const insertTrack = db.prepare(`INSERT INTO tracks
    (id,title,artist,album,album_id,year,track_no,disc_no,duration,format,bitrate,path,play_count,status,source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insertPlaylist = db.prepare('INSERT INTO playlists (id,name,description,c1,c2) VALUES (?,?,?,?,?)');
  const insertPT = db.prepare('INSERT INTO playlist_tracks (playlist_id,track_id,position) VALUES (?,?,?)');
  const insertDevice = db.prepare('INSERT INTO devices (id,name,type,ip,status,last_sync,paired) VALUES (?,?,?,?,?,?,?)');
  const insertPending = db.prepare('INSERT INTO pending_items (id,track_id,title,reason,confidence,suggestion,source) VALUES (?,?,?,?,?,?,?)');
  db.exec('BEGIN');
  try {
    for (const a of seed.ALBUMS) insertAlbum.run(a.id, a.name, a.artist, a.year, a.c1, a.c2, a.desc || '');
    for (const t of seed.TRACKS) insertTrack.run(
      t.id, t.title, t.artist || '', t.album || '', t.albumId || null, t.year || 0,
      t.trackNo || 0, t.discNo || 0, t.duration || 0, t.format || '', t.bitrate || '',
      t.path || '', t.playCount || 0, t.status || 'ok', t.source || ''
    );
    for (const p of seed.PLAYLISTS) {
      insertPlaylist.run(p.id, p.name, p.desc || '', p.c1 || '', p.c2 || '');
      p.trackIds.forEach((tid, i) => insertPT.run(p.id, tid, i));
    }
    for (const d of seed.DEVICES) insertDevice.run(d.id, d.name, d.type, d.ip, d.status, d.lastSync, d.paired ? 1 : 0);
    for (const p of seed.PENDING) insertPending.run(p.id, null, p.title, p.reason, p.confidence, p.suggestion, p.source);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return true;
}

function reset() {
  db.exec(`DELETE FROM track_tags; DELETE FROM tags; DELETE FROM playlist_tracks;
    DELETE FROM playlists; DELETE FROM play_history; DELETE FROM pending_items;
    DELETE FROM sync_changes; DELETE FROM devices; DELETE FROM tracks; DELETE FROM albums;`);
  return seedIfEmpty();
}

module.exports = { db, DB_PATH, seedIfEmpty, reset };
