// packages/floating-actions/index.ts
function inspect(binding, target, viewport, threshold = 44) {
  if (!binding || !target) return null;
  const height = Math.min(target.bottom, viewport.bottom) - Math.max(target.top, viewport.top);
  const width = Math.min(target.right, viewport.right) - Math.max(target.left, viewport.left);
  if (!(height > 0 && width > 0)) return null;
  const direction = target.bottom - viewport.top < threshold ? "up" : viewport.bottom - target.top < threshold ? "down" : "";
  return { binding, height, width, direction };
}
function swipe(dx, dy, ms) {
  const d = Math.abs(dx);
  if (d < Math.abs(dy) * 1.6 || d < 28 || d < 48 && d / Math.max(1, ms) < 0.5)
    return null;
  return dx < 0 ? "left" : "right";
}
function canAct(binding, token) {
  return !!binding && binding.id === token.id && binding.epoch === token.epoch;
}
function createController() {
  let active = null, epoch = 0;
  function close() {
    active = null;
  }
  return {
    get current() {
      return active;
    },
    open(id, k = 0) {
      if (!id || !Number.isInteger(k) || k < 0) throw Error("Invalid target");
      active = Object.freeze({ id, k, epoch: ++epoch });
      return active;
    },
    close,
    measure(token, rect, view) {
      if (!canAct(active, token)) return null;
      const result = inspect(active, rect, view);
      if (!result) close();
      return result;
    }
  };
}

// packages/dom/index.ts
function attachRail({
  viewport,
  lookup,
  render,
  edge = 28
}) {
  const controller = createController(), scope = new AbortController(), opts = { signal: scope.signal };
  let start;
  let frame = 0;
  function close() {
    start = void 0;
    controller.close();
    render(null);
  }
  function current() {
    const token = controller.current;
    if (!token) return null;
    const el = lookup(token.id);
    if (!el || !viewport.contains(el) || !controller.measure(
      token,
      el.getBoundingClientRect(),
      viewport.getBoundingClientRect()
    )) {
      close();
      return null;
    }
    return token;
  }
  function open(id) {
    if (scope.signal.aborted) return;
    controller.open(id);
    const token = current();
    if (token) render(token);
  }
  function measure() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        current();
      });
  }
  const observer = new ResizeObserver(measure);
  observer.observe(viewport);
  const mutations = new MutationObserver(measure);
  mutations.observe(viewport, { childList: true, subtree: true });
  viewport.addEventListener("scroll", measure, { ...opts, passive: true });
  window.addEventListener("resize", measure, opts);
  viewport.addEventListener(
    "pointerdown",
    (e) => {
      start = void 0;
      if (!e.isPrimary || e.button !== 0 || e.clientX < edge || e.clientX > innerWidth - edge || window.getSelection()?.toString())
        return;
      const el = e.target;
      if (el.closest("button,input,textarea,a,pre,table,[data-no-swipe]"))
        return;
      const id = el.closest("[data-message]")?.dataset.message;
      if (id)
        start = {
          id,
          x: e.clientX,
          y: e.clientY,
          t: e.timeStamp,
          top: viewport.scrollTop,
          pointer: e.pointerId
        };
    },
    opts
  );
  viewport.addEventListener(
    "pointermove",
    (e) => {
      if (!start || start.pointer !== e.pointerId) return;
      const x = Math.abs(e.clientX - start.x), y = Math.abs(e.clientY - start.y);
      if (Math.abs(viewport.scrollTop - start.top) > 4 || y > 10 && x < 1.6 * y) {
        start = void 0;
        return;
      }
      if (x > 10 && x >= 1.6 * y) {
        viewport.setPointerCapture(e.pointerId);
        window.getSelection()?.removeAllRanges();
      }
    },
    opts
  );
  viewport.addEventListener(
    "pointerup",
    (e) => {
      const s = start;
      start = void 0;
      if (!s || s.pointer !== e.pointerId || Math.abs(viewport.scrollTop - s.top) > 4)
        return;
      if (swipe(e.clientX - s.x, e.clientY - s.y, e.timeStamp - s.t) === "left")
        open(s.id);
    },
    opts
  );
  viewport.addEventListener("pointercancel", () => start = void 0, opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") close();
    },
    opts
  );
  return {
    open,
    current,
    close,
    dispose() {
      scope.abort();
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
      close();
    }
  };
}
export {
  attachRail
};
