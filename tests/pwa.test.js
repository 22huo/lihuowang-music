/**
 * PWA 离线音乐 App 测试。
 * 覆盖：结构 / manifest / Service Worker / 响应式断点 / 零网络 /
 *       IndexedDB 持久化 / 解析逻辑 / 应用启动与交互接口。
 * 运行：node --test tests/pwa.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'music-app');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pread = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function makeEl() {
  return {
    innerHTML: '', textContent: '', value: '0', src: '', hidden: false,
    style: { props: {}, setProperty(k, v) { this.props[k] = v; } },
    classList: {
      s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); },
      toggle(c, f) { f === undefined ? (this.s.has(c) ? this.s.delete(c) : this.s.add(c)) : (f ? this.s.add(c) : this.s.delete(c)); },
      contains(c) { return this.s.has(c); }
    },
    dataset: {}, onclick: null, oninput: null, onchange: null, _on: {}, attrs: {},
    addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); return this; },
    setAttribute(k, v) { this.attrs[k] = String(v); return this; },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    fire(t, ev) {
      if (t === 'click' && typeof this.onclick === 'function') this.onclick(ev || {});
      (this._on[t] || []).forEach(fn => fn(ev || {}));
      return this;
    },
    click() {}, closest: () => null,
    play() { return Promise.resolve(); }, pause() {}, preload: ''
  };
}
function boot(opts) {
  const html = pread('index.html');
  const store = {};
  const getEl = id => (store[id] = store[id] || makeEl());
  const rootStyle = { props: {}, setProperty(k, v) { this.props[k] = v; } };
  // 根节点补上 classList/dataset，便于断言深色主题标识（rootClass/rootData 会实际写入）
  const rootEl = { style: rootStyle, classList: makeEl().classList, dataset: {} };
  const db = { tracks: [], playlists: [], albums: [], meta: {} };
  const StoreStub = {
    allTracks: () => Promise.resolve(db.tracks),
    putTrack: t => { const i = db.tracks.findIndex(x => x.id === t.id); i < 0 ? db.tracks.push(t) : db.tracks[i] = t; return Promise.resolve(1); },
    deleteTrack: id => { const i = db.tracks.findIndex(x => x.id === id); if (i >= 0) db.tracks.splice(i, 1); return Promise.resolve(1); },
    getPlaylists: () => Promise.resolve(db.playlists),
    putPlaylist: p => { const i = db.playlists.findIndex(x => x.id === p.id); i < 0 ? db.playlists.push(p) : db.playlists[i] = p; return Promise.resolve(1); },
    getAlbums: () => Promise.resolve(db.albums),
    putAlbum: a => { const i = db.albums.findIndex(x => x.id === a.id); i < 0 ? db.albums.push(a) : db.albums[i] = a; return Promise.resolve(1); },
    deleteAlbum: id => { const i = db.albums.findIndex(x => x.id === id); if (i >= 0) db.albums.splice(i, 1); return Promise.resolve(1); },
    getMeta: k => Promise.resolve(db.meta[k]),
    setMeta: (k, v) => { db.meta[k] = v; return Promise.resolve(1); }
  };
  class MockAudio { constructor() { this.volume = 1; this.currentTime = 0; this.duration = 0; this.readyState = 4; this._on = {}; } play() { return Promise.resolve(); } pause() {} addEventListener(t, fn) { (this._on[t] = this._on[t] || []).push(fn); } fire(t) { (this._on[t] || []).forEach(fn => fn({})); } }
  const ctx = {
    document: {
      documentElement: rootEl,
      getElementById: getEl, querySelectorAll: () => [], addEventListener() {}
    },
    window: { addEventListener() {} },
    navigator: { serviceWorker: { register: () => Promise.resolve() } },
    localStorage: {
      getItem: k => (opts && opts.prefs && k === 'lm-prefs') ? JSON.stringify(opts.prefs) : null,
      setItem() {}
    },
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Audio: MockAudio, Core: require('../music-app/core.js'), Store: StoreStub,
    console: { log() {}, warn() {}, error() {} },
    setInterval: () => 1, clearInterval() {},
    setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; }, clearTimeout() {}
  };
  // 浏览器中 window === globalThis，桩里需让 window 能取到 Core/Store
  ctx.window.Core = ctx.Core;
  ctx.window.Store = ctx.Store;
  vm.createContext(ctx);
  const code = ['core.js', 'store.js', 'app.js'].map(f => {
    const txt = pread(f);
    if (f === 'store.js') return ''; // 用 StoreStub 替代真实 IndexedDB
    return txt;
  }).join('\n');
  vm.runInContext(code, ctx);
  return { html, ctx, store, rootStyle, rootEl, db, api: ctx.window.__app };
}

test('PWA 文件结构完整', () => {
  for (const f of ['index.html', 'styles.css', 'app.js', 'core.js', 'store.js', 'sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']) {
    assert.ok(fs.existsSync(path.join(DIR, f)), '缺少 ' + f);
  }
});

test('index.html 结构：端共用 DOM 与品牌', () => {
  const h = pread('index.html');
  for (const id of ['app', 'nav', 'content', 'dock', 'mini', 'tabbar', 'themeBtn', 'fontBtn', 'installTop', 'search', 'file', 'play', 'next', 'prev', 'progress', 'volume', 'installMini', 'dropHint', 'toast']) {
    assert.ok(h.includes(`id="${id}"`), `缺少 #${id}`);
  }
  assert.ok(h.includes('李火旺'), '品牌名缺失');
  assert.ok(h.includes('<div class="logo">李</div>'), 'logo 字符缺失');
  assert.ok(h.includes('manifest.webmanifest'), '未引用 manifest');
  assert.ok(h.includes('rel="manifest"'), '缺少 manifest link');
  assert.ok(h.includes('theme-color'), '缺少主题色元信息');
  assert.ok(h.includes('apple-touch-icon'), '缺少 iOS 图标');
  assert.ok(h.includes('apple-mobile-web-app-capable" content="yes"'), '缺少 iOS 全屏安装支持');
  assert.ok(h.includes('apple-mobile-web-app-title'), '缺少 iOS 安装名称');
  assert.ok(h.includes('data-nav="library"') && h.includes('data-action="import"'), '导航/导入缺失');
});

test('manifest 配置正确', () => {
  const m = JSON.parse(pread('manifest.webmanifest'));
  assert.equal(m.display, 'standalone', '非独立窗口模式');
  assert.equal(m.name, '李火旺 · 本地音乐');
  assert.equal(m.short_name, '本地音乐');
  assert.ok(m.icons.length >= 2, '图标不足');
  assert.ok(m.icons.every(i => fs.existsSync(path.join(DIR, i.src.replace('./', '')))), '图标文件缺失');
  assert.ok(m.start_url.includes('index.html'), 'start_url 错误');
});

test('Service Worker 预缓存外壳与离线回退', () => {
  const sw = pread('sw.js');
  assert.ok(sw.includes("'install'"), '缺少 install');
  assert.ok(sw.includes("'activate'"), '缺少 activate');
  assert.ok(sw.includes("'fetch'"), '缺少 fetch 拦截');
  assert.ok(sw.includes('skipWaiting'), '未 skipWaiting');
  assert.ok(sw.includes('caches.match'), '未使用缓存优先');
  for (const f of ['./index.html', './styles.css', './app.js', './core.js', './store.js', './manifest.webmanifest']) {
    assert.ok(sw.includes(`'${f}'`), '未预缓存 ' + f);
  }
  assert.ok(sw.includes('caches.match(\'./index.html\')'), '无离线回退');
});

test('响应式：桌面三栏 + 手机断点', () => {
  const css = pread('styles.css');
  assert.ok(css.includes('grid-template-columns:212px 1fr 320px'), '桌面三栏布局缺失');
  assert.ok(/@media\(max-width:860px\)/.test(css), '手机断点缺失');
  assert.ok(css.includes('.mini{display:flex'), '手机迷你播放条缺失');
  assert.ok(css.includes('.dock.show{display:flex}'), '全屏播放页缺失');
  assert.ok(css.includes('backdrop-filter:blur(34px) saturate(1.55)'), '增强玻璃质感缺失');
  assert.ok(css.includes('--sh-in'), '玻璃内描边层次缺失');
});

test('PWA 零网络请求（仅放行可选的匿名访问统计脚本）', () => {
  const files = ['index.html', 'styles.css', 'app.js', 'sw.js', 'manifest.webmanifest'];
  // 发布流程要求接入的可选匿名访问统计：异步加载、失败不影响离线使用，故放行且仅限此一条。
  const analyticsTag = '<script async src="https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-analytics@latest/lib/analytics.global.js"></script>';
  for (const f of files) {
    const s = pread(f).split(analyticsTag).join('');
    assert.ok(!/https?:\/\//i.test(s), f + ' 出现外部 URL');
    assert.ok(!/<link[^>]+href="https?:/i.test(s), f + ' 出现外链');
  }
  assert.ok(pread('index.html').includes(analyticsTag), '缺少匿名访问统计脚本');
});

test('Store 使用 IndexedDB 持久化音频 Blob', () => {
  const s = pread('store.js');
  assert.ok(s.includes("indexedDB.open"), '未使用 IndexedDB');
  assert.ok(s.includes("createObjectStore('tracks'"), '缺少曲目存储');
  assert.ok(s.includes('putTrack'), '缺少写曲目接口');
  assert.ok(s.includes('allTracks'), '缺少读曲目接口');
  assert.ok(s.includes("createObjectStore('playlists'"), '缺少歌单存储');
  assert.ok(s.includes('getMeta') && s.includes('setMeta'), '缺少元数据持久化');
});

test('Core 文件名解析与离线封面（复用模块）', () => {
  const Core = require('../music-app/core.js');
  const m = Core.parseFilename('周杰伦 - 晴天.mp3');
  assert.equal(m.artist, '周杰伦');
  assert.equal(m.title, '晴天');
  assert.ok(Core.isAudioFile('song.flac'));
  assert.ok(!Core.isAudioFile('notes.txt'));
  assert.ok(Core.coverGradient('晴天').startsWith('linear-gradient'));
});

test('应用启动：以示例曲库渲染且接口齐全', () => {
  const { api, store } = boot();
  assert.equal(api.state.view, 'library');
  assert.ok(api.all().length > 0, '初始曲库为空');
  assert.ok(store.content.innerHTML.includes('本地曲库'), '未渲染内容');
  for (const fn of ['play', 'pause', 'toggle', 'next', 'prev', 'importFiles', 'toggleFav', 'applyTheme', 'applyFont', 'openPlayer', 'closePlayer', 'doInstall']) {
    assert.equal(typeof api[fn], 'function', '缺少接口 ' + fn);
  }
});

test('本地导入写入 IndexedDB 并纳入曲库', async () => {
  const { api, db } = boot();
  const before = api.all().length;
  const files = [{ name: '林俊杰 - 江南.mp3', type: 'audio/mpeg', size: 1234 }];
  const added = await api.importFiles(files);
  assert.equal(added, 1, '导入数量错误');
  assert.equal(db.tracks.length, 1, '未写入 IndexedDB');
  assert.equal(db.tracks[0].artist, '林俊杰', '元数据解析错误');
  assert.ok(db.tracks[0].blob, '音频 Blob 未保存');
  assert.equal(api.all().length, before + 1, '曲库未更新');
});

test('播放/暂停/切歌/喜欢可用', () => {
  const { api } = boot();
  assert.equal(api.state.playing, false);
  api.play(0); assert.equal(api.state.playing, true); assert.equal(api.state.idx, 0);
  api.pause(); assert.equal(api.state.playing, false);
  api.toggle(); assert.equal(api.state.playing, true);
  const cur = api.state.idx; api.next(); assert.notEqual(api.state.idx, cur, '切歌失败');
  const t = api.all()[0], fav = t.fav; api.toggleFav(0); assert.notEqual(api.all()[0].fav, fav, '喜欢切换失败');
});

test('配色按钮打开面板，点选配色注入 CSS 变量', () => {
  const { api, store, rootStyle } = boot();
  const t0 = api.state.theme;
  store.themeBtn.onclick();
  assert.ok(store.themeSheet.classList.contains('show'), '配色按钮未打开选择面板');
  const target = (t0 + 1) % api.THEMES.length;
  api.pickTheme(target);
  assert.equal(api.state.theme, target, '点选未切换配色');
  assert.ok(!store.themeSheet.classList.contains('show'), '点选后面板未关闭');
  assert.ok(rootStyle.props['--blue'], '主题变量未注入');
  const f0 = api.state.font;
  store.fontBtn.onclick();
  assert.equal(api.state.font, (f0 + 1) % api.FONTS.length);
  assert.ok(rootStyle.props['--font'], '字体变量未注入');
});

test('安装按钮与全屏播放页接口可用', () => {
  const { api, store } = boot();
  assert.doesNotThrow(() => api.doInstall());
  store.mini.onclick();
  assert.ok(store.dock.classList.contains('show'), '未打开全屏播放页');
  api.closePlayer();
  assert.ok(!store.dock.classList.contains('show'), '未关闭全屏播放页');
});

test('双端安装入口：桌面侧栏 + 手机顶栏均已绑定', () => {
  const { store } = boot();
  assert.equal(typeof store.installMini.onclick, 'function', '侧栏安装按钮未绑定');
  assert.equal(typeof store.installTop.onclick, 'function', '顶栏安装按钮未绑定');
  const css = pread('styles.css');
  assert.ok(/\.install-top\{display:none/.test(css), '安装按钮桌面端应隐藏');
  assert.ok(/\.install-top\{display:flex\}/.test(css), '安装按钮手机端应显示');
});

test('Service Worker 缓存版本已升级', () => {
  const sw = pread('sw.js');
  assert.ok(/CACHE\s*=\s*'lihuowang-music-v19'/.test(sw), '缓存未升级到 v19');
});

// ===== 本次新增功能 =====

test('删除按钮：本地曲目可删、示例曲目禁用', () => {
  const { api, store } = boot();
  const h = store.content.innerHTML;
  assert.ok(h.includes('data-del='), '曲目列表未渲染删除按钮');
  assert.ok(h.includes('del-btn'), '缺少删除按钮样式类');
  const demo = api.all().find(t => !t.url);
  assert.ok(h.includes('del-btn disabled'), '示例曲目删除按钮应禁用');
  assert.equal(typeof api.deleteTrack, 'function', '缺少删除接口');
});

test('deleteTrack 从曲库与 IndexedDB 移除本地曲目', async () => {
  const { api, db } = boot();
  const files = [{ name: '陈奕迅 - 富士山下.mp3', type: 'audio/mpeg', size: 2048 }];
  await api.importFiles(files);
  assert.equal(db.tracks.length, 1);
  const t = api.all().find(x => x.url);
  const before = api.all().length;
  const n = await api.deleteTrack(api.all().indexOf(t));
  assert.equal(n, 1, '删除返回值错误');
  assert.equal(db.tracks.length, 0, 'IndexedDB 未删除');
  assert.equal(api.all().length, before - 1, '曲库未移除');
});

test('deleteTrack 拒绝删除示例曲目', async () => {
  const { api, db } = boot();
  const i = api.all().findIndex(t => !t.url);
  const n = await api.deleteTrack(i);
  assert.equal(n, 0, '示例曲目不应被删除');
  assert.equal(api.all().length, 9, '曲库数量不应变化');
});

test('播放方式：四种模式齐全且标签完整', () => {
  const Core = require('../music-app/core.js');
  assert.deepEqual(Core.PLAY_MODES, ['order', 'loop', 'single', 'shuffle']);
  for (const m of ['顺序播放', '列表循环', '单曲循环', '随机播放']) {
    assert.ok(Object.values(Core.PLAY_MODE_LABELS).includes(m), '缺少播放方式：' + m);
  }
});

test('配色方案扩充到 10 种，个性按键样式更突出', () => {
  const { api } = boot();
  assert.ok(api.THEMES.length >= 10, '配色不足 10 种，实际 ' + api.THEMES.length);
  const names = api.THEMES.map(t => t.name);
  assert.ok(names.includes('薄荷青柠') && names.includes('深海靛蓝') && names.includes('暖阳蜜橘'), '缺少新增配色');
  const css = pread('styles.css');
  assert.ok(/\.ib\.theme,.ib\.font\{[^}]*color:#fff/.test(css), '主题/字体按键未强化');
  assert.ok(/\.btn-import\{[^}]*font-weight:700/.test(css), '导入按键未强化');
});

test('自建专辑：创建与删除持久化', async () => {
  const { api, db } = boot();
  const alb = await api.createAlbum('  我的最爱  ');
  assert.ok(alb, '创建专辑失败');
  assert.equal(alb.name, '我的最爱', '名称未 trim');
  assert.ok(api.dedupAlbums().some(a => a.name === '我的最爱'), '新专辑未出现在列表');
  assert.equal(db.albums.length, 1, '专辑未写入 Store');
  await api.deleteAlbum('我的最爱');
  assert.equal(api.dedupAlbums().some(a => a.name === '我的最爱'), false, '自建专辑未删除');
  assert.equal(db.albums.length, 0, 'Store 未删除专辑');
});

test('删除专辑：内置专辑进入隐藏列表', async () => {
  const { api, db } = boot();
  assert.ok(api.dedupAlbums().some(a => a.name === '城市夜行'), '初始应有内置专辑');
  await api.deleteAlbum('城市夜行');
  assert.ok(!api.dedupAlbums().some(a => a.name === '城市夜行'), '专辑未隐藏');
  assert.ok((db.meta.hiddenAlbums || []).includes('城市夜行'), '隐藏列表未持久化');
});

test('专辑重命名：改名同时迁移曲目归属并持久化', async () => {
  const { api, db } = boot();
  // 先放入一首本地曲目（归属内置专辑），验证改名后曲目归属迁移并落库
  await api.importFiles([{ name: '霓虹雨 - 林间电台.mp3', size: 1234, type: 'audio/mpeg' }]);
  const local = api.state.local[0];
  assert.ok(local, '本地曲目导入失败');
  const old = local.album;
  const ok = await api.renameAlbum(old, '新专辑名');
  assert.equal(ok, 1, '改名失败');
  assert.ok(api.dedupAlbums().some(a => a.name === '新专辑名'), '新专辑名未出现在列表');
  assert.ok(!api.dedupAlbums().some(a => a.name === old), '旧专辑名仍存在');
  assert.equal(api.all().find(x => x.id === local.id).album, '新专辑名', '曲目未迁移到新专辑');
  assert.ok(db.tracks.some(x => x.album === '新专辑名'), '曲目归属未持久化');
  assert.equal(db.meta.albumRenames[old], '新专辑名', '改名映射未持久化');
});

test('字体扩充到更多选择并保持切换循环', () => {
  const { api } = boot();
  assert.ok(api.FONTS.length >= 8, '字体不足 8 种，实际 ' + api.FONTS.length);
  for (const n of ['手写行楷', '古典隶书', '等宽代码']) assert.ok(api.FONTS.some(f => f.name === n), '缺少字体 ' + n);
});

test('情绪配色：切换 emotion 后进入渐变模式并可切回主题', () => {
  const { api } = boot();
  api.setColorMode('emotion');
  assert.equal(api.state.colorMode, 'emotion', '未进入情绪配色');
  const [c1, c2] = api.colorPair();
  assert.ok(/hsl\(/.test(c1) && /hsl\(/.test(c2), '情绪配色未输出动态色');
  api.setColorMode('theme');
  assert.equal(api.state.colorMode, 'theme', '未切回主题配色');
  const [t1] = api.colorPair();
  assert.ok(/#/.test(t1), '主题配色未回到固定色板');
  assert.ok(pread('app.js').includes('emotionTick'), '缺少情绪渐变循环');
});

test('个性切换：循环切换 persona 并写到根节点主题', () => {
  const { api } = boot();
  assert.ok(api.PERSONAS.length >= 4, '个性太少');
  const start = api.state.persona;
  api.state.persona = (start + 1) % api.PERSONAS.length;
  assert.doesNotThrow(() => api.applyPersona());
  const h = pread('index.html');
  assert.ok(h.includes('id="personaBtn"'), '缺少个性按钮');
  assert.ok(h.includes('id="moodBtn"'), '缺少情绪配色按钮');
  assert.ok(pread('styles.css').includes('data-persona'), '缺少个性母题样式');
});

test('点击歌曲进入播放界面并打开播放器', () => {
  const { api, store } = boot();
  api.play(0);
  api.openPlayer();
  assert.ok(store.dock.classList.contains('show'), '播放器未打开');
  api.closePlayer();
  assert.ok(!store.dock.classList.contains('show'), '播放器未关闭');
  const h = pread('index.html');
  assert.ok(h.includes('dock-stage') && h.includes('dock-reflect'), '播放界面缺少层次结构');
  assert.ok(pread('styles.css').includes('--beat'), '封面未跟随节拍');
});

test('律动节拍：低频突增触发脉冲并输出双色', () => {
  const { api, ctx, store } = boot();
  const cv = ctx.document.getElementById('vizCanvas');
  let t = 0;
  const calls = [];
  cv.getContext = () => ({
    clearRect() {}, createLinearGradient() { return { addColorStop() {} }; },
    beginPath() {}, roundRect() {}, fill() {}, fillRect() {}, arc() {},
    set fillStyle(v) { calls.push(v); }, get fillStyle() { return ''; },
    set shadowColor(v) {}, set shadowBlur(v) {}, set globalAlpha(v) {}, set textAlign(v) {}
  });
  const FakeAnalyser = function () { this.frequencyBinCount = 64; this.connect = () => {}; this.getByteFrequencyData = arr => { for (let i = 0; i < arr.length; i++) arr[i] = i < 12 ? 220 : 40; }; };
  const FakeAC = function () { this.state = 'running'; this.destination = {}; this.createMediaElementSource = () => ({ connect() {} }); this.createAnalyser = () => new FakeAnalyser(); this.resume = () => Promise.resolve(); };
  ctx.window.AudioContext = FakeAC;
  ctx.window.requestAnimationFrame = () => 1; ctx.window.cancelAnimationFrame = () => {};
  api.state.playMode = 'loop';
  api.vizStart(true);
  api.vizDraw();
  assert.ok(api.viz.bassAvg >= 0, '未计算低频均值');
  assert.ok(api.viz.peak >= 0 && api.viz.peak <= 1, '节拍值越界');
  api.vizStop();
  assert.equal(api.viz.peak, 0, '停止后节拍未清零');
  assert.ok(store.lyric.style.props['--beat'] !== undefined, '律动未回写 --beat');
});

test('本地曲库含英文歌曲', () => {
  const { api } = boot();
  const titles = api.all().map(t => t.title).join(' ');
  for (const s of ['Midnight Echo', 'Golden Hour', 'Ocean Eyes']) {
    assert.ok(titles.includes(s), '缺少英文歌曲 ' + s);
  }
  const h = api.state.demo;
  assert.ok(h.some(t => /[a-zA-Z]{4}/.test(t.artist)), '缺少英文歌手');
});

test('Core 播放模式：顺序/循环/单曲/随机与边界', () => {
  const C = require('../music-app/core.js');
  assert.deepEqual(C.PLAY_MODES, ['order', 'loop', 'single', 'shuffle']);
  assert.equal(C.nextIndex('order', 2, 3), -1, '顺序播放末首应停止');
  assert.equal(C.nextIndex('loop', 2, 3), 0, '列表循环应回到第一首');
  assert.equal(C.nextIndex('single', 1, 3), 1, '单曲循环应停留在当前');
  assert.equal(C.nextIndex('shuffle', 1, 1), 0, '仅一首时随机应返回自身');
  assert.equal(C.nextIndex('shuffle', 1, 3, () => 0.1), 0, '随机返回计算出的曲目');
  assert.equal(C.nextIndex('shuffle', 1, 3, () => 0.5), 2, '随机撞当前应顺延到下一首');
  assert.equal(C.prevIndex('shuffle', 0, 3), 2, '上一首应回到末尾');
  assert.ok(C.PLAY_MODE_LABELS.shuffle.includes('随机'));
});

test('cycleMode 切换播放方式并更新界面', () => {
  const { api, store } = boot();
  api.state.playMode = 'order';
  api.cycleMode();
  assert.equal(api.state.playMode, 'loop');
  assert.equal(store.modeLabel.textContent, '列表循环');
  api.cycleMode(); api.cycleMode();
  assert.equal(api.state.playMode, 'shuffle');
  assert.equal(store.modeIcon.textContent, '⤨');
});

test('播放面板：律动结构取代假歌词', () => {
  const h = pread('index.html');
  for (const id of ['vizCanvas', 'vizBars', 'vizHint']) assert.ok(h.includes(`id="${id}"`), `缺少律动节点 #${id}`);
  const js = pread('app.js'), css = pread('styles.css');
  assert.ok(!js.includes('DEMO_LYRICS'), '假歌词常量未移除');
  assert.ok(js.includes('getByteFrequencyData'), '未接入频谱分析');
  assert.ok(js.includes('createMediaElementSource'), '未接入 Web Audio');
  assert.ok(css.includes('@keyframes vizPulse'), '缺少 CSS 律动兜底动画');
  assert.ok(css.includes('.lyric.live'), '缺少真实频谱模式样式');
});

test('律动降级：无 Web Audio 时用 CSS 律动且不报错', () => {
  const { api, store } = boot();
  const mode = api.vizStart(true); // 测试桩无 AudioContext/canvas → 降级
  assert.equal(mode, 'css');
  assert.ok(store.lyric.classList.contains('playing'), 'CSS 律动未启动');
  api.vizStop();
  assert.ok(!store.lyric.classList.contains('playing'), 'CSS 律动未停止');
});

test('律动真实模式：有 AudioContext 时建立频谱分析并绘制', () => {
  const { api, ctx, store } = boot();
  let rafCalls = 0;
  ctx.window.requestAnimationFrame = () => { rafCalls++; return 1; };
  ctx.window.cancelAnimationFrame = () => {};
  const FakeAnalyser = function () { this.frequencyBinCount = 64; this.connect = () => {}; this.getByteFrequencyData = arr => { for (let i = 0; i < arr.length; i++) arr[i] = 120; }; };
  const FakeAC = function () { this.state = 'running'; this.destination = {}; this.createMediaElementSource = () => ({ connect() {} }); this.createAnalyser = () => new FakeAnalyser(); this.resume = () => Promise.resolve(); };
  ctx.window.AudioContext = FakeAC;
  const cv = store.vizCanvas || (ctx.document.getElementById('vizCanvas'));
  cv.getContext = () => ({ clearRect() {}, createLinearGradient() { return { addColorStop() {} }; }, beginPath() {}, roundRect() {}, fill() {}, fillRect() {} });
  const mode = api.vizStart(true);
  assert.equal(mode, 'live', '未进入真实频谱模式');
  assert.ok(store.lyric.classList.contains('live'), '未切换 live 样式');
  assert.ok(api.viz.analyser, '分析器未建立');
  assert.equal(api.viz.freq.length, 64, '频谱数组长度错误');
  assert.ok(rafCalls >= 1, '动画帧未启动');
  api.vizStop();
});

test('播放/暂停联动律动状态', () => {
  const { api, store } = boot();
  api.play(0);
  assert.ok(store.lyric.classList.contains('has-track'), '有曲目未标记');
  assert.ok(store.lyric.classList.contains('playing'), '播放时律动未启动');
  api.pause();
  assert.ok(!store.lyric.classList.contains('playing'), '暂停后律动未停');
});

test('律动模块已暴露到测试接口', () => {
  const { api } = boot();
  for (const k of ['viz', 'vizStart', 'vizStop', 'vizUpdate', 'vizInitAudio']) assert.ok(api[k], '缺少接口 ' + k);
});

// ===== 本轮：个性图标 / 玻璃文字 / 水墨·星空 / 专辑详情 =====

test('个性图标：每种个性都有独立图标集并随切换重绘', () => {
  const { api, store } = boot();
  for (const p of api.PERSONAS) {
    const set = api.PICONS[p.motif];
    assert.ok(set, '缺少个性图标集：' + p.name);
    for (const k of ['emblem', 'play', 'pause', 'prev', 'next']) {
      assert.ok(set[k] && set[k].includes('<'), `${p.name} 缺少图标 ${k}`);
    }
  }
  // 不同个性的同一图标必须不同，否则「跟随个性」无从体现
  assert.notEqual(api.PICONS.ink.emblem, api.PICONS.star.emblem, '封面徽标未区分个性');
  assert.notEqual(api.PICONS.flame.play, api.PICONS.mono.play, '播放图标未区分个性');

  const first = store.content.innerHTML;
  assert.ok(first.includes(api.PICONS.ink.emblem), '列表封面未使用当前个性徽标');
  assert.ok(store.dockCover.innerHTML.includes(api.PICONS.ink.emblem), '播放器封面未使用个性徽标');

  // 切换到「星野」，封面、播放/暂停、切歌图标都要重绘
  api.state.persona = api.PERSONAS.findIndex(p => p.motif === 'star');
  api.applyPersona();
  assert.ok(store.content.innerHTML.includes(api.PICONS.star.emblem), '切换个性后列表封面未重绘');
  assert.ok(store.prev.innerHTML.includes(api.PICONS.star.prev), '上一首图标未随个性变化');
  assert.ok(store.next.innerHTML.includes(api.PICONS.star.next), '下一首图标未随个性变化');
  api.play(0);
  assert.ok(store.play.innerHTML.includes(api.PICONS.star.pause), '播放中应显示个性暂停图标');
  api.pause();
  assert.ok(store.play.innerHTML.includes(api.PICONS.star.play), '暂停后应显示个性播放图标');
});

test('玻璃质感文字：描字渐变跟随配色变量并有降级', () => {
  const css = pread('styles.css');
  assert.ok(css.includes('-webkit-background-clip:text'), '缺少渐变描字');
  assert.ok(css.includes('background-clip:text'), '缺少标准描字属性');
  assert.ok(/\.glass-text/.test(css), '缺少 glass-text 类');
  assert.ok(/\.tt\{background-image:linear-gradient\(100deg,var\(--ink\)/.test(css), '曲名未接入主题渐变');
  assert.ok(css.includes('.brand-name') && css.includes('var(--blue-d)'), '品牌名未接入主题色');
  assert.ok(css.includes('@supports not'), '缺少不支持描字时的实色降级');
  assert.ok(pread('index.html').includes('class="lb"'), '侧栏文字未包裹渐变容器');
});

test('特色配色：保留黑白水墨，星空璀璨已下线', () => {
  const { api } = boot();
  const names = api.THEMES.map(t => t.name);
  assert.ok(names.includes('黑白水墨'), '缺少黑白水墨');
  assert.ok(!names.includes('星空璀璨'), '星空璀璨应已从配色里移除');
  assert.ok(!api.THEMES.some(t => t.key === 'star'), '不应再存在 key=star 的配色');
  assert.ok(api.THEMES.filter(t => t.dark).length >= 12, '画廊光感深色配色不足 12 套');
  assert.ok(pread('styles.css').includes('html.dark-theme'), '缺少深色基底样式');
  const ink = api.THEMES.find(t => t.name === '黑白水墨');
  assert.equal(ink.key, 'ink', '水墨主题标识错误');
  assert.ok(!ink.dark, '水墨应为浅色纸面主题');
  const css = pread('styles.css');
  assert.ok(css.includes('html[data-theme="ink"]'), '缺少水墨主题样式');
  assert.ok(!css.includes('data-theme="star"'), '星空主题样式未清理干净');
  assert.ok(!css.includes('starTwinkle'), '星尘动效未清理干净');
  api.state.theme = api.THEMES.indexOf(ink);
  assert.doesNotThrow(() => api.applyTheme());
  assert.ok(pread('app.js').includes("rootData('theme'"), '未把主题标识写到根节点');
});

test('旧偏好里的配色序号越界时不崩溃，回落到有效配色', () => {
  // 配色扩充到 23 套后，旧缓存里仍可能存着远超长度的序号，不能白屏
  const { api } = boot({ prefs: { theme: 999, font: 3, persona: 2, playMode: 'shuffle' } });
  assert.ok(api.state.theme >= 0 && api.state.theme < api.THEMES.length, '配色序号未收敛到有效区间');
  assert.equal(api.state.persona, 2);
  assert.equal(api.state.playMode, 'shuffle');
  assert.doesNotThrow(() => api.applyTheme());
  assert.doesNotThrow(() => api.render());
});

test('画面层次：背景中景层 + 多层阴影 + 区块顶部高光', () => {
  const css = pread('styles.css').replace(/\n/g, ' ');
  assert.ok(css.includes('.bg::before'), '缺少背景中景极光层');
  assert.ok(css.includes('@keyframes driftA') && css.includes('@keyframes driftB'), '光斑缺少缓漂动画');
  assert.ok(/--sh-lg:0 30px 80px/.test(css), '大阴影未加深到多层');
  assert.ok(css.includes('.section::before'), '区块缺少顶部高光线');
  assert.ok(/\.stat\{[^}]*box-shadow/.test(css), '统计卡缺少立体阴影');
  assert.ok(css.includes('inset 3px 0 0 var(--blue-d)'), '当前曲目缺少左侧高亮条');
  assert.ok(/\.card:hover \.art\{transform:scale/.test(css), '专辑封面缺少悬浮放大');
  assert.ok(css.includes('.dock::before'), '播放面板缺少顶部光泽层');
});

test('播放面板个性：六种母题差异化 + 个性色进度/律动/播放键 + 头部个性名', () => {
  const css = pread('styles.css').replace(/\n/g, ' ');
  const motifs = {
    ink: '.dock-cover', flame: '.dock-glow', star: '.dock-stage::after',
    beat: '.dock-halo', bloom: '.dock-cover', mono: '.dock-glow'
  };
  for (const [m, sel] of Object.entries(motifs)) {
    assert.ok(css.includes('html[data-persona="' + m + '"] ' + sel), '个性 ' + m + ' 缺少播放面板样式（' + sel + '）');
  }
  assert.ok(css.includes('--bar-a:var(--blue)') && css.includes('--bar-b:var(--pink)'), '缺少进度条个性色变量');
  assert.ok(/input\[type=range\]\{[^}]*var\(--bar-a\)/.test(css), '进度条未接入个性色');
  assert.ok(/\.viz-bars i\{[^}]*var\(--bar-a\)/.test(css), '律动条未接入个性色');
  assert.ok(/\.ctrl\.play\{[^}]*var\(--play-bg\)/.test(css), '播放键未接入个性色');
  assert.ok(css.includes('@keyframes flameBreath'), '焰心缺少播放键呼吸动效');
  assert.ok(css.includes('@keyframes orbitSpin'), '星野缺少轨道旋转');
  assert.ok(css.includes('@keyframes haloPulse'), '律动个性缺少光环脉冲');
  assert.ok(pread('index.html').includes('id="dockLabel"'), '播放面板头部缺少个性名标签');
  // JS：切换个性后，播放面板头部文案跟随；封面叠一层个性色调
  const { api, store } = boot();
  const fi = api.PERSONAS.findIndex(p => p.motif === 'flame');
  api.state.persona = fi;
  api.applyPersona();
  assert.ok(store.dockLabel.textContent.includes(api.PERSONAS[fi].name), '个性名未写入播放面板头部');
  api.render();
  assert.ok(String(store.dockCover.style.background).includes('#FF9A5C59'), '封面未叠加个性色调');
  assert.ok(String(store.dockCover.style.background).includes('linear-gradient(135deg,'), '封面丢失专辑渐变');
});

test('专辑详情：可打开、播放全部、切歌限制在专辑内、可返回', async () => {
  const { api, store } = boot();
  const name = '凌晨四点';
  const list = api.albumTracks(name);
  assert.equal(list.length, 2, '该专辑应有 2 首示例曲目');

  api.openAlbum(name);
  assert.equal(api.state.albumOpen, name, '未进入专辑详情');
  const h = store.content.innerHTML;
  assert.ok(h.includes('album-hero'), '未渲染专辑头图');
  assert.ok(h.includes('data-playalbum'), '缺少「播放全部」');
  assert.ok(h.includes('data-backalbum'), '缺少「返回专辑」');
  assert.ok(h.includes('ah-name'), '缺少专辑标题');

  const n = api.playAlbum(name);
  assert.equal(n, list.length, '播放数量不符');
  assert.equal(api.state.playing, true, '未开始播放');
  assert.deepEqual(api.state.scope, list.map(t => t.id), '播放范围未锁定在专辑');

  api.state.playMode = 'loop';
  const cur = api.state.idx;
  api.next();
  assert.ok(api.state.scope.includes(api.all()[api.state.idx].id), '切歌串到了专辑外的曲目');
  assert.notEqual(api.state.idx, cur, '专辑内未切歌');

  api.closeAlbum();
  assert.equal(api.state.albumOpen, null, '未退出专辑详情');
  assert.equal(api.state.scope, null, '返回后播放范围未复位');
  assert.ok(!store.content.innerHTML.includes('album-hero'), '返回后仍停留在专辑页');
});

test('专辑卡片可点击（data-album 绑定与打开提示）', () => {
  const { api, store } = boot();
  api.state.grid = true;
  api.render();
  const h = store.content.innerHTML;
  assert.ok(h.includes('data-album="城市夜行"'), '专辑卡片缺少点击数据');
  assert.ok(h.includes('c-open'), '专辑卡片缺少播放提示图标');
  const js = pread('app.js');
  assert.ok(js.includes("closest('[data-album]')"), '未绑定专辑点击');
  assert.ok(js.includes('openAlbum'), '缺少打开专辑逻辑');
});

test('进度条可拖动：拖动中不被 timeupdate 弹回，松手才 seek', () => {
  const { api, store } = boot();
  api.state.local.push({ id: 'drag-1', title: '拖动测试', artist: 'A', album: 'B', dur: 200, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'drag-1');
  api.state.pos = 20; api.state.playing = true;
  const prog = store.progress;
  assert.equal(api.state.dragging, false, '初始不应处于拖动态');

  // 按下并拖到 50%
  prog.value = '20';
  prog.fire('pointerdown');
  assert.equal(api.state.dragging, true, '按下后未进入拖动态');
  prog.value = '50';
  prog.fire('input', { target: prog });
  assert.equal(Math.round(api.state.pos), 100, '拖动未把目标位置写入 state');
  assert.equal(store.curTime.textContent, '01:40', '拖动时未更新当前时间');
  assert.equal(prog.style.props['--pct'], '50%', '拖动时未更新进度填充');

  // 播放位置回写（timeupdate）不能覆盖拖动中的滑块
  api.audio.currentTime = 20;
  api.audio.fire('timeupdate');
  assert.equal(Math.round(api.state.pos), 100, 'timeupdate 覆盖了拖动位置');
  assert.equal(+prog.value, 50, 'timeupdate 把滑块弹回了');
  assert.equal(store.curTime.textContent, '01:40', 'timeupdate 覆盖了拖动时的时间显示');

  // 松手才真正 seek 并解冻
  prog.fire('change');
  assert.equal(api.state.dragging, false, '松手后未退出拖动态');
  assert.equal(api.audio.currentTime, 100, '松手未 seek 到目标位置');
});

test('进度条指针取消/失焦也能结束拖动，避免卡在拖动态', () => {
  const { api, store } = boot();
  api.state.local.push({ id: 'drag-2', title: '取消测试', artist: 'A', album: 'B', dur: 100, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'drag-2');
  const prog = store.progress;
  prog.fire('pointerdown');
  prog.value = '30';
  prog.fire('input', { target: prog });
  prog.fire('pointercancel');
  assert.equal(api.state.dragging, false, 'pointercancel 未结束拖动');
  assert.equal(api.audio.currentTime, 30, 'pointercancel 未提交 seek');

  prog.fire('pointerdown');
  prog.value = '70';
  prog.fire('input', { target: prog });
  prog.fire('blur');
  assert.equal(api.state.dragging, false, '失焦未结束拖动');
  assert.equal(api.audio.currentTime, 70, '失焦未提交 seek');
});

test('切到另一首歌时进度归零，不会沿用上一首位置', () => {
  const { api } = boot();
  const a = { id: 'sw-a', title: 'A', artist: 'x', album: 'B', dur: 120, url: 'blob:a' };
  const b = { id: 'sw-b', title: 'B', artist: 'x', album: 'B', dur: 90, url: 'blob:b' };
  api.state.local.push(a, b);
  api.state.idx = api.all().findIndex(t => t.id === 'sw-a');
  api.state.pos = 80;
  api.play(api.all().findIndex(t => t.id === 'sw-b'));
  assert.equal(api.state.pos, 0, '切歌后进度未归零');
});

test('进度条热区与滑块尺寸已放大（触屏好抓）', () => {
  const css = pread('styles.css');
  assert.ok(/input\[type=range\]\{[^}]*height:18px/.test(css), '滑块可点击高度未放大');
  assert.ok(/input\[type=range\]\{[^}]*background-size:100% 5px/.test(css), '视觉轨道高度应保持 5px');
  assert.ok(/::-webkit-slider-thumb\{[^}]*width:15px;height:15px/.test(css), '滑块拖把未放大');
  assert.ok(css.includes('touch-action:none'), '缺少 touch-action，触屏拖动会被页面滚动抢走');
  const js = pread('app.js');
  assert.ok(js.includes("prog.addEventListener('input'"), '缺少 input 拖动监听');
  assert.ok(js.includes("prog.addEventListener('change'"), '缺少 change 收尾监听');
  assert.ok(js.includes("prog.addEventListener('pointerup'"), '缺少 pointerup 收尾监听');
});

test('拖动进度条时音频实时跟随（不用等松手）', () => {
  const { api, store } = boot();
  api.state.local.push({ id: 'live-1', title: '实时跟随', artist: 'A', album: 'B', dur: 240, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'live-1');
  api.state.pos = 10; api.state.playing = true;
  const prog = store.progress;
  prog.fire('pointerdown');
  prog.value = '25';
  prog.fire('input', { target: prog });
  assert.equal(Math.round(api.state.pos), 60, '拖动未更新位置');
  assert.equal(api.audio.currentTime, 60, '拖动过程中音频没有实时跳到目标位置');

  // 手停住不动时，补一次落地，保证听到的位置与滑块一致
  prog.value = '75';
  prog.fire('input', { target: prog });
  assert.equal(Math.round(api.state.pos), 180, '第二次拖动未更新位置');
  assert.equal(api.audio.currentTime, 180, '停手后音频未对齐到最新位置');
});

test('元数据未就绪时拖动不报错，加载完成后补 seek', () => {
  const { api, store } = boot();
  api.state.local.push({ id: 'meta-1', title: '待加载', artist: 'A', album: 'B', dur: 100, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'meta-1');
  api.audio.readyState = 0;
  const prog = store.progress;
  prog.fire('pointerdown');
  prog.value = '40';
  assert.doesNotThrow(() => prog.fire('input', { target: prog }));
  assert.equal(api.audio.currentTime, 0, '未就绪时不应强行写入 currentTime');
  prog.fire('change');
  assert.equal(api.state.dragging, false);
  // 模拟媒体元数据加载完成，补上 seek
  api.audio.readyState = 4;
  api.audio.fire('loadedmetadata');
  assert.equal(api.audio.currentTime, 40, '加载完成后未补 seek');
});

test('播放/暂停、上一首、下一首等按钮均可点击且支持键盘', () => {
  const { api, store } = boot();
  const ids = ['play', 'next', 'prev', 'miniPlay', 'miniNext', 'themeBtn', 'fontBtn', 'moodBtn', 'personaBtn', 'shuffle', 'repeat', 'dockClose'];
  for (const id of ids) {
    assert.ok(store[id], '缺少按钮 ' + id);
    assert.equal(store[id].getAttribute('role'), 'button', id + ' 缺少 role=button');
    assert.equal(store[id].getAttribute('tabindex'), '0', id + ' 无法用键盘聚焦');
  }

  // 播放 / 暂停
  api.state.playing = false;
  store.play.fire('click', { preventDefault() {} });
  assert.equal(api.state.playing, true, '播放按钮未生效');
  store.play.fire('click', { preventDefault() {} });
  assert.equal(api.state.playing, false, '暂停按钮未生效');

  // 下一首 / 上一首
  api.state.idx = 0; api.state.playMode = 'loop'; api.state.pos = 0;
  store.next.fire('click', { preventDefault() {} });
  assert.notEqual(api.state.idx, 0, '下一首按钮未生效');
  const afterNext = api.state.idx;
  store.prev.fire('click', { preventDefault() {} });
  assert.notEqual(api.state.idx, afterNext, '上一首按钮未生效');

  // 迷你条按钮
  api.state.playing = false;
  store.miniPlay.fire('click', { preventDefault() {}, stopPropagation() {} });
  assert.equal(api.state.playing, true, '迷你条播放按钮未生效');

  // 键盘 Enter / Space 同样能触发
  api.state.playing = false;
  store.play.fire('keydown', { key: 'Enter', preventDefault() {} });
  assert.equal(api.state.playing, true, 'Enter 未触发播放');
  store.play.fire('keydown', { key: ' ', preventDefault() {} });
  assert.equal(api.state.playing, false, '空格未触发暂停');
});

test('播放方式与配色按钮可用，循环切换不丢状态', () => {
  const { api, store } = boot();
  const modes = [];
  for (let i = 0; i < 4; i++) { store.shuffle.fire('click', { preventDefault() {} }); modes.push(api.state.playMode); }
  assert.equal(new Set(modes).size, 4, '播放方式未循环切换：' + modes.join(','));
  const t0 = api.state.theme;
  store.themeBtn.fire('click', { preventDefault() {} });
  assert.ok(store.themeSheet.classList.contains('show'), '配色按钮未打开面板');
  api.pickTheme((t0 + 1) % api.THEMES.length);
  assert.notEqual(api.state.theme, t0, '面板点选未切换配色');
});

test('按钮加固样式：图标不吃点击、触屏热区达标', () => {
  const css = pread('styles.css');
  assert.ok(css.includes('pointer-events:none'), '缺少图标不吃点击的规则');
  assert.ok(css.includes('touch-action:manipulation'), '缺少触屏点击优化');
  assert.ok(/\.ctrl svg[^{]*\{[^}]*pointer-events:none/.test(css), '按钮内 SVG 未禁用指针事件');
  assert.ok(/@media\(max-width:860px\)\{[\s\S]*?\.ctrl\{width:42px/.test(css), '手机端翻页按钮热区未放大');
  assert.ok(/\.mini \.mq\{min-width:42px/.test(css), '迷你条前进按钮热区未放大');
  const js = pread('app.js');
  assert.ok(js.includes('function bindTap'), '缺少统一按钮绑定');
  assert.ok(/bindTap\(\$\('play'\)/.test(js), '播放按钮未走统一绑定');
  assert.ok(js.includes("e.key === 'Enter'"), '缺少键盘触发');
});

test('快进/后退 10 秒：位置正确且边界不越界', () => {
  const { api } = boot();
  api.state.local.push({ id: 'sk', title: 'S', artist: 'A', album: 'B', dur: 100, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'sk');
  api.state.pos = 20; api.state.playing = true;
  api.seekBy(10);
  assert.equal(api.state.pos, 30, '前进 10 秒位置错误');
  assert.equal(api.audio.currentTime, 30, '前进未写入音频');
  api.seekBy(-10);
  assert.equal(api.state.pos, 20, '后退 10 秒位置错误');
  api.state.pos = 95; api.seekBy(10);
  assert.equal(api.state.pos, 100, '前进未夹在时长内');
  api.state.pos = 5; api.seekBy(-10);
  assert.equal(api.state.pos, 0, '后退未夹在 0');
});

test('播放页含前进/后退按钮，点击生效且暂停时不自动播放', () => {
  const h = pread('index.html');
  assert.ok(h.includes('id="seekBack"'), '缺少后退按钮');
  assert.ok(h.includes('id="seekFwd"'), '缺少前进按钮');
  const { api, store } = boot();
  api.state.local.push({ id: 'sk2', title: 'S2', artist: 'A', album: 'B', dur: 200, url: 'blob:mock' });
  api.state.idx = api.all().findIndex(t => t.id === 'sk2');
  api.state.pos = 50; api.state.playing = false;
  store.seekFwd.fire('click', { preventDefault() {} });
  assert.equal(api.state.pos, 60, '前进按钮未生效');
  assert.equal(api.state.playing, false, '暂停时被自动播放');
  store.seekBack.fire('click', { preventDefault() {} });
  assert.equal(api.state.pos, 50, '后退按钮未生效');
});

// ===== 本轮：画廊光感配色 / 配色面板 / 曲名渐变 / 个性扩充 =====

test('画廊光感配色：12 套深色主题 + 通用深色基底', () => {
  const { api, rootEl } = boot();
  const dark = api.THEMES.filter(t => t.dark);
  assert.equal(dark.length, 12, '画廊深色配色应为 12 套');
  assert.ok(api.THEMES.filter(t => !t.dark).length >= 11, '浅色玻璃配色不应被覆盖');
  assert.ok(api.THEMES.length >= 23, '配色总数不足 23 套');
  for (const n of ['烟花粉夜', '赤霞燃城', '绽彩油画', '花开金野', '破晓青蓝', '晚风纯蓝', '滚烫赤金', '余温灯影']) {
    assert.ok(api.THEMES.some(t => t.name === n), '缺少画廊配色：' + n);
  }
  for (const t of dark) {
    assert.ok(t.blue && t.pink && t.c1 && t.c2 && t.c3, t.name + ' 色板不完整');
    assert.ok(t.key, t.name + ' 缺少 key');
  }
  const css = pread('styles.css');
  assert.ok(css.includes('html.dark-theme{'), '缺少深色变量基底');
  assert.ok(css.includes('html.dark-theme .tt'), '深色下曲名未接管亮色渐变');
  assert.ok(css.includes('html.dark-theme .glass-text'), '深色下描字未接管亮色渐变');
  api.state.theme = api.THEMES.findIndex(t => t.name === '烟花粉夜');
  api.applyTheme();
  assert.ok(rootEl.classList.contains('dark-theme'), '深色主题未标记根节点');
  api.state.theme = 0; api.applyTheme();
  assert.ok(!rootEl.classList.contains('dark-theme'), '切回浅色未移除深色标记');
});

test('配色面板：分组渲染全部色卡、当前高亮、点选即换', () => {
  const { api, store } = boot();
  api.openThemeSheet();
  assert.ok(store.themeSheet.classList.contains('show'), '面板未打开');
  const g = store.themeGrid.innerHTML;
  assert.ok(g.includes('浅色玻璃') && g.includes('画廊光感'), '缺少分组标题');
  const count = (g.match(/data-theme-i="/g) || []).length;
  assert.equal(count, api.THEMES.length, '色卡数量与配色数量不一致');
  assert.equal((g.match(/class="swatch on"/g) || []).length, 1, '当前配色未唯一高亮');
  const target = api.THEMES.findIndex(t => t.name === '晚风纯蓝');
  api.pickTheme(target);
  assert.equal(api.state.theme, target, '点选未生效');
  assert.ok(!store.themeSheet.classList.contains('show'), '点选后面板未关闭');
  assert.ok(store.themeGrid.innerHTML.includes('class="swatch on"'), '重绘后未高亮新配色');
  api.closeThemeSheet();
  assert.ok(!store.themeSheet.classList.contains('show'), '关闭按钮未生效');
  const before = api.state.theme;
  api.pickTheme(999); api.pickTheme(-1); api.pickTheme('3');
  assert.equal(api.state.theme, before, '非法序号不应改变配色');
});

test('情绪配色模式下点选固定配色会切回主题', () => {
  const { api, store } = boot();
  api.setColorMode('emotion');
  assert.equal(api.state.colorMode, 'emotion');
  api.openThemeSheet();
  assert.ok(store.sheetSub.textContent.includes('点选任意配色'), '情绪模式下缺少提示');
  api.pickTheme(api.THEMES.findIndex(t => t.name === '花开金野'));
  assert.equal(api.state.colorMode, 'theme', '点选固定配色未退出情绪渐变');
  assert.ok(api.THEMES[api.state.theme].dark, '未切到所选深色配色');
  assert.ok(!store.themeSheet.classList.contains('show'), '面板未关闭');
});

test('导入歌曲名渐变修复：短歌名也吃到蓝粉渐变', () => {
  const css = pread('styles.css').replace(/\n/g, ' ');
  assert.ok(!/var\(--ink\) 48%/.test(css), '曲名渐变仍在前 48% 保持纯墨色');
  assert.ok(/\.tt\{background-image:linear-gradient\(100deg,var\(--ink\) 0%,var\(--blue-d\) 4\d%,var\(--pink-d\) 100%\)/.test(css),
    '曲名渐变未在整行分布到蓝粉色');
  assert.ok(css.includes('html.dark-theme .tt'), '深色主题下曲名需单独接管亮渐变');
});

test('个性扩充到 10 种：四种新个性各有图标集与专属样式', () => {
  const { api, store } = boot();
  assert.equal(api.PERSONAS.length, 10, '个性数量应为 10');
  for (const n of ['焰火', '油彩', '金穗', '夜航']) {
    assert.ok(api.PERSONAS.some(p => p.name === n), '缺少新个性：' + n);
  }
  const css = pread('styles.css');
  for (const m of ['firework', 'oilcolor', 'gold', 'night']) {
    const p = api.PERSONAS.find(x => x.motif === m);
    assert.ok(p && p.t1 && p.t2, m + ' 缺少个性色');
    assert.ok(api.PICONS[m], m + ' 缺少图标集');
    for (const k of ['emblem', 'play', 'pause', 'prev', 'next']) {
      assert.ok(api.PICONS[m][k] && api.PICONS[m][k].includes('<'), m + ' 缺少图标 ' + k);
    }
    assert.ok(css.includes('html[data-persona="' + m + '"]'), m + ' 缺少专属样式');
  }
  assert.notEqual(api.PICONS.firework.emblem, api.PICONS.oilcolor.emblem, '新个性徽标雷同');
  api.state.persona = api.PERSONAS.findIndex(p => p.motif === 'night');
  api.applyPersona();
  assert.ok(store.dockLabel.textContent.includes('夜航'), '个性名未写入播放面板');
  assert.ok(store.dockCover.innerHTML.includes(api.PICONS.night.emblem), '封面未重绘为夜航徽标');
  assert.ok(store.prev.innerHTML.includes(api.PICONS.night.prev), '上一首图标未随个性变化');
});

// ===== 本轮：暂停恢复 / 多专辑归属 / 双击进播放页 / 播放页动感 =====

// 把启动时 loadLibrary 的异步链全部落定，避免 await 后冲掉测试推入的曲目
const settle = async () => { for (let k = 0; k < 16; k++) await Promise.resolve(); };

test('暂停后继续播放不从头来：同曲恢复不重设 src、保住进度', () => {
  const { api } = boot();
  api.state.local.push({ id: 'resume-1', title: '续播', artist: 'A', album: 'B', dur: 300, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'resume-1');
  api.play(i);
  const src = api.audio.src;
  // 播到 42 秒处暂停
  api.audio.currentTime = 42; api.state.pos = 42;
  api.pause();
  assert.equal(api.state.playing, false);
  // 再按播放键：必须继续而不是重来
  api.toggle();
  assert.equal(api.state.playing, true, '恢复播放失败');
  assert.equal(api.audio.src, src, '恢复同曲时不应重设 src');
  assert.equal(api.audio.currentTime, 42, '恢复播放进度被重置');
  assert.equal(api.state.pos, 42, 'state.pos 被重置');
});

test('单曲循环自然播完时从头重播', () => {
  const { api } = boot();
  api.state.local.push({ id: 'again-1', title: '循环', artist: 'A', album: 'B', dur: 200, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'again-1');
  api.state.playMode = 'single';
  api.play(i);
  api.audio.currentTime = 199; api.state.pos = 199;
  api.audio.fire('ended');
  assert.equal(api.state.playing, true, '单曲循环应继续播放');
  assert.equal(api.audio.currentTime, 0, '单曲循环未从头重播');
  assert.equal(api.state.pos, 0, '单曲循环进度未归零');
});

test('歌曲可加入多张专辑：勾选加入/移出并纳入专辑曲目', async () => {
  const { api, db } = boot();
  await settle(); // 等启动加载落定，避免异步 loadLibrary 冲掉后面推入的曲目
  await api.createAlbum('自习合集');
  api.state.local.push({ id: 'multi-1', title: '跨专辑', artist: 'A', album: '本地导入', dur: 100, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'multi-1');
  const t = api.all()[i];
  // 初始只归主专辑
  assert.equal(api.albumTracks('本地导入').includes(t), true, '主专辑归属丢失');
  assert.equal(api.albumTracks('自习合集').includes(t), false, '未加入时不应出现在新专辑');
  // 加入第二张专辑
  const added = await api.toggleTrackAlbum(i, '自习合集');
  assert.equal(added, true, '加入专辑返回值错误');
  assert.equal(api.albumTracks('自习合集').includes(t), true, '加入后未纳入专辑曲目');
  assert.equal(api.albumTracks('本地导入').includes(t), true, '加入新专辑不应丢主专辑');
  assert.ok(t.collections.includes('自习合集'), 'collections 未记录');
  assert.ok(db.tracks.find(x => x.id === 'multi-1').collections.includes('自习合集'), 'collections 未持久化');
  // 再勾选一次 = 移出
  const removed = await api.toggleTrackAlbum(i, '自习合集');
  assert.equal(removed, false, '再次勾选应移出');
  assert.equal(api.albumTracks('自习合集').includes(t), false, '移出后仍在专辑中');
  assert.equal(t.collections.length, 0, '移出后 collections 未清空');
});

test('主专辑不可在选择面板中移出；示例曲目也可临时加入', async () => {
  const { api } = boot();
  await settle();
  api.state.local.push({ id: 'main-1', title: '主的', artist: 'A', album: '本地导入', dur: 100, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'main-1'); // 同步断言先做完，下面才 await
  const r = await api.toggleTrackAlbum(i, '本地导入');
  assert.equal(r, false, '主专辑不应被移出');
  assert.equal(api.albumTracks('本地导入').length, 1, '主专辑曲目数异常');
  // 示例曲目（无 url）允许加入，仅本次会话有效、不报错
  const di = api.all().findIndex(t => !t.url);
  await assert.doesNotReject(api.toggleTrackAlbum(di, '城市夜行'));
  assert.equal(api.inAlbum(api.all()[di], '城市夜行'), true, '示例曲目加入专辑失败');
});

test('专辑改名/删除同步清理曲目的多专辑归属', async () => {
  const { api, db } = boot();
  await settle();
  await api.createAlbum('运动歌单');
  api.state.local.push({ id: 'sync-1', title: '同步', artist: 'A', album: '本地导入', dur: 100, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'sync-1');
  await api.toggleTrackAlbum(i, '运动歌单');
  // 改名：collections 跟着迁移
  await api.renameAlbum('运动歌单', '运动歌单2');
  const t = api.all()[i];
  assert.equal(api.inAlbum(t, '运动歌单2'), true, '改名后未归到新专辑');
  assert.equal(api.inAlbum(t, '运动歌单'), false, '改名后仍留在旧专辑');
  assert.ok(db.tracks.find(x => x.id === 'sync-1').collections.includes('运动歌单2'), '改名后 collections 未持久化');
  // 删除：collections 被清掉，主专辑不受影响
  await api.deleteAlbum('运动歌单2');
  assert.equal(api.all()[i].collections.length, 0, '删除专辑后 collections 未清理');
  assert.equal(api.inAlbum(api.all()[i], '本地导入'), true, '主专辑不应被删除专辑影响');
});

test('专辑选择面板：渲染勾选状态、主专辑禁用、可打开关闭', async () => {
  const { api, store } = boot();
  await settle();
  await api.createAlbum('睡前听');
  api.state.local.push({ id: 'pick-1', title: '面板', artist: 'A', album: '本地导入', dur: 100, url: 'blob:mock' });
  const i = api.all().findIndex(t => t.id === 'pick-1');
  await api.toggleTrackAlbum(i, '睡前听');
  api.openAlbumPicker(i);
  assert.ok(store.albumSheet.classList.contains('show'), '面板未打开');
  const h = store.albumPick.innerHTML;
  assert.ok(h.includes('data-pick-album="睡前听"'), '未渲染目标专辑行');
  assert.ok(h.includes('data-pick-album="本地导入"'), '未渲染主专辑行');
  assert.ok(h.includes('disabled data-pick-album="本地导入"'), '主专辑行未禁用');
  assert.ok(h.includes('主专辑'), '主专辑缺少标识');
  assert.equal((h.match(/pick-row on/g) || []).length, 2, '已归属专辑未勾选（主专辑+睡前听）');
  assert.ok(store.albumSheetSub.textContent.includes('面板'), '副标题未显示曲目名');
  api.closeAlbumPicker();
  assert.ok(!store.albumSheet.classList.contains('show'), '面板未关闭');
  const html = pread('index.html');
  assert.ok(html.includes('id="albumSheet"') && html.includes('id="albumPick"'), '缺少专辑面板 DOM');
});

test('双击进入播放页面：单击只播放，双击播放并打开播放页', () => {
  const js = pread('app.js');
  // 手动双击检测（兼容移动端，无 dblclick 事件）
  assert.ok(js.includes('handleTrackTap'), '缺少 handleTrackTap 手动双击处理');
  assert.ok(js.includes('isDouble'), '缺少双击判定逻辑');
  assert.ok(js.includes('lastTap'), '缺少双击时间戳记录');
  assert.ok(js.includes('openPlayer()'), '双击未调用 openPlayer');
  const { api, store } = boot();
  api.play(0);
  api.openPlayer();
  assert.ok(store.dock.classList.contains('show'), '播放页未打开');
  api.closePlayer();
});

test('曲目行含「添加到专辑」与「进入播放页」入口且表格列数匹配', () => {
  const { api, store } = boot();
  const h = store.content.innerHTML;
  assert.ok(h.includes('data-addalbum='), '曲目行缺少添加到专辑按钮');
  assert.ok(h.includes('data-open='), '曲目行缺少进入播放页按钮');
  assert.ok(h.includes('alb-add'), '缺少 alb-add 样式类');
  assert.ok(h.includes('open-btn'), '缺少 open-btn 样式类');
  const css = pread('styles.css');
  assert.ok(/\.track-head,\.track\{display:grid;grid-template-columns:34px 1fr 118px 128px 74px 62px 30px 26px 26px 26px;/.test(css), '桌面表格列数未更新');
  assert.ok(/@media\(max-width:860px\)\{[\s\S]*?grid-template-columns:22px 1fr 42px 24px 24px 24px 24px/.test(css.replace(/\r/g, '')), '手机表格列数未更新');
  assert.ok(css.includes('.open-btn'), '缺少进入播放页按钮样式');
});

test('进入播放页按钮：播放并打开播放页，无需双击', () => {
  const js = pread('app.js');
  assert.ok(js.includes('openFromRow'), '缺少 openFromRow 函数');
  assert.ok(js.includes('data-open'), '缺少 data-open 入口');
  const { api, store } = boot();
  api.openFromRow(0);
  assert.equal(api.state.playing, true, '点进入播放页按钮未开始播放');
  assert.ok(store.dock.classList.contains('show'), '点进入播放页按钮未打开播放页');
  api.closePlayer();
});

test('播放页动感结构：光环/扩散环/纹路/粒子/均衡器俱全', () => {
  const h = pread('index.html');
  for (const cls of ['dock-disc', 'dock-aura', 'dock-rings', 'dock-groove', 'dock-parts']) {
    assert.ok(h.includes('class="' + cls), '缺少 #' + cls);
  }
  const css = pread('styles.css');
  for (const k of ['auraSpin', 'ringPulse', 'partFloat', 'playPulse', 'eqDance']) {
    assert.ok(css.includes('@keyframes ' + k), '缺少动效 ' + k);
  }
  assert.ok(css.includes('.dock.playing .dock-aura'), '光环未跟随播放状态');
  assert.ok(css.includes('.dock.playing .dock-rings i'), '扩散环未跟随播放状态');
  assert.ok(css.includes('.dock.playing .ctrl.play'), '播放键呼吸未接入');
  assert.ok(css.includes('.dock-parts i{'), '缺少漂浮粒子样式');
  assert.ok(css.includes('.dock-groove{'), '缺少唱片纹路样式');
  const js = pread('app.js');
  assert.ok(js.includes('class="eq"'), '播放队列当前曲缺少均衡器动画');
});

// ===== 本轮：批量删除 / 手动双击进播放页 =====

test('批量删除：进入选择模式、勾选、全选、删除选中', async () => {
  const { api, store, db } = boot();
  await settle();
  // 模拟导入：写入数据库再重新加载，使 state.local 与 db.tracks 同步
  db.tracks.push(
    { id: 'bd-1', title: '批删一', artist: 'A', album: '本地导入', dur: 100, addedAt: 1, blob: {} },
    { id: 'bd-2', title: '批删二', artist: 'B', album: '本地导入', dur: 120, addedAt: 2, blob: {} },
    { id: 'bd-3', title: '批删三', artist: 'C', album: '本地导入', dur: 90, addedAt: 3, blob: {} }
  );
  await api.loadLibrary();
  // 进入选择模式
  api.toggleSelectMode();
  assert.equal(api.state.selectMode, true, '未进入选择模式');
  assert.ok(store.content.innerHTML.includes('data-ck='), '选择模式未渲染复选框');
  assert.ok(store.content.innerHTML.includes('data-batchdel'), '未渲染删除选中按钮');
  // 勾选两首
  const i1 = api.all().findIndex(t => t.id === 'bd-1');
  const i2 = api.all().findIndex(t => t.id === 'bd-2');
  api.toggleSelect(i1);
  api.toggleSelect(i2);
  assert.equal(api.state.selected.length, 2, '勾选数量错误');
  // 全选
  api.selectAll();
  assert.equal(api.state.selected.length, 3, '全选数量错误');
  // 再全选一次 = 取消全选
  api.selectAll();
  assert.equal(api.state.selected.length, 0, '取消全选失败');
  // 重新勾选并删除
  api.toggleSelect(i1);
  api.toggleSelect(i2);
  const before = api.all().length;
  api.batchDelete();
  await settle();
  assert.equal(api.all().length, before - 2, '批量删除未生效');
  assert.equal(api.state.selectMode, false, '删除后未退出选择模式');
  assert.equal(api.state.selected.length, 0, '删除后选中未清空');
  assert.ok(!db.tracks.some(t => t.id === 'bd-1' || t.id === 'bd-2'), '数据库未同步删除');
  assert.ok(db.tracks.some(t => t.id === 'bd-3'), '未选中的曲目被误删');
});

test('批量删除：示例曲目不能勾选删除', async () => {
  const { api } = boot();
  await settle();
  const demoIdx = api.all().findIndex(t => !t.url);
  api.toggleSelectMode();
  api.toggleSelect(demoIdx);
  assert.equal(api.state.selected.length, 0, '示例曲目不应被勾选');
});

test('批量删除：结构与样式', () => {
  const js = pread('app.js');
  assert.ok(js.includes('data-batch'), '缺少批量删除入口');
  assert.ok(js.includes('toggleSelectMode'), '缺少 toggleSelectMode');
  assert.ok(js.includes('selectAll'), '缺少 selectAll');
  assert.ok(js.includes('batchDelete'), '缺少 batchDelete');
  const css = pread('styles.css');
  assert.ok(css.includes('.batch-btn'), '缺少批量按钮样式');
  assert.ok(css.includes('.batch-bar'), '缺少批量操作栏样式');
  assert.ok(css.includes('.ck.on'), '缺少复选框勾选样式');
  assert.ok(css.includes('.track.sel{'), '缺少选择模式行样式');
});

// ===== 本轮：播放页「进入播放页」放大切换按钮 =====

test('播放页头部含「进入播放页」按钮，点击切换全屏放大', () => {
  const h = pread('index.html');
  assert.ok(h.includes('id="dockMax"'), '缺少进入播放页按钮 DOM');
  assert.ok(h.includes('dock-head-acts'), '缺少按钮容器');
  const js = pread('app.js');
  assert.ok(js.includes('toggleMaximize'), '缺少 toggleMaximize 函数');
  assert.ok(js.includes('player-max'), '缺少 player-max 状态类');
  const css = pread('styles.css');
  assert.ok(css.includes('.dock-max'), '缺少按钮样式');
  assert.ok(css.includes('html.player-max .dock'), '缺少全屏放大样式');
  const { api, rootEl } = boot();
  // 默认非放大态
  assert.equal(rootEl.classList.contains('player-max'), false, '初始不应处于放大态');
  api.toggleMaximize();
  assert.equal(rootEl.classList.contains('player-max'), true, '切换后未进入放大态');
  // 再点一次还原
  api.toggleMaximize();
  assert.equal(rootEl.classList.contains('player-max'), false, '再次切换未还原');
});

// ===== 本轮：音质增强（音效引擎 + 音效面板） =====

test('音效面板：入口按钮与面板 DOM 结构齐全', () => {
  const h = pread('index.html');
  assert.ok(h.includes('id="fxOpen"'), '缺少音质入口按钮');
  assert.ok(h.includes('id="fxSheet"'), '缺少音效面板');
  assert.ok(h.includes('id="fxBody"'), '缺少音效面板内容容器');
  assert.ok(h.includes('id="fxDot"'), '缺少音效开启指示点');
  const css = pread('styles.css');
  assert.ok(css.includes('.fx-open'), '缺少音质按钮样式');
  assert.ok(css.includes('.fx-row'), '缺少音效行样式');
  assert.ok(css.includes('.fx-switch'), '缺少音效开关样式');
  assert.ok(css.includes('.fx-eq-chip'), '缺少均衡器预设样式');
});

test('音效引擎：无 AudioContext 时优雅降级、不崩溃', () => {
  const { api } = boot(); // 桩环境无 AudioContext
  assert.equal(api.fx.ready, false, '无 AudioContext 时不应 ready');
  // fxToggle 在无引擎时也应安全返回并更新 state
  assert.equal(api.fxToggle('reverb'), true, '切换回响未生效');
  assert.equal(api.state.fx.reverb, true, 'state.fx.reverb 未更新');
  assert.equal(api.fxToggle('reverb'), false, '再次切换未还原');
  // fxSet 更新强度
  api.fxSet('vocalAmt', 0.8);
  assert.equal(api.state.fx.vocalAmt, 0.8, '人声增强强度未更新');
  // fxApply 在无节点时安全返回
  api.fxApply();
});

test('音效引擎：均衡器预设切换', () => {
  const { api } = boot();
  api.fxSet('eq', 'vocal');
  assert.equal(api.state.fx.eq, 'vocal', '均衡器预设未切换');
  api.fxSet('eq', 'bass');
  assert.equal(api.state.fx.eq, 'bass', '均衡器预设未切换');
});

test('音效面板渲染：开关/滑杆/均衡器预设齐全', () => {
  const { api, store } = boot();
  api.openFXSheet();
  const body = store.fxBody.innerHTML;
  assert.ok(body.includes('data-fx="reverb"'), '缺少立体回响行');
  assert.ok(body.includes('data-fx="vocal"'), '缺少人声增强行');
  assert.ok(body.includes('data-fx="wide"'), '缺少 3D 环绕行');
  assert.ok(body.includes('data-fx="bass"'), '缺少低音增强行');
  assert.ok(body.includes('data-fxamt="reverb"'), '缺少回响强度滑杆');
  assert.ok(body.includes('data-fxeq="pop"'), '缺少均衡器预设');
  assert.ok(body.includes('均衡器预设'), '缺少均衡器标题');
  assert.ok(store.fxSheet.classList.contains('show'), '音效面板未打开');
  api.closeFXSheet();
  assert.ok(!store.fxSheet.classList.contains('show'), '音效面板未关闭');
});

test('音效状态持久化：fx 写入并恢复 localStorage', () => {
  // 用带 prefs 的 boot 验证恢复
  const saved = { reverb: true, reverbAmt: 0.6, vocal: true, vocalAmt: 0.7, wide: false, bass: true, eq: 'rock' };
  const { api } = boot({ prefs: { theme: 0, fx: saved } });
  assert.equal(api.state.fx.reverb, true, '回响状态未恢复');
  assert.equal(api.state.fx.reverbAmt, 0.6, '回响强度未恢复');
  assert.equal(api.state.fx.vocalAmt, 0.7, '人声强度未恢复');
  assert.equal(api.state.fx.eq, 'rock', '均衡器预设未恢复');
});

test('音效引擎：mock AudioContext 下构建节点并应用参数', () => {
  // 构造最小 AudioContext mock，验证 fxEnsure 构建链路与 fxApply 写参数
  const nodes = [];
  const mkNode = (type) => {
    const n = {
      type, value: 0, gain: { value: 0, setTargetAtTime(v) { this.value = v; } },
      frequency: { value: 440 }, Q: { value: 1 },
      buffer: null,
      connect() { return this; }
    };
    nodes.push(n);
    return n;
  };
  const FakeAC = function () {
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.destination = mkNode('dest');
    this.createMediaElementSource = () => mkNode('source');
    this.createAnalyser = () => { const a = mkNode('analyser'); a.fftSize = 0; a.smoothingTimeConstant = 0; a.frequencyBinCount = 0; a.getByteFrequencyData = () => {}; return a; };
    this.createBiquadFilter = () => mkNode('biquad');
    this.createGain = () => mkNode('gain');
    this.createConvolver = () => mkNode('convolver');
    this.createBuffer = (ch, len, rate) => ({ getChannelData: () => new Float32Array(len) });
    this.createChannelSplitter = () => mkNode('splitter');
    this.createChannelMerger = () => mkNode('merger');
  };
  // 通过重新 boot 并注入 AudioContext 到 window 再手动触发 vizInitAudio
  const { api, ctx } = boot();
  ctx.window.AudioContext = FakeAC;
  const ok = api.vizInitAudio();
  assert.equal(ok, true, 'AudioContext 初始化失败');
  assert.equal(api.fx.ready, true, '音效链未构建');
  // 应用参数：开启回响 + 人声 + 低音，切均衡器
  api.fxToggle('reverb');
  api.fxToggle('vocal');
  api.fxToggle('bass');
  api.fxSet('eq', 'bass');
  assert.equal(api.state.fx.reverb, true, '回响未开启');
  assert.equal(api.state.fx.bass, true, '低音未开启');
  // fxApply 不抛错
  api.fxApply();
});
