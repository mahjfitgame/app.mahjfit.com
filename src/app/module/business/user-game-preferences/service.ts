// file: src/app/module/business/user-game-preferences/service.ts
import { inject, Service } from '@angular/core';
import { UserGamePreferences } from '@bfw/api-sdk/graphql/endpoints/business';
import type {
    UserGamePreferencesCreateInputDto,
    UserGamePreferencesEntity,
} from '@bfw/api-sdk/graphql/endpoints/business';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';

@Service()
export class BMUserGamePreferencesService {
    private readonly api = inject(BfwApiService);

    public async find(userId: number): Promise<UserGamePreferencesEntity | null> {
        this.api.sdk.graphql.initialize(UserGamePreferences);

        const resp = await this.api.sdk.graphql.userGamePreferences.find({
            filter: {
                take: 1,
                withDeleted: false,
                where: [{ u_id: { equal: String(userId) }, deleted: { nulls: true } }],
            },
            selection: { rows: { id: true, keyid: true, tilest_id: true, auto_pick: true, sound_off: true } },
        });
        return (resp.data.rows?.[0] as UserGamePreferencesEntity | undefined) ?? null;
    }

    /** sign in only: creates the default row when the user has none */
    public async checkAndCreate(userId: number): Promise<boolean> {
        if (await this.find(userId)) return true;

        // sdk type has no null hint
        const input = {
            u_id: userId,
            tilest_id: 1,
            auto_pick: null,
            sound_off: null,
        } as unknown as UserGamePreferencesCreateInputDto;

        const created = await this.api.sdk.graphql.userGamePreferences.create({
            input: [input],
            selection: { id: true },
        });
        return !!created.data[0]?.id;
    }
}
