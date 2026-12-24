const test = require('node:test');
const assert = require('node:assert/strict');
const {load} = require('../test-support/load.cjs');

test('a module that fails to start does not stop the ones after it', () => {
  const errors = [];
  const window = {MainApp: {modules: {}}};
  const named = (name) => class {name = name;};
  const {App} = load('src/js/core/App.js', ['App'], {
    window, console: {error: (...args) => errors.push(args)},
    Theme: class {}, Common: class {}, Scroll: class {}, Message: class {}, useClearPage() {},
    ReadingLayout: named('readingLayout'), CommentShortcut: named('commentShortcut'),
    ChineseConversion: named('ChineseConversion'), UmamiEvents: named('umamiEvents'),
  });
  class Broken {constructor() {throw new Error('ResizeObserver is not defined');}}

  App([Broken, named('codeBlock')])(class Post {});

  assert.deepEqual(Object.keys(window.MainApp.modules), ['codeBlock', 'readingLayout', 'commentShortcut', 'ChineseConversion', 'umamiEvents']);
  assert.equal(errors.length, 1);
  assert.match(String(errors[0]), /ResizeObserver is not defined/);
});
