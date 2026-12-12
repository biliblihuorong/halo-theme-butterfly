/**
 * Umami 自定义事件：用一个点击监听记录主题按钮和站外链接，不改动各功能模块。
 * 追踪脚本可以由主题或 Halo 插件加载；访客点击时 window.umami 不存在就什么也不做。
 */

const MAX_VALUE = 500; // Umami 事件数据中字符串的最大长度

export function eventFor(target, origin = window.location.origin) {
  const button = target.closest('.code-copy, .switch-model, .script-toggle, .wide-toggle, .comment-shortcut, .back-top');
  if(button) {
    if(button.matches('.code-copy')) {
      const lang = /(?:^|\s)language-([\w-]+)/.exec(button.closest('.code-toolbar')?.querySelector('pre')?.className ?? '')?.[1];
      return ['code-copy', lang ? {lang} : undefined];
    }
    // 各按钮自身的点击处理先于这里执行，读到的是切换后的状态
    if(button.matches('.switch-model')) return ['color-scheme', {mode: window.MainApp?.useTheme?.getMode?.()}];
    if(button.matches('.script-toggle')) return ['script-toggle'];
    if(button.matches('.wide-toggle')) return ['reading-wide', {wide: button.getAttribute('aria-pressed') === 'true'}];
    if(button.matches('.comment-shortcut')) return ['comment-shortcut'];
    return ['back-top'];
  }

  const link = target.closest('a[href]');
  if(!link || link.hasAttribute('data-umami-event')) return null;
  if(/^javascript:\s*SearchWidget\.open/i.test(link.getAttribute('href'))) return ['search-open'];

  let url;
  try {
    url = new URL(link.href);
  } catch {
    return null;
  }
  if(!/^https?:$/.test(url.protocol) || url.origin === origin) return null;
  // 只记录主机和路径，查询参数可能带有私人信息
  return ['outbound-link', {url: (url.host + url.pathname).slice(0, MAX_VALUE)}];
}

export default class UmamiEvents {
  name = 'umamiEvents';

  constructor() {
    if(!window.MainApp?.conf?.umami?.events) return;

    document.addEventListener('click', (event) => {
      if(event.button !== 0 || typeof event.target?.closest !== 'function') return;
      const tracker = window.umami;
      if(typeof tracker?.track !== 'function') return;
      const result = eventFor(event.target);
      if(!result) return;
      try {
        const [name, data] = result;
        data ? tracker.track(name, data) : tracker.track(name);
      } catch(error) {
        console.warn('[UmamiEvents] track failed:', error.message);
      }
    });
  }
}
