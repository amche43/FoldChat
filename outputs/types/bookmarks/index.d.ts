import { type Chat, type Mark } from "../core/index.js";
export declare function toggle(c: Chat, marks: readonly Mark[], input: {
    id: string;
    messageId: string;
    turn?: boolean;
    block?: number;
    name?: string;
}): {
    marks: Mark[];
    added: boolean;
    bookmark: Mark;
};
