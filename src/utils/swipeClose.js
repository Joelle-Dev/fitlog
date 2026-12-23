// 下滑关闭手势：抓住弹层顶部的把手 / 标题下拉，超过阈值即关闭（触屏 / 鼠标都支持）
// 用法：挂在弹层的「内容节点」上（不是 van-popup 组件本身——它的根是 teleport 锚点），
// 值是关闭函数：v-swipe-close="() => show = false"。面板从内容节点向上找 .van-popup / .van-action-sheet
const HANDLE_SELECTOR = '.sheet-handle, .van-action-sheet__header, [data-swipe-handle]';
const CLOSE_DISTANCE = 88;
const CLOSE_VELOCITY = 0.55;

export default {
  mounted(el, binding) {
    const close = typeof binding.value === 'function' ? binding.value : null;
    if (!el || typeof el.querySelector !== 'function') return;
    const panel = el.closest('.van-popup, .van-action-sheet') || el;
    const handle = el.querySelector(HANDLE_SELECTOR) || panel.querySelector(HANDLE_SELECTOR);
    if (!close || !handle || handle === el) return;
    const target = panel;

    handle.style.touchAction = 'none';
    handle.style.cursor = 'grab';

    let dragging = false;
    let startY = 0;
    let dy = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;

    const onDown = (y) => {
      dragging = true;
      startY = y;
      lastY = y;
      lastT = performance.now();
      dy = 0;
      velocity = 0;
      target.style.transition = 'none';
    };
    const onMove = (y) => {
      if (!dragging) return;
      dy = Math.max(0, y - startY);
      const now = performance.now();
      if (now > lastT) velocity = (y - lastY) / (now - lastT);
      lastY = y;
      lastT = now;
      target.style.transform = `translateY(${dy}px)`;
    };
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      target.style.transition = 'transform 0.2s ease';
      target.style.transform = '';
      window.setTimeout(() => {
        target.style.transition = '';
      }, 220);
      if (dy > CLOSE_DISTANCE || velocity > CLOSE_VELOCITY) close();
    };

    handle.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      onDown(e.clientY);
    });
    handle.addEventListener('pointermove', (e) => onMove(e.clientY));
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('pointerleave', finish);
  },
  unmounted(el) {
    const panel = el.closest('.van-popup, .van-action-sheet') || el;
    panel.style.transform = '';
  }
};
