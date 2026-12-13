export type Rect = { top: number; bottom: number; left: number; right: number };
export type Binding = { id: string; k: number; epoch: number };
export function inspect(
  binding: Binding | null,
  target: Rect | undefined,
  viewport: Rect,
  threshold = 44,
) {
  if (!binding || !target) return null;
  const height =
    Math.min(target.bottom, viewport.bottom) -
    Math.max(target.top, viewport.top);
  const width =
    Math.min(target.right, viewport.right) -
    Math.max(target.left, viewport.left);
  if (!(height > 0 && width > 0)) return null;
  const direction =
    target.bottom - viewport.top < threshold
      ? "up"
      : viewport.bottom - target.top < threshold
        ? "down"
        : "";
  return { binding, height, width, direction };
}
export function swipe(dx: number, dy: number, ms: number) {
  const d = Math.abs(dx);
  if (d < Math.abs(dy) * 1.6 || d < 28 || (d < 48 && d / Math.max(1, ms) < 0.5))
    return null;
  return dx < 0 ? "left" : "right";
}
export function canAct(binding: Binding | null, token: Binding) {
  return !!binding && binding.id === token.id && binding.epoch === token.epoch;
}
/** One instance per scroll view. Stale measurements cannot close a later binding. */
export function createController() {
  let active: Binding | null = null,
    epoch = 0;
  function close() {
    active = null;
  }
  return {
    get current() {
      return active;
    },
    open(id: string, k = 0) {
      if (!id || !Number.isInteger(k) || k < 0) throw Error("Invalid target");
      active = Object.freeze({ id, k, epoch: ++epoch });
      return active;
    },
    close,
    measure(token: Binding, rect: Rect | undefined, view: Rect) {
      if (!canAct(active, token)) return null;
      const result = inspect(active, rect, view);
      if (!result) close();
      return result;
    },
  };
}
