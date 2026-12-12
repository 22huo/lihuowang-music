/**
 * 李火旺 · 本地音乐 — PWA 应用逻辑（完全离线）
 * 本地上传 -> Core 解析元数据 -> Store(IndexedDB) 持久化音频 Blob -> 本地播放。
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.Core, Store = window.Store;
  if (!C || !Store) throw new Error('Core / Store 未加载');
  // 确认/输入封装：始终实时查找，测试中可注入桩实现，浏览器里走原生对话框。
  const winConfirm = msg => (typeof window !== 'undefined' && typeof window.confirm === 'function') ? window.confirm(msg) : true;
  const winPrompt = (msg, def) => (typeof window !== 'undefined' && typeof window.prompt === 'function') ? window.prompt(msg, def) : null;
  // 根元素 class / 自定义属性的安全封装（测试桩的 documentElement 可能没有 classList/dataset）
  function rootClass(name, on) {
    try { const el = document.documentElement; if (el && el.classList) el.classList.toggle(name, !!on); } catch (e) {}
  }
  function rootData(k, v) {
    try { const el = document.documentElement; if (el && el.dataset) el.dataset[k] = v; } catch (e) {}
  }

  const THEMES = [
    { name: '雾蓝藕粉', blue: '#8FB8DE', blueL: '#B8D0E8', blueD: '#76A5D1', blueSoft: 'rgba(143,184,222,.16)', pink: '#E0B5C0', pinkL: '#EED2D9', pinkD: '#D19AA7', pinkSoft: 'rgba(224,181,192,.18)', c1: '#EEF3F9', c2: '#F6F0F4', c3: '#EDF2F8' },
    { name: '天青浅樱', blue: '#9CC3D6', blueL: '#C4DDE7', blueD: '#7EA9BF', blueSoft: 'rgba(156,195,214,.17)', pink: '#E6BFC8', pinkL: '#F2D9DF', pinkD: '#D19DA9', pinkSoft: 'rgba(230,191,200,.18)', c1: '#EEF5F7', c2: '#F7F0F3', c3: '#EDF3F6' },
    { name: '灰蓝豆沙', blue: '#8FA9C0', blueL: '#BCCBD8', blueD: '#728DA6', blueSoft: 'rgba(143,169,192,.16)', pink: '#DBB3AE', pinkL: '#EBD2CE', pinkD: '#C6948E', pinkSoft: 'rgba(219,179,174,.18)', c1: '#EEF1F6', c2: '#F6F1EF', c3: '#EDF0F5' },
    { name: '藕荷烟紫', blue: '#A3B2D4', blueL: '#C9D2E6', blueD: '#8494BC', blueSoft: 'rgba(163,178,212,.16)', pink: '#DDB9CC', pinkL: '#EED6E2', pinkD: '#C296AE', pinkSoft: 'rgba(221,185,204,.18)', c1: '#F1F0F8', c2: '#F7F1F6', c3: '#F0EFF7' },
    { name: '海盐奶杏', blue: '#93BFC0', blueL: '#BEDADB', blueD: '#75A6A6', blueSoft: 'rgba(147,191,192,.17)', pink: '#DEB9A6', pinkL: '#F0D6C8', pinkD: '#C6937D', pinkSoft: 'rgba(222,185,166,.18)', c1: '#EDF5F5', c2: '#F7F1EC', c3: '#EDF3F3' },
    { name: '薄荷青柠', blue: '#87C7B0', blueL: '#B9E1D2', blueD: '#5FA98E', blueSoft: 'rgba(135,199,176,.17)', pink: '#D6C79A', pinkL: '#EAE1C4', pinkD: '#B7A46A', pinkSoft: 'rgba(214,199,154,.18)', c1: '#EDF6F1', c2: '#F6F4EA', c3: '#EDF4F0' },
    { name: '暖阳蜜橘', blue: '#E8B48A', blueL: '#F2D4B8', blueD: '#CE9063', blueSoft: 'rgba(232,180,138,.18)', pink: '#D99AA8', pinkL: '#EED0D6', pinkD: '#BC7183', pinkSoft: 'rgba(217,154,168,.18)', c1: '#FBF3EC', c2: '#F8EFF1', c3: '#FAF2EC' },
    { name: '深海靛蓝', blue: '#7C93C9', blueL: '#ADBDE0', blueD: '#5B74B2', blueSoft: 'rgba(124,147,201,.17)', pink: '#A68FC4', pinkL: '#CDBBDD', pinkD: '#8369A8', pinkSoft: 'rgba(166,143,196,.18)', c1: '#EDF0F8', c2: '#F2EEF8', c3: '#ECF0F7' },
    { name: '玫瑰豆沙', blue: '#C99AAE', blueL: '#E0BDC9', blueD: '#AC728A', blueSoft: 'rgba(201,154,174,.17)', pink: '#D4A0A0', pinkL: '#EBC9C9', pinkD: '#B87878', pinkSoft: 'rgba(212,160,160,.18)', c1: '#F8F0F2', c2: '#F8EFEF', c3: '#F6EFF2' },
    { name: '雾松墨绿', blue: '#8FB8A6', blueL: '#BCD4C8', blueD: '#6D9C87', blueSoft: 'rgba(143,184,166,.17)', pink: '#B7B79B', pinkL: '#D6D6BE', pinkD: '#93936F', pinkSoft: 'rgba(183,183,155,.18)', c1: '#EEF4F0', c2: '#F4F4EB', c3: '#EDF3EF' },
    // 特色配色：水墨为纸白 + 墨色枯笔
    { key: 'ink', name: '黑白水墨', blue: '#6E7683', blueL: '#AEB4BD', blueD: '#4C5460', blueSoft: 'rgba(88,96,110,.14)', pink: '#C3B9A6', pinkL: '#DCD5C7', pinkD: '#A39781', pinkSoft: 'rgba(195,185,166,.20)', c1: '#F6F5F1', c2: '#EFEEE8', c3: '#F4F3ED' },
    // ===== 画廊系列：以 12 张浓墨重彩的油画壁纸为模板 =====
    // 深色底 + 金色/蓝色/红色的光，玻璃与文字由 html.dark-theme 统一接管
    { key: 'firework', name: '烟花粉夜', dark: true, blue: '#F27FBF', blueL: '#FFB3DC', blueD: '#E065A9', blueSoft: 'rgba(242,127,191,.28)', pink: '#FFC86B', pinkL: '#FFE1A6', pinkD: '#E8AC4E', pinkSoft: 'rgba(255,200,107,.24)', c1: '#1B0E22', c2: '#2A0F26', c3: '#120814' },
    { key: 'ember', name: '赤霞燃城', dark: true, blue: '#FF8A4C', blueL: '#FFB98A', blueD: '#EF7132', blueSoft: 'rgba(255,138,76,.26)', pink: '#FF5A5A', pinkL: '#FF9A8A', pinkD: '#E04848', pinkSoft: 'rgba(255,90,90,.24)', c1: '#200B08', c2: '#2E0D06', c3: '#140604' },
    { key: 'oilcolor', name: '绽彩油画', dark: true, blue: '#F2B84B', blueL: '#FFD98C', blueD: '#DE9F31', blueSoft: 'rgba(242,184,75,.26)', pink: '#B678E0', pinkL: '#D6AEF2', pinkD: '#9F5DCB', pinkSoft: 'rgba(182,120,224,.26)', c1: '#1D1024', c2: '#251230', c3: '#120A18' },
    { key: 'spark', name: '花火流金', dark: true, blue: '#FFC75E', blueL: '#FFE3A3', blueD: '#EDAF42', blueSoft: 'rgba(255,199,94,.26)', pink: '#FF7FA8', pinkL: '#FFB3C8', pinkD: '#E86490', pinkSoft: 'rgba(255,127,168,.24)', c1: '#250D18', c2: '#2E0F1C', c3: '#160710' },
    { key: 'sunflower', name: '花开金野', dark: true, blue: '#F2C14E', blueL: '#FFDF8F', blueD: '#DDA934', blueSoft: 'rgba(242,193,78,.26)', pink: '#C98A4B', pinkL: '#E7B57E', pinkD: '#B07339', pinkSoft: 'rgba(201,138,75,.24)', c1: '#14100A', c2: '#1D1408', c3: '#0C0905' },
    { key: 'corridor', name: '风过长廊', dark: true, blue: '#E8C85E', blueL: '#F7E49A', blueD: '#D1B044', blueSoft: 'rgba(232,200,94,.26)', pink: '#8FBF7A', pinkL: '#B7DCA4', pinkD: '#74A562', pinkSoft: 'rgba(143,191,122,.22)', c1: '#12130C', c2: '#1A1A0E', c3: '#0B0C07' },
    { key: 'warmtree', name: '向暖古树', dark: true, blue: '#F0B445', blueL: '#FFD584', blueD: '#DA9B2D', blueSoft: 'rgba(240,180,69,.26)', pink: '#E07A4C', pinkL: '#F2A67E', pinkD: '#C66236', pinkSoft: 'rgba(224,122,76,.24)', c1: '#171008', c2: '#201308', c3: '#0E0904' },
    { key: 'daybreak', name: '破晓青蓝', dark: true, blue: '#4FC3E8', blueL: '#93E0F7', blueD: '#35A9D0', blueSoft: 'rgba(79,195,232,.26)', pink: '#7FD8A8', pinkL: '#B0EBCB', pinkD: '#60BD8E', pinkSoft: 'rgba(127,216,168,.22)', c1: '#081420', c2: '#0A1B2A', c3: '#050C14' },
    { key: 'trace', name: '寻迹蓝金', dark: true, blue: '#5AA9E6', blueL: '#97CDF2', blueD: '#408DC9', blueSoft: 'rgba(90,169,230,.26)', pink: '#E8C86B', pinkL: '#F5E3A4', pinkD: '#CFB04F', pinkSoft: 'rgba(232,200,107,.24)', c1: '#0A1220', c2: '#0D1830', c3: '#060B14' },
    { key: 'evening', name: '晚风纯蓝', dark: true, blue: '#4A90E2', blueL: '#8FBDF2', blueD: '#3275C6', blueSoft: 'rgba(74,144,226,.28)', pink: '#6FD3E8', pinkL: '#A5E6F4', pinkD: '#51B9D0', pinkSoft: 'rgba(111,211,232,.22)', c1: '#081226', c2: '#0A1A38', c3: '#050C1A' },
    { key: 'burning', name: '滚烫赤金', dark: true, blue: '#FF7A45', blueL: '#FFAB7E', blueD: '#EB6131', blueSoft: 'rgba(255,122,69,.26)', pink: '#F2C14E', pinkL: '#FFDF8F', pinkD: '#D9A933', pinkSoft: 'rgba(242,193,78,.24)', c1: '#1C0A08', c2: '#280C06', c3: '#120504' },
    { key: 'lamp', name: '余温灯影', dark: true, blue: '#F0A848', blueL: '#FFCE8C', blueD: '#D88E2E', blueSoft: 'rgba(240,168,72,.26)', pink: '#E86A5A', pinkL: '#F79C8E', pinkD: '#CE5142', pinkSoft: 'rgba(232,106,90,.24)', c1: '#160F0A', c2: '#1F130A', c3: '#0D0805' }
  ];
  const FONTS = [
    { name: '现代黑体', v: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
    { name: '典雅宋体', v: '"Songti SC","SimSun",serif' },
    { name: '文艺楷体', v: '"Kaiti SC","KaiTi",serif' },
    { name: '圆润字体', v: '"Yuanti SC","Microsoft YaHei UI",sans-serif' },
    { name: '手写行楷', v: '"STXingkai","Xingkai SC","Kaiti SC",cursive' },
    { name: '古典隶书', v: '"LiSu","STLiti","SimLi",serif' },
    { name: '雅黑细体', v: '"Microsoft YaHei Light","PingFang SC","Helvetica Neue",sans-serif' },
    { name: '英文衬线', v: 'Georgia,"Times New Roman","Songti SC",serif' },
    { name: '等宽代码', v: '"SF Mono","Consolas","Menlo","Courier New",monospace' },
    { name: '圆黑幼圆', v: '"YouYuan","Yuanti SC","Microsoft YaHei",sans-serif' }
  ];
  const DEMO_ALBUMS = [
    { name: '城市夜行', c1: '#8FB8DE', c2: '#B8D0E8' }, { name: '海岸线', c1: '#93BFC0', c2: '#BEDADB' },
    { name: '未完成的夏天', c1: '#E0B5C0', c2: '#EED2D9' }, { name: '凌晨四点', c1: '#A3B2D4', c2: '#C9D2E6' },
    { name: 'Midnight Echo', c1: '#7C93C9', c2: '#A68FC4' }, { name: 'Golden Hour', c1: '#E8B48A', c2: '#D99AA8' }
  ];
  const PERSONAS = [
    { name: '墨客', glyph: '李', motif: 'ink', t1: '#6E7683', t2: '#A39781' },
    { name: '焰心', glyph: '火', motif: 'flame', t1: '#FF9A5C', t2: '#E0557B' },
    { name: '星野', glyph: '旺', motif: 'star', t1: '#6F7BD6', t2: '#8A5FB8' },
    { name: '律动', glyph: '♪', motif: 'beat', t1: '#8FB8DE', t2: '#E0B5C0' },
    { name: '花间', glyph: '花', motif: 'bloom', t1: '#7FC7A6', t2: '#E0A6C4' },
    { name: '极简', glyph: '李', motif: 'mono', t1: '#5A6070', t2: '#8A90A0' },
    { name: '焰火', glyph: '焰', motif: 'firework', t1: '#F27FBF', t2: '#FFC86B' },
    { name: '油彩', glyph: '彩', motif: 'oilcolor', t1: '#F2B84B', t2: '#B678E0' },
    { name: '金穗', glyph: '穗', motif: 'gold', t1: '#F2C14E', t2: '#C98A4B' },
    { name: '夜航', glyph: '航', motif: 'night', t1: '#4A90E2', t2: '#6FD3E8' }
  ];

  // ===== 个性图标库：每种个性一套 SVG（封面徽标 / 播放 / 暂停 / 上一首 / 下一首）=====
  // 全部内联矢量，无外链、无字体依赖，完全离线；颜色用 currentColor 跟随主题。
  const PICONS = {
    ink: {
      emblem: '<path d="M10 17.2V7.8c0-.5.3-.9.8-1l5-1.1c.6-.1 1.1.3 1.1.9v8.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="17.5" r="2"/><circle cx="14.9" cy="15.9" r="2"/>',
      play: '<path d="M8.8 4.6c0-.7.8-1.1 1.4-.7l9.4 6.5c.5.3.5 1.1 0 1.4L10.2 18.3c-.6.4-1.4 0-1.4-.7V4.6z"/>',
      pause: '<path d="M8.6 5.6h1.2v12.8H8.6zM14.2 5.6h1.2v12.8h-1.2z"/>',
      prev: '<path d="M7.3 6.2v11.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.4 7.5c0-.7-.8-1.1-1.4-.7L10.6 11.5c-.5.3-.5 1.1 0 1.4l6.4 4.7c.6.4 1.4 0 1.4-.7V7.5z"/>',
      next: '<path d="M16.7 6.2v11.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.6 7.5c0-.7.8-1.1 1.4-.7l6.4 4.7c.5.3.5 1.1 0 1.4l-6.4 4.7c-.6.4-1.4 0-1.4-.7V7.5z"/>'
    },
    flame: {
      emblem: '<path d="M12 2.8c2.9 3 4.9 5.3 4.9 8.1a4.9 4.9 0 0 1-9.8 0c0-1.4.6-2.6 1.5-3.8.4.9 1 1.4 1.7 1.4.5 0 .9-.2 1.3-.5-.5-1.8-.3-3.6.4-5.2z"/>',
      play: '<path d="M9 4.9c0-1 1.1-1.6 1.9-1.1l8.6 7.1c.6.5.6 1.4 0 1.9L10.9 20c-.8.5-1.9-.1-1.9-1.1V4.9z"/>',
      pause: '<rect x="7.8" y="4.6" width="3.2" height="14.8" rx="1.6"/><rect x="13" y="4.6" width="3.2" height="14.8" rx="1.6"/>',
      prev: '<path d="M15.5 5.5L8 12l7.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
      next: '<path d="M8.5 5.5L16 12l-7.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    star: {
      emblem: '<path d="M11.4 2.6c.6 4.2 3.2 6.8 7.4 7.4-4.2.6-6.8 3.2-7.4 7.4-.6-4.2-3.2-6.8-7.4-7.4 4.2-.6 6.8-3.2 7.4-7.4z"/><circle cx="18" cy="18" r="1.7"/>',
      play: '<path d="M8 5.5v13l10.5-6.5z"/>',
      pause: '<path d="M8.4 5h2.2v14H8.4zM13.4 5h2.2v14h-2.2z"/>',
      prev: '<path d="M15.8 5.2L8.6 12l7.2 6.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/>',
      next: '<path d="M8.2 5.2L15.4 12l-7.2 6.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/>'
    },
    beat: {
      emblem: '<path d="M6 10.5h2.4v9H6zM10.8 6h2.4v13.5h-2.4zM15.6 9h2.4v10.5h-2.4z"/>',
      play: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 8l6 4-6 4z"/>',
      pause: '<path d="M8 5.4h1.7v13.2H8zM11.2 7.6h1.7v8.8h-1.7zM14.4 5.4h1.7v13.2h-1.7z"/>',
      prev: '<path d="M6.4 6v12M18 6l-8 6 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      next: '<path d="M17.6 6v12M6 6l8 6-8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    bloom: {
      emblem: '<circle cx="12" cy="7.2" r="3.1"/><circle cx="16.4" cy="10.4" r="3.1"/><circle cx="14.7" cy="15.4" r="3.1"/><circle cx="9.3" cy="15.4" r="3.1"/><circle cx="7.6" cy="10.4" r="3.1"/><circle cx="12" cy="11.8" r="2.1" fill="#fff" fill-opacity=".9"/>',
      play: '<path d="M9 5.6c0-1 1.1-1.5 1.9-1L19 11c.7.5.7 1.5 0 2l-8.1 6.4c-.8.5-1.9 0-1.9-1V5.6z"/>',
      pause: '<circle cx="9.4" cy="12" r="2.3"/><circle cx="14.6" cy="12" r="2.3"/>',
      prev: '<path d="M14.8 6.6c.6-.7 1.7-.2 1.7.7v9.4c0 .9-1.1 1.4-1.7.7l-6-4.7a.9.9 0 0 1 0-1.4z"/><circle cx="7.4" cy="12" r="1.6"/>',
      next: '<path d="M9.2 6.6c-.6-.7-1.7-.2-1.7.7v9.4c0 .9 1.1 1.4 1.7.7l6-4.7a.9.9 0 0 0 0-1.4z"/><circle cx="16.6" cy="12" r="1.6"/>'
    },
    mono: {
      emblem: '<path d="M10.4 17.2V7.6c0-.4.3-.7.6-.8l5.4-1.2c.5-.1.9.2.9.7v8.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8.6" cy="17.4" r="1.9" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="15.6" cy="15.9" r="1.9" fill="none" stroke="currentColor" stroke-width="1.5"/>',
      play: '<path d="M9 5.5v13l9.5-6.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      pause: '<rect x="8.2" y="5.2" width="2.2" height="13.6" rx="1.1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="13.6" y="5.2" width="2.2" height="13.6" rx="1.1" fill="none" stroke="currentColor" stroke-width="1.5"/>',
      prev: '<path d="M7.6 6.2v11.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M18 6.6l-7.4 5.4L18 17.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      next: '<path d="M16.4 6.2v11.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6 6.6l7.4 5.4L6 17.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
    },
    firework: {
      emblem: '<path d="M12 2.2v4.1M12 17.7v4.1M2.2 12h4.1M17.7 12h4.1M5.1 5.1l2.9 2.9M16 16l2.9 2.9M18.9 5.1L16 8M8 16l-2.9 2.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6"/><circle cx="19.4" cy="4.6" r="1.1"/><circle cx="4.6" cy="19.4" r="1.1"/>',
      play: '<path d="M9.2 5.1c0-.9 1-1.4 1.7-.9l8.4 6.9c.6.5.6 1.4 0 1.9l-8.4 6.9c-.7.5-1.7 0-1.7-.9V5.1z"/><circle cx="6.6" cy="12" r="1.2"/><circle cx="18.6" cy="4.6" r="1.1"/>',
      pause: '<rect x="7.6" y="4.8" width="3.2" height="14.4" rx="1.6"/><rect x="13.2" y="4.8" width="3.2" height="14.4" rx="1.6"/><circle cx="12" cy="2.7" r="1.3"/>',
      prev: '<path d="M7 6.4v11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 6.8L9.6 12l8.4 5.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4.6" cy="12" r="1.1"/>',
      next: '<path d="M17 6.4v11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 6.8l8.4 5.2L6 17.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19.4" cy="12" r="1.1"/>'
    },
    oilcolor: {
      emblem: '<path d="M12 3.4c4.9 0 8.6 3.6 8.6 8.1 0 3.3-2.4 5.3-5.2 5.3-1.6 0-2.5-.7-3.4-.7-.9 0-1.8.8-3.4.8-2.4 0-4.2-1.7-4.2-4.3 0-1.2.5-2.1 1.3-2.9.3 1.2 1.3 1.9 2.5 1.9 1.6 0 2.8-1.3 2.8-3.1 0-1.6-.6-2.9-1.6-3.8.8-.3 1.7-.5 2.6-.5z"/><circle cx="7.4" cy="8.2" r="1.5" fill="#fff" fill-opacity=".85"/><circle cx="15.8" cy="7.2" r="1.2" fill="#fff" fill-opacity=".8"/><circle cx="17.4" cy="12.3" r="1.3" fill="#fff" fill-opacity=".8"/>',
      play: '<path d="M9.4 5.3c0-1 1.1-1.5 1.9-1l8.2 6.7c.7.5.7 1.5 0 2l-8.2 6.7c-.8.5-1.9 0-1.9-1V5.3z"/>',
      pause: '<rect x="7.6" y="4.8" width="3.4" height="14.4" rx="1.7"/><rect x="13" y="4.8" width="3.4" height="14.4" rx="1.7"/>',
      prev: '<path d="M7.2 6.3v11.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M18 6.9L9.8 12l8.2 5.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      next: '<path d="M16.8 6.3v11.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M6 6.9l8.2 5.1L6 17.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    gold: {
      emblem: '<path d="M12 21V6.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M12 8.6c-2.6-2.2-5.2-2.4-6.4-1.2-1.2 1.2-.4 3.6 2.2 4.6 1.8.7 3.2.6 4.2.2M12 8.6c2.6-2.2 5.2-2.4 6.4-1.2 1.2 1.2.4 3.6-2.2 4.6-1.8.7-3.2.6-4.2.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 14.4c-2.3-1.9-4.6-2.1-5.7-1-1 1-.4 3.1 2 4 1.6.6 2.8.5 3.7.2M12 14.4c2.3-1.9 4.6-2.1 5.7-1 1 1 .4 3.1-2 4-1.6.6-2.8.5-3.7.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      play: '<path d="M9 4.8c0-1 1.1-1.5 1.8-1l9 7.2c.6.5.6 1.5 0 2l-9 7.2c-.7.5-1.8 0-1.8-1V4.8z"/>',
      pause: '<path d="M8 5h2.6v14H8zM13.4 5H16v14h-2.6z"/>',
      prev: '<path d="M7 6v12M18.4 7.2l-7.8 4.8 7.8 4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      next: '<path d="M17 6v12M5.6 7.2l7.8 4.8-7.8 4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    night: {
      emblem: '<path d="M18.6 15.4A7.4 7.4 0 0 1 9.3 5.2 7.6 7.6 0 1 0 18.6 15.4z"/><circle cx="17.6" cy="5.4" r="1.1"/><circle cx="20.4" cy="9" r=".8"/>',
      play: '<path d="M9.4 5.4c0-.8.9-1.3 1.6-.9l8.6 6.6c.6.4.6 1.4 0 1.8l-8.6 6.6c-.7.4-1.6-.1-1.6-.9V5.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      pause: '<path d="M8.6 5h1.8v14H8.6zM13.6 5h1.8v14h-1.8z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
      prev: '<path d="M7.2 6.4v11.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M17.8 6.8L9.6 12l8.2 5.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
      next: '<path d="M16.8 6.4v11.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6.2 6.8l8.2 5.2-8.2 5.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
    }
  };
  const BASE_ICON = {
    loop: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function personaSet() { return PICONS[(PERSONAS[state.persona] || PERSONAS[0]).motif] || PICONS.ink; }
  // 统一生成内联 SVG，保证图标、颜色、尺寸一致
  function svgIcon(key, size) {
    const set = personaSet();
    const body = (set && set[key]) || BASE_ICON[key] || '';
    const s = size || 16;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
  }
  const state = {
    view: 'library', filter: 'all', grid: false, q: '', sort: 'recent',
    idx: 0, playing: false, playMode: 'loop', vol: 70, pos: 0, dragging: false,
    theme: 0, font: 0, colorMode: 'theme', persona: 0,
    albumOpen: null, scope: null, addToIdx: null,
    selectMode: false, selected: [],
    fx: { reverb: false, reverbAmt: 0.6, vocal: false, vocalAmt: 0.6, wide: false, wideAmt: 0.6, bass: false, bassAmt: 0.6, eq: 'flat' },
    local: [], demo: demoTracks(), playlists: [], albums: []
  };
  const audio = new Audio();
  audio.volume = state.vol / 100;
  let simTimer = null, deferredPrompt = null;
  const mood = { raf: 0, t: 0, h1: 208, h2: 338, energy: 0, beat: 0 };

  function demoTracks() {
    return [
      { id: 'd1', title: '霓虹雨', artist: '林间电台', album: '城市夜行', format: 'MP3', dur: 224, plays: 128, fav: true },
      { id: 'd2', title: '海岸线以西', artist: '夏日邮局', album: '海岸线', format: 'FLAC', dur: 198, plays: 96, fav: false },
      { id: 'd3', title: '旧房间', artist: '陈默', album: '海岸线', format: 'MP3', dur: 251, plays: 74, fav: false },
      { id: 'd4', title: '凌晨四点', artist: '纸飞机乐队', album: '凌晨四点', format: 'WAV', dur: 302, plays: 51, fav: true },
      { id: 'd5', title: '未完成的夏天', artist: '玻璃尘埃', album: '未完成的夏天', format: 'FLAC', dur: 186, plays: 143, fav: false },
      { id: 'd6', title: '失重', artist: '低空飞行', album: '凌晨四点', format: 'MP3', dur: 275, plays: 88, fav: true },
      { id: 'd7', title: 'Midnight Echo', artist: 'The Paper Kites', album: 'Midnight Echo', format: 'MP3', dur: 243, plays: 112, fav: false },
      { id: 'd8', title: 'Golden Hour', artist: 'JVKE', album: 'Golden Hour', format: 'FLAC', dur: 201, plays: 167, fav: true },
      { id: 'd9', title: 'Ocean Eyes', artist: 'Billie Eilish', album: 'Midnight Echo', format: 'MP3', dur: 209, plays: 95, fav: false }
    ];
  }
  const all = () => state.local.concat(state.demo);
  const fmt = C.formatTime;
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function grad(seed) { return C.coverGradient(seed); }
  function coverFor(t) { const al = DEMO_ALBUMS.find(a => a.name === t.album); return al ? `linear-gradient(135deg,${al.c1},${al.c2})` : grad(t.title || t.fileName || t.id); }

  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); }

  // ===== 音频律动可视化：Web Audio 真实频谱 + CSS 动画兜底，全程本地 =====
  const viz = { ctx: null, analyser: null, source: null, freq: null, raf: 0, canvas: null, c2d: null, mode: 'off', peak: 0, bassAvg: 0, level: 0 };

  // ===== 音质增强（音效引擎）：立体回响 / 人声增强 / 3D 环绕 / 低音增强 / 均衡器 =====
  // 音频链：source → [EQ → 低音 → 人声 → 环绕 → 混响] → analyser → destination
  const fx = {
    ready: false,          // 音效节点是否已构建
    nodes: {},             // 各效果节点
    dry: null, wet: null,  // 混响干/湿增益
    eqBands: [],           // 均衡器各频段 filter
    chainIn: null, chainOut: null
  };

  function fxEnsure() {
    // 复用 viz 的 AudioContext 与 source；若尚未建立则尝试建立
    if (!viz.analyser) vizInitAudio();
    if (fx.ready || !viz.ctx || !viz.source) return fx.ready;
    try {
      const ctx = viz.ctx;
      // 均衡器：5 段低架/峰值/高架，先全部中性
      const EQ_BANDS = [
        { type: 'lowshelf', f: 120 },
        { type: 'peaking', f: 320 },
        { type: 'peaking', f: 1200 },
        { type: 'peaking', f: 3500 },
        { type: 'highshelf', f: 8000 }
      ];
      fx.eqBands = EQ_BANDS.map(b => { const f = ctx.createBiquadFilter(); f.type = b.type; f.frequency.value = b.f; f.gain.value = 0; f.Q.value = 1; return f; });

      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf'; bass.frequency.value = 180; bass.gain.value = 0;

      // 人声增强：双段峰值（1kHz 存在感 + 3kHz 清晰度），叠加效果更明显
      const vocal = ctx.createBiquadFilter();
      vocal.type = 'peaking'; vocal.frequency.value = 1100; vocal.Q.value = 1.1; vocal.gain.value = 0;
      const vocalHi = ctx.createBiquadFilter();
      vocalHi.type = 'peaking'; vocalHi.frequency.value = 3200; vocalHi.Q.value = 1.0; vocalHi.gain.value = 0;
      // 高切抑制齿音毛刺
      const deEss = ctx.createBiquadFilter();
      deEss.type = 'lowpass'; deEss.frequency.value = 18000; deEss.Q.value = 0.7;

      // 3D 环绕：MS 中侧展宽
      // L/R 拆分 → mid=(L+R)/2, side=(L-R)/2 → side 经 sideBoost 放大 → 重组 L=mid+side, R=mid-side
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      // mid 总线 = L*0.5 + R*0.5
      const mLA = ctx.createGain(); mLA.gain.value = 0.5;   // L 进 mid
      const mRA = ctx.createGain(); mRA.gain.value = 0.5;   // R 进 mid
      const midBus = ctx.createGain(); midBus.gain.value = 1;
      // side 总线 = L*0.5 + R*(-0.5)
      const sLA = ctx.createGain(); sLA.gain.value = 0.5;   // L 进 side
      const sRA = ctx.createGain(); sRA.gain.value = -0.5;  // R 进 side（反相）
      const sideBoost = ctx.createGain(); sideBoost.gain.value = 1; // 展宽核心
      // 重组：L = mid + side*boost, R = mid - side*boost
      const sideNeg = ctx.createGain(); sideNeg.gain.value = -1; // side 反相送 R

      // 混响
      const conv = ctx.createConvolver();
      conv.buffer = fxImpulse(ctx);
      const wetGain = ctx.createGain(); wetGain.gain.value = 0;
      const dryGain = ctx.createGain(); dryGain.gain.value = 1;

      // 串联
      let prev = viz.source;
      fx.eqBands.forEach(b => { prev.connect(b); prev = b; });
      prev.connect(bass); prev = bass;
      prev.connect(vocal); prev = vocal;
      prev.connect(vocalHi); prev = vocalHi;
      prev.connect(deEss); prev = deEss;
      prev.connect(splitter);

      // mid 总线
      splitter.connect(mLA, 0); mLA.connect(midBus);
      splitter.connect(mRA, 1); mRA.connect(midBus);
      // side 总线
      splitter.connect(sLA, 0); sLA.connect(sideBoost);
      splitter.connect(sRA, 1); sRA.connect(sideBoost);
      // 重组到 merger：L = mid + side, R = mid - side
      midBus.connect(merger, 0, 0);
      midBus.connect(merger, 0, 1);
      sideBoost.connect(merger, 0, 0);
      sideBoost.connect(sideNeg); sideNeg.connect(merger, 0, 1);

      // 干/湿 → analyser（analyser → destination 已由 vizInitAudio 连好）
      merger.connect(dryGain); dryGain.connect(viz.analyser);
      merger.connect(conv); conv.connect(wetGain); wetGain.connect(viz.analyser);

      fx.nodes = { bass, vocal, vocalHi, deEss, splitter, merger, sideBoost, conv, wetGain, dryGain };
      fx.dry = dryGain; fx.wet = wetGain;
      fx.ready = true;
    } catch (e) { fx.ready = false; }
    return fx.ready;
  }

  // 生成一段立体声脉冲响应（早期反射 + 指数衰减尾音），营造浓郁空间感
  function fxImpulse(ctx) {
    const rate = ctx.sampleRate || 44100;
    const len = Math.floor(rate * 2.8); // 2.8 秒混响尾，空间感更强
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const x = i / len;
        // 指数衰减噪声
        let v = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.2);
        // 早期离散反射（前 120ms，约 7 组），模拟墙面反射
        if (i < Math.floor(rate * 0.12)) {
          const r = Math.floor(i / Math.floor(rate * 0.017));
          if (i % Math.floor(rate * 0.017) < 8) v += (Math.random() * 2 - 1) * 0.8 * (1 - r * 0.11);
        }
        d[i] = v;
      }
    }
    return buf;
  }

  // 根据 state.fx 把各效果参数写到节点（惰性、即时生效）
  function fxApply() {
    if (!fx.ready) return;
    const f = state.fx, t = viz.ctx.currentTime;
    const set = (p, v, ramp) => { try { if (p) { if (ramp && p.gain && typeof p.gain.setTargetAtTime === 'function') p.gain.setTargetAtTime(v, t, 0.03); else p.value = v; } } catch (e) {} };

    // 均衡器预设（低频/中低频/中频/中高频/高频，单位 dB）——整体增强 1.5~2 倍
    const EQ = {
      flat: [0, 0, 0, 0, 0],
      pop: [3.5, 2.5, 1.5, 3.5, 5],
      vocal: [-2, 1, 6, 5, 2],
      bass: [12, 7, 0, -2, -2],
      treble: [0, 0, -2, 5, 9],
      rock: [8, 3.5, -1.5, 3.5, 6],
      classical: [2, 2, 0, 0, 2]
    };
    const preset = EQ[f.eq] || EQ.flat;
    fx.eqBands.forEach((b, i) => set(b.gain, preset[i], true));

    // 低音增强：开关决定增益（0~18dB），明显增强低频
    set(fx.nodes.bass.gain, f.bass ? 5 + f.bassAmt * 13 : 0, true);
    // 人声增强：双段叠加，存在感 + 清晰度（0~14dB）
    set(fx.nodes.vocal.gain, f.vocal ? f.vocalAmt * 10 : 0, true);
    set(fx.nodes.vocalHi.gain, f.vocal ? f.vocalAmt * 8 : 0, true);
    // 3D 环绕：侧声道增益（1=原样，2.6=强烈展宽）
    set(fx.nodes.sideBoost.gain, f.wide ? 1 + f.wideAmt * 1.6 : 1, true);
    // 混响：湿增益加大，干增益适度衰减，空间感更浓
    if (f.reverb) {
      set(fx.nodes.wetGain.gain, f.reverbAmt * 1.4, true);
      set(fx.nodes.dryGain.gain, Math.max(0.15, 1 - f.reverbAmt * 0.65), true);
    } else {
      set(fx.nodes.wetGain.gain, 0, true);
      set(fx.nodes.dryGain.gain, 1, true);
    }
  }

  function fxToggle(key) {
    if (!fx.ready) fxEnsure();
    state.fx[key] = !state.fx[key];
    fxApply();
    renderFXPanel();
    return state.fx[key];
  }
  function fxSet(key, val) {
    if (!fx.ready) fxEnsure();
    state.fx[key] = val;
    fxApply();
  }

  function vizInitAudio() {
    if (viz.analyser) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      viz.ctx = new AC();
      viz.source = viz.ctx.createMediaElementSource(audio);
      viz.analyser = viz.ctx.createAnalyser();
      viz.analyser.fftSize = 256;
      viz.analyser.smoothingTimeConstant = 0.72;
      viz.freq = new Uint8Array(viz.analyser.frequencyBinCount);
      viz.analyser.connect(viz.ctx.destination);
      // 由音效链负责 source → [效果] → analyser；构建失败则回退直连
      if (!fxEnsure()) { viz.source.connect(viz.analyser); }
      return true;
    } catch (e) { return false; }
  }

  function colorPair() {
    if (state.colorMode === 'emotion') return [`hsl(${mood.h1.toFixed(0)} 60% 72%)`, `hsl(${mood.h2.toFixed(0)} 62% 76%)`];
    const th = THEMES[state.theme] || THEMES[0];
    return [th.blue, th.pink];
  }

  function vizDraw() {
    viz.raf = (typeof window.requestAnimationFrame === 'function') ? window.requestAnimationFrame(vizDraw) : 0;
    const cv = viz.canvas, c = viz.c2d;
    if (!cv || !c || !viz.analyser || !viz.freq) return;
    const w = cv.width || 320, h = cv.height || 104;
    if (typeof c.clearRect === 'function') c.clearRect(0, 0, w, h);
    viz.analyser.getByteFrequencyData(viz.freq);
    const f = viz.freq, n = f.length;

    // 节拍检测：低频（前 20%）能量相对连续均值的突增 → 触发脉冲
    const bn = Math.max(2, Math.floor(n * 0.2));
    let bass = 0, all = 0;
    for (let i = 0; i < n; i++) { all += f[i]; if (i < bn) bass += f[i]; }
    bass /= bn; all /= n;
    viz.level = all / 255;
    viz.bassAvg = viz.bassAvg * 0.88 + bass * 0.12;
    if (bass > viz.bassAvg * 1.28 && bass > 24) viz.peak = 1;
    else viz.peak *= 0.88;
    const beat = viz.peak;

    const [c1, c2] = colorPair();
    const half = h * 0.56;                       // 上半为柱，下半为镜像倒影
    const bars = 40, gap = 2.5, bw = (w - gap * (bars - 1)) / bars;
    const span = Math.max(1, Math.floor(n * 0.62));
    const baseGrad = (typeof c.createLinearGradient === 'function')
      ? (() => { const g = c.createLinearGradient(0, half, 0, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; })()
      : null;

    for (let i = 0; i < bars; i++) {
      const v = (f[Math.floor(i * span / bars)] || 0) / 255;
      const bh = Math.max(2.5, v * (half - 8) * (1 + beat * 0.35));
      const x = i * (bw + gap), y = half - bh;
      const r = Math.min(3, bw / 2);
      c.fillStyle = baseGrad || c1;
      if (typeof c.shadowBlur === 'number') { c.shadowBlur = 6 + beat * 14; c.shadowColor = c2; }
      if (typeof c.beginPath === 'function' && typeof c.roundRect === 'function') {
        c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill();
      } else if (typeof c.fillRect === 'function') c.fillRect(x, y, bw, bh);
      // 倒影（更淡、渐隐）
      if (typeof c.globalAlpha === 'number') c.globalAlpha = 0.22;
      if (typeof c.beginPath === 'function' && typeof c.roundRect === 'function') {
        c.beginPath(); c.roundRect(x, h - bh * 0.5, bw, bh * 0.5, r); c.fill();
      } else if (typeof c.fillRect === 'function') c.fillRect(x, h - bh * 0.5, bw, bh * 0.5);
      if (typeof c.globalAlpha === 'number') c.globalAlpha = 1;
    }
    if (typeof c.shadowBlur === 'number') c.shadowBlur = 0;
    if (typeof c.textAlign === 'string') {
      c.globalAlpha = 0.06 + beat * 0.22;
      c.fillStyle = c2;
      c.beginPath(); c.arc(w / 2, half, half * (0.5 + beat * 0.4), 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
    // 同步给封面/律动容器的脉冲（设在 dock 上，舞台与封面共同继承）
    const box = $('lyric');
    if (box) box.style.setProperty('--beat', beat.toFixed(2));
    const dock = $('dock');
    if (dock) dock.style.setProperty('--beat', beat.toFixed(2));
    mood.beat = beat;
  }

  function vizStopRaf() {
    if (viz.raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(viz.raf);
    viz.raf = 0;
  }
  function vizSizeCanvas(cv) {
    try {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(120, Math.round((cv.clientWidth || cv.width || 320) * dpr));
      const h = Math.max(60, Math.round((cv.clientHeight || cv.height || 104) * dpr));
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
    } catch (e) {}
  }
  function vizStart(realAudio) {
    const box = $('lyric'); if (!box) return 'off';
    const cv = $('vizCanvas');
    let live = false;
    if (realAudio && cv && typeof cv.getContext === 'function' && typeof window.requestAnimationFrame === 'function') {
      try {
        viz.canvas = cv; viz.c2d = cv.getContext('2d');
        if (viz.c2d && vizInitAudio()) { live = true; vizSizeCanvas(cv); }
      } catch (e) { live = false; }
    }
    if (live) {
      viz.mode = 'live';
      box.classList.add('live'); box.classList.remove('playing');
      if (viz.ctx && viz.ctx.state === 'suspended' && typeof viz.ctx.resume === 'function') { const p = viz.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      if (!viz.raf) vizDraw();
    } else {
      viz.mode = 'css'; vizStopRaf();
      box.classList.remove('live'); box.classList.add('playing');
    }
    return viz.mode;
  }
  function vizStop() {
    vizStopRaf(); viz.peak = 0;
    const box = $('lyric'); if (box) { box.classList.remove('playing'); box.style.setProperty('--beat', '0'); }
    const dock = $('dock'); if (dock) dock.style.setProperty('--beat', '0');
  }
  function vizUpdate() {
    const t = all()[state.idx], box = $('lyric');
    if (box) box.classList.toggle('has-track', !!t);
    if (!state.playing || !t) { vizStop(); return; }
    vizStart(!!t.url);
  }

  // 把主题色往深色方向压一档，供玻璃描字用（老浏览器不支持 color-mix 也能吃上）
  function deepen(hex, target, ratio) {
    const m = String(hex || '').match(/^#?([0-9a-f]{6})$/i);
    if (!m) return hex;
    const n = parseInt(m[1], 16), tr = parseInt(String(target || '#2b3140').slice(1), 16);
    const ch = s => {
      const a = (n >> s) & 255, b = (tr >> s) & 255;
      return Math.round(a * (1 - ratio) + b * ratio);
    };
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }

  function applyTheme() {
    const t = THEMES[state.theme], s = document.documentElement.style;
    const map = { '--blue': t.blue, '--blue-l': t.blueL, '--blue-d': t.blueD, '--blue-soft': t.blueSoft, '--pink': t.pink, '--pink-l': t.pinkL, '--pink-d': t.pinkD, '--pink-soft': t.pinkSoft, '--c1': t.c1, '--c2': t.c2, '--c3': t.c3 };
    for (const k in map) s.setProperty(k, map[k]);
    s.setProperty('--blue-dd', deepen(t.blueD, '#2b3140', t.dark ? 0 : 0.42));
    s.setProperty('--pink-dd', deepen(t.pinkD, '#372b33', t.dark ? 0 : 0.42));
    // 主题标识写入根节点，供 CSS 做特色配色（水墨纸纹 / 个性图标形状）
    rootData('theme', t.key || ('theme' + state.theme));
    rootClass('dark-theme', !!t.dark);
    rootClass('emotion', state.colorMode === 'emotion');
    const thb = $('themeBtn'); if (thb && typeof thb.setAttribute === 'function') { try { thb.setAttribute('title', '配色风格 · ' + t.name); } catch (e) {} }
  }
  function applyFont() { document.documentElement.style.setProperty('--font', FONTS[state.font].v); }

  // ===== 情绪配色：静默时缓慢流动，播放时随低频能量/频谱中心实时渐变（低饱和） =====
  function setMoodVars(h1, h2) {
    const s = document.documentElement.style;
    const dark = !!(THEMES[state.theme] || {}).dark; // 深色主题下情绪渐变要压暗底色，避免闪白
    if (dark) {
      s.setProperty('--blue', `hsl(${h1} 62% 68%)`);
      s.setProperty('--blue-l', `hsl(${h1} 64% 78%)`);
      s.setProperty('--blue-d', `hsl(${h1} 58% 56%)`);
      s.setProperty('--blue-soft', `hsla(${h1} 62% 68% / .26)`);
      s.setProperty('--pink', `hsl(${h2} 60% 72%)`);
      s.setProperty('--pink-l', `hsl(${h2} 62% 82%)`);
      s.setProperty('--pink-d', `hsl(${h2} 56% 60%)`);
      s.setProperty('--pink-soft', `hsla(${h2} 60% 72% / .26)`);
      s.setProperty('--blue-dd', `hsl(${h1} 56% 58%)`);
      s.setProperty('--pink-dd', `hsl(${h2} 54% 60%)`);
      s.setProperty('--c1', `hsl(${h1} 34% 10%)`);
      s.setProperty('--c2', `hsl(${h2} 30% 12%)`);
      s.setProperty('--c3', `hsl(${h1} 32% 8%)`);
      return;
    }
    s.setProperty('--blue', `hsl(${h1} 46% 74%)`);
    s.setProperty('--blue-l', `hsl(${h1} 50% 84%)`);
    s.setProperty('--blue-d', `hsl(${h1} 44% 62%)`);
    s.setProperty('--blue-soft', `hsla(${h1} 50% 74% / .16)`);
    s.setProperty('--pink', `hsl(${h2} 48% 78%)`);
    s.setProperty('--pink-l', `hsl(${h2} 52% 87%)`);
    s.setProperty('--pink-d', `hsl(${h2} 46% 66%)`);
    s.setProperty('--pink-soft', `hsla(${h2} 50% 78% / .18)`);
    s.setProperty('--blue-dd', `hsl(${h1} 40% 46%)`);
    s.setProperty('--pink-dd', `hsl(${h2} 38% 46%)`);
    s.setProperty('--c1', `hsl(${h1} 38% 96%)`);
    s.setProperty('--c2', `hsl(${h2} 38% 96%)`);
    s.setProperty('--c3', `hsl(${h1} 34% 96%)`);
  }
  function emotionTick() {
    if (state.colorMode !== 'emotion') { mood.raf = 0; return; }
    mood.raf = (typeof window.requestAnimationFrame === 'function') ? window.requestAnimationFrame(emotionTick) : 0;
    mood.t += 0.016;
    let h1, h2;
    if (viz.analyser && viz.freq) {
      viz.analyser.getByteFrequencyData(viz.freq);
      const n = viz.freq.length, bn = Math.max(1, Math.floor(n * 0.25));
      let all = 0, low = 0;
      for (let i = 0; i < n; i++) { all += viz.freq[i]; if (i < bn) low += viz.freq[i]; }
      all /= n * 255; low /= bn * 255;
      mood.energy = Math.min(1, all * 1.7);
      h1 = 192 + low * 86 + Math.sin(mood.t * 0.55) * 18;
      h2 = h1 + 118 + all * 70;
    } else {
      h1 = 200 + Math.sin(mood.t * 0.22) * 46;
      h2 = h1 + 128 + Math.sin(mood.t * 0.33) * 26;
      mood.energy = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(mood.t * 0.9));
    }
    mood.h1 = ((h1 % 360) + 360) % 360;
    mood.h2 = ((h2 % 360) + 360) % 360;
    setMoodVars(mood.h1.toFixed(1), mood.h2.toFixed(1));
  }
  function startEmotion() {
    if (mood.raf || typeof window.requestAnimationFrame !== 'function') return;
    emotionTick();
  }
  function stopEmotion() { if (mood.raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(mood.raf); mood.raf = 0; }
  function setColorMode(mode) {
    state.colorMode = mode === 'emotion' ? 'emotion' : 'theme';
    rootClass('emotion', state.colorMode === 'emotion');
    if (state.colorMode === 'emotion') startEmotion();
    else { stopEmotion(); applyTheme(); }
    const mb = $('moodBtn'); if (mb) mb.classList.toggle('on', state.colorMode === 'emotion');
  }

  // ===== 个性（logo 字形 + 图标库 + 视觉母题），点击循环切换 =====
  let paintedPersona = -1;
  // 更换个性后统一重绘：封面徽标、播放/暂停、切歌图标
  function paintIcons(force) {
    if (!force && paintedPersona === state.persona) return;
    const dockCover = $('dockCover'); if (dockCover) dockCover.innerHTML = svgIcon('emblem', 70);
    const miniCover = $('miniCover'); if (miniCover) miniCover.innerHTML = svgIcon('emblem', 14);
    const prevB = $('prev'); if (prevB) prevB.innerHTML = svgIcon('prev', 16);
    const nextB = $('next'); if (nextB) nextB.innerHTML = svgIcon('next', 16);
    const repB = $('repeat'); if (repB) repB.innerHTML = svgIcon('loop', 15);
    paintedPersona = state.persona;
  }
  function applyPersona() {
    const p = PERSONAS[state.persona] || PERSONAS[0];
    rootData('persona', p.motif);
    try { const l = document.querySelector('.logo'); if (l) l.textContent = p.glyph; } catch (e) {}
    const dl = $('dockLabel'); if (dl) dl.textContent = '正在播放 · ' + p.name;
    const pb = $('personaBtn'); if (pb) { if (typeof pb.setAttribute === 'function') pb.setAttribute('title', '切换个性 · ' + p.name); else pb.title = '切换个性 · ' + p.name; }
    paintIcons(true);
    render();
  }

  // ===== 配色风格面板：23 套按「浅色玻璃 / 画廊光感」分组点选 =====
  function themeSwatch(t, i) {
    const on = (i === state.theme && state.colorMode !== 'emotion');
    return '<button type="button" class="swatch' + (on ? ' on' : '') + '" data-theme-i="' + i + '"' +
      ' style="--sw-a:' + t.blue + ';--sw-b:' + t.pink + ';--sw-bg:' + t.c1 + '"' +
      ' aria-label="配色：' + t.name + '"' + (on ? ' aria-pressed="true"' : '') + '>' +
      '<span class="sw-chip"><i></i><i></i></span>' +
      '<span class="sw-name">' + t.name + '</span>' +
      (on ? '<span class="sw-tick">✓</span>' : '') +
      '</button>';
  }
  function renderThemeGrid() {
    const g = $('themeGrid'); if (!g) return;
    const light = [], dark = [];
    THEMES.forEach((t, i) => (t.dark ? dark : light).push(themeSwatch(t, i)));
    g.innerHTML =
      '<div class="tg-title">浅色玻璃 <em>' + light.length + ' 套</em></div><div class="tg-grid">' + light.join('') + '</div>' +
      '<div class="tg-title">画廊光感 <em>' + dark.length + ' 套</em></div><div class="tg-grid">' + dark.join('') + '</div>';
    const sub = $('sheetSub');
    if (sub) sub.textContent = state.colorMode === 'emotion'
      ? '当前为「随音乐渐变」模式，点选任意配色即切回固定色'
      : '点选即换，本地记住你的选择';
  }
  function openThemeSheet() {
    renderThemeGrid();
    const s = $('themeSheet'); if (!s) return;
    s.classList.add('show');
    try { s.setAttribute('aria-hidden', 'false'); } catch (e) {}
  }
  function closeThemeSheet() {
    const s = $('themeSheet'); if (!s) return;
    s.classList.remove('show');
    try { s.setAttribute('aria-hidden', 'true'); } catch (e) {}
  }
  function pickTheme(i) {
    if (typeof i !== 'number' || !isFinite(i) || i < 0 || i >= THEMES.length) return;
    if (state.colorMode === 'emotion') setColorMode('theme'); // 点固定配色即退出情绪渐变
    state.theme = i;
    applyTheme(); savePrefs(); renderThemeGrid();
    toast('配色：' + THEMES[i].name);
    closeThemeSheet();
  }

  function savePrefs() {
    try { localStorage.setItem('lm-prefs', JSON.stringify({ theme: state.theme, font: state.font, playMode: state.playMode, colorMode: state.colorMode, persona: state.persona, fx: state.fx })); } catch (e) {}
  }
  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem('lm-settings') || localStorage.getItem('lm-prefs') || '{}');
      if (typeof p.theme === 'number') state.theme = p.theme % THEMES.length;
      if (typeof p.font === 'number') state.font = p.font % FONTS.length;
      if (C.PLAY_MODES.includes(p.playMode)) state.playMode = p.playMode;
      if (p.colorMode === 'emotion') state.colorMode = 'emotion';
      if (typeof p.persona === 'number') state.persona = p.persona % PERSONAS.length;
      if (p.fx && typeof p.fx === 'object') Object.assign(state.fx, p.fx);
    } catch (e) {}
  }

  // ===== 音质与音效面板 =====
  const FX_DEFS = [
    { key: 'reverb', icon: '⛰', name: '立体回响', desc: '空间混响，营造现场氛围' },
    { key: 'vocal', icon: '🎙', name: '人声增强', desc: '提升人声清晰度与存在感' },
    { key: 'wide', icon: '🌐', name: '3D 环绕', desc: '拓宽声场，声音更立体' },
    { key: 'bass', icon: '🔊', name: '低音增强', desc: '加强低频，鼓点更有力' }
  ];
  const EQ_PRESETS = [
    ['flat', '原声'], ['pop', '流行'], ['vocal', '人声'], ['bass', '重低音'],
    ['treble', '高音'], ['rock', '摇滚'], ['classical', '古典']
  ];

  function renderFXPanel() {
    const box = $('fxBody'); if (!box) return;
    const f = state.fx;
    const toggleRow = d => {
      const on = !!f[d.key];
      const amt = f[d.key + 'Amt'];
      return '<div class="fx-row' + (on ? ' on' : '') + '" data-fx="' + d.key + '">' +
        '<span class="fx-ic">' + d.icon + '</span>' +
        '<div class="fx-info"><div class="fx-name">' + d.name + '</div><div class="fx-desc">' + d.desc + '</div></div>' +
        '<div class="fx-switch' + (on ? ' on' : '') + '"><i></i></div>' +
        '</div>' +
        '<div class="fx-slider' + (on ? '' : ' off') + '" data-fxslider="' + d.key + '">' +
        '<input type="range" min="0" max="100" value="' + Math.round(amt * 100) + '" data-fxamt="' + d.key + '" />' +
        '<span class="fx-amt">' + Math.round(amt * 100) + '%</span></div>';
    };
    box.innerHTML =
      FX_DEFS.map(toggleRow).join('') +
      '<div class="fx-eq-title">均衡器预设</div>' +
      '<div class="fx-eq">' + EQ_PRESETS.map(([k, n]) => '<button type="button" class="fx-eq-chip' + (f.eq === k ? ' on' : '') + '" data-fxeq="' + k + '">' + n + '</button>').join('') + '</div>';
    // 音质入口小红点：任一音效开启即点亮
    const dot = $('fxDot');
    if (dot) dot.classList.toggle('on', !!(f.reverb || f.vocal || f.wide || f.bass || f.eq !== 'flat'));
  }
  function openFXSheet() {
    if (!viz.analyser) { /* 未播放过真实音频时先预建，确保切开关能立即生效 */ }
    renderFXPanel();
    const s = $('fxSheet'); if (!s) return;
    s.classList.add('show');
    try { s.setAttribute('aria-hidden', 'false'); } catch (e) {}
  }
  function closeFXSheet() {
    const s = $('fxSheet'); if (!s) return;
    s.classList.remove('show');
    try { s.setAttribute('aria-hidden', 'true'); } catch (e) {}
  }

  // 从 IndexedDB 恢复本地曲库（音频 Blob 一并恢复）
  function loadLibrary() {
    return Store.allTracks().then(list => {
      state.local = (list || []).map(t => {
        const url = t.blob ? URL.createObjectURL(t.blob) : '';
        Object.assign(t, { url, format: t.format || (t.fileName ? t.fileName.split('.').pop().toUpperCase() : 'MP3'), dur: t.dur || 0, plays: t.plays || 0, fav: !!t.fav });
        return t;
      }).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
      return Promise.all([Store.getPlaylists(), Store.getAlbums(), Store.getMeta('hiddenAlbums')]);
    }).then(([pls, albs, hidden]) => {
      if (pls && pls.length) state.playlists = pls;
      if (albs && albs.length) state.albums = albs;
      state.hiddenAlbums = Array.isArray(hidden) ? hidden : [];
      return Store.getMeta('albumRenames');
    }).then(renames => {
      state.albumRenames = (renames && typeof renames === 'object') ? renames : {};
    })
      .catch(() => {}).then(() => render());
  }

  function tracks() {
    let list = all().slice();
    if (state.view === 'favorites') list = list.filter(t => t.fav);
    if (state.q) { const q = state.q.toLowerCase(); list = list.filter(t => [t.title, t.artist, t.album].some(v => String(v || '').toLowerCase().includes(q))); }
    if (state.filter === 'lossless') list = list.filter(t => /^(FLAC|WAV|APE)$/i.test(t.format || ''));
    if (state.filter === 'chinese') list = list.filter(t => /[\u4e00-\u9fa5]/.test(t.title));
    if (state.filter === 'recent') list = list.slice(0, 6);
    list = C.filterTracks(list, { sort: state.sort === 'plays' ? 'playCount' : state.sort === 'title' ? 'title' : state.sort === 'dur' ? 'duration' : 'added', order: 'desc' });
    return list;
  }

  function statCard(icon, v, l, c) { return `<div class="stat glass"><div class="si" style="background:${c}">${icon}</div><div><div class="sv">${v}</div><div class="sl">${l}</div></div></div>`; }
  function renderList(list) {
    if (!list.length) return `<div class="empty"><b>曲库还是空的</b>点击右上角「导入音乐」或把音频文件拖进来<br/>文件只保存在本机，不会上传</div>`;
    const selMode = state.selectMode;
    return `<div class="track-head ${selMode ? 'sel' : ''}">${selMode ? '<div class="ck-cell"></div>' : ''}<div>#</div><div>标题</div><div>艺术家</div><div>专辑</div><div>格式</div><div style="text-align:right">时长</div><div></div><div></div><div></div><div></div></div>` +
      list.map((t, i) => {
        const realIdx = all().indexOf(t);
        const active = realIdx === state.idx;
        const checked = state.selected.indexOf(t.id) >= 0;
        return `<div class="track ${active ? 'active' : ''} ${selMode ? 'sel' : ''}" data-play="${realIdx}">
          ${selMode ? `<div class="ck-cell" data-ck="${realIdx}"><span class="ck ${checked ? 'on' : ''}">${checked ? '✓' : ''}</span></div>` : ''}
          <div class="tidx">${active && state.playing ? '▶' : String(i + 1).padStart(2, '0')}</div>
          <div class="tmain"><div class="cover" style="background:${coverFor(t)}">${svgIcon('emblem', 15)}</div>
            <div style="min-width:0"><div class="tt">${esc(t.title)}${t.url ? ' <span class="q-badge">本地</span>' : ''}</div><div class="ts">${esc(t.artist)}</div></div></div>
          <div class="cell">${esc(t.artist)}</div><div class="cell">${esc(albumName(t.album) || '—')}</div>
          <div><span class="q-badge">${esc(t.format)}</span></div><div class="cell" style="text-align:right">${t.dur ? fmt(t.dur) : '--:--'}</div>
          <div class="heart ${t.fav ? 'on' : ''}" data-fav="${realIdx}">${t.fav ? '♥' : '♡'}</div>
          <div class="open-btn" data-open="${realIdx}" title="进入播放页"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg></div>
          <div class="alb-add" data-addalbum="${realIdx}" title="添加到专辑"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 8.6v6.8M8.6 12h6.8"/></svg></div>
          <div class="del-btn ${t.url ? '' : 'disabled'}" data-del="${realIdx}" title="删除">${t.url ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>' : ''}</div></div>`;
      }).join('');
  }
  // 曲目归属：主专辑（t.album）+ 手动加入的 collections，一首歌可同属多张专辑
  function trackCollections(t) { return Array.isArray(t.collections) ? t.collections : (t.collections = []); }
  function inAlbum(t, name) {
    if (!t || !name) return false;
    if (albumName(t.album || '未归类') === name) return true;
    return trackCollections(t).some(c => albumName(c) === name);
  }
  // 专辑下所有曲目（按改名映射匹配，改名后依然归位）
  function albumTracks(name) { return all().filter(t => inAlbum(t, name)); }

  // 专辑详情页：封面 + 播放全部 + 曲目列表（曲目点击即在该专辑范围内播放）
  function renderAlbumView(name) {
    const th = THEMES[state.theme] || THEMES[0];
    const a = dedupAlbums().find(x => x.name === name) || { name, artist: '', c1: th.blue, c2: th.pink };
    const list = albumTracks(name);
    const totalSec = list.reduce((s, t) => s + (t.dur || 0), 0);
    $('content').innerHTML = `
      <div class="album-hero glass">
        <div class="ah-art" style="background:linear-gradient(135deg,${a.c1},${a.c2})">${svgIcon('emblem', 44)}</div>
        <div class="ah-body">
          <div class="ah-kicker">专辑</div>
          <div class="ah-name glass-text">${esc(name)}</div>
          <div class="ah-meta">${esc(a.artist || '本地专辑')} · ${list.length} 首${totalSec ? ' · ' + Math.round(totalSec / 60) + ' 分钟' : ''}</div>
          <div class="ah-acts">
            <button class="ah-play" data-playalbum="1">${svgIcon('play', 13)}<span>播放全部</span></button>
            <button class="ah-back" data-backalbum="1">← 返回专辑</button>
          </div>
        </div>
      </div>
      <div class="section glass">
        <div class="sec-head"><h2 class="glass-text">曲目列表</h2><span class="more">共 ${list.length} 首</span></div>
        ${list.length ? renderList(list) : '<div class="empty"><b>这张专辑还是空的</b>导入音乐时文件名写成「艺术家 - 标题」可自动归类</div>'}
      </div>`;
    $('viewTitle').textContent = name;
    $('viewSub').textContent = '专辑 · ' + list.length + ' 首';
  }

  function renderContent() {
    if (state.albumOpen) { renderAlbumView(state.albumOpen); return; }
    const list = tracks();
    let body = '';
    if (state.view === 'playlists') {
      body = state.playlists.length
        ? `<div class="plist">${state.playlists.map(p => `<div class="pl" data-pl="${p.id}"><div class="pa" style="background:linear-gradient(135deg,${p.c1},${p.c2})">${svgIcon('emblem', 22)}</div><div><div class="pn">${esc(p.name)}</div><div class="pd">${esc(p.desc || '')} · ${(p.trackIds || []).length} 首</div></div></div>`).join('')}</div>`
        : `<div class="empty"><b>还没有歌单</b>导入本地音乐后可在曲库中管理</div>`;
    } else if (state.grid || (state.view === 'library' && state.filter === 'albums')) {
      const albs = dedupAlbums();
      const cnt = name => albumTracks(name).length;
      body = `<div class="album-bar"><button class="album-new" data-newalbum>＋ 新建专辑</button><span class="album-tip">共 ${albs.length} 张专辑 · 点开可播放</span></div>` +
        `<div class="grid">${albs.map(a => `<div class="card album-card" data-album="${esc(a.name)}"><div class="alb-acts"><div class="edit-album" data-renamealbum="${esc(a.name)}" title="重命名专辑"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20h4L20 8l-4-4L4 16v4zM14 6l4 4"/></svg></div><div class="del-album" data-delalbum="${esc(a.name)}" title="删除专辑"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg></div></div><div class="art" style="background:linear-gradient(135deg,${a.c1},${a.c2})">${svgIcon('emblem', 34)}</div><div class="ct glass-text">${esc(a.name)}</div><div class="cs">${esc(a.artist)} · ${cnt(a.name)} 首${a.custom ? ' · 自建' : ''}</div><div class="c-open">${svgIcon('play', 11)}</div></div>`).join('')}</div>`;
    } else body = renderList(list);
    const totalSec = all().reduce((s, t) => s + (t.dur || 0), 0);
    $('content').innerHTML = `
      <div class="stats">
        ${statCard('♪', state.local.length, '本地曲目', 'linear-gradient(135deg,var(--blue),var(--blue-d))')}
        ${statCard('◉', dedupAlbums().length, '专辑', 'linear-gradient(135deg,var(--blue-l),var(--pink))')}
        ${statCard('♥', all().filter(t => t.fav).length, '我喜欢的', 'linear-gradient(135deg,var(--pink),var(--pink-d))')}
        ${statCard('◷', Math.round(totalSec / 60) + '′', '总时长', 'linear-gradient(135deg,var(--blue),var(--pink))')}
      </div>
      <div class="section glass">
        <div class="sec-head"><h2 class="glass-text">${state.view === 'favorites' ? '我喜欢的' : state.view === 'playlists' ? '我的歌单' : '本地曲库'}</h2><span class="more">共 ${list.length} 项</span></div>
        ${state.view === 'playlists' ? '' : `<div class="chips">${[['all', '全部'], ['recent', '最近常听'], ['lossless', '无损'], ['chinese', '华语'], ['albums', '专辑']].map(([id, n]) => `<div class="chip ${state.filter === id ? 'active' : ''}" data-filter="${id}">${n}</div>`).join('')}</div>`}
        ${state.view === 'playlists' ? '' : `<div class="toolbar"><div class="seg"><button class="${!state.grid ? 'active' : ''}" data-mode="list">歌曲</button><button class="${state.grid ? 'active' : ''}" data-mode="grid">专辑</button></div><div class="spacer"></div>
          ${state.view === 'library' && !state.grid ? `<button class="batch-btn ${state.selectMode ? 'active' : ''}" data-batch>${state.selectMode ? '取消' : '批量删除'}</button>` : ''}
          <select id="sort"><option value="recent">最近添加</option><option value="plays">按播放次数</option><option value="title">按标题</option><option value="dur">按时长</option></select></div>`}
        ${state.selectMode && state.view === 'library' ? `<div class="batch-bar"><span class="batch-count">已选 ${state.selected.length} 首</span><div class="spacer"></div><button class="batch-all" data-batchall>${state.selected.length === list.filter(t => t.url).length ? '取消全选' : '全选'}</button><button class="batch-del" data-batchdel ${state.selected.length ? '' : 'disabled'}>删除选中</button></div>` : ''}
        ${body}
      </div>`;
    const sel = $('sort'); if (sel) { sel.value = state.sort; sel.onchange = e => { state.sort = e.target.value; renderContent(); }; }
  }
  function albumName(n) { const m = state.albumRenames || {}; return m[n] || n; }
  function dedupAlbums() {
    const hidden = (state.hiddenAlbums || []).map(albumName);
    const map = new Map();
    const add = a => {
      if (!a || !a.name) return;
      const name = albumName(a.name);
      if (hidden.includes(name)) return;
      if (!map.has(name)) map.set(name, Object.assign({}, a, { name }));
    };
    DEMO_ALBUMS.forEach(add);
    (state.albums || []).forEach(add);
    all().forEach(t => {
      const base = t.album || '未归类';
      const n = albumName(base);
      if (!map.has(n)) add({ name: base, artist: t.artist || '', c1: '#8FB8DE', c2: '#E0B5C0' });
    });
    return Array.from(map.values());
  }

  function renderPlayer() {
    const list = all(), t = list[state.idx];
    const title = t ? t.title : '还没有曲目', artist = t ? (t.artist + ' · ' + (t.album || '本地音乐')) : '导入本地音乐开始播放';
    $('dockTitle').textContent = title; $('dockArtist').textContent = artist;
    $('miniTitle').textContent = title; $('miniArtist').textContent = artist;
    if (t) {
      // 封面 = 个性色调的半透明叠层 + 专辑本身的渐变：换个性即换气质
      const per = PERSONAS[state.persona] || PERSONAS[0];
      const g = 'linear-gradient(135deg,' + per.t1 + '59,' + per.t2 + '59),' + coverFor(t);
      $('dockCover').style.background = g; $('miniCover').style.background = g;
    }
    $('dock').classList.toggle('playing', state.playing);
    $('play').innerHTML = state.playing ? pauseIcon() : playIcon();
    $('miniPlay').innerHTML = state.playing ? playIcon(13) : playIcon(13);
    const lyricBox = $('lyric');
    if (lyricBox) lyricBox.classList.toggle('has-track', !!t);
    const dur = t && t.dur ? t.dur : 0;
    $('durTime').textContent = dur ? fmt(dur) : '--:--';
    // 用户正在拖动进度条时，不要用播放位置覆盖滑块，否则会被 timeupdate 每秒弹回去
    if (!state.dragging) {
      $('curTime').textContent = fmt(state.pos);
      const pct = dur ? state.pos / dur * 100 : 0;
      $('progress').value = pct; $('progress').style.setProperty('--pct', pct + '%');
    }
    const volEl = $('volume'); if (volEl) { volEl.value = state.vol; volEl.style.setProperty('--pct', state.vol + '%'); }
    audio.volume = state.vol / 100;
    if ($('modeLabel')) {
      $('modeLabel').textContent = C.PLAY_MODE_LABELS[state.playMode];
      $('modeIcon').textContent = ({ order: '→', loop: '↻', single: '①', shuffle: '⤨' })[state.playMode] || '↻';
      $('shuffle').classList.toggle('on', state.playMode !== 'order');
      $('repeat').classList.toggle('on', state.playMode === 'single');
    }
    const orderAll = playOrder();
    const posIn = Math.max(0, orderAll.indexOf(state.idx));
    const order = (state.playMode === 'shuffle' ? shuffleOrder(orderAll.length, posIn) : orderAll.slice(posIn, posIn + 5)).slice(0, 5);
    $('queueList').innerHTML = order.map((gi, k) => { const q = list[gi]; return q ? `<div class="qrow ${gi === state.idx ? 'on' : ''}" data-q="${gi}"><span class="qn">${gi === state.idx && state.playing ? '<span class="eq"><i></i><i></i><i></i></span>' : k + 1}</span><span class="qt">${esc(q.title)}</span><span class="qd">${q.dur ? fmt(q.dur) : '--:--'}</span></div>` : ''; }).join('');
  }
  function shuffleOrder(n, cur) { const r = [cur]; const rest = Array.from({ length: n }, (_, i) => i).filter(i => i !== cur); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } return r.concat(rest); }
  function playIcon(s) { return svgIcon('play', s || 22); }
  function pauseIcon(s) { return svgIcon('pause', s || 22); }

  function render() {
    renderContent(); renderPlayer(); paintIcons();
    $('navCount').textContent = all().length;
    $('plCount').textContent = state.playlists.length;
    $('footStat').innerHTML = state.local.length + ' 首本地曲目<br/>本地存储 · 重启保留';
    if (!state.albumOpen) {
      $('viewTitle').textContent = state.view === 'favorites' ? '我喜欢的' : state.view === 'playlists' ? '我的歌单' : '本地曲库';
      $('viewSub').textContent = state.view === 'library' ? '整理你的本地音乐' : '专属音乐收藏';
    }
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === state.view));
  }

  function startSim() { stopSim(); simTimer = setInterval(() => { if (state.dragging) return; const t = all()[state.idx]; state.pos += 1; if (t && t.dur && state.pos >= t.dur) { next(); return; } renderPlayer(); }, 1000); }
  function stopSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }
  // 当前已装入 <audio> 的曲目 id：暂停后继续播同一首时绝不重设 src
  // （重设 src 会重新加载并把进度打回 0），只有换歌或明确要求重播才重置。
  let audioLoadedId = null;
  function play(i, restart) {
    if (restart) state.pos = 0;
    if (typeof i === 'number') {
      if (i !== state.idx) state.pos = 0;
      state.idx = i;
    }
    state.dragging = false;
    const t = all()[state.idx];
    if (t && t.url) {
      if (audioLoadedId !== t.id) { audio.src = t.url; audioLoadedId = t.id; }
      if (restart) { try { audio.currentTime = 0; } catch (err) {} }
      audio.play().catch(() => {});
      stopSim();
    } else startSim();
    state.playing = true;
    if (t) { t.plays = (t.plays || 0) + 1; if (t.url) Store.putTrack(t).catch(() => {}); }
    vizUpdate();
    renderPlayer();
  }
  function pause() { audio.pause(); stopSim(); state.playing = false; vizStop(); renderPlayer(); }
  function toggle() { state.playing ? pause() : play(); }
  // 当前播放顺序：在专辑内播放时只在该专辑曲目之间切换，否则走整个曲库
  function playOrder() {
    const list = all();
    if (Array.isArray(state.scope) && state.scope.length) {
      const mapped = state.scope.map(id => list.findIndex(t => t.id === id)).filter(i => i >= 0);
      if (mapped.length) return mapped;
    }
    return list.map((_, i) => i);
  }
  function next() {
    const order = playOrder(), n = order.length;
    if (!n) return;
    const pos = Math.max(0, order.indexOf(state.idx));
    const np = C.nextIndex(state.playMode, pos, n);
    if (np < 0) { pause(); toast(state.scope ? '专辑已播放完毕' : '列表已播放完毕'); return; }
    state.pos = 0; play(order[np]); renderContent();
  }
  function prev() {
    const order = playOrder(), n = order.length;
    if (!n) return;
    const pos = Math.max(0, order.indexOf(state.idx));
    const np = C.prevIndex(state.playMode, pos, n);
    state.pos = 0; play(order[np]); renderContent();
  }

  // 快进 / 后退：默认 ±10 秒，自动夹在 [0, 时长] 之间；暂停时只改位置，不自动播放
  function seekBy(delta) {
    const t = all()[state.idx];
    const dur = t && t.dur ? t.dur : 0;
    let target = state.pos + delta;
    if (target < 0) target = 0;
    if (dur && target > dur) target = dur;
    state.pos = target;
    if (t && t.url) { try { audio.currentTime = target; } catch (err) {} }
    if (state.playing && !(t && t.url)) { stopSim(); startSim(); }
    vizUpdate();
    renderPlayer();
  }

  // 打开 / 关闭专辑详情
  function openAlbum(name) {
    state.albumOpen = albumName(name) || name;
    state.scope = null;
    renderContent();
  }
  function closeAlbum() {
    state.albumOpen = null;
    state.scope = null;
    renderContent();
  }
  // 播放整张专辑：把专辑曲目设为播放范围，从第一首开始
  function playAlbum(name) {
    const list = albumTracks(name || state.albumOpen);
    if (!list.length) { toast('这张专辑还没有曲目'); return 0; }
    state.scope = list.map(t => t.id);
    state.pos = 0;
    play(all().indexOf(list[0]));
    renderContent();
    toast('正在播放专辑：' + (name || state.albumOpen) + ' · ' + list.length + ' 首');
    return list.length;
  }
  function cycleMode() {
    const modes = C.PLAY_MODES;
    state.playMode = modes[(modes.indexOf(state.playMode) + 1) % modes.length];
    renderPlayer(); savePrefs();
    toast('播放方式：' + C.PLAY_MODE_LABELS[state.playMode]);
  }

  // 本地导入：解析元数据 + 音频 Blob 存 IndexedDB
  function importFiles(files) {
    const arr = Array.from(files || []).filter(f => C.isAudioFile(f.name) || String(f.type || '').startsWith('audio/'));
    if (!arr.length) { toast('没有识别到音频文件'); return Promise.resolve(0); }
    const jobs = arr.map(f => {
      const meta = C.parseFilename(f.name);
      return new Promise(resolve => {
        const probe = new Audio();
        const url = URL.createObjectURL(f);
        let dur = 0, done = false;
        const finish = () => {
          if (done) return; done = true;
          const track = {
            id: C.uniqueId('local'), title: meta.title, artist: meta.artist || '本地音乐',
            album: meta.album || '本地导入', fileName: f.name, format: (f.name.split('.').pop() || 'MP3').toUpperCase(),
            dur, size: f.size, plays: 0, fav: false, addedAt: Date.now(), blob: f, url
          };
          resolve(Store.putTrack(track).then(() => 1).catch(() => 0));
        };
        probe.preload = 'metadata';
        probe.onloadedmetadata = () => { dur = Math.floor(probe.duration) || 0; URL.revokeObjectURL(probe.src); finish(); };
        probe.onerror = finish;
        probe.src = url;
        setTimeout(finish, 2500);
      });
    });
    return Promise.all(jobs).then(counts => {
      const added = counts.reduce((a, b) => a + b, 0);
      return loadLibrary().then(() => { toast('已导入 ' + added + ' 首本地音乐'); return added; });
    });
  }

  function toggleFav(i) {
    const t = all()[i]; if (!t) return;
    t.fav = !t.fav;
    if (t.url) Store.putTrack(t).catch(() => {});
    render(); toast(t.fav ? '已加入我喜欢的' : '已取消喜欢');
  }

  // 删除曲目：仅能删本地导入的曲目；同步清理歌单引用，正在播放则切到下一首。
  function deleteTrack(i) {
    const t = all()[i];
    if (!t) return Promise.resolve(0);
    if (!t.url) { toast('示例曲目不能删除'); return Promise.resolve(0); }
    return Promise.resolve()
      .then(() => { if (t.url) URL.revokeObjectURL(t.url); return Store.deleteTrack(t.id); })
      .then(() => {
        const pos = state.local.indexOf(t);
        if (pos >= 0) state.local.splice(pos, 1);
        if (audioLoadedId === t.id) audioLoadedId = null;
        state.playlists.forEach(p => { p.trackIds = (p.trackIds || []).filter(id => id !== t.id); Store.putPlaylist(p).catch(() => {}); });
        if (state.scope) { state.scope = state.scope.filter(id => id !== t.id); if (!state.scope.length) state.scope = null; }
        if (state.idx >= all().length) state.idx = Math.max(0, all().length - 1);
        if (!all().length) { pause(); state.idx = 0; }
        render(); toast('已删除：' + t.title);
        return 1;
      }).catch(() => { toast('删除失败'); return 0; });
  }

  // 批量删除：进入/退出选择模式，勾选多首本地曲目一次性删除
  function toggleSelectMode() {
    state.selectMode = !state.selectMode;
    state.selected = [];
    renderContent();
  }
  function toggleSelect(i) {
    if (!state.selectMode) return;
    const t = all()[i];
    if (!t || !t.url) { toast('示例曲目不能删除'); return; }
    const id = t.id;
    const pos = state.selected.indexOf(id);
    if (pos >= 0) state.selected.splice(pos, 1); else state.selected.push(id);
    renderContent();
  }
  function selectAll() {
    const list = state.view === 'library' ? tracks() : all();
    const delable = list.filter(t => t.url).map(t => t.id);
    if (state.selected.length === delable.length) state.selected = [];
    else state.selected = delable.slice();
    renderContent();
  }
  function batchDelete() {
    if (!state.selected.length) return;
    const ids = state.selected.slice();
    if (!winConfirm('确定删除选中的 ' + ids.length + ' 首歌曲吗？此操作不可恢复。')) return;
    let chain = Promise.resolve();
    ids.forEach(id => {
      chain = chain.then(() => {
        const i = all().findIndex(t => t.id === id);
        if (i >= 0) return deleteTrack(i);
      });
    });
    chain.then(() => {
      state.selectMode = false;
      state.selected = [];
      render();
      toast('已删除 ' + ids.length + ' 首歌曲');
    });
  }

  function createAlbum(name) {
    name = String(name || '').trim();
    if (!name) { toast('请输入专辑名称'); return Promise.resolve(null); }
    if (dedupAlbums().some(a => a.name === name)) { toast('已存在同名专辑'); return Promise.resolve(null); }
    const album = { id: C.uniqueId('alb'), name, artist: '自建专辑',
      c1: '#8FB8DE', c2: '#E0B5C0', custom: true, addedAt: Date.now() };
    state.albums.push(album);
    const hidden = (state.hiddenAlbums || []).filter(n => n !== name);
    state.hiddenAlbums = hidden;
    return Promise.all([Store.putAlbum(album), Store.setMeta('hiddenAlbums', hidden)])
      .then(() => { render(); toast('已创建专辑：' + name); return album; })
      .catch(() => { toast('创建失败'); return null; });
  }

  // 删除专辑：自建专辑直接移除；内置/自动生成的专辑加入隐藏列表。
  // 曲目「手动加入」的归属同步清掉（主专辑不受影响）。
  function deleteAlbum(name) {
    if (!name) return Promise.resolve(0);
    const custom = (state.albums || []).find(a => a.name === name);
    const jobs = [];
    if (custom) {
      state.albums = state.albums.filter(a => a.name !== name);
      jobs.push(Store.deleteAlbum(custom.id));
    }
    all().forEach(t => {
      const cols = trackCollections(t);
      const kept = cols.filter(c => albumName(c) !== name);
      if (kept.length !== cols.length) { t.collections = kept; if (t.url) jobs.push(Store.putTrack(t)); }
    });
    const hidden = Array.from(new Set((state.hiddenAlbums || []).concat([name])));
    state.hiddenAlbums = hidden;
    jobs.push(Store.setMeta('hiddenAlbums', hidden));
    return Promise.all(jobs)
      .then(() => { render(); toast('已删除专辑：' + name); return 1; })
      .catch(() => { toast('删除失败'); return 0; });
  }

  // 重命名专辑：记录旧→新映射（持久化，兼容内置示例专辑），并同步迁移曲目归属。
  function renameAlbum(oldName, newName) {
    oldName = String(oldName || ''); newName = String(newName || '').trim();
    if (!newName) { toast('请输入新专辑名'); return Promise.resolve(0); }
    if (newName === oldName) return Promise.resolve(0);
    if (dedupAlbums().some(a => a.name === newName)) { toast('已存在同名专辑'); return Promise.resolve(0); }
    const jobs = [];
    // 记录映射（旧名 → 新名），内置专辑也能正确显示为新名
    state.albumRenames = state.albumRenames || {};
    state.albumRenames[oldName] = newName;
    // 清理历史上的反向映射，避免链式错乱
    Object.keys(state.albumRenames).forEach(k => { if (k !== oldName && state.albumRenames[k] === newName) delete state.albumRenames[k]; });
    jobs.push(Store.setMeta('albumRenames', state.albumRenames));
    // 自建专辑直接改名
    const custom = (state.albums || []).find(a => a.name === oldName || albumName(a.name) === oldName);
    if (custom) { custom.name = newName; jobs.push(Store.putAlbum(custom)); }
    // 曲目归属迁移（主专辑 + 手动加入的 collections 一起迁移）。
    // 注意：renames 映射在此行之前已写入，albumName(c) 对旧名会返回新名，
    // 所以必须用原始名 c === oldName 判断，否则会漏迁移。
    all().forEach(t => {
      const base = t.album || '未归类';
      const cols = trackCollections(t);
      const hit = c => c === oldName || albumName(c) === oldName;
      const colsChanged = cols.some(hit);
      if (base === oldName || albumName(base) === oldName) t.album = newName;
      if (colsChanged) t.collections = cols.map(c => hit(c) ? newName : c);
      if ((base === oldName || albumName(base) === oldName || colsChanged) && t.url) jobs.push(Store.putTrack(t));
    });
    // 取消新名的隐藏状态，保留旧名隐藏（若曾隐藏）
    const hidden = (state.hiddenAlbums || []).filter(n => n !== newName);
    state.hiddenAlbums = hidden;
    jobs.push(Store.setMeta('hiddenAlbums', hidden));
    return Promise.all(jobs)
      .then(() => { render(); toast('专辑已改名：' + newName); return 1; })
      .catch(() => { toast('改名失败'); return 0; });
  }

  // ===== 把歌曲加入多张专辑：勾选式选择面板 =====
  // 曲目行的「＋专辑」按钮打开；主专辑不可在此移出（灰色标记），其余专辑随意勾选。
  function toggleTrackAlbum(i, name) {
    const t = all()[i];
    if (!t || !name) return Promise.resolve(false);
    if (albumName(t.album || '未归类') === name) { toast('「' + name + '」是本曲主专辑'); return Promise.resolve(false); }
    const cols = trackCollections(t).filter(c => albumName(c) !== name);
    const removed = cols.length !== t.collections.length;
    if (!removed) cols.push(name);
    t.collections = cols;
    const persist = t.url ? Store.putTrack(t).catch(() => {}) : Promise.resolve();
    return persist.then(() => {
      renderAlbumPick(); render();
      toast((removed ? '已移出专辑：' : '已加入专辑：') + name);
      return !removed;
    });
  }
  function renderAlbumPick() {
    const box = $('albumPick'); if (!box) return;
    const t = all()[state.addToIdx];
    const sub = $('albumSheetSub');
    if (sub) sub.textContent = t ? '《' + t.title + '》· 点选加入或移出，可同属多张专辑' : '';
    const albs = dedupAlbums();
    box.innerHTML = '<button type="button" class="pick-new" data-pick-new>＋ 新建专辑</button>' +
      albs.map(a => {
        const on = inAlbum(t, a.name);
        const main = t && albumName(t.album || '未归类') === a.name;
        return '<button type="button" class="pick-row' + (on ? ' on' : '') + '"' +
          (main ? ' disabled' : '') + ' data-pick-album="' + esc(a.name) + '">' +
          '<span class="pick-chip" style="background:linear-gradient(135deg,' + a.c1 + ',' + a.c2 + ')">' + svgIcon('emblem', 13) + '</span>' +
          '<span class="pick-name">' + esc(a.name) + '</span>' +
          '<span class="pick-meta">' + (main ? '主专辑' : albumTracks(a.name).length + ' 首') + '</span>' +
          '<span class="pick-tick">' + (on ? '✓' : '') + '</span></button>';
      }).join('');
  }
  function openAlbumPicker(i) {
    if (!all()[i]) return;
    state.addToIdx = i;
    renderAlbumPick();
    const s = $('albumSheet'); if (!s) return;
    s.classList.add('show');
    try { s.setAttribute('aria-hidden', 'false'); } catch (e) {}
  }
  function closeAlbumPicker() {
    const s = $('albumSheet'); if (!s) return;
    s.classList.remove('show');
    try { s.setAttribute('aria-hidden', 'true'); } catch (e) {}
  }

  function openPlayer() {
    $('dock').classList.add('show');
    rootClass('player-open', true);
    const cv = $('vizCanvas');
    if (cv && viz.mode === 'live') vizSizeCanvas(cv);
  }
  function closePlayer() {
    $('dock').classList.remove('show');
    rootClass('player-open', false);
  }
  // 播放页「进入全屏播放页」切换：PC 端把右侧面板放大成居中沉浸式播放页，再点一次还原
  function toggleMaximize() {
    const on = !document.documentElement.classList.contains('player-max');
    rootClass('player-max', on);
    const btn = $('dockMax');
    if (btn) { btn.classList.toggle('on', on); btn.textContent = on ? '⤡' : '⤢'; btn.title = on ? '还原面板' : '进入播放页'; }
    const cv = $('vizCanvas');
    if (cv && viz.mode === 'live') setTimeout(() => vizSizeCanvas(cv), 60);
  }

  // 事件绑定
  // 统一按钮绑定：点击 + 键盘（Enter/Space）都能触发，并补齐可点语义，
  // 避免图标内 SVG 吃掉点击、或某些浏览器对纯 div 的点击判定不一致。
  function bindTap(el, fn) {
    if (!el) return;
    el.onclick = e => { if (e && e.preventDefault) e.preventDefault(); fn(e); };
    el.addEventListener('keydown', e => {
      if (e && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
        if (e.preventDefault) e.preventDefault();
        fn(e);
      }
    });
    try {
      if (!el.getAttribute('role')) el.setAttribute('role', 'button');
      if (!el.getAttribute('tabindex')) el.setAttribute('tabindex', '0');
    } catch (err) {}
  }
  bindTap($('play'), toggle);
  bindTap($('miniPlay'), e => { if (e && e.stopPropagation) e.stopPropagation(); toggle(); });
  bindTap($('next'), next);
  bindTap($('miniNext'), e => { if (e && e.stopPropagation) e.stopPropagation(); next(); });
  bindTap($('prev'), prev);
  bindTap($('seekBack'), () => seekBy(-10));
  bindTap($('seekFwd'), () => seekBy(10));
  bindTap($('dockClose'), closePlayer);
  bindTap($('dockMax'), toggleMaximize);
  $('mini').onclick = openPlayer;
  bindTap($('themeBtn'), openThemeSheet);
  bindTap($('fxOpen'), openFXSheet);
  const fxSheet = $('fxSheet');
  if (fxSheet && typeof fxSheet.addEventListener === 'function') {
    fxSheet.addEventListener('click', e => {
      const t = e && e.target; if (!t || typeof t.closest !== 'function') return;
      if (t.closest('[data-fx-close]')) { closeFXSheet(); return; }
      const eq = t.closest('[data-fxeq]');
      if (eq) { state.fx.eq = eq.getAttribute('data-fxeq'); fxApply(); savePrefs(); renderFXPanel(); return; }
      const row = t.closest('[data-fx]');
      if (row) { fxToggle(row.getAttribute('data-fx')); savePrefs(); return; }
    });
  }
  // 音效强度滑杆：拖动即时调节
  if (fxSheet && typeof fxSheet.addEventListener === 'function') {
    fxSheet.addEventListener('input', e => {
      const t = e && e.target; if (!t || typeof t.getAttribute !== 'function') return;
      const key = t.getAttribute('data-fxamt');
      if (key) { fxSet(key + 'Amt', (+t.value) / 100); renderFXPanel(); savePrefs(); }
    });
  }
  const themeSheet = $('themeSheet');
  if (themeSheet && typeof themeSheet.addEventListener === 'function') {
    themeSheet.addEventListener('click', e => {
      const t = e && e.target; if (!t || typeof t.closest !== 'function') return;
      if (t.closest('[data-sheet-close]')) { closeThemeSheet(); return; }
      const sw = t.closest('[data-theme-i]');
      if (sw) { const v = sw.getAttribute('data-theme-i'); if (v !== null && v !== undefined) pickTheme(+v); }
    });
  }
  document.addEventListener('keydown', e => { if (e && e.key === 'Escape') { closeThemeSheet(); closeAlbumPicker(); closeFXSheet(); } });
  // 专辑选择面板：遮罩/关闭按钮收起；点选行加入/移出；可就地新建专辑
  const albumSheet = $('albumSheet');
  if (albumSheet && typeof albumSheet.addEventListener === 'function') {
    albumSheet.addEventListener('click', e => {
      const t = e && e.target; if (!t || typeof t.closest !== 'function') return;
      if (t.closest('[data-album-close]')) { closeAlbumPicker(); return; }
      if (t.closest('[data-pick-new]')) { const n = winPrompt('输入新专辑名称：', ''); if (n) createAlbum(n).then(a => { if (a) renderAlbumPick(); }); return; }
      const row = t.closest('[data-pick-album]');
      if (row) toggleTrackAlbum(state.addToIdx, row.getAttribute('data-pick-album'));
    });
  }
  bindTap($('moodBtn'), () => {
    const on = state.colorMode !== 'emotion';
    setColorMode(on ? 'emotion' : 'theme'); savePrefs();
    toast(on ? '情绪配色：随音乐渐变' : '已切回主题配色');
  });
  bindTap($('fontBtn'), () => { state.font = (state.font + 1) % FONTS.length; applyFont(); savePrefs(); toast('字体：' + FONTS[state.font].name); });
  bindTap($('personaBtn'), () => {
    state.persona = (state.persona + 1) % PERSONAS.length; applyPersona(); savePrefs();
    toast('个性：' + PERSONAS[state.persona].name);
  });
  bindTap($('shuffle'), cycleMode);
  bindTap($('repeat'), () => { state.playMode = state.playMode === 'single' ? 'loop' : 'single'; renderPlayer(); savePrefs(); toast('播放方式：' + C.PLAY_MODE_LABELS[state.playMode]); });
  $('search').oninput = e => { state.q = e.target.value; renderContent(); };
  $('volume').oninput = e => { state.vol = +e.target.value; renderPlayer(); };
  // 进度条：拖动中实时跟随（节流写入 audio.currentTime，拖到哪就听到哪），
  // 松手再精确定格；拖动期间 timeupdate 不反向覆盖滑块。
  const prog = $('progress');
  let lastSeekAt = 0, seekPending = -1, seekTimer = 0;
  function flushSeek() {
    seekTimer = 0;
    if (seekPending < 0) return;
    if (audio.readyState >= 1) { try { audio.currentTime = seekPending; } catch (err) {} }
    seekPending = -1;
  }
  function seekPreview(pct) {
    const t = all()[state.idx];
    const dur = t && t.dur ? t.dur : 0;
    state.pos = dur ? pct / 100 * dur : 0;
    $('curTime').textContent = fmt(state.pos);
    prog.style.setProperty('--pct', pct + '%');
    if (!t || !t.url) return;
    seekPending = state.pos;
    const now = Date.now();
    // 节流：拖动过程中约每 90ms 落地一次 seek，既跟手又不卡顿；
    // 手停住不动时也补一次，保证听到的位置和滑块对齐。
    if (now - lastSeekAt >= 90) { lastSeekAt = now; flushSeek(); }
    else if (!seekTimer) { seekTimer = setTimeout(flushSeek, 90); }
  }
  function seekCommit() {
    if (!state.dragging) return;
    state.dragging = false;
    lastSeekAt = 0;
    seekPending = -1;
    if (seekTimer) { clearTimeout(seekTimer); seekTimer = 0; }
    const t = all()[state.idx];
    const dur = t && t.dur ? t.dur : 0;
    state.pos = dur ? (+prog.value) / 100 * dur : 0;
    if (t && t.url) {
      // 拖动中最后一个未落地的位置，或元数据还没就绪时，松手这里补一次
      const target = state.pos;
      const apply = () => {
        try { if (Math.abs((audio.currentTime || 0) - target) > 0.15) audio.currentTime = target; } catch (err) {}
      };
      if (audio.readyState >= 1) apply();
      else if (typeof audio.addEventListener === 'function') { try { audio.addEventListener('loadedmetadata', apply, { once: true }); } catch (err) { apply(); } }
    }
    if (state.playing && !(t && t.url)) { stopSim(); startSim(); }
    vizUpdate();
    renderPlayer();
  }
  prog.addEventListener('pointerdown', () => { state.dragging = true; });
  prog.addEventListener('keydown', () => { state.dragging = true; });
  prog.addEventListener('input', e => {
    state.dragging = true;
    seekPreview(+e.target.value);
  });
  prog.addEventListener('change', seekCommit);
  prog.addEventListener('pointerup', seekCommit);
  prog.addEventListener('pointercancel', seekCommit);
  prog.addEventListener('blur', seekCommit);
  $('file').onchange = e => { importFiles(e.target.files); e.target.value = ''; };
  audio.addEventListener('timeupdate', () => { if (state.dragging) return; const t = all()[state.idx]; if (t && t.url && state.playing) { state.pos = audio.currentTime; renderPlayer(); } });
  audio.addEventListener('ended', () => {
    if (state.playMode === 'single') { play(state.idx, true); return; }
    next();
  });

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]'); if (nav) { state.view = nav.dataset.nav; state.filter = 'all'; state.albumOpen = null; state.scope = null; render(); return; }
    const imp = e.target.closest('[data-action="import"]'); if (imp) { $('file').click(); return; }
    if (e.target.closest('[data-action="openplayer"]')) { openPlayer(); return; }
    const chip = e.target.closest('[data-filter]'); if (chip) { state.filter = chip.dataset.filter; renderContent(); return; }
    const mode = e.target.closest('[data-mode]'); if (mode) { state.grid = mode.dataset.mode === 'grid'; renderContent(); return; }
    const fav = e.target.closest('[data-fav]'); if (fav) { e.stopPropagation(); toggleFav(+fav.dataset.fav); return; }
    const delAlbum = e.target.closest('[data-delalbum]'); if (delAlbum) { e.stopPropagation(); const n = delAlbum.dataset.delalbum; if (winConfirm('确定删除专辑「' + n + '」吗？曲目本身不会删除。')) deleteAlbum(n); return; }
    const renAlbum = e.target.closest('[data-renamealbum]'); if (renAlbum) { e.stopPropagation(); const n = renAlbum.dataset.renamealbum; const nn = winPrompt('输入新的专辑名（原：' + n + '）：', n); if (nn && nn.trim() && nn.trim() !== n) renameAlbum(n, nn); return; }
    if (e.target.closest('[data-newalbum]')) { const n = winPrompt('输入新专辑名称：', ''); if (n) createAlbum(n); return; }
    const backAlb = e.target.closest('[data-backalbum]'); if (backAlb) { closeAlbum(); return; }
    const playAlb = e.target.closest('[data-playalbum]'); if (playAlb) { playAlbum(state.albumOpen); return; }
    const openAlb = e.target.closest('[data-album]'); if (openAlb) { openAlbum(openAlb.dataset.album); return; }
    const del = e.target.closest('[data-del]'); if (del) { e.stopPropagation(); const i = +del.dataset.del; const t = all()[i]; if (t && t.url && winConfirm('确定删除「' + t.title + '」吗？此操作不可恢复。')) deleteTrack(i); return; }
    const addAlb = e.target.closest('[data-addalbum]'); if (addAlb) { e.stopPropagation(); openAlbumPicker(+addAlb.dataset.addalbum); return; }
    const openBtn = e.target.closest('[data-open]'); if (openBtn) { e.stopPropagation(); openFromRow(+openBtn.dataset.open); return; }
    const batch = e.target.closest('[data-batch]'); if (batch) { toggleSelectMode(); return; }
    const ck = e.target.closest('[data-ck]'); if (ck) { e.stopPropagation(); toggleSelect(+ck.dataset.ck); return; }
    const ball = e.target.closest('[data-batchall]'); if (ball) { e.stopPropagation(); selectAll(); return; }
    const bdel = e.target.closest('[data-batchdel]'); if (bdel) { e.stopPropagation(); batchDelete(); return; }
    const q = e.target.closest('[data-q]'); if (q) { play(+q.dataset.q); renderContent(); openPlayer(); return; }
    const track = e.target.closest('[data-play]'); if (track) { handleTrackTap(+track.dataset.play); return; }
  });
  // 双击歌曲：播放并进入全屏播放页（手机上没有可靠的 dblclick，用手动双击检测统一处理）
  let lastTap = { idx: -1, ts: 0 }, tapTimer = null;
  // 行内「进入播放页」按钮：直接播放该曲并打开播放页，无需双击
  function openFromRow(i) {
    if (state.albumOpen) state.scope = albumTracks(state.albumOpen).map(t => t.id);
    if (i !== state.idx || !state.playing) play(i, i === state.idx);
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    openPlayer();
  }
  function handleTrackTap(i) {
    // 专辑页内点歌 → 播放范围锁定在这张专辑，切歌不串到别的专辑
    if (state.albumOpen) state.scope = albumTracks(state.albumOpen).map(t => t.id);
    const now = Date.now();
    const isDouble = (i === lastTap.idx) && (now - lastTap.ts < 320);
    lastTap = { idx: i, ts: now };
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    if (isDouble) {
      // 双击：播放并进入全屏播放页
      if (i !== state.idx || !state.playing) play(i, i === state.idx);
      openPlayer();
      return;
    }
    // 单击：先立即播放（点当前播放中的曲目则进入播放页），收尾渲染延迟到确认非双击后
    if (i === state.idx && state.playing) { openPlayer(); }
    else { play(i, i === state.idx); }
    tapTimer = setTimeout(() => { tapTimer = null; renderContent(); }, 320);
  }

  // 拖拽导入
  let dragDepth = 0;
  document.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('dropHint').classList.add('show'); });
  document.addEventListener('dragleave', e => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; $('dropHint').classList.remove('show'); } });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('dropHint').classList.remove('show'); if (e.dataTransfer && e.dataTransfer.files) importFiles(e.dataTransfer.files); });

  // PWA 安装（桌面侧栏按钮 + 手机顶栏按钮）
  function revealInstall() {
    for (const id of ['installMini', 'installTop']) { const b = $(id); if (b) b.hidden = false; }
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; revealInstall(); });
  function doInstall() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.then(() => { deferredPrompt = null; }); }
    else toast('请用浏览器菜单中的「安装应用 / 添加到主屏幕」');
  }
  bindTap($('installMini'), doInstall);
  bindTap($('installTop'), doInstall);
  window.addEventListener('resize', () => { const cv = $('vizCanvas'); if (cv && viz.mode === 'live') vizSizeCanvas(cv); });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

  // 启动
  loadPrefs(); applyTheme(); applyFont(); applyPersona(); setColorMode(state.colorMode);
  render(); renderThemeGrid(); loadLibrary();

  window.__app = {
    state, THEMES, FONTS, PERSONAS, PICONS, all, tracks, render, play, pause, toggle, next, prev,
    importFiles, toggleFav, applyTheme, applyFont, applyPersona, openPlayer, closePlayer, doInstall,
    loadLibrary, grad, deleteTrack, createAlbum, deleteAlbum, renameAlbum, dedupAlbums, cycleMode,
    viz, vizStart, vizStop, vizUpdate, vizInitAudio, vizDraw, setColorMode, colorPair, mood,
    svgIcon, paintIcons, albumTracks, openAlbum, closeAlbum, playAlbum, playOrder, audio, seekBy,
    renderThemeGrid, openThemeSheet, closeThemeSheet, pickTheme,
    trackCollections, inAlbum, toggleTrackAlbum, openAlbumPicker, closeAlbumPicker, renderAlbumPick,
    toggleSelectMode, toggleSelect, selectAll, batchDelete, openFromRow, toggleMaximize,
    fx, fxEnsure, fxApply, fxToggle, fxSet, renderFXPanel, openFXSheet, closeFXSheet
  };
})();
