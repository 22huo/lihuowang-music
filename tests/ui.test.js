/**
 * 离线 App UI 测试：用 DOM stub + mock Store 验证 ui.js 的加载、渲染与导入逻辑无运行时错误。
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = path.join(__dirname, '..', 'app');
const SAMPLE = [
  { id: 't1', title: '霓虹雨', artist: '林间电台', format: 'FLAC', bitrate: '16bit', duration: 243, size: 1024, playCount: 5, favorite: true, addedAt: 1, lastPlayed: 0, blob: {} },
  { id: 't2', title: '海岸线', artist: '夏日邮局', format: 'MP3', bitrate: '320kbps', duration: 200, size: 2048, playCount: 2, addedAt: 2, lastPlayed: 0, blob: {} }
];

function makeEnv(tracks, playlists) {
  const store = { tracks: tracks.slice(), playlists: (playlists || []).slice() };
  const nodes = {};
  const mkEl = (id) => ({
    id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, files: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    onclick: null, onchange: null, oninput: null,
    addEventListener() {}, focus() {}, click() {}, closest() { return null; },
    getBoundingClientRect() { return { left: 0, width: 100 }; },
    play() { return Promise.resolve(); }, pause() {}, paused: true, duration: 200, currentTime: 0
  });
  const document = {
    getElementById: id => (nodes[id] = nodes[id] || mkEl(id)),
    querySelectorAll: () => [],
    addEventListener() {}
  };
  const Store = {
    getAll: name => Promise.resolve(name === 'tracks' ? store.tracks.slice() : store.playlists.slice()),
    put: (name, value) => {
      const arr = store[name]; const i = arr.findIndex(x => x.id === value.id);
      if (i >= 0) arr[i] = value; else arr.push(value);
      return Promise.resolve(value);
    }
  };
  const ctx = {
    document, Store, window: { addEventListener() {} }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    console, setTimeout, clearTimeout, prompt: () => null,
    self: null
  };
  ctx.self = ctx;
  vm.createContext(ctx);
  const core = fs.readFileSync(path.join(APP, 'core.js'), 'utf8');
  const ui = fs.readFileSync(path.join(APP, 'ui.js'), 'utf8');
  vm.runInContext(core + '\n' + ui, ctx);
  return { ctx, nodes, store, document };
}

test('ui.js 加载并渲染曲库列表', async () => {
  const { nodes } = makeEnv(SAMPLE);
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  const html = nodes.content.innerHTML;
  assert.ok(html.includes('本地曲库'), '未渲染标题');
  assert.ok(html.includes('霓虹雨'), '未渲染曲目');
  assert.ok(html.includes('林间电台'), '未渲染艺术家');
  assert.ok(html.includes('track-table'), '未渲染列表容器');
});

test('空曲库显示导入引导', async () => {
  const { nodes } = makeEnv([]);
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  assert.ok(nodes.content.innerHTML.includes('曲库还是空的'));
  assert.ok(nodes.content.innerHTML.includes('导入本地音乐'));
});

test('播放按钮更新播放器状态', async () => {
  const { nodes } = makeEnv(SAMPLE);
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  nodes.miniPlay.onclick();
  await new Promise(r => setImmediate(r));
  assert.equal(nodes.miniTitle.textContent, '霓虹雨');
  assert.equal(nodes.dockTitle.textContent, '霓虹雨');
  assert.equal(nodes.miniPlay.textContent, '❚❚');
});

test('导入音频文件写入 Store', async () => {
  const { ctx, store } = makeEnv([]);
  // 触发 importFiles：通过 fileInput.onchange 传入模拟文件
  const nodes = ctx.document.getElementById('fileInput');
  const fakeFile = { name: '陈默 - 旧房间.mp3', size: 1234 };
  nodes.files = [fakeFile];
  nodes.onchange({ target: { files: [fakeFile], value: 'x' } });
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  assert.equal(store.tracks.length, 1);
  assert.equal(store.tracks[0].title, '旧房间');
  assert.equal(store.tracks[0].artist, '陈默');
});
