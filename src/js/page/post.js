/**
 * @date: 2024/3/17
 * @author: 小红
 * @fileName: post
 * @Description: 文章
 */

import App from '../core/App';
import codeBlock from '../modules/CodeBlock';
import Render from '../modules/Render';
import AmplifyImg from '../modules/AmplifyImg';
import ArtalkComment from '../modules/ArtalkComment';

// 中日文按字计，其他文字按词计
const WORDS = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[\w\u00c0-\u1fff\uac00-\ud7af]+/g;

@App([Render, codeBlock, AmplifyImg, ArtalkComment])
class Post {
  run_meta() {
    const render = document.querySelector('article.render');
    const wordCount = document.querySelector('.wordCount >  span');
    const clock = document.querySelector('.clock >  span');

    // 关闭文章首屏时 meta 区域不渲染,元素缺失直接跳过,避免中断后续模块注册
    if(!render || !wordCount || !clock) return;

    const text = render.cloneNode(true);
    text.querySelectorAll('pre, script, style').forEach((el) => el.remove());
    const count = text.textContent.match(WORDS)?.length ?? 0;

    wordCount.textContent = `字数总计 ${count} 字`;
    clock.textContent = `阅读时间 ${Math.max(1, Math.ceil(count / 500))} 分钟`;
  }
}
