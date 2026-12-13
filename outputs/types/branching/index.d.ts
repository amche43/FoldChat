import { type Chat, type Pack } from "../core/index.js";
export declare function siblings(chats: readonly Chat[], pack: Pack): Chat[];
export declare function fork(chats: readonly Chat[], pack: Pack, name?: string): Chat;
export declare function tree(chats: readonly Chat[]): {
    roots: Chat[];
    children: Map<string, Chat[]>;
};
