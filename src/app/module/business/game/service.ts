import { computed, inject, Service } from "@angular/core";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { BotLevelModeEnum, Game, GameAllowJoinEnum, GameCreateInputDto, GameCreateOutputDto, GameEngine, GameModeEnum, GamePlayAction, GamePlayActionEnum, GameRackIDEnum, GameStateActionCharlestoneInputDto, GameStateOutputDto, GameStatePublicStartInputDto, TileCategoryEnum, TileCategoryEnumAddon, TileEntityGSDto, TileRankEnum, TileTypeEnum, TileTypeEnumAddon } from "@bfw/api-sdk/graphql/endpoints/business";
import { BfwApiSdkError, BfwApiSdkResponse } from "@bfw/api-sdk/core";
import { ContextProfileService } from "@libs/context-profile/service";
import { TileSoundKey, TileSuit, TileTextureRef } from "./type";
import { BMGameRoute } from "./route";
import { ConfService } from "@libs/conf/service";
import { LogService } from "@libs/log/service";
import { I18nService } from "src/app/base/internationalization/service";
import { BMGameState } from "./state/state";
import { BM_GAME_I18N_KEY, TILE_ATLAS_1X_KEY, TILE_ATLAS_2X_KEY } from "./const";
import { TileAtlasSelection } from "./type";
import { FoundationModuleServiceType } from "@libs/foundation/module/type";

@Service({ autoProvided: false })
export class BMGameService implements FoundationModuleServiceType {
    public readonly api = inject(BfwApiService);
    public readonly ctxp = inject(ContextProfileService);


    public readonly route = inject(BMGameRoute);
    public readonly state = inject(BMGameState);

    public readonly conf = inject(ConfService);
    public readonly log = inject(LogService);
    public readonly i18n = inject(I18nService);
    // state

    constructor() {

    }

    /*
    // Component code    
    public async ngAfterViewInit(): Promise<void> {
        await this.startGame();
    }
    */

    public initI18n(): void {
        this.i18n.useModule(BM_GAME_I18N_KEY);
    }
    public setModuleInfo(): void {

    }
    public alterBreadcrumb(): void {

    }

    /* OLDCODE
    public resolveTileSoundKey(tile: TileEntityGSDto): TileSoundKey {
        // category 1 = Suit, 2 = Wind, 3 = Dragon, 4 = Flower, 5 = Joker
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `${tile.rank}-bam` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `${tile.rank}-crack` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `${tile.rank}-dot` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.JOKER) return `joker` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SPRING) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SUMMER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_AUTUMN) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_WINTER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return `east` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return `south` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return `west` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return `north` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return `red` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return `green` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return `soap` as TileSoundKey;


        // Add more specific sounds for winds, dragons if needed. 
        // For now, fallback to generic or throw if the old logic was strict
        // Since old logic threw error for anything not a suit:
        throw new Error(`Unsupported tile sound: ${JSON.stringify(tile)}`);
    }
    OLDCODE */
    /* NEWCODE */
    public resolveTileSoundKey(tile?: TileEntityGSDto): TileSoundKey | undefined {
        if (!tile) return undefined;

        // category 1 = Suit, 2 = Wind, 3 = Dragon, 4 = Flower, 5 = Joker
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `${tile.rank}-bam` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `${tile.rank}-crack` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `${tile.rank}-dot` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.JOKER) return `joker` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SPRING) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_SUMMER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_AUTUMN) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.FLOWER_WINTER) return `flower` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return `east` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return `south` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return `west` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return `north` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return `red` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return `green` as TileSoundKey;
        if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return `soap` as TileSoundKey;

        // Fallback for Joker identified by category
        if ((tile.category as any) === 5 || (tile.category as any as TileCategoryEnumAddon) === TileCategoryEnumAddon.JOKER) {
            return `joker` as TileSoundKey;
        }

        return undefined;
    }
    /* NEWCODE */

    public resolve(tile: TileEntityGSDto, tileDisplayWidth: number): TileTextureRef {
        const atlas = this.selectTileAtlas(tileDisplayWidth);

        return {
            atlasKey: atlas.atlasKey,
            frameKey: `${this.assetBaseName(tile)}${atlas.suffix}.png`,
        };
    }

    private resolveOL(tile: TileEntityGSDto): TileTextureRef {
        const atlas = this.selectTileAtlas();


        return {
            atlasKey: atlas.atlasKey,
            frameKey: `${this.assetBaseName(tile)}${atlas.suffix}.png`,
        };
    }

    // OLDCODE
    /*
    public assetBaseName(tile: TileEntityGSDto): string {
        switch (tile.category as any as TileCategoryEnumAddon) {
            case TileCategoryEnumAddon.SUITED: // Suits
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `bam_${tile.rank}`;
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `char_${tile.rank}`;
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `dot_${tile.rank}`;
                break;
            case TileCategoryEnumAddon.WIND: // Winds
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return "wind_e";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return "wind_s";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return "wind_w";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return "wind_n";
                break;
            case TileCategoryEnumAddon.DRAGON: // Dragons
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return "dragon_red";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return "dragon_green";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return "dragon_white";
                break;
            case TileCategoryEnumAddon.FLOWER: // Flowers
                return `flower_${tile.rank}`;
            case TileCategoryEnumAddon.JOKER: // Jokers
                // There are 8 joker images (joker_1.png to joker_8.png), mapping by rank or just 1
                return `joker_${tile.rank || 1}`;
        }

        throw new Error(`Invalid tile asset data: ${JSON.stringify(tile)}`);
    }
    */
    // NEWCODE
    public assetBaseName(tile: TileEntityGSDto): string {
        if (!tile || tile.category == null) return "";

        switch (tile.category as any as TileCategoryEnumAddon) {
            case TileCategoryEnumAddon.SUITED: // Suits
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.BAM) return `bam_${tile.rank}`;
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.CHAR) return `char_${tile.rank}`;
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DOT) return `dot_${tile.rank}`;
                break;
            case TileCategoryEnumAddon.WIND: // Winds
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_EAST) return "wind_e";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_SOUTH) return "wind_s";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_WEST) return "wind_w";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.WIND_NORTH) return "wind_n";
                break;
            case TileCategoryEnumAddon.DRAGON: // Dragons
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_RED) return "dragon_red";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_GREEN) return "dragon_green";
                if (tile.type as any as TileTypeEnumAddon === TileTypeEnumAddon.DRAGON_WHITE) return "dragon_white";
                break;
            case TileCategoryEnumAddon.FLOWER: // Flowers
                return `flower_${tile.rank}`;
            case TileCategoryEnumAddon.JOKER: // Jokers
                // There are 8 joker images (joker_1.png to joker_8.png), mapping by rank or just 1
                return `joker_${tile.rank || 1}`;
        }

        return "";
    }

    private isMobilePortraitOnly(): boolean {
        const width = window.innerWidth;
        const height = window.innerHeight;

        return width < 640 && height > width;
    }

    public selectTileAtlasNew(tileDisplayWidth = 0): TileAtlasSelection {
        // Use 1x atlas for smaller tiles (like those on mobile devices) to prevent aliasing
        // when downscaling from the large 2x textures. 
        if (tileDisplayWidth > 0 && tileDisplayWidth <= 85) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        if (this.isMobilePortraitOnly()) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
    }
    OLDCODE */
    /* OLDCODE
    // OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile uses the native 84x115 1x atlas for crisp rendering
        if (this.isMobilePortraitOnly() || (tileDisplayWidth > 0 && tileDisplayWidth <= 85)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens use the 2x atlas
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    // OLDCODE
    OLDCODE */
    /* OLDCODE
    private isMobileDevice(): boolean {
        if (typeof window === "undefined") {
            return false;
        }

        const width = window.innerWidth;
        const height = window.innerHeight;

        // Mobile portrait: narrow width (< 640px) and vertical orientation
        const isPhonePortrait = width < 640 && height >= width;

        // Mobile landscape: compact height (<= 520px), phone width (<= 980px), and horizontal orientation
        const isPhoneLandscape = height <= 520 && width <= 980 && width > height;

        return isPhonePortrait || isPhoneLandscape;
    }

    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Mobile devices (both portrait and landscape) use the 84x115 1x atlas
        // for 1:1 pixel fidelity with zero downsampling blur on Retina screens.
        if (this.isMobileDevice()) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // Desktop and tablet screens have larger tile display dimensions and use the 2x atlas (168x230)
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    private isMobilePortrait(): boolean {
        if (typeof window === "undefined") {
            return false;
        }

        const width = window.innerWidth;
        const height = window.innerHeight;

        return width < 640 && height >= width;
    }

    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Only mobile portrait uses the 84x115 1x atlas where tiles are ~32px display width.
        // Mobile landscape (41px+ display width), tablets, and desktops use the 2x atlas (168x230)
        // so tiles remain razor-sharp on 2x and 3x Retina OLED screens.
        if (this.isMobilePortrait() || (tileDisplayWidth > 0 && tileDisplayWidth <= 35)) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    private getPhysicalTileWidth(tileDisplayWidth: number): number {
        const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
        const width = tileDisplayWidth > 0 ? tileDisplayWidth : 33;
        return width * dpr;
    }

    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // When physical display width is near 84px (e.g. 1x screens or 2x phone portrait ~66px),
        // use the 84x115 1x vector-generated atlas for near 1:1 pixel ratio.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For higher resolution displays (tablets, desktops, 3x iPhone Super Retina screens),
        // use the lossless 168x230 2x vector-generated atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // Mobile portrait rack tiles are ~26px display width (physical width 26px to 78px across DPR 1-3).
        // The 50% reduced 1x atlas (42x58px per tile) maps directly to mobile screen sizes near 1:1.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For larger desktop and tablet viewports, use the crisp 168x230 2x vector atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // Mobile portrait rack tiles are ~26-28px display width.
        // The 1x atlas is rendered at exact 28x38px per tile for 1:1 pixel fidelity on mobile portrait.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For larger desktop and tablet viewports, use the crisp 168x230 2x vector atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    /* OLDCODE
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // Mobile portrait rack tiles are ~26-28px CSS display width.
        // On modern phones (DPR 3x), physical screen width is 28 * 3 = 84px.
        // The 1x atlas (84x115px per tile) provides exact 1:1 hardware OLED subpixel mapping.
        if (physicalWidth <= 88) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        // For larger desktop and tablet viewports, use the crisp 168x230 2x vector atlas.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    OLDCODE */
    /* NEWCODE */
    public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        const physicalWidth = this.getPhysicalTileWidth(tileDisplayWidth);
        // For compact 1x screens or small displays (physical width <= 60px), use 1x vector atlas (84x115).
        // For Retina mobile devices (e.g. iPhone 16 Pro at 28px * 3 DPR = 84px physical width) and desktops,
        // use the high-resolution 2x vector atlas (168x230) for maximum line clarity and subpixel contrast.
        if (physicalWidth <= 60) {
            return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
        }

        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    }
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /* NEWCODE */
    /* public selectTileAtlas(tileDisplayWidth = 0): TileAtlasSelection {
        // Use high-resolution 2x atlas across all devices (mobile portrait, landscape, tablet, desktop)
        // for crisp lines, sharp text, and high visual clarity on Retina/OLED screens.
        return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
    } */
    /* NEWCODE */
    /* NEWCODE */

    private selectTileAtlasOLD(tileDisplayWidth = 0): TileAtlasSelection {
        if (tileDisplayWidth >= 48 || window.devicePixelRatio >= 2) {
            return { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" };
        }

        return { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
    }

    private selectTileAtlasW(devicePixelRatio = window.devicePixelRatio): TileAtlasSelection {
        //return  { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" }
        return devicePixelRatio >= 1.25
            ? { atlasKey: TILE_ATLAS_2X_KEY, suffix: "@2x" }
            : { atlasKey: TILE_ATLAS_1X_KEY, suffix: "" };
    }



    // ████ GUARDS ██████████████████████████████████████████████



    // ████ API CALLS ██████████████████████████████████████████████
}