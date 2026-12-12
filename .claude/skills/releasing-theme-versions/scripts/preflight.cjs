#!/usr/bin/env node
// 发版前预检：只读，不需要 node_modules。用法：node preflight.cjs [repo-root] [expected-version]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(process.argv[2] || '.');
const expected = process.argv[3];
const errors = [];
const warns = [];
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const git = (...args) => {
  try {
    return execFileSync('git', args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    return null;
  }
};

const pkgVersion = JSON.parse(read('package.json')).version;
const themeVersion = (read('theme.yaml').match(/^ {2}version:\s*["']?([^"'\s]+)/m) || [])[1];

if (!/^\d+\.\d+\.\d+$/.test(pkgVersion)) errors.push(`package.json version is not x.y.z: ${pkgVersion}`);
if (themeVersion !== pkgVersion) errors.push(`theme.yaml spec.version (${themeVersion}) != package.json (${pkgVersion})`);
if (expected && expected.replace(/^v/, '') !== pkgVersion) errors.push(`expected ${expected}, package.json has ${pkgVersion}`);

const notes = `docs/releases/v${pkgVersion}.md`;
if (!fs.existsSync(path.join(root, notes))) {
  errors.push(`missing ${notes}`);
} else {
  const text = read(notes);
  if (text.trim().length <= 100) errors.push(`${notes} is too short (verify-release needs > 100 chars)`);
  if (!text.startsWith(`# Butterfly-shell v${pkgVersion}`)) warns.push(`${notes} should start with "# Butterfly-shell v${pkgVersion}"`);
  if (!text.includes(`/blob/v${pkgVersion}/`) && text.includes('/blob/v')) warns.push(`${notes} links to another tag's blob; update to v${pkgVersion}`);
}

const tag = `v${pkgVersion}`;
if (git('rev-parse', '-q', '--verify', `refs/tags/${tag}`)) errors.push(`tag ${tag} already exists locally; published versions are never replaced`);
const remoteTag = git('ls-remote', '--tags', 'origin', `refs/tags/${tag}`);
if (remoteTag) errors.push(`tag ${tag} already exists on origin`);
if (remoteTag === null) warns.push('could not query origin tags (offline?)');

const dirty = git('status', '--porcelain');
if (dirty) warns.push(`working tree has uncommitted changes; the zip manifest will record dirty=true:\n${dirty}`);

const lockVersion = (read('pnpm-lock.yaml').match(/^lockfileVersion:/m) ? 'ok' : 'missing');
if (lockVersion === 'missing') errors.push('pnpm-lock.yaml has no lockfileVersion');

console.log(`version ${pkgVersion} (theme.yaml ${themeVersion}), notes ${notes}`);
warns.forEach((w) => console.log(`WARN:  ${w}`));
errors.forEach((e) => console.log(`ERROR: ${e}`));
console.log(errors.length ? `\nFAILED (${errors.length} error(s))` : '\nPASSED');
process.exit(errors.length ? 1 : 0);
