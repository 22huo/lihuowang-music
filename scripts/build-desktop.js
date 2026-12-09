/**
 * 桌面端打包脚本（Tauri v2）。需要 Rust 工具链。
 * 运行：node scripts/build-desktop.js
 */
const { execSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
function has(cmd) {
  try { execSync(`${cmd} --version`, { stdio: 'ignore' }); return true; } catch { return false; }
}
function run(cmd) { console.log('> ' + cmd); execSync(cmd, { cwd: root, stdio: 'inherit' }); }

console.log('== 一曲断肠 · 桌面端打包 ==');
if (!has('cargo') || !has('rustc')) {
  console.error('\n未检测到 Rust 工具链，无法编译 Tauri 桌面端。');
  console.error('请先安装 Rust：https://rustup.rs/  （Windows 选 MSVC 工具链）');
  console.error('安装后重新运行本脚本即可。');
  process.exit(1);
}
run('node ' + JSON.stringify(path.join(__dirname, 'gen-icons.js')));
run('npx tauri build');
console.log('\n安装包输出目录：src-tauri/target/release/bundle/');
