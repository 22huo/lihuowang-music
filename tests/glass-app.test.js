/**
 * 粉蓝玻璃质感双端展示页测试。
 * 覆盖：结构文案 / 粉蓝色值 / 玻璃质感与层次 / 主题字体切换 / 功能接口 / 交互 / 零网络 / 对比页。
 * 运行：node --test tests/glass-app.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['glass-app-pc.html', 'glass-app-mobile.html'];

function makeEl() {
  return {
    innerHTML: '', textContent: '', value: '0', src: '', title: '',
    style: { props: {}, setProperty(k, v) { this.props[k] = v; } },
    classList: { s: new Set(), add(c){this.s.add(c)}, remove(c){this.s.delete(c)}, toggle(c,f){f===undefined?(this.s.has(c)?this.s.delete(c):this.s.add(c)):(f?this.s.add(c):this.s.delete(c))}, contains(c){return this.s.has(c)} },
    dataset: {}, onclick: null, oninput: null, onchange: null,
    addEventListener() {}, click() {}, querySelectorAll: () => [], closest: () => null
  };
}
function boot(file) {
  const html = read(file);
  const store = {};
  const getEl = id => (store[id] = store[id] || makeEl());
  class MockAudio { constructor(){ this.volume = 1; this.currentTime = 0; } play(){ return Promise.resolve(); } pause(){} addEventListener(){} }
  const rootStyle = { props: {}, setProperty(k, v) { this.props[k] = v; } };
  const ctx = {
    document: {
      documentElement: { style: rootStyle },
      getElementById: getEl,
      querySelectorAll: () => [],
      addEventListener() {}
    },
    window: {}, Audio: MockAudio,
    URL: { createObjectURL: () => 'blob:mock' },
    console, setInterval: () => 1, clearInterval() {},
    setTimeout: () => 1, clearTimeout() {}
  };
  vm.createContext(ctx);
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  vm.runInContext(code, ctx);
  return { html, ctx, store, rootStyle, api: ctx.window.__app };
}

for (const f of FILES) {
  test(`${f} 内联脚本语法正确`, () => {
    const code = [...read(f).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
    assert.doesNotThrow(() => new Function(code));
  });

  const isPC = f.includes('pc');
  test(`${f} 核心结构与品牌文案`, () => {
    const h = read(f);
    const ids = ['themeBtn', 'fontBtn', 'search', 'next', 'prev', 'file', 'content', 'toast'];
    const specific = isPC ? ['play', 'progress', 'volume', 'dock'] : ['pPlay', 'miniPlay', 'pProgress', 'pVolume', 'page'];
    for (const id of [...ids, ...specific]) {
      assert.ok(h.includes(`id="${id}"`), `缺少 #${id}`);
    }
    assert.ok(h.includes('李火旺'), '品牌名缺失');
    assert.ok(!h.includes('一曲断肠'), '旧品牌名残留');
    assert.ok(h.includes('搜索歌曲、歌手、专辑'), '搜索占位缺失');
    assert.ok(/<div class="logo">李<\/div>/.test(h), 'logo 字符缺失');
  });

  test(`${f} 粉蓝低饱和配色落地`, () => {
    const h = read(f);
    assert.ok(h.includes('#8FB8DE'), '缺少莫兰迪蓝 #8FB8DE');
    assert.ok(h.includes('#E0B5C0'), '缺少柔粉 #E0B5C0');
    assert.ok(h.includes('#333945'), '缺少一级文字 #333945');
    assert.ok((h.match(/THEMES=/g) || []).length === 1, '主题数组缺失');
    assert.ok(h.includes('雾蓝藕粉'), '默认主题名缺失');
    assert.ok(h.includes('藕荷烟紫'), '多主题配置缺失');
  });

  test(`${f} 玻璃质感与层次感特征`, () => {
    const h = read(f);
    assert.ok(/backdrop-filter:\s*blur\(34px\)/.test(h), '玻璃模糊强度不足');
    assert.ok(h.includes('backdrop-filter:blur(34px) saturate(1.55)'), '玻璃饱和度层次缺失');
    assert.ok(h.includes('inset 0 1px 0 rgba(255,255,255'), '缺少内高光层次');
    assert.ok(h.includes('--sh-in'), '玻璃内描边层次变量缺失');
    assert.ok((h.match(/linear-gradient/g) || []).length >= 8, '玻璃多层渐变不足');
    assert.ok((h.match(/radial-gradient/g) || []).length >= 5, '背景光晕层次不足');
    assert.ok(/filter:blur\(/.test(h), '缺少光斑模糊');
    assert.ok(h.includes('o4'), '新增光斑层缺失');
    assert.ok(h.includes('grain'), '细腻颗粒层缺失');
    assert.ok(h.includes('box-shadow'), '缺少投影层次');
    assert.ok(h.includes('animation:spin'), '唱片旋转动效缺失');
  });

  test(`${f} 功能完整（导航/筛选/喜欢/歌词/随机循环）`, () => {
    const h = read(f);
    for (const kw of ['data-nav', 'data-filter', 'data-fav', 'data-play', '我喜欢的', '我的歌单', '无损', '华语', '专辑', '随机', '循环']) {
      assert.ok(h.includes(kw), `功能缺失：${kw}`);
    }
    if (isPC) assert.ok(h.includes('播放队列'), 'PC 缺少播放队列');
    else assert.ok(h.includes('id="page"') && h.includes('正在播放'), '手机缺少全屏播放页');
  });

  test(`${f} 零网络请求`, () => {
    const h = read(f);
    assert.ok(!/https?:\/\//i.test(h), '出现外部 URL');
    assert.ok(!/<link[^>]+href=/i.test(h), '出现外链样式');
  });

  test(`${f} 主题与字体切换按钮可用`, () => {
    const { api, store, rootStyle } = boot(f);
    assert.equal(api.THEMES.length, 5);
    assert.equal(api.FONTS.length, 4);
    const t0 = api.state.theme;
    store.themeBtn.onclick();
    assert.equal(api.state.theme, (t0 + 1) % 5, '主题未循环');
    assert.ok(rootStyle.props['--blue'], '主题变量未注入');
    const f0 = api.state.font;
    store.fontBtn.onclick();
    assert.equal(api.state.font, (f0 + 1) % 4, '字体未循环');
    assert.ok(rootStyle.props['--font'], '字体变量未注入');
  });

  test(`${f} 播放/暂停/切歌接口可用`, () => {
    const { api } = boot(f);
    assert.equal(api.state.idx, 0);
    api.play(3);
    assert.equal(api.state.idx, 3);
    assert.equal(api.state.playing, true);
    api.pause();
    assert.equal(api.state.playing, false);
    api.toggle();
    assert.equal(api.state.playing, true);
    const before = api.state.idx;
    api.next();
    assert.notEqual(api.state.idx, before, '下一曲未切换');
    api.prev();
  });

  test(`${f} 搜索与筛选过滤可用`, () => {
    const { api } = boot(f);
    assert.equal(api.tracks().length, 12);
    api.state.q = '霓虹';
    assert.equal(api.tracks().length, 1, '搜索过滤失败');
    api.state.q = '';
    api.state.filter = 'lossless';
    assert.ok(api.tracks().length < 12, '无损过滤失败');
    api.state.filter = 'favorites';
    api.state.view = 'favorites';
    assert.ok(api.tracks().length > 0 && api.tracks().length < 12, '喜欢过滤失败');
  });

  test(`${f} 本地导入纳入曲库`, () => {
    const { api } = boot(f);
    const files = [{ name: '测试.mp3', type: 'audio/mpeg' }, { name: ' notes.txt', type: 'text/plain' }];
    api.importFiles(files);
    assert.equal(api.state.imported.length, 1, '仅 1 个音频应入库');
    assert.equal(api.tracks().length, 13);
  });
}

test('对比页并排展示两端', () => {
  const h = read('compare-glass-app.html');
  assert.equal((h.match(/<iframe/g) || []).length, 2, 'iframe 数量应为 2');
  assert.ok(h.includes('glass-app-pc.html'), '缺少 PC iframe');
  assert.ok(h.includes('glass-app-mobile.html'), '缺少手机 iframe');
});
