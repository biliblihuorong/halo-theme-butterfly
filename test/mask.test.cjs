const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

test('reopening the sidebar mask before it finishes fading keeps it visible and closable', () => {
  const {document, window} = parseHTML('<!doctype html><html><body><div id="Butterfly"></div></body></html>');
  const timers = new Map();
  let nextTimer = 0, closed = 0;
  const {useMask} = load('src/js/core/_util.js', ['useMask'], {
    document, window, requestAnimationFrame: (fn) => fn(),
    setTimeout: (fn) => {timers.set(++nextTimer, fn); return nextTimer;},
    clearTimeout: (id) => timers.delete(id),
  });
  const flush = () => {timers.forEach((fn) => fn()); timers.clear();};
  const mask = () => document.querySelector('.mask');
  const click = () => mask().dispatchEvent(new window.Event('click'));

  useMask(() => closed++);
  click();
  useMask(() => closed++);
  flush();
  assert.equal(mask().style.display, 'block');

  click();
  flush();
  assert.equal(closed, 2);
  assert.equal(mask().style.display, 'none');
});
