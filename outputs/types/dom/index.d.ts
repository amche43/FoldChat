import { type Binding } from "../floating-actions/index.js";
/** A host provides the scroll surface, a stable ID lookup, and a renderer. */
export interface RailOptions {
    viewport: HTMLElement;
    lookup: (id: string) => HTMLElement | null;
    render: (target: Binding | null) => void;
    edge?: number;
}
export declare function attachRail({ viewport, lookup, render, edge, }: RailOptions): {
    open: (id: string) => void;
    current: () => Binding | null;
    close: () => void;
    dispose(): void;
};
