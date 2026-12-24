#!/usr/bin/env node
/**
 * 从指定的 Artalk 服务端拉取最新的 Artalk.js / Artalk.css
 *
 * 用法:
 *   node scripts/sync-artalk.js --server https://artalk.example.com
 */
const fs = require('fs');
const path = require('path');
const {parseArgs} = require('util');

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const {server} = parseArgs({options: {server: {type: 'string'}}}).values;
  if (!server) throw new Error('缺少 --server，例如：node scripts/sync-artalk.js --server https://artalk.example.com');

  const dir = path.resolve(__dirname, '..', 'src', 'plugins', 'artalk');
  const names = ['Artalk.js', 'Artalk.css'];
  // 全部下载成功后才覆盖，失败时保留仓库里的旧文件
  const files = await Promise.all(names.map((name) => download(`${server.replace(/\/$/, '')}/dist/${name}`)));
  names.forEach((name, i) => {
    fs.writeFileSync(path.join(dir, name), files[i]);
    console.log(`${name} OK (${(files[i].length / 1024).toFixed(1)} KB)`);
  });
  console.log('Done. Run `pnpm build` to produce minified artifacts.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
