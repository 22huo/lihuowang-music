/**
 * 本地存储层：IndexedDB 持久化曲目（含音频 Blob）、歌单、标签、播放记录。零网络。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Store = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DB_NAME = 'yiqu-duanchang';
  const VERSION = 2;
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('当前环境不支持 IndexedDB'));
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('tracks')) {
          const s = db.createObjectStore('tracks', { keyPath: 'id' });
          s.createIndex('addedAt', 'addedAt');
        }
        if (!db.objectStoreNames.contains('playlists')) db.createObjectStore('playlists', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('albums')) db.createObjectStore('albums', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function tx(store, mode, fn) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const os = t.objectStore(store);
      let result;
      try { result = fn(os); } catch (e) { reject(e); return; }
      t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
      t.onerror = () => reject(t.error);
    }));
  }

  function putTrack(t) { return tx('tracks', 'readwrite', os => os.put(t)); }
  function putTracks(list) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction('tracks', 'readwrite');
      const os = t.objectStore('tracks');
      list.forEach(item => os.put(item));
      t.oncomplete = () => resolve(list.length);
      t.onerror = () => reject(t.error);
    }));
  }
  function getTrack(id) { return tx('tracks', 'readonly', os => os.get(id)); }
  function allTracks() { return tx('tracks', 'readonly', os => os.getAll()); }
  function deleteTrack(id) { return tx('tracks', 'readwrite', os => os.delete(id)); }
  function clearTracks() { return tx('tracks', 'readwrite', os => os.clear()); }

  function getPlaylists() { return tx('playlists', 'readonly', os => os.getAll()); }
  function putPlaylist(p) { return tx('playlists', 'readwrite', os => os.put(p)); }
  function deletePlaylist(id) { return tx('playlists', 'readwrite', os => os.delete(id)); }

  function getAlbums() { return tx('albums', 'readonly', os => os.getAll()); }
  function putAlbum(a) { return tx('albums', 'readwrite', os => os.put(a)); }
  function deleteAlbum(id) { return tx('albums', 'readwrite', os => os.delete(id)); }

  // 通用接口（供 UI 层使用）
  function getAll(store) { return tx(store, 'readonly', os => os.getAll()); }
  function put(store, value) { return tx(store, 'readwrite', os => os.put(value)); }

  function getMeta(key) { return tx('meta', 'readonly', os => os.get(key)).then(r => r && r.value); }
  function setMeta(key, value) { return tx('meta', 'readwrite', os => os.put({ key, value })); }

  function exportData() {
    return Promise.all([allTracks(), getPlaylists(), getAlbums(), getMeta('tags'), getMeta('history')])
      .then(([tracks, playlists, albums, tags, history]) => ({
        version: 2, exportedAt: new Date().toISOString(),
        tracks: tracks.map(t => { const c = Object.assign({}, t); delete c.blob; return c; }),
        playlists, albums, tags: tags || [], history: history || []
      }));
  }

  return {
    open, putTrack, putTracks, getTrack, allTracks, deleteTrack, clearTracks,
    getPlaylists, putPlaylist, deletePlaylist,
    getAlbums, putAlbum, deleteAlbum,
    getMeta, setMeta, exportData,
    getAll, put
  };
});
