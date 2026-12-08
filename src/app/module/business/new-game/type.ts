// file: src/app/module/business/new-game/type.ts
import { BotLevelModeEnum, GameAllowJoinEnum, GameCreateInputDto, GameModeEnum } from "@bfw/api-sdk/graphql/endpoints/business";
import { CrudStateMutationUiInputObjType, CrudUiInputInfoType } from "src/app/base/crud/type";

export interface BMNewGameMutationUiInputObjType extends CrudStateMutationUiInputObjType {
    grule_id: CrudUiInputInfoType,
    botlvl_id: CrudUiInputInfoType,
    mode: CrudUiInputInfoType,
    allow_join: CrudUiInputInfoType,
    hint: CrudUiInputInfoType,
    tilest_id: CrudUiInputInfoType
}
export interface BMNewGameMutationFormModelType {
    grule_id: number | null,
    botlvl_id: BotLevelModeEnum,
    mode: GameModeEnum,
    allow_join: GameAllowJoinEnum,
    // flag: ISO datetime when on, null when off
    hint: string | null,
    tilest_id: number
}

export type BMNewGameMutationFormErrorType = Record<keyof BMNewGameMutationFormModelType, string | null>;

// user ids are added by BMNewGameState.createGame(); null hint turns hints off
export type BMNewGameCreateInputType = Omit<GameCreateInputDto, 'owner_u_id' | 'dealer_u_id' | 'current_turn_u_id' | 'hint'> & {
    hint: string | null
};
