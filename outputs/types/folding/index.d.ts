import { type Chat, type Pack, type Msg } from "../core/index.js";
export type Segment = {
    p?: Pack;
    m: Msg[];
    part: number;
    parts: number;
};
export declare function project(c: Chat, packs: readonly Pack[]): Segment[];
export declare function assign(c: Chat, packs: readonly Pack[], target: Pack, ids: readonly string[], move?: boolean): Pack[];
export declare function remove(packs: readonly Pack[], packId: string, messageId?: string): Pack[];
export declare function setFolded(packs: readonly Pack[], chatId: string, fold: boolean, packId?: string): Pack[];
