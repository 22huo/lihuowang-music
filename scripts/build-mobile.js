/**
 * 手机端打包脚本（Capacitor Android）。需要 JDK + Android SDK。
 * 运行：node scripts/build-mobile.js
 */
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
function run(cmd) { console.log('> ' + cmd); execSync(cmd, { cwd: root, stdio: 'inherit' }); }

console.log('== 一曲断肠 · 手机端打包（Android APK）==');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
let javaOk = false;
try { execSync('java -version', { stdio: 'ignore' }); javaOk = true; } catch {}
if (!javaOk || !sdk || !fs.existsSync(sdk)) {
  console.error('\n未检测到完整的 Android 构建环境（JDK + Android SDK）。');
  console.error('准备步骤：');
  console.error('  1. 安装 JDK 17：https://adoptium.net/');
  console.error('  2. 安装 Android Studio 并在 SDK Manager 安装 Android SDK Platform 34 + Build Tools');
  console.error('  3. 设置环境变量 ANDROID_HOME 指向 SDK 目录');
  console.error('  4. 重新运行本脚本');
  process.exit(1);
}
run('node ' + JSON.stringify(path.join(__dirname, 'gen-icons.js')));
run('npx cap sync android');
console.log('\n接下来在 Android Studio 打开 android/ 目录，Build > Build Bundle(s)/APK。');
console.log('或命令行：cd android && gradlew assembleDebug');
