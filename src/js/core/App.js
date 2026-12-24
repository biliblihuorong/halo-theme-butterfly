/**
 * @date: 2024/3/30
 * @author: 小红
 * @fileName: App
 * @Description: 注册应用
 */

import {useClearPage} from '../core/_util';
import Message from './_message';
import Theme from './theme';
import Scroll from './scroll';
import Common from './common';
import ReadingLayout from '../modules/ReadingLayout';
import ChineseConversion from '../modules/ChineseConversion';
import CommentShortcut from '../modules/CommentShortcut';
import UmamiEvents from '../modules/UmamiEvents';
/**
 * @desc: 注册应用
 * @returns function(*): *
 * @param modules
 */
export default function App(modules = []) {
  return function(target) {
    Object.assign(window.MainApp, {
      useTheme: new Theme(), //主题
      useCommon: new Common(), // 公用逻辑
      useScroll: new Scroll(), //滚动导航侧边
      useMessage: new Message(), //消息提示
    });

    const ins = new target();

    const fns = Reflect.ownKeys(target.prototype);

    // 单个 run_* 或模块异常只记录自身,不中断后续初始化
    for (let i = 0; i < fns.length; i++) {
      if(!fns[i].startsWith('run_')) continue;
      try {
        ins[fns[i]]();
      } catch(e) {
        console.error(`[${target.name}] ${fns[i]}() 执行失败:`, e);
      }
    }

    const pageModules = [...modules, ReadingLayout, CommentShortcut, ChineseConversion, UmamiEvents];
    for (let i = 0; i < pageModules.length; i++) {
      try {
        const mods = new pageModules[i]();
        window.MainApp.modules[mods.name] = mods;
      } catch(e) {
        console.error(`[${target.name}] 模块 ${pageModules[i].name} 启动失败:`, e);
      }
    }

    useClearPage();

    return ins;
  };
}
