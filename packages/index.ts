import * as core from "./core/index";
import * as folding from "./folding/index";
import * as bookmarks from "./bookmarks/index";
import * as branching from "./branching/index";
import * as navigation from "./navigation/index";
import * as floatingActions from "./floating-actions/index";
import * as context from "./context/index";
export {
  core,
  folding,
  bookmarks,
  branching,
  navigation,
  floatingActions,
  context,
};
export type {
  Conversation,
  Message,
  MessagePack,
  Bookmark,
} from "./core/index";
export type { Entry, Policy, ContextInput, ContextMode } from "./context/index";
export const defaults = Object.freeze({
  folding: true,
  bookmarks: true,
  branching: true,
  navigation: true,
  floatingActions: true,
  context: true,
});
export type Feature = keyof typeof defaults;
export interface Options {
  features?: Partial<Record<Feature, boolean>>;
  theme?: "inherit" | "light" | "dark";
  platform?: "auto" | "phone" | "tablet" | "desktop";
}
export function createFoldChat(options: Options = {}) {
  const flags = { ...defaults } as Record<Feature, boolean>;
  for (const name of Object.keys(defaults) as Feature[])
    flags[name] = options.features?.[name] !== false;
  return Object.freeze({
    core,
    features: Object.freeze(flags),
    theme: options.theme ?? "inherit",
    platform: options.platform ?? "auto",
    folding: flags.folding ? folding : undefined,
    bookmarks: flags.bookmarks ? bookmarks : undefined,
    branching: flags.branching ? branching : undefined,
    navigation: flags.navigation ? navigation : undefined,
    floatingActions: flags.floatingActions ? floatingActions : undefined,
    context: flags.context ? context : undefined,
  });
}
export {
  createSession,
  type Session,
  type SessionOptions,
  type Snapshot,
  type Listener,
  type EventName,
} from "./session/index";
