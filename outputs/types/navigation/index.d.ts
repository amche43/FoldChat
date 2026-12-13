import type { Chat, Pack, Mark, Msg } from "../core/index.js";
export declare function locate(chats: readonly Chat[], packs: readonly Pack[], target: Pick<Mark, "m" | "c" | "k" | "turn">): {
    chat: Chat;
    message: Msg;
    block: number;
    matches: Msg[];
    expand: string[];
} | null;
export declare function search(chats: readonly Chat[], term: string, role?: "q" | "a" | "both"): {
    c: Chat;
    m: Msg;
    k: number;
    b: string;
    i: number;
}[];
