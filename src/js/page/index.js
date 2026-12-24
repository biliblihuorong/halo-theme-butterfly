/**
 * @date: 2023/10/8
 * @author: 小红
 * @fileName: index
 * @Description: 首页
 */
import Typed from 'typed.js';
import App from '../core/App';
import Pagination from '../modules/Pagination';
import {useReducedMotion} from '../core/_util';

@App([Pagination])
class Index {
  /**
   * 打字机
   */
  run_typewriter() {
    if(!document.querySelector('.above-subtitle--text')) return;

    const {typewriter_custom_text, enable_typewriter_random_text, typewriter_random_api, typewriter_api_value_format} = MainApp.conf;

    // 创建打字鸡
    const useTyped = (strings) => {
      // 减少动态效果时直接显示第一条文案，不做打字动画
      if(useReducedMotion()) {
        document.querySelector('.above-subtitle--text').textContent = strings[0] ?? '';
        return;
      }
      new Typed('.above-subtitle--text', {
        strings,
        startDelay: 300,
        typeSpeed: 200,
        loop: true,
        backSpeed: 50,
        // 第三方接口的文案按纯文本显示，避免执行其中的 HTML
        contentType: enable_typewriter_random_text ? null : 'html',
      });
    };

    
    // 随机文字（先按文本接收，能解析成 JSON 则按 JSON 处理，与 $.ajax 行为一致）
    if(enable_typewriter_random_text) {
      fetch(typewriter_random_api)
        .then((res) => {
          if(!res.ok) throw new Error(res.statusText);
          return res.text();
        })
        .then((body) => {
          let response;
          try {
            response = JSON.parse(body);
          } catch(e) {
            response = body;
          }

          // 文本情况
          if(typeof response === 'string') {
            return useTyped([response]);
          }

          if(!typewriter_api_value_format) {
            return useTyped(['随机文案API返回数据格式为JSON，请配置取值格式！']);
          }

          //json 情况
          const text = typewriter_api_value_format.split('.').reduce((o, i) => o?.[i], response);
          useTyped([typeof text === 'string' && text ? text : '随机文案取值失败，请检查取值格式是否正确！']);
        })
        .catch(() => {
          useTyped(['获取随机文案失败，请检查API是否正常！']);
        });
      return;
    }

    // 自定义文字
    let text = typewriter_custom_text.replaceAll('\n', '').split('|&|');

    if(!text || text.toString() === '') {
      text = ['请填写打字文案或者配置随机文案！'];
    }

    // 其他情况
    useTyped(text);
  }
}
