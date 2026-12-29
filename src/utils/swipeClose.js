// 下滑关闭手势：触屏从面板任意位置下拉（内容滚到顶部才接管），鼠标按把手拖动
// 用法：挂在弹层的「内容节点」上（不是 van-popup 组件本身——它的根是 teleport 锚点），
// 值是关闭函数：v-swipe-close="() => show = false"。面板从内容节点向上找 .van-popup / .van-action-sheet
const HANDLE_SELECTOR = '.sheet-handle, .van-action-sheet__header, [data-swipe-handle]';
const TOUCH_SLOP = 5;
const MIN_CLOSE_DISTANCE = 72;
const CLOSE_VELOCITY = 0.5;

const isEditable = (node) =>
  node instanceof Element &&
  !!node.closest('input, textarea, select, [contenteditable="true"], [data-no-swipe]');

const findScrollable = (start, panel) => {
  let node = start instanceof Element ? start : null;
  while (node && node !== panel) {
    const style = window.getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
};

export default {
  mounted(el, binding) {
    const close = typeof binding.value === 'function' ? binding.value : null;
    if (!el || typeof el.querySelector !== 'function') return;
    const panel = el.closest('.van-popup, .van-action-sheet') || el;
    const handle = el.querySelector(HANDLE_SELECTOR) || panel.querySelector(HANDLE_SELECTOR);
    if (!close) return;
    const target = panel;
    const closeDistance = () => Math.max(MIN_CLOSE_DISTANCE, Math.min(120, target.offsetHeight * 0.22));

    let dragging = false;
    let startY = 0;
    let dy = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;
    let resetTimer = 0;

    const clearReset = () => {
      if (resetTimer) {
        window.clearTimeout(resetTimer);
        resetTimer = 0;
      }
    };

    const prepareDrag = (y) => {
      dragging = false;
      startY = y;
      lastY = y;
      lastT = performance.now();
      dy = 0;
      velocity = 0;
      clearReset();
    };

    const moveDrag = (y) => {
      if (!dragging) return;
      dy = Math.max(0, y - startY);
      const now = performance.now();
      if (now > lastT) velocity = (y - lastY) / (now - lastT);
      lastY = y;
      lastT = now;
      target.style.transform = `translateY(${dy}px)`;
    };

    const finishDrag = () => {
      if (!dragging) return;
      dragging = false;
      const shouldClose = dy > closeDistance() || (velocity > CLOSE_VELOCITY && dy > 12);
      clearReset();
      if (shouldClose) {
        target.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)';
        target.style.transform = 'translateY(100%)';
        close();
        resetTimer = window.setTimeout(() => {
          target.style.transition = '';
          target.style.transform = '';
          resetTimer = 0;
        }, 320);
      } else if (dy > 0) {
        target.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)';
        target.style.transform = 'translateY(0)';
        resetTimer = window.setTimeout(() => {
          target.style.transition = '';
          target.style.transform = '';
          resetTimer = 0;
        }, 240);
      } else {
        target.style.transition = '';
        target.style.transform = '';
      }
    };

    // ---- 触屏：整块面板可下拉，内容可滚动时先让内容自己滚 ----
    let touchMode = null; // null 未定 | 'drag' | 'ignore'
    let touchX = 0;
    let scrollEl = null;

    const onTouchStart = (e) => {
      if (e.touches.length !== 1 || isEditable(e.target)) {
        touchMode = 'ignore';
        return;
      }
      const t = e.touches[0];
      touchX = t.clientX;
      scrollEl = findScrollable(e.target, target);
      touchMode = null;
      dragging = false;
      startY = t.clientY;
      lastY = t.clientY;
      lastT = performance.now();
      dy = 0;
      velocity = 0;
    };

    const onTouchMove = (e) => {
      if (touchMode === 'ignore' || !e.touches.length) return;
      const t = e.touches[0];
      const dx = t.clientX - touchX;
      const rawDy = t.clientY - startY;
      if (touchMode === null) {
        if (Math.abs(rawDy) < TOUCH_SLOP && Math.abs(dx) < TOUCH_SLOP) return;
        const atTop = !scrollEl || scrollEl.scrollTop <= 0;
        if (rawDy > 0 && rawDy > Math.abs(dx) && atTop) {
          touchMode = 'drag';
          dragging = true;
          clearReset();
          target.style.transition = 'none';
        } else {
          touchMode = 'ignore';
          return;
        }
      }
      if (touchMode === 'drag') {
        if (e.cancelable) e.preventDefault();
        moveDrag(t.clientY);
      }
    };

    const onTouchEnd = () => {
      if (touchMode === 'drag') finishDrag();
      touchMode = null;
      scrollEl = null;
    };

    // ---- 鼠标：只有把手响应，用 pointer capture 避免移出后断掉 ----
    let mouseDown = false;

    const onPointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      mouseDown = true;
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch { /* noop */ }
      }
      prepareDrag(e.clientY);
      target.style.transition = 'none';
      dragging = true;
    };

    const onPointerMove = (e) => {
      if (!mouseDown || e.pointerType !== 'mouse') return;
      moveDrag(e.clientY);
    };

    const onPointerUp = (e) => {
      if (!mouseDown || e.pointerType !== 'mouse') return;
      mouseDown = false;
      finishDrag();
    };

    target.addEventListener('touchstart', onTouchStart, { passive: true });
    target.addEventListener('touchmove', onTouchMove, { passive: false });
    target.addEventListener('touchend', onTouchEnd);
    target.addEventListener('touchcancel', onTouchEnd);

    if (handle) {
      handle.style.cursor = 'grab';
      handle.addEventListener('pointerdown', onPointerDown);
      handle.addEventListener('pointermove', onPointerMove);
      handle.addEventListener('pointerup', onPointerUp);
      handle.addEventListener('pointercancel', onPointerUp);
    }

    el.__swipeCloseCleanup = () => {
      clearReset();
      target.removeEventListener('touchstart', onTouchStart);
      target.removeEventListener('touchmove', onTouchMove);
      target.removeEventListener('touchend', onTouchEnd);
      target.removeEventListener('touchcancel', onTouchEnd);
      if (handle) {
        handle.removeEventListener('pointerdown', onPointerDown);
        handle.removeEventListener('pointermove', onPointerMove);
        handle.removeEventListener('pointerup', onPointerUp);
        handle.removeEventListener('pointercancel', onPointerUp);
      }
    };
  },
  unmounted(el) {
    const panel = el.closest('.van-popup, .van-action-sheet') || el;
    if (el.__swipeCloseCleanup) {
      el.__swipeCloseCleanup();
      delete el.__swipeCloseCleanup;
    }
    panel.style.transform = '';
    panel.style.transition = '';
  }
};
