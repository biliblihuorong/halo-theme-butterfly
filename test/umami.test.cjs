const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {load} = require('../test-support/load.cjs');

const SHARE = {token: 'share-token', websiteId: 'website-id'};

function respondWith({stats = {pageviews: 1234, visitors: 56}, active = {visitors: 3}} = {}) {
  return async (url) => {
    if(url.endsWith('/active')) return {ok: true, json: async () => active};
    if(url.includes('/stats?')) return {ok: true, json: async () => stats};
    return {ok: true, json: async () => SHARE};
  };
}

function fixture({getItem = () => null, setItem, fetch: respond = respondWith(), umami = {}, activeDom = false} = {}) {
  const visits = {textContent: '99次'};
  const active = {textContent: ''};
  const activeItem = {style: {display: 'none'}};
  const requests = [], writes = [], warnings = [];
  const conf = {umami: {enable: true, url: 'https://umami.example.com', shareId: 'public-share', cacheMinutes: 30, metric: 'pageviews', ...umami}};
  const elements = {'umami-visits': visits, ...(activeDom ? {'umami-active': active, 'umami-active-item': activeItem} : {})};
  const {Common} = load('src/js/core/common.js', ['Common'], {
    MainApp: {conf}, window: {MainApp: {conf}},
    document: {querySelector: () => null, getElementById: (id) => elements[id] ?? null},
    localStorage: {getItem, setItem(key, value) {writes.push({key, value}); setItem?.(key, value);}},
    fetch: async (url, options) => {
      requests.push({url, options});
      return respond(url, options);
    },
    useLazyImages() {}, useProgressiveImages() {},
    console: {warn: (...args) => warnings.push(args)},
  });
  new Common();
  return {visits, active, activeItem, requests, writes, warnings};
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('Umami exchanges the share ID for a token and reads website stats with both share headers', async () => {
  const f = fixture();
  await settle();
  assert.equal(f.visits.textContent, '1,234次');
  assert.equal(f.requests.length, 2);
  assert.equal(f.requests[0].url, 'https://umami.example.com/api/share/public-share');
  assert.match(f.requests[1].url, /^https:\/\/umami\.example\.com\/api\/websites\/website-id\/stats\?startAt=0&endAt=\d+$/);
  assert.equal(f.requests[1].options.headers['x-umami-share-token'], 'share-token');
  assert.equal(f.requests[1].options.headers['x-umami-share-context'], '1');
  assert.equal(f.warnings.length, 0);
});

test('Umami reads Umami v2 stats objects through the same flow', async () => {
  const f = fixture({fetch: respondWith({stats: {pageviews: {value: 5678, prev: 0}, visitors: {value: 90, prev: 0}}})});
  await settle();
  assert.equal(f.visits.textContent, '5,678次');
  assert.equal(f.requests.length, 2);
  assert.equal(JSON.parse(f.writes[0].value).count, 5678);
});

test('Umami can show visitors instead of pageviews', async () => {
  const f = fixture({umami: {metric: 'visitors'}});
  await settle();
  assert.equal(f.visits.textContent, '56人');
});

test('Umami tolerates a trailing slash in the instance address', async () => {
  const f = fixture({umami: {url: 'https://umami.example.com/'}});
  await settle();
  assert.equal(f.requests[0].url, 'https://umami.example.com/api/share/public-share');
});

test('Umami displays successful API data even when cache writes are blocked', async () => {
  const f = fixture({setItem() {throw new Error('Storage blocked');}});
  await settle();
  assert.equal(f.visits.textContent, '1,234次');
  assert.equal(f.writes.length, 1);
  assert.equal(f.warnings.length, 0);
});

test('Umami fetches and displays stats when cache reads are blocked', async () => {
  const f = fixture({getItem() {throw new Error('Storage blocked');}});
  await settle();
  assert.equal(f.visits.textContent, '1,234次');
  assert.equal(JSON.parse(f.writes[0].value).count, 1234);
});

test('Umami uses an unexpired cached total for the same address, share ID and metric', async () => {
  const id = 'https://umami.example.com|public-share|pageviews';
  const f = fixture({getItem: () => JSON.stringify({id, count: 4321, time: Date.now()})});
  await settle();
  assert.equal(f.visits.textContent, '4,321次');
  assert.equal(f.requests.length, 0);
  assert.equal(f.writes.length, 0);
});

test('Umami ignores a cached total from another share link or an older cache format', async () => {
  for(const cached of [
    {id: 'https://umami.example.com|old-share|pageviews', count: 1, time: Date.now()},
    {pageviews: 1, time: Date.now()},
  ]) {
    const f = fixture({getItem: () => JSON.stringify(cached)});
    await settle();
    assert.equal(f.visits.textContent, '1,234次');
    assert.equal(f.requests.length, 2);
  }
});

test('Umami shows active visitors without caching them, even when the total is cached', async () => {
  const id = 'https://umami.example.com|public-share|pageviews';
  const f = fixture({umami: {showActive: true}, activeDom: true, getItem: () => JSON.stringify({id, count: 4321, time: Date.now()})});
  await settle();
  assert.equal(f.visits.textContent, '4,321次');
  assert.deepEqual(f.requests.map((r) => r.url), [
    'https://umami.example.com/api/share/public-share',
    'https://umami.example.com/api/websites/website-id/active',
  ]);
  assert.equal(f.active.textContent, '3人');
  assert.equal(f.activeItem.style.display, '');
  assert.equal(f.writes.length, 0);
});

test('Umami keeps the total when only the active visitors request is refused', async () => {
  const base = respondWith();
  const f = fixture({umami: {showActive: true}, activeDom: true, fetch: async (url) => url.endsWith('/active') ? {ok: false, status: 401} : base(url)});
  await settle();
  assert.equal(f.visits.textContent, '1,234次');
  assert.equal(f.activeItem.style.display, 'none');
  assert.equal(f.warnings.length, 1);
});

test('Umami preserves the Halo visit count when the share link fails, with one request and one warning', async () => {
  const f = fixture({fetch() {throw new Error('Network unavailable');}});
  await settle();
  assert.equal(f.visits.textContent, '99次');
  assert.equal(f.requests.length, 1);
  assert.equal(f.writes.length, 0);
  assert.equal(f.warnings.length, 1);
});

test('Umami does not request anything when the page has no sidebar stats', async () => {
  const requests = [];
  const conf = {umami: {enable: true, url: 'https://umami.example.com', shareId: 'public-share'}};
  const {Common} = load('src/js/core/common.js', ['Common'], {
    MainApp: {conf}, window: {MainApp: {conf}},
    document: {querySelector: () => null, getElementById: () => null},
    localStorage: {getItem: () => null, setItem() {}},
    fetch: async (url) => {requests.push(url); return {ok: false};},
    useLazyImages() {}, useProgressiveImages() {},
  });
  new Common();
  await settle();
  assert.equal(requests.length, 0);
});

test('Umami tracker template renders only configured attributes and is included in the page head', () => {
  const root = path.join(__dirname, '..');
  const tracker = fs.readFileSync(path.join(root, 'src/html/views/umami.html'), 'utf8');
  const layout = fs.readFileSync(path.join(root, 'src/html/views/layout.html'), 'utf8');
  const head = layout.slice(layout.indexOf('<head>'), layout.indexOf('</head>'));
  assert.match(head, /th:replace="~\{views\/umami\}"/);
  assert.match(tracker, /umami\?\.tracker_enable == true/);
  for(const name of ['website-id', 'performance', 'exclude-hash', 'exclude-search', 'domains', 'do-not-track']) {
    assert.match(tracker, new RegExp(`th:data-${name}=`), name);
  }
  // 关闭的开关输出 null，Thymeleaf 不渲染该属性；Umami 只把字符串 true 当作开启
  assert.match(tracker, /umami\.performance != false \? 'true' : null/);
});
