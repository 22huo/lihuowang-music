/**
 * 冒烟测试：校验音乐播放器 demo 的语法、渲染、交互切换与规范色值。
 * 运行：node tests/smoke.test.js
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); console.log('  PASS  ' + name); pass++; }
  catch (e) { console.log('  FAIL  ' + name + ' -> ' + e.message); fail++; }
}
function scripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
}
function makeDom() {
  const store = {};
  const style = { props: {}, setProperty(k, v) { this.props[k] = v; } };
  const el = () => ({
    innerHTML: '', textContent: '', value: '', src: '', onclick: null,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dataset: {}, style: { setProperty() {} }, addEventListener() {}
  });
  const root = { dataset: {}, style };
  const ctx = {
    document: {
      documentElement: root, body: el(),
      getElementById: id => (store[id] = store[id] || el()),
      querySelectorAll: () => [], addEventListener() {}
    },
    window: { scrollTo() {}, addEventListener() {} },
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
    localStorage: { getItem: () => null, setItem() {} },
    console, clearTimeout() {}, setTimeout() {}, clearInterval() {}, setInterval() {}
  };
  vm.createContext(ctx);
  return { ctx, store, root, style };
}

console.log('=== 1. 独立 JS 语法 ===');
for (const f of ['app.js', 'data.js', 'music-app/app.js', 'music-app/core.js', 'music-app/store.js', 'music-app/sw.js', 'scripts/gen-pwa-icons.js']) {
  test(`${f} 语法`, () => { new Function(read(f)); });
}

console.log('=== 2. HTML 内联脚本语法 ===');
const htmls = [
  'index.html', 'pc-demo.html', 'mobile-demo.html', 'compare.html',
  'pc-demo-v3.html', 'mobile-demo-v3.html', 'compare-v3.html',
  'pc-demo-v4.html', 'mobile-demo-v4.html', 'compare-v4.html',
  'glass-demo-pc.html', 'glass-demo-mobile.html', 'compare-glass.html',
  'glass-app-pc.html', 'glass-app-mobile.html', 'compare-glass-app.html'
];
for (const f of htmls) {
  test(`${f} 脚本语法`, () => {
    const code = scripts(read(f));
    if (code.trim()) new Function(code);
  });
}

console.log('=== 3. 主应用（index/app/data）渲染 ===');
test('13 个视图全部可渲染 + 双预览模式', () => {
  const { ctx } = makeDom();
  vm.runInContext(read('data.js'), ctx);
  vm.runInContext(read('app.js') + '\n;globalThis.__t={VIEWS,state,render};', ctx);
  const names = Object.keys(ctx.__t.VIEWS);
  if (names.length < 13) throw new Error('视图数不足 13，实际 ' + names.length);
  for (const k of names) {
    ctx.__t.state.currentView = k;
    ctx.__t.state.params = { albumId: 'alb-01', playlistId: 'pl-01' };
    const html = ctx.__t.VIEWS[k]();
    if (typeof html !== 'string' || !html.length) throw new Error(k + ' 渲染为空');
  }
  ctx.__t.state.previewMode = 'mobile'; ctx.__t.render();
  ctx.__t.state.previewMode = 'desktop'; ctx.__t.render();
});

console.log('=== 4. 双端 demo 动态渲染与切换 ===');
for (const f of ['pc-demo-v3.html', 'mobile-demo-v3.html', 'pc-demo-v4.html', 'mobile-demo-v4.html']) {
  test(`${f} 渲染 + 主题/字体切换`, () => {
    const { ctx, store, root, style } = makeDom();
    vm.runInContext(scripts(read(f)), ctx);
    const filled = Object.entries(store).filter(([k, v]) => v.innerHTML && v.innerHTML.length > 0).map(x => x[0]);
    if (!filled.length) throw new Error('没有动态区块被填充');
    if (!store.themeBtn || typeof store.themeBtn.onclick !== 'function') throw new Error('缺少主题按钮');
    if (!store.fontBtn || typeof store.fontBtn.onclick !== 'function') throw new Error('缺少字体按钮');
    for (let i = 0; i < 7; i++) store.themeBtn.onclick();
    if (!root.dataset.theme) throw new Error('主题未切换');
    if (!style.props['--font'] && !style.props['--primary']) throw new Error('主题变量未注入');
    for (let i = 0; i < 5; i++) store.fontBtn.onclick();
    if (!style.props['--font']) throw new Error('字体未切换');
  });
}

console.log('=== 5. v4 PRD 规范色值落地 ===');
const spec = ['F0F4F9', 'F8F0F3', '8FB8DE', '76A5D1', 'C4D7E9', 'E0B5C0', 'D19AA7', '333945', '7A8497', 'A7B0C0', 'E2E6EF'];
for (const f of ['pc-demo-v4.html', 'mobile-demo-v4.html']) {
  test(`${f} 11 个规范色值齐全`, () => {
    const txt = read(f).toUpperCase();
    for (const c of spec) if (!txt.includes('#' + c)) throw new Error('缺少 #' + c);
  });
}

console.log('=== 6. 对比页 iframe ===');
for (const f of ['compare.html', 'compare-v3.html', 'compare-v4.html']) {
  test(`${f} 含 2 个 iframe`, () => {
    const n = (read(f).match(/<iframe/g) || []).length;
    if (n !== 2) throw new Error('iframe 数量为 ' + n);
  });
}

console.log(`\n结果：${pass} 通过，${fail} 失败`);
if (fail > 0) process.exit(1);
