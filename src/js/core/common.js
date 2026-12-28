/**
 * @date: 2024/3/2
 * @author: 小红
 * @fileName: _aside
 * @Description:common
 */
import {useMask, useScrollBehavior} from './_util';
import {useLazyImages, useLoadImage, useProgressiveImages} from './_image';

export default class Common {

  constructor() {
    this.#updateSiteRoutes();

    if(window.MainApp.conf.enable_above && window.MainApp.conf.above_background) this.#loadAboveBackgroundImg(); //第一屏图片预加载

    this.#createSingleAction(); //创建单一行为事件

    if(MainApp.conf.enable_aside && MainApp.conf.enable_webInfo) this.#runDay(); //站点运行时间

    if(MainApp.conf.umami?.enable) this.#fetchUmamiStats(); //Umami 侧栏统计

  }

  // 同时更新桌面和移动侧栏；旧版 Halo 没有 routes 时保留默认入口。
  #updateSiteRoutes() {
    const routes = MainApp.conf.site?.routes;
    if(!routes) return;
    document.querySelectorAll('[data-site-route]').forEach((link) => {
      const route = routes[link.dataset.siteRoute];
      if(typeof route === 'string' && route.trim()) link.setAttribute('href', route);
    });
  }

  // 站点运行时间
  #runDay() {
    const dom = document.querySelector('.main > .aside .aside-webInfo .run-day');

    if(!dom) return;

    const siteDate = new Date(dom.getAttribute('data-date'));

    if(siteDate.toString() === 'Invalid Date') return;

    const currentDate = new Date();

    const date = currentDate.getTime() - siteDate.getTime();

    const day = parseInt((date / (1000 * 24 * 60 * 60)).toString());

    dom.textContent = day + ' 天';
  }

  /**
   * Umami 侧栏统计（分享链接公开 API，无需凭据）
   * 流程: /api/share/{id} 换取 websiteId 与 token → 带 token 请求 /api/websites/{websiteId}/...
   * Umami v2 与 v3 都走这条路；v3 还要求 x-umami-share-context 请求头，v2 会忽略它。
   * 总数按地址、分享 ID 和口径缓存；在线人数是最近 5 分钟的数据，不缓存。
   */
  async #fetchUmamiStats() {
    const conf = MainApp.conf.umami;
    if(!conf.url || !conf.shareId) return;
    if(!document.getElementById('umami-visits') && !document.getElementById('umami-active')) return;

    const base = conf.url.replace(/\/+$/, '');
    const metric = conf.metric === 'visitors' ? 'visitors' : 'pageviews';
    const cacheKey = 'butterfly-umami-data';
    const cacheId = `${base}|${conf.shareId}|${metric}`;
    const cacheMs = (conf.cacheMinutes || 30) * 60 * 1000;

    // 检查缓存；旧版缓存没有 id，会重新请求一次
    let cached = null;
    try {
      const data = JSON.parse(localStorage.getItem(cacheKey));
      if(data?.id === cacheId && Number.isFinite(data.count) && Date.now() - data.time < cacheMs) cached = data.count;
    } catch(e) { /* 缓存无效则继续 */ }

    if(cached !== null) {
      this.#updateVisitsDom(cached, metric);
      if(!conf.showActive) return;
    }

    try {
      const shareRes = await fetch(`${base}/api/share/${encodeURIComponent(conf.shareId)}`);
      if(!shareRes.ok) throw new Error(`分享链接返回 HTTP ${shareRes.status}`);
      const share = await shareRes.json();
      if(!share?.token || !share?.websiteId) throw new Error('分享链接没有返回 token');

      const api = `${base}/api/websites/${encodeURIComponent(share.websiteId)}`;
      const headers = {
        'x-umami-share-token': share.token,
        'x-umami-share-context': '1',
      };
      const tasks = [];
      if(cached === null) tasks.push(this.#loadUmamiTotal(api, headers, metric, cacheKey, cacheId));
      if(conf.showActive) tasks.push(this.#loadUmamiActive(api, headers));

      const results = await Promise.allSettled(tasks);
      results.forEach((result) => {
        if(result.status === 'rejected') console.warn('Umami 统计获取失败:', result.reason?.message);
      });
    } catch(e) {
      console.warn('Umami 统计获取失败:', e.message);
    }
  }

  // 全站累计总数：v3 返回数字，v2 返回 {value, prev}
  async #loadUmamiTotal(api, headers, metric, cacheKey, cacheId) {
    const res = await fetch(`${api}/stats?startAt=0&endAt=${Date.now()}`, {headers});
    if(!res.ok) throw new Error(`统计接口返回 HTTP ${res.status}`);
    const data = await res.json();
    const count = Number(data?.[metric]?.value ?? data?.[metric]);
    if(!Number.isFinite(count)) throw new Error('统计接口没有返回总数');

    // 缓存只是性能优化，存储不可用时仍展示本次取得的总数。
    try {
      localStorage.setItem(cacheKey, JSON.stringify({id: cacheId, count, time: Date.now()}));
    } catch(e) { /* 缓存失败不影响显示 */ }

    this.#updateVisitsDom(count, metric);
  }

  // 当前在线：最近 5 分钟的访客数，返回 {visitors}
  async #loadUmamiActive(api, headers) {
    const res = await fetch(`${api}/active`, {headers});
    if(!res.ok) throw new Error(`在线人数接口返回 HTTP ${res.status}`);
    const data = await res.json();
    const count = Number(data?.visitors ?? data?.x);
    if(!Number.isFinite(count)) throw new Error('在线人数接口没有返回人数');

    const dom = document.getElementById('umami-active');
    if(!dom) return;
    dom.textContent = this.#formatNumber(count) + '人';
    const item = document.getElementById('umami-active-item');
    if(item) item.style.display = '';
  }

  /**
   * 更新 DOM 中的总数显示
   */
  #updateVisitsDom(count, metric) {
    const dom = document.getElementById('umami-visits');
    if(dom) {
      dom.textContent = this.#formatNumber(count) + (metric === 'visitors' ? '人' : '次');
    }
  }

  /**
   * 格式化数字（加千分位）
   */
  #formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * 创建单一行为事件
   */
  #createSingleAction() {
    //图片懒加载（浏览器原生懒加载，支持预览图与失败回退）
    useLazyImages();
    //正文预览图加载后替换为原图
    useProgressiveImages(document.querySelector('article.render'));

    //移动端侧边栏呼出图标
    const sideBar = document.querySelector('.side-bar');
    document.querySelector('.nav a.bars')?.addEventListener('click', (e) => {
      e.preventDefault();
      sideBar?.classList.add('active');
      useMask(() => sideBar?.classList.remove('active'));
    });

    //窄屏展开或收起次要的浮动按钮
    document.querySelector('.more-toggle')?.addEventListener('click', (e) => {
      const expanded = e.currentTarget.parentElement.classList.toggle('is-open');
      e.currentTarget.setAttribute('aria-expanded', String(expanded));
    });

    //移动端侧边栏侧边菜单（事件委托：点击子菜单链接切换父级展开状态）
    document.querySelector('menu.bar')?.addEventListener('click', (e) => {
      const link = e.target.closest('li.child > a.link');
      if(!link) return;
      e.preventDefault();
      link.parentElement.classList.toggle('active');
    });
  }

  //返回顶部
  backTop() {
    window.scrollTo({top: 0, behavior: useScrollBehavior()});
  }

  //第一屏背景：head 中已高优先级预加载；启用预览图时先显示预览图，原图加载完成后替换
  #loadAboveBackgroundImg() {
    const origin = window.MainApp.conf.above_background;
    const preview = window.MainApp.usePreview?.(origin) ?? origin;
    const apply = (src) => {
      const above = document.querySelector('.header > .above');
      if(above) above.style.backgroundImage = `url("${src.replace(/"/g, '%22')}")`;
    };
    const loadOrigin = () => useLoadImage(origin).then(apply).catch(() => {
      console.error('第一屏图片加载失败');
    });

    if(preview === origin) {
      loadOrigin();
      return;
    }
    useLoadImage(preview).then(apply).catch(() => {}).finally(loadOrigin);
  }
}
