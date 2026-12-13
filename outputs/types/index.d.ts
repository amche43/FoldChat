import * as core from "./core/index.js";
import * as folding from "./folding/index.js";
import * as bookmarks from "./bookmarks/index.js";
import * as branching from "./branching/index.js";
import * as navigation from "./navigation/index.js";
import * as floatingActions from "./floating-actions/index.js";
import * as context from "./context/index.js";
export { core, folding, bookmarks, branching, navigation, floatingActions, context, };
export type { Conversation, Message, MessagePack, Bookmark, } from "./core/index.js";
export type { Entry, Policy, ContextInput, ContextMode } from "./context/index.js";
export declare const defaults: Readonly<{
    folding: true;
    bookmarks: true;
    branching: true;
    navigation: true;
    floatingActions: true;
    context: true;
}>;
export type Feature = keyof typeof defaults;
export interface Options {
    features?: Partial<Record<Feature, boolean>>;
    theme?: "inherit" | "light" | "dark";
    platform?: "auto" | "phone" | "tablet" | "desktop";
}
export declare function createFoldChat(options?: Options): Readonly<{
    core: typeof core;
    features: Readonly<Record<"bookmarks" | "branching" | "context" | "floatingActions" | "folding" | "navigation", boolean>>;
    theme: "dark" | "inherit" | "light";
    platform: "auto" | "desktop" | "phone" | "tablet";
    folding: typeof folding | undefined;
    bookmarks: typeof bookmarks | undefined;
    branching: typeof branching | undefined;
    navigation: typeof navigation | undefined;
    floatingActions: typeof floatingActions | undefined;
    context: typeof context | undefined;
}>;
export { createSession, type Session, type SessionOptions, type Snapshot, type Listener, type EventName, } from "./session/index.js";
