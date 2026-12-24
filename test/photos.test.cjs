const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

function active(search) {
  const {document} = parseHTML(`<!doctype html><html><body>
    <a class="groups-item">全部</a><a class="groups-item" data-group="cats">猫</a><a class="groups-item" data-group="dogs">狗</a>
  </body></html>`);
  const {Photos} = load('src/js/page/photos.js', ['Photos'], {document, window: {location: {search}}, URLSearchParams});
  new Photos().run_active_group();
  return Array.from(document.querySelectorAll('.groups-item.active'), (item) => item.textContent);
}

test('photo groups highlight the current group, and "all" on every unfiltered page', () => {
  assert.deepEqual(active(''), ['全部']);
  assert.deepEqual(active('?page=2&size=20'), ['全部']);
  assert.deepEqual(active('?page=2&size=20&group=dogs'), ['狗']);
  assert.deepEqual(active('?group=missing'), []);
});
