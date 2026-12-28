const test = require('node:test');
const assert = require('node:assert/strict');
const {parseHTML} = require('linkedom');
const {load} = require('../test-support/load.cjs');

function meta(article) {
  const {document} = parseHTML(`<!doctype html><html><body>
    <p class="wordCount"><span></span></p><p class="clock"><span></span></p>
    <article class="render">${article}</article></body></html>`);
  const {Post} = load('src/js/page/post.js', ['Post'], {document});
  new Post().run_meta();
  return {
    words: document.querySelector('.wordCount > span').textContent,
    clock: document.querySelector('.clock > span').textContent,
    article: document.querySelector('article.render').innerHTML,
  };
}

test('word count takes each Chinese character and each word, not spaces or punctuation', () => {
  assert.equal(meta('<p>安装 Arch Linux，\n   很简单。</p>').words, '字数总计 7 字');
});

test('code blocks are not counted and stay in the article, inline code is counted', () => {
  const f = meta('<p>运行 <code>pnpm</code></p><pre><code>const answer = 42;</code></pre>');
  assert.equal(f.words, '字数总计 3 字');
  assert.match(f.article, /const answer = 42;/);
});

test('reading time is based on counted words and never drops below one minute', () => {
  assert.equal(meta(`<p>${'字'.repeat(1001)}${' '.repeat(3000)}</p>`).clock, '阅读时间 3 分钟');
  assert.equal(meta('<pre>only code</pre>').clock, '阅读时间 1 分钟');
});

test('block boundaries and br separate words while inline elements keep them together', () => {
  assert.equal(meta('<p>Install Arch</p><p>Linux</p>').words, '字数总计 3 字');
  assert.equal(meta('<p>run</p><pre><code>ignored</code></pre><p>next</p>').words, '字数总计 2 字');
  assert.equal(meta('<p>foo<br>bar</p>').words, '字数总计 2 字');
  assert.equal(meta('<p><strong>Re</strong>act</p>').words, '字数总计 1 字');
});

test('shiki-code chrome and noscript are excluded without modifying the article', () => {
  const f = meta('<p>hello</p><shiki-code><div class="header"><span>js</span><button>Copy</button></div><pre><code>let x = 1;</code></pre></shiki-code><noscript><p>fallback text</p></noscript>');
  assert.equal(f.words, '字数总计 1 字');
  assert.match(f.article, /<shiki-code>/);
  assert.match(f.article, /let x = 1;/);
  assert.match(f.article, /fallback text/);
});
