// file: src/app/module/business/dashboard/type.ts
import { BotLevelModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";

export interface BMDashboardGameType {
    id: number,
    botlvl_id: BotLevelModeEnum,
    card: string,
    ago: string,
    players: { name: string, points: number }[]
}
