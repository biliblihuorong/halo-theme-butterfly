const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

test('the more button expands and collapses the floating buttons with matching accessible state', () => {
  const {document, window} = parseHTML(`<!doctype html><html><body>
    <div class="side-btn"><button class="more-toggle" aria-expanded="false"></button></div></body></html>`);
  const MainApp = {conf: {}};
  window.MainApp = MainApp;
  const {Common} = load('src/js/core/common.js', ['Common'], {
    document, window, MainApp, useLazyImages() {}, useProgressiveImages() {},
  });
  new Common();
  const side = document.querySelector('.side-btn');
  const more = document.querySelector('.more-toggle');
  const click = () => more.dispatchEvent(new window.Event('click', {bubbles: true}));

  click();
  assert.equal(side.classList.contains('is-open'), true);
  assert.equal(more.getAttribute('aria-expanded'), 'true');
  click();
  assert.equal(side.classList.contains('is-open'), false);
  assert.equal(more.getAttribute('aria-expanded'), 'false');
});
