export type Rect = {
    top: number;
    bottom: number;
    left: number;
    right: number;
};
export type Binding = {
    id: string;
    k: number;
    epoch: number;
};
export declare function inspect(binding: Binding | null, target: Rect | undefined, viewport: Rect, threshold?: number): {
    binding: Binding;
    height: number;
    width: number;
    direction: string;
} | null;
export declare function swipe(dx: number, dy: number, ms: number): "left" | "right" | null;
export declare function canAct(binding: Binding | null, token: Binding): boolean;
/** One instance per scroll view. Stale measurements cannot close a later binding. */
export declare function createController(): {
    readonly current: Binding | null;
    open(id: string, k?: number): Binding;
    close: () => void;
    measure(token: Binding, rect: Rect | undefined, view: Rect): {
        binding: Binding;
        height: number;
        width: number;
        direction: string;
    } | null;
};
