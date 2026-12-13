import { type Chat, type Pack, type Mark } from "../core/index.js";
import { type Entry, type Policy } from "../context/index.js";
import { type Segment } from "../folding/index.js";
export interface Snapshot {
    version: 1;
    chats: Chat[];
    packs: Pack[];
    marks: Mark[];
    current: string;
}
export type EventName = "open" | "addChat" | "update" | "append" | "pack" | "fold" | "unpack" | "bookmark" | "fork" | "policy";
export interface Event {
    type: EventName;
    current: string;
    chatId: string;
}
export type Listener = (event: Event) => void;
export interface SessionOptions {
    initial: Snapshot | Chat;
    /** Synchronous storage hook. Throw to reject the whole change. */
    persist?: (data: Snapshot) => void;
    onListenerError?: (error: unknown) => void;
}
/** Each view is detached. No shared mutable state between hosts or subscribers. */
export declare function createSession(options: SessionOptions): {
    snapshot: () => Snapshot;
    rows(start?: number, count?: number): Segment[];
    context: (question?: string) => {
        messages: {
            role: "assistant" | "user";
            content: string;
        }[];
        sourceIds: string[];
        warnings: string[];
        characters: number;
    };
    subscribe(fn: Listener): () => void;
    dispose(): void;
    open(id: string): void;
    /** Add an independent conversation without changing the active view. */
    addChat(chat: Chat): string;
    /** Replace accumulated text, not a delta. Only a pending reply can be updated. */
    updateMessage(chatId: string, messageId: string, content: string, status?: "pending" | "complete" | "stopped"): void;
    append(entries: readonly Entry[], chatId?: string): void;
    group(name: string, ids: readonly string[], opts?: {
        packId?: string;
        move?: boolean;
        fold?: boolean;
    }): string;
    fold(id: string, value?: boolean): void;
    unpack(id: string, messageId?: string): void;
    bookmark(messageId: string, options?: {
        block?: number;
        turn?: boolean;
        name?: string;
    }): boolean;
    branch(packId: string, name?: string): string;
    setPolicy(policy: Policy): void;
    find(term: string): {
        chatId: string;
        messageId: string;
        text: string;
        block: number;
        offset: number;
    }[];
    resolve(chatId: string, messageId: string, block?: number, turn?: boolean): {
        chatId: string;
        messageId: string;
        block: number;
        expand: string[];
        matches: string[];
    } | null;
};
export type Session = ReturnType<typeof createSession>;
