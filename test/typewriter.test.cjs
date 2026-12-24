const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

// 使用真实的 typed.js（只加快速度）：它默认把文案当作 HTML 插入页面
async function type(t, conf, body) {
  const {window, document} = parseHTML('<!doctype html><html><head></head><body><span class="above-subtitle--text"></span></body></html>');
  Object.assign(globalThis, {window, document});
  const Typed = require('typed.js');
  const typed = new Promise((resolve) => {
    class FastTyped extends Typed {
      constructor(selector, options) {
        super(selector, {...options, startDelay: 0, typeSpeed: 1, onStringTyped: () => resolve(document.querySelector(selector))});
        t.after(() => this.destroy());
      }
    }
    const {Index} = load('src/js/page/index.js', ['Index'], {
      document, MainApp: {conf}, Typed: FastTyped, useReducedMotion: () => false,
      fetch: async () => ({ok: true, text: async () => body}),
    });
    new Index().run_typewriter();
  });
  return typed;
}

const HTML = '<img src=x onerror=alert(1)>';

for(const [name, body, format] of [['text', HTML, ''], ['JSON', JSON.stringify({data: {text: HTML}}), 'data.text']]) {
  test(`${name} from the random text API is typed as plain text`, async (t) => {
    const target = await type(t, {enable_typewriter_random_text: true, typewriter_random_api: 'https://api.example.com', typewriter_api_value_format: format}, body);
    assert.equal(target.querySelectorAll('img').length, 0);
    assert.equal(target.textContent, HTML);
  });
}

test('custom text written by the site owner may still contain HTML', async (t) => {
  const target = await type(t, {typewriter_custom_text: '<b>你好</b>'});
  assert.equal(target.querySelector('b').textContent, '你好');
});
