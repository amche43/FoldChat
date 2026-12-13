/** Host-independent context assembly. Arrays are in chronological order.
 * IDs are stable and globally unique. No UI, persistence or network access. */
export type ContextMode = "current" | "pack" | "parent" | "custom" | "none";
export type Policy = {
    mode: ContextMode;
    ids?: readonly string[];
};
export type Entry = {
    id: string;
    role: "user" | "assistant";
    content: string;
    turn: number | string;
    status?: "complete" | "pending" | "stopped";
};
export type ContextInput = {
    current: readonly Entry[];
    parent?: readonly Entry[];
    packIds?: readonly string[];
    policy: Policy;
    question?: string;
};
export declare function assembleContext(input: ContextInput): {
    messages: {
        role: "assistant" | "user";
        content: string;
    }[];
    sourceIds: string[];
    warnings: string[];
    characters: number;
};
