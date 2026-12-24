/**
 * @date: 2024/6/21
 * @author: 小红
 * @fileName: photos
 * @Description: 图库
 */

import AmplifyImg from '../modules/AmplifyImg';
import Pagination from '../modules/Pagination';
import App from '../core/App';

@App([AmplifyImg, Pagination])
class Photos {
  run_active_group() {
    const group = new URLSearchParams(window.location.search).get('group');
    const items = [...document.querySelectorAll('.groups-item')];

    // 第一项是“全部”
    (group ? items.find((item) => item.dataset.group === group) : items[0])?.classList.add('active');
  }
}