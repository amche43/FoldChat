import {
  createController,
  swipe,
  type Binding,
} from "../floating-actions/index";
/** A host provides the scroll surface, a stable ID lookup, and a renderer. */
export interface RailOptions {
  viewport: HTMLElement;
  lookup: (id: string) => HTMLElement | null;
  render: (target: Binding | null) => void;
  edge?: number;
}
export function attachRail({
  viewport,
  lookup,
  render,
  edge = 28,
}: RailOptions) {
  const controller = createController(),
    scope = new AbortController(),
    opts = { signal: scope.signal };
  let start:
    | {
        x: number;
        y: number;
        t: number;
        top: number;
        id: string;
        pointer: number;
      }
    | undefined;
  let frame = 0;
  function close() {
    start = undefined;
    controller.close();
    render(null);
  }
  function current() {
    const token = controller.current;
    if (!token) return null;
    const el = lookup(token.id);
    if (
      !el ||
      !viewport.contains(el) ||
      !controller.measure(
        token,
        el.getBoundingClientRect(),
        viewport.getBoundingClientRect(),
      )
    ) {
      close();
      return null;
    }
    return token;
  }
  function open(id: string) {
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
      start = undefined;
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        e.clientX < edge ||
        e.clientX > innerWidth - edge ||
        window.getSelection()?.toString()
      )
        return;
      const el = e.target as HTMLElement;
      if (el.closest("button,input,textarea,a,pre,table,[data-no-swipe]"))
        return;
      const id = el.closest<HTMLElement>("[data-message]")?.dataset.message;
      if (id)
        start = {
          id,
          x: e.clientX,
          y: e.clientY,
          t: e.timeStamp,
          top: viewport.scrollTop,
          pointer: e.pointerId,
        };
    },
    opts,
  );
  viewport.addEventListener(
    "pointermove",
    (e) => {
      if (!start || start.pointer !== e.pointerId) return;
      const x = Math.abs(e.clientX - start.x),
        y = Math.abs(e.clientY - start.y);
      if (
        Math.abs(viewport.scrollTop - start.top) > 4 ||
        (y > 10 && x < 1.6 * y)
      ) {
        start = undefined;
        return;
      }
      if (x > 10 && x >= 1.6 * y) {
        viewport.setPointerCapture(e.pointerId);
        window.getSelection()?.removeAllRanges();
      }
    },
    opts,
  );
  viewport.addEventListener(
    "pointerup",
    (e) => {
      const s = start;
      start = undefined;
      if (
        !s ||
        s.pointer !== e.pointerId ||
        Math.abs(viewport.scrollTop - s.top) > 4
      )
        return;
      if (swipe(e.clientX - s.x, e.clientY - s.y, e.timeStamp - s.t) === "left")
        open(s.id);
    },
    opts,
  );
  viewport.addEventListener("pointercancel", () => (start = undefined), opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") close();
    },
    opts,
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
    },
  };
}
