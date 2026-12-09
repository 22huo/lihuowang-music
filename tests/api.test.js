/**
 * 后端 API 集成测试：启动真实 HTTP 服务，覆盖 CRUD、搜索、播放、标签、同步与错误路径。
 * 运行：node --test tests/api.test.js
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const os = require('os');

const tmpDb = path.join(os.tmpdir(), `music-api-test-${process.pid}.db`);
process.env.MUSIC_DB_PATH = tmpDb;

let server, base;
before(async () => {
  const app = require('../server/app');
  await new Promise(resolve => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  try { fs.unlinkSync(tmpDb); } catch {}
});

async function req(method, url, body) {
  const opt = { method, headers: {} };
  if (body !== undefined) { opt.headers['content-type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const r = await fetch(base + url, opt);
  let data;
  try { data = await r.json(); } catch { data = null; }
  return { status: r.status, data };
}

test('health 与 stats', async () => {
  const h = await req('GET', '/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.data.ok, true);
  const s = await req('GET', '/api/stats');
  assert.equal(s.data.tracks, 25);
  assert.equal(s.data.albums, 12);
  assert.equal(s.data.pending, 5);
});

test('曲目列表、过滤与搜索', async () => {
  const all = await req('GET', '/api/tracks');
  assert.equal(all.data.length, 25);
  assert.ok(all.data[0].title && all.data[0].playCount !== undefined);

  const flac = await req('GET', '/api/tracks?format=FLAC');
  assert.ok(flac.data.length > 0 && flac.data.every(t => t.format === 'FLAC'));

  const pending = await req('GET', '/api/tracks?status=pending');
  assert.equal(pending.data.length, 3);

  const search = await req('GET', '/api/search?q=' + encodeURIComponent('霓虹'));
  assert.ok(search.data.tracks.some(t => t.title.includes('霓虹')));
});

test('曲目详情与不存在 404', async () => {
  const one = await req('GET', '/api/tracks/t001');
  assert.equal(one.status, 200);
  assert.equal(one.data.title, '霓虹雨');
  const missing = await req('GET', '/api/tracks/nope');
  assert.equal(missing.status, 404);
});

test('更新曲目元数据并记录同步变更', async () => {
  const before = await req('GET', '/api/tracks/t001');
  const patched = await req('PATCH', '/api/tracks/t001', { artist: '林间电台 / 电台', device: 'test-device' });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.artist, '林间电台 / 电台');
  const changes = await req('GET', '/api/changes');
  assert.ok(changes.data.some(c => c.entity === 'track' && c.entity_id === 't001' && c.device === 'test-device'));
  await req('PATCH', '/api/tracks/t001', { artist: before.data.artist });
});

test('播放计数递增并写入历史', async () => {
  await req('DELETE', '/api/history');
  const before = (await req('GET', '/api/tracks/t001')).data.playCount;
  const played = await req('POST', '/api/tracks/t001/play', {});
  assert.equal(played.data.playCount, before + 1);
  const history = await req('GET', '/api/history');
  assert.equal(history.data.length, 1);
  assert.equal(history.data[0].track_id, 't001');
});

test('专辑详情含曲目', async () => {
  const a = await req('GET', '/api/albums/alb-01');
  assert.equal(a.status, 200);
  assert.equal(a.data.tracks.length, 3);
  assert.ok(a.data.tracks.every(t => t.albumId === 'alb-01'));
});

test('歌单 CRUD 完整流程', async () => {
  const created = await req('POST', '/api/playlists', {
    id: 'pl-test', name: '测试歌单', trackIds: ['t001', 't002']
  });
  assert.equal(created.status, 201);
  const got = await req('GET', '/api/playlists/pl-test');
  assert.equal(got.data.trackIds.length, 2);

  const added = await req('POST', '/api/playlists/pl-test/tracks', { trackId: 't003' });
  assert.equal(added.status, 201);
  assert.equal((await req('GET', '/api/playlists/pl-test')).data.trackIds.length, 3);

  const removed = await req('DELETE', '/api/playlists/pl-test/tracks/t001');
  assert.equal(removed.status, 200);
  assert.equal((await req('GET', '/api/playlists/pl-test')).data.trackIds.length, 2);

  const updated = await req('PUT', '/api/playlists/pl-test', { name: '测试歌单2', trackIds: ['t005'] });
  assert.equal(updated.status, 200);
  assert.deepEqual((await req('GET', '/api/playlists/pl-test')).data.trackIds, ['t005']);

  const deleted = await req('DELETE', '/api/playlists/pl-test');
  assert.equal(deleted.status, 200);
  assert.equal((await req('GET', '/api/playlists/pl-test')).status, 404);
});

test('歌单重复 id 冲突 409 与不存在 404', async () => {
  const dup = await req('POST', '/api/playlists', { id: 'pl-01', name: '重复' });
  assert.equal(dup.status, 409);
  const missing = await req('PUT', '/api/playlists/nope', { name: 'x' });
  assert.equal(missing.status, 404);
});

test('标签创建与打标', async () => {
  const tag = await req('POST', '/api/tags', { id: 'tag-test', name: '深夜' });
  assert.equal(tag.status, 201);
  const tagged = await req('POST', '/api/tracks/t012/tags', { name: '深夜' });
  assert.equal(tagged.status, 200);
  const one = await req('GET', '/api/tracks/t012');
  assert.ok(one.data.tags.includes('深夜'));
  const untagged = await req('DELETE', '/api/tracks/t012/tags/深夜');
  assert.equal(untagged.status, 200);
  assert.ok(!(await req('GET', '/api/tracks/t012')).data.tags.includes('深夜'));
});

test('待确认项处理', async () => {
  const list = await req('GET', '/api/pending');
  assert.equal(list.data.length, 5);
  const resolved = await req('POST', '/api/pending/p001/resolve', { action: 'accept', device: 'test' });
  assert.equal(resolved.status, 200);
  assert.equal((await req('GET', '/api/pending')).data.length, 4);
});

test('设备状态更新', async () => {
  const patched = await req('PATCH', '/api/devices/dev-03', { paired: true, status: 'online' });
  assert.equal(patched.status, 200);
  assert.equal(patched.data.paired, 1);
  assert.equal(patched.data.status, 'online');
});

test('变更日志增量查询', async () => {
  const all = await req('GET', '/api/changes');
  assert.ok(Array.isArray(all.data));
  const stamp = new Date(Date.now() - 60000).toISOString();
  const recent = await req('GET', '/api/changes?since=' + encodeURIComponent(stamp));
  assert.ok(recent.data.every(c => c.created_at > stamp));
});

test('错误路径：参数缺失', async () => {
  const badChange = await req('POST', '/api/changes', { entity: 'track' });
  assert.equal(badChange.status, 400);
  const badPlaylist = await req('POST', '/api/playlists', { name: '无 id' });
  assert.equal(badPlaylist.status, 400);
  const badTrackTag = await req('POST', '/api/tracks/t001/tags', { name: '不存在的标签' });
  assert.equal(badTrackTag.status, 404);
});
