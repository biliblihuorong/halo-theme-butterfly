const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {execFile} = require('node:child_process');

const script = path.join(__dirname, '../scripts/sync-artalk.js');
const run = (file, args) => new Promise((resolve) => {
  execFile(process.execPath, [file, ...args], (error, stdout, stderr) => resolve({code: error ? error.code : 0, stderr}));
});

async function sync(t, routes) {
  const server = http.createServer((req, res) => {
    const [status, body] = routes[req.url] ?? [404, 'missing'];
    res.writeHead(status, status === 302 ? {location: body} : {}).end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  // 运行副本，避免改动仓库里的 Artalk 文件
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'butterfly-artalk-'));
  t.after(() => {server.close(); fs.rmSync(root, {recursive: true});});
  const dir = path.join(root, 'src/plugins/artalk');
  const copy = path.join(root, 'scripts/sync-artalk.js');
  fs.mkdirSync(dir, {recursive: true});
  fs.mkdirSync(path.dirname(copy));
  fs.copyFileSync(script, copy);
  fs.writeFileSync(path.join(dir, 'Artalk.js'), 'old js');
  fs.writeFileSync(path.join(dir, 'Artalk.css'), 'old css');
  const {code} = await run(copy, ['--server', `http://127.0.0.1:${server.address().port}/`]);
  return {code, js: fs.readFileSync(path.join(dir, 'Artalk.js'), 'utf8'), css: fs.readFileSync(path.join(dir, 'Artalk.css'), 'utf8')};
}

test('a successful sync replaces both files and follows redirects', async (t) => {
  assert.deepEqual(await sync(t, {'/dist/Artalk.js': [200, 'new js'], '/dist/Artalk.css': [302, '/cdn.css'], '/cdn.css': [200, 'new css']}),
    {code: 0, js: 'new js', css: 'new css'});
});

test('any failed download leaves both existing files untouched', async (t) => {
  assert.deepEqual(await sync(t, {'/dist/Artalk.js': [200, 'new js'], '/dist/Artalk.css': [500, 'broken']}),
    {code: 1, js: 'old js', css: 'old css'});
});

test('the server address is required', async () => {
  const {code, stderr} = await run(script, []);
  assert.equal(code, 1);
  assert.match(stderr, /--server/);
});
