// file: src/app/module/business/dashboard/type.ts
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";

// NEWCODE: shared player item type so u_id / seat_id can be matched on join & disconnect
export interface BMDashboardPlayerType {
    u_id?: number;
    seat_id?: number;
    name: string;
    points?: number;
}

// NEWCODE
export type BMDashboardJoinStatusType = 'idle' | 'submitting' | 'pending' | 'declined' | 'error';

export interface BMDashboardGameType {
    id: number,
    keyid?: string,
    botlvl_id: BotLevelModeEnum,
    botlvl_title?: string,
    card: string,
    ago: string,
    // OLDCODE
    // players: { name: string, points?: number }[],
    // NEWCODE
    players: BMDashboardPlayerType[],
    ended?: boolean
}
