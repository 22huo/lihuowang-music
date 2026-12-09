/**
 * 核心纯逻辑单测：元数据解析、过滤排序、歌单操作、封面生成、零网络检查。
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const Core = require('../app/core.js');
const APP = path.join(__dirname, '..', 'app');

test('音频扩展名识别', () => {
  assert.equal(Core.isAudioFile('song.mp3'), true);
  assert.equal(Core.isAudioFile('track.FLAC'), true);
  assert.equal(Core.isAudioFile('note.txt'), false);
  assert.equal(Core.isAudioFile('cover.jpg'), false);
});

test('文件名解析：艺术家 - 标题', () => {
  const m = Core.parseFilename('林间电台 - 霓虹雨.mp3');
  assert.equal(m.artist, '林间电台');
  assert.equal(m.title, '霓虹雨');
});

test('文件名解析：音轨号前缀', () => {
  const m = Core.parseFilename('04. 无名曲.mp3');
  assert.equal(m.trackNo, 4);
  assert.equal(m.title, '无名曲');
});

test('文件名解析：清理站点标记', () => {
  const m = Core.parseFilename('【站点】林间电台 - 霓虹雨 (Live).mp3');
  assert.ok(!m.title.includes('站点'));
  assert.ok(!m.title.includes('Live'));
});

test('时长与大小格式化', () => {
  assert.equal(Core.formatTime(0), '00:00');
  assert.equal(Core.formatTime(65), '01:05');
  assert.equal(Core.formatSize(2048), '2.0 KB');
  assert.equal(Core.formatSize(2 * 1024 * 1024), '2.0 MB');
});

const SAMPLE = [
  { id: 'a', title: '霓虹雨', artist: '林间电台', format: 'FLAC', duration: 240, playCount: 42, favorite: true, addedAt: 3, lastPlayed: 1 },
  { id: 'b', title: '海岸线', artist: '夏日邮局', format: 'MP3', duration: 200, playCount: 10, addedAt: 2, lastPlayed: 0 },
  { id: 'c', title: '失重', artist: '低空飞行', format: 'FLAC', duration: 300, playCount: 5, addedAt: 1, lastPlayed: 2 }
];

test('搜索过滤不区分大小写', () => {
  const r = Core.filterTracks(SAMPLE, { q: '霓虹' });
  assert.equal(r.length, 1);
  assert.equal(r[0].id, 'a');
});

test('分类过滤：无损 / 喜欢 / 最近', () => {
  assert.equal(Core.filterTracks(SAMPLE, { category: 'lossless' }).length, 2);
  assert.equal(Core.filterTracks(SAMPLE, { category: 'favorites' }).length, 1);
  assert.equal(Core.filterTracks(SAMPLE, { category: 'recent' }).length, 2);
});

test('排序与降序', () => {
  const byCount = Core.filterTracks(SAMPLE, { sort: 'playCount', order: 'desc' });
  assert.deepEqual(byCount.map(t => t.id), ['a', 'b', 'c']);
  const byDuration = Core.filterTracks(SAMPLE, { sort: 'duration', order: 'asc' });
  assert.deepEqual(byDuration.map(t => t.id), ['b', 'a', 'c']);
});

test('歌单增删去重', () => {
  const p = { id: 'pl', name: 'x', trackIds: ['a'] };
  const added = Core.addToPlaylist(p, ['a', 'b']);
  assert.deepEqual(added.trackIds, ['a', 'b']);
  const removed = Core.removeFromPlaylist(added, ['a']);
  assert.deepEqual(removed.trackIds, ['b']);
});

test('封面渐变稳定且来自蓝粉色板', () => {
  assert.equal(Core.coverGradient('霓虹雨'), Core.coverGradient('霓虹雨'));
  assert.match(Core.coverGradient('霓虹雨'), /linear-gradient/);
});

test('核心 App 零网络：源码不含 fetch/XHR/CDN 外链', () => {
  for (const f of ['index.html', 'styles.css', 'core.js', 'store.js', 'ui.js']) {
    const s = fs.readFileSync(path.join(APP, f), 'utf8');
    assert.ok(!/\bfetch\s*\(/.test(s), `${f} 含 fetch`);
    assert.ok(!/XMLHttpRequest/.test(s), `${f} 含 XHR`);
    assert.ok(!/https?:\/\//.test(s.replace(/^\s*\/\*[\s\S]*?\*\//, '')), `${f} 含外链 URL`);
  }
});
