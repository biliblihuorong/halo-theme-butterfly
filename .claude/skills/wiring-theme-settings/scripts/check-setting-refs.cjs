#!/usr/bin/env node
// 核对模板中的 theme.config.* 引用与 settings.yaml 定义是否一致。
// 用法：node check-setting-refs.cjs [repo-root]   （需要已执行 pnpm install，复用仓库的 js-yaml）
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || '.');
let yaml;
try {
  yaml = require(require.resolve('js-yaml', {paths: [root, ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)]}));
} catch {
  console.error('ERROR: js-yaml not found; run `pnpm install --frozen-lockfile` in the repo first');
  process.exit(2);
}

const setting = yaml.load(fs.readFileSync(path.join(root, 'settings.yaml'), 'utf8'));
const defined = new Map(); // path -> {kind, hasDefault}

function walk(prefix, nodes) {
  for (const node of nodes || []) {
    if (!node || !node.name) continue;
    const p = `${prefix}.${node.name}`;
    defined.set(p, {kind: node.$formkit, hasDefault: node.value !== undefined});
    if (Array.isArray(node.children)) walk(p, node.children);
  }
}
for (const form of setting.spec.forms) {
  defined.set(form.group, {kind: 'group', hasDefault: true});
  walk(form.group, form.formSchema);
}

function files(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? files(f) : f.endsWith('.html') ? [f] : [];
  });
}

const REF = /theme\.config\??\.([A-Za-z_]\w*(?:\??\.[A-Za-z_]\w*)*)/g;
const refs = new Map(); // path -> [locations]
for (const file of files(path.join(root, 'src/html'))) {
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(REF)) {
      const p = m[1].replace(/\?/g, '');
      const loc = `${path.relative(root, file)}:${i + 1}`;
      refs.set(p, [...(refs.get(p) || []), loc]);
    }
  });
}

const errors = [];
const used = new Set();
for (const [p, locs] of refs) {
  if (defined.has(p)) {
    used.add(p);
    continue;
  }
  // 允许访问 group 的子路径以外的内容视为错误；记录最近的已定义祖先帮助定位。
  const parts = p.split('.');
  let ancestor = null;
  for (let n = parts.length - 1; n > 0 && !ancestor; n--) {
    const a = parts.slice(0, n).join('.');
    if (defined.has(a)) ancestor = a;
  }
  errors.push(`theme.config.${p} is not defined in settings.yaml${ancestor ? ` (nearest: ${ancestor}, ${defined.get(ancestor).kind})` : ''} — ${locs.join(', ')}`);
}

// 父路径被引用时（例如整体传给 th:with 别名），子字段视为已覆盖。
const covered = (p) => [...used].some((u) => p === u || p.startsWith(`${u}.`));
const unused = [...defined.keys()].filter((p) => p.includes('.') && !defined.get(p).kind?.match(/^group$/) && !covered(p));

console.log(`settings.yaml: ${defined.size} paths; templates: ${refs.size} distinct theme.config refs`);
unused.forEach((p) => console.log(`INFO:  ${p} is not referenced directly in src/html (may be read via an alias or JS)`));
errors.forEach((e) => console.log(`ERROR: ${e}`));
console.log(errors.length ? `\nFAILED (${errors.length} error(s))` : '\nPASSED');
process.exit(errors.length ? 1 : 0);
