const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

const ORIGIN = 'https://blog.example.com';
// vm 里的对象原型不同，比较前转成普通对象
const plain = (value) => JSON.parse(JSON.stringify(value));

function setup({events = true, umami} = {}) {
  const {window, document} = parseHTML(`<!doctype html><html><body>
    <div class="code-toolbar"><pre class="line-numbers language-python"><code>print(1)</code></pre><button class="code-copy"><i></i></button></div>
    <button class="switch-model"></button>
    <button class="wide-toggle" aria-pressed="true"></button>
    <button class="back-top"></button>
    <a id="search" href="javascript:SearchWidget.open()">搜索</a>
    <a id="out" href="https://github.com/halo-dev/halo?token=secret#readme">GitHub</a>
    <a id="inner" href="${ORIGIN}/archives/hello">站内</a>
    <a id="mail" href="mailto:someone@example.com">邮件</a>
    <a id="custom" data-umami-event="sponsor" href="https://afdian.com/a/x">赞助</a>
  </body></html>`);
  const conf = {umami: {events}};
  const win = {MainApp: {conf, useTheme: {getMode: () => 'dark'}}, location: {origin: ORIGIN}, umami};
  const mod = load('src/js/modules/UmamiEvents.js', ['eventFor', 'UmamiEvents'], {window: win, document});
  return {...mod, document, window};
}

test('Umami events map theme buttons and links to event names', () => {
  const {eventFor, document: d} = setup();
  const at = (selector) => plain(eventFor(d.querySelector(selector), ORIGIN));
  assert.deepEqual(at('.code-copy i'), ['code-copy', {lang: 'python'}]);
  assert.deepEqual(at('.switch-model'), ['color-scheme', {mode: 'dark'}]);
  assert.deepEqual(at('.wide-toggle'), ['reading-wide', {wide: true}]);
  assert.deepEqual(at('.back-top'), ['back-top']);
  assert.deepEqual(at('#search'), ['search-open']);
});

test('Umami outbound link events keep only host and path, and skip internal, non-web and custom links', () => {
  const {eventFor, document: d} = setup();
  assert.deepEqual(plain(eventFor(d.querySelector('#out'), ORIGIN)), ['outbound-link', {url: 'github.com/halo-dev/halo'}]);
  assert.equal(eventFor(d.querySelector('#inner'), ORIGIN), null);
  assert.equal(eventFor(d.querySelector('#mail'), ORIGIN), null);
  assert.equal(eventFor(d.querySelector('#custom'), ORIGIN), null);
  assert.equal(eventFor(d.body, ORIGIN), null);
});

test('Umami events send left clicks to the tracker only when enabled', () => {
  const calls = [];
  const umami = {track: (...args) => calls.push(args)};
  const {UmamiEvents, document: d} = setup({umami});
  new UmamiEvents();
  const fire = (el, button = 0) => {
    const event = new (parseHTML('').window.Event)('click', {bubbles: true});
    Object.defineProperty(event, 'button', {value: button});
    el.dispatchEvent(event);
  };
  fire(d.querySelector('#out'));
  fire(d.querySelector('.back-top'));
  fire(d.querySelector('.back-top'), 1);
  assert.deepEqual(plain(calls), [['outbound-link', {url: 'github.com/halo-dev/halo'}], ['back-top']]);
});

test('Umami events add no listener when disabled and ignore a missing tracker', () => {
  const calls = [];
  const off = setup({events: false, umami: {track: (...args) => calls.push(args)}});
  let listeners = 0;
  const realAdd = off.document.addEventListener.bind(off.document);
  off.document.addEventListener = (...args) => {listeners++; realAdd(...args);};
  new off.UmamiEvents();
  assert.equal(listeners, 0);

  const missing = setup({umami: undefined});
  new missing.UmamiEvents();
  assert.doesNotThrow(() => missing.document.querySelector('#out').dispatchEvent(new (parseHTML('').window.Event)('click', {bubbles: true})));
});
