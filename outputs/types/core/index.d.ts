import type { Policy } from "../context/index.js";
export type Msg = {
    literal?: boolean;
    id: string;
    t: number;
    q: boolean;
    b: string[];
    pending?: boolean;
    stopped?: boolean;
    retry?: string;
};
export type Chat = {
    policy?: Policy;
    folder?: string;
    parent?: string;
    sourcePack?: string;
    sourceTitle?: string;
    id: string;
    name: string;
    m: Msg[];
    draft: string;
    time: number;
    anchor?: [string, number];
};
export type Pack = {
    policy?: Policy;
    draft?: string;
    id: string;
    c: string;
    name: string;
    ids: string[];
    fold: boolean;
};
export type Mark = {
    id: string;
    c: string;
    name: string;
    m: string;
    k: number;
    turn: boolean;
};
export declare const uid: () => `${string}-${string}-${string}-${string}-${string}`;
export declare const make: (t: number, q: boolean, ...b: string[]) => Msg;
export declare const chat: (name: string) => Chat;
import type { Entry } from "../context/index.js";
export type Message = Msg;
export type Conversation = Chat;
export type MessagePack = Pack;
export type Bookmark = Mark;
export declare function toEntry(m: Msg): Entry;
/** Adapter for hosts with their own stable IDs, turn numbers and plain text. */
export declare function fromEntries(id: string, name: string, entries: readonly Entry[]): Chat;
export declare function indexMessages(c: Chat): Map<string, Msg>;
