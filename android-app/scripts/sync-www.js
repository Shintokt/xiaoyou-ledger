/*
 * 把仓库根目录的网页资源复制到 android-app/www，并在 index.html 里注入插件脚本。
 * 仓库根目录是唯一数据源，避免重复维护两份代码。
 */
const fs = require('fs');
const path = require('path');

const APP_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_DIR, '..');
const WWW = path.join(APP_DIR, 'www');
const ITEMS = ['index.html', 'css', 'js', 'icons', 'manifest.webmanifest', 'sw.js'];

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

for (const item of ITEMS) {
  const src = path.join(REPO_ROOT, item);
  if (!fs.existsSync(src)) throw new Error('缺少文件：' + src);
  fs.cpSync(src, path.join(WWW, item), { recursive: true });
}

const idxPath = path.join(WWW, 'index.html');
let html = fs.readFileSync(idxPath, 'utf8');
const needle = '<script src="./js/app.js"></script>';
if (!html.includes(needle)) throw new Error('index.html 中找不到 app.js 脚本标签');
if (!html.includes('capacitor-plugins.js')) {
  html = html.replace(needle, '<script src="./js/capacitor-plugins.js"></script>\n  ' + needle);
}
fs.writeFileSync(idxPath, html, 'utf8');

console.log('www synced from', REPO_ROOT, '->', WWW);
