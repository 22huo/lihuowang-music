/**
 * 深色玻璃拟态播放器双端 demo 测试。
 * 覆盖：结构文案 / 色值 / 玻璃拟态视觉特征 / 交互逻辑 / 零网络 / 对比页。
 * 运行：node --test tests/glass.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['glass-demo-pc.html', 'glass-demo-mobile.html'];

// 构造 DOM / Audio 桩，在 vm 中运行页面内联脚本，返回可调用的交互接口。
function boot(file) {
  const html = read(file);
  const store = {};
  const el = () => ({
    innerHTML: '', textContent: '', value: '70', title: '', src: '',
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() {} },
    dataset: {}, onclick: null, oninput: null, onchange: null,
    addEventListener() {}, click() {}, querySelectorAll: () => []
  });
  class MockAudio {
    constructor() { this.volume = 1; this.currentTime = 0; }
    play() { return Promise.resolve(); }
    pause() {}
    addEventListener() {}
  }
  const ctx = {
    document: { getElementById: id => (store[id] = store[id] || el()) },
    window: {}, Audio: MockAudio,
    URL: { createObjectURL: () => 'blob:mock' },
    console, setInterval: () => 1, clearInterval() {},
    setTimeout: () => 1, clearTimeout() {}
  };
  vm.createContext(ctx);
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  vm.runInContext(code, ctx);
  return { html, ctx, store, api: ctx.window.__glass };
}

for (const f of FILES) {
  test(`${f} 内联脚本语法正确`, () => {
    const code = [...read(f).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
    assert.doesNotThrow(() => new Function(code));
  });

  test(`${f} 核心结构与文案齐全`, () => {
    const h = read(f);
    for (const id of ['songName', 'artist', 'play', 'prev', 'next', 'progress', 'volume', 'uploadZone', 'file', 'list', 'toast', 'card']) {
      assert.ok(h.includes(`id="${id}"`), `缺少 #${id}`);
    }
    assert.ok(h.includes('未选择歌曲'), '默认歌名缺失');
    assert.ok(h.includes('本地音乐'), '标题缺失');
    assert.ok(h.includes('点击上传本地音乐'), '上传文案缺失');
    assert.ok(h.includes('文件仅在本地播放，不上传服务器'), '隐私提示缺失');
    assert.ok(h.includes('支持 MP3 / WAV / FLAC'), '格式提示缺失');
  });

  test(`${f} 主色与玻璃拟态视觉特征`, () => {
    const h = read(f);
    assert.ok(h.includes('#4F8DFF'), '缺少亮蓝 #4F8DFF');
    assert.ok(h.includes('#FF7AB8'), '缺少樱花粉 #FF7AB8');
    assert.ok(/backdrop-filter:\s*blur/.test(h), '缺少玻璃模糊');
    assert.ok(h.includes('border-radius:18px'), '卡片圆角非 18px');
    assert.ok(h.includes('conic-gradient'), '唱片蓝粉渐变缺失');
    assert.ok(h.includes('radial-gradient'), '背景光晕缺失');
    assert.ok(/border:1\.5px dashed/.test(h), '粉色虚线上传框缺失');
    assert.ok(h.includes('animation:spin') || h.includes('animation: spin'), '唱片旋转动效缺失');
  });

  test(`${f} 背景深蓝到暗紫渐变 + 光斑`, () => {
    const h = read(f);
    assert.ok(/linear-gradient\(\d{3}deg,#0/.test(h), '缺少深色渐变底');
    assert.ok((h.match(/radial-gradient/g) || []).length >= 3, '光晕层数不足');
    assert.ok((h.match(/class="spot/g) || []).length >= 3, '光斑数量不足');
  });

  test(`${f} 零网络请求`, () => {
    const h = read(f);
    assert.ok(!/https?:\/\//i.test(h), '出现外部 URL');
    assert.ok(!/<link[^>]+href=/i.test(h), '出现外链样式');
  });

  test(`${f} 初始状态为「未选择歌曲」`, () => {
    const { store, api } = boot(f);
    assert.equal(store.songName.textContent, '未选择歌曲');
    assert.equal(store.artist.textContent, '—');
    assert.equal(api.state.idx, -1);
    assert.equal(api.state.isPlaying, false);
    assert.equal(api.state.count, 4);
  });

  test(`${f} 播放/暂停/切歌接口可用`, () => {
    const { store, api } = boot(f);
    api.select(0);
    assert.equal(store.songName.textContent, '夜航星');
    assert.equal(api.state.isPlaying, true);
    api.toggle();
    assert.equal(api.state.isPlaying, false);
    api.next();
    assert.equal(store.songName.textContent, '雾中列车');
    api.prev();
    assert.equal(store.songName.textContent, '夜航星');
    api.pause();
    assert.equal(api.state.isPlaying, false);
  });

  test(`${f} 本地文件导入纳入曲库`, () => {
    const { api } = boot(f);
    const files = [{ name: '测试曲目.mp3', type: 'audio/mpeg' }, { name: '无效.txt', type: 'text/plain' }];
    api.importFiles(files);
    assert.equal(api.state.count, 5, '仅 1 个音频文件应入库');
    assert.equal(api.state.idx, 0, '导入后应自动选中第一首');
  });
}

test('对比页并排展示两端', () => {
  const h = read('compare-glass.html');
  const n = (h.match(/<iframe/g) || []).length;
  assert.equal(n, 2, 'iframe 数量应为 2');
  assert.ok(h.includes('glass-demo-pc.html'), '缺少 PC iframe');
  assert.ok(h.includes('glass-demo-mobile.html'), '缺少手机 iframe');
});
