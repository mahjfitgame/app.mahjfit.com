// file: src/app/base/crud/utility.ts
import { formatDate } from "@angular/common";
import { inject, Service } from "@angular/core";
import {
    CrudFieldFileShapeType,
    CrudFieldInfoType,
    CrudModuleContextType,
    CrudMutationResultType,
} from "@base/crud/type";
import { CRUD_FIELD_FILE_NAME_TRUNCATE, CRUD_FIELD_FILE_SHAPE } from "@base/crud/const";
import type { CrudAffectedDto, FindOperatorDto } from "@bfw/api-sdk/graphql/libs";
import { MatchScalarExpressionEnum } from "@bfw/api-sdk/graphql/libs/crud.enum";
import { SignatureService } from "@libs/signature/service";
import { UrlService } from "@libs/url/service";
import { UiInputFileUtility } from "@base/ui-input/file/utility";
import { UiInputFormUtility } from "@base/ui-input/form/utility";

@Service({ autoProvided: false })
export class CrudUtility {
    private readonly sign = inject(SignatureService);
    private readonly ump = inject(UrlService);
    private readonly fileUtility = inject(UiInputFileUtility);
    public readonly formUtility = inject(UiInputFormUtility);

    // █████ DELEGATED UI INPUT FORM HELPERS (Composition over inheritance) ████
    public isNil(value: unknown): value is null | undefined {
        return this.formUtility.isNil(value);
    }
    public isBlankValue(value: unknown): boolean {
        return this.formUtility.isBlankValue(value);
    }
    public isValidationEmpty(value: unknown): boolean {
        return this.formUtility.isValidationEmpty(value);
    }
    public toStringValue(value: unknown): string {
        return this.formUtility.toStringValue(value);
    }
    public toFiniteNumber(value: unknown): number | null {
        return this.formUtility.toFiniteNumber(value);
    }
    public toValidDate(value: unknown): Date | null {
        return this.formUtility.toValidDate(value);
    }
    public normalizeTimeString(value: unknown): string | null {
        return this.formUtility.normalizeTimeString(value);
    }
    public toArrayValue(value: unknown): any[] {
        return this.formUtility.toArrayValue(value);
    }
    public toJsonValue(value: unknown): unknown {
        return this.formUtility.toJsonValue(value);
    }
    public getByPath(value: unknown, path?: string): unknown {
        return this.formUtility.getByPath(value, path);
    }
    public escapeHtml(value: unknown): string {
        return this.formUtility.escapeHtml(value);
    }
    public isOptionGroup(options: any): boolean {
        return this.formUtility.isOptionGroup(options);
    }
    public isSwitchOptionType(
        option?: any,
    ): option is Record<string, string | number | boolean> & {
        on: string | number | boolean;
        off: string | number | boolean;
    } {
        return this.formUtility.isSwitchOptionType(option);
    }
    public resolveOption(option?: any): any {
        return this.formUtility.resolveOption(option);
    }
    public flatOption(source?: any): Record<string, any> {
        return this.formUtility.flatOption(source);
    }
    public getOptionValues(source?: any): Array<string | number | boolean> {
        return this.formUtility.getOptionValues(source);
    }
    public hasOptionValue(source: any, value: unknown): boolean {
        return this.formUtility.hasOptionValue(source, value);
    }
    public getFirstOptionValue(source?: any): string | number | boolean | null {
        return this.formUtility.getFirstOptionValue(source);
    }
    public parseKey(key: string | number | symbol | boolean): string | number | boolean {
        return this.formUtility.parseKey(key);
    }
    public normalizeOptionValue(value: unknown): unknown {
        return this.formUtility.normalizeOptionValue(value);
    }
    public buildModel(uiInputObj: any, defaults?: Record<string, any>): Record<string, any> {
        return this.formUtility.buildModel(uiInputObj, defaults);
    }

    // █████ ENCRYPTION ████████████████████████████████████████████████
    /**
     * ⚠ PARKED, NOT DEAD. Nothing calls these at runtime right now.
     *
     * They only ever ran behind `apply_enc: true`, and the one field that set
     * it — listing_selected_rows — now carries the SECONDARY key in the clear,
     * because that key is already opaque and needs no alias in front of it.
     * CrudValidation's encIfNeeded / decryptOneSafe / encryptOneSafe all
     * short-circuit on `!fi.apply_enc`, so this whole layer is bypassed.
     *
     * Kept, deliberately and primary-key salted, for the day a field needs
     * primary-key values in the url again. Set apply_enc back to true on that
     * field and this wakes up unchanged.
     *
     * ⚠ the primary key NAME is baked into the salt below — changing which key
     * feeds encId invalidates every alias already handed out in a bookmarked
     * or shared url.
     */

    public encPrimaryKey(
        pk: string,
        context: CrudModuleContextType
    ): string {
        // checking with signature character
        if(this.sign.isEndStableShortAlias(pk)) {
            return pk;
        }

        const primaryKey = context.primaryKey ?? '';
        const prefix = primaryKey + '~crud';

        const salt = this.ump.getRouteBasedModuleAlias(prefix);
        return this.sign.createStableShortAlias(`${salt}~${pk}`);
    }
    public descPrimaryKey(
        alias: string,
        context: CrudModuleContextType,
        rowPkField?: string,
    ): string | null {
        const normalizedAlias = String(alias ?? '').trim();

        if (!normalizedAlias) {
            return null;
        }

        const matchedRow = context.rows.find((row) => {
            const rowPk = context.getRecordPrimaryKeyValue(row, rowPkField);

            if (!rowPk) {
                return false;
            }

            return this.encPrimaryKey(rowPk, context) === normalizedAlias;
        });

        return matchedRow
            ? context.getRecordPrimaryKeyValue(matchedRow, rowPkField)
            : null;
    }
    public descPrimaryKeys(
        aliases: string[] | null | undefined,
        context: CrudModuleContextType,
        rowPkField?: string,
    ): string[] | null {
        if (!aliases || aliases.length === 0) {
            return null;
        }

        const pks = aliases
            .map((alias) => this.descPrimaryKey(alias, context, rowPkField))
            .filter((pk): pk is string => !!pk);

        const uniquePks = [...new Set(pks)];

        return uniquePks.length > 0 ? uniquePks : null;
    }

    // █████ FIND OPERATOR GETTER ████████████████████████████████████████████████
    public getFindOperatorEqual(value: unknown): FindOperatorDto | null {
        const scalar = String(value ?? '').trim();

        return scalar ? { equal: scalar } : null;
    }

    public getFindOperatorLike(value: unknown): FindOperatorDto | null {
        const scalar = String(value ?? '').trim();

        return scalar ? { like: `%${scalar}%` } : null;
    }

    public getFindOperatorInto(value: unknown): FindOperatorDto | null {
        const values = (Array.isArray(value) ? value : [value])
            .map((item) => String(item ?? '').trim())
            .filter(Boolean);

        return values.length ? { into: values } : null;
    }

    public getFindOperatorFlag(
        value: unknown,
        languageCode: string,
    ): FindOperatorDto | null {
        if (value === undefined) return null;
        if (value === null) return { nulls: true };
        if (value === '') return { nulls: false };

        const date = this.toValidDate(value);
        const scalar = date
            ? formatDate(date, 'yyyy-MM-dd', languageCode)
            : String(value).trim();

        return scalar
            ? {
                equal: scalar,
                matchScalar: {
                    fn: MatchScalarExpressionEnum.DATE,
                },
            }
            : null;
    }

    // █████ API MUTATION RESULT ████████████████████████████████████████████████
    /**
     * Decodes the affected-count + snapshot envelope every crud api mutation
     * answers with. The sdk publishes it as one entity-agnostic base class -
     * `CrudAffectedDto` - which update/softDelete/restore/delete extend
     * directly and markAsMain extends through `MarkAsMainOutputDto`, so one
     * decoder covers every entity and every operation.
     *
     * Success is read off `affected`, not the snapshot: a snapshot-only read
     * would report a no-op as a success.
     *
     * A bulk action reports no per-record message - there is no single record
     * for it to be about - so the caller passes `isBulk` and gets the generic
     * `GL.CRUD.SELECTED_RECORD_ACTION.*` fallback from CrudActionService.
     */
    public toAffectedResult(
        data: CrudAffectedDto | null | undefined,
        isBulk: boolean = false,
    ): CrudMutationResultType {
        const succeeded = Number(data?.affected ?? 0) > 0;

        return {
            success: succeeded,
            message: isBulk
                ? undefined
                : succeeded
                    ? data?.snapshot?.success?.[0]
                        ?? data?.snapshot?.message?.[0]
                    : data?.snapshot?.error?.[0]
                        ?? data?.snapshot?.alert?.[0],
        };
    }
    /**
     * Same envelope as toAffectedResult(), for the operations that answer one
     * entry PER INPUT ENTRY rather than one aggregate: uploadDelete is the
     * only one today, because the api maps over its input array.
     *
     * ⚠ EVERY entry must have affected it. A batch where one record's file was
     * already gone is a PARTIAL success, and reporting it as success would
     * leave that file orphaned with nothing on screen saying so — the opposite
     * of what the delete cascade exists for.
     *
     * The message is the first real one the api gave, so a caller still shows
     * the server's own wording rather than a generic fallback.
     */
    public toAffectedResultList(
        data: (CrudAffectedDto | null | undefined)[] | null | undefined,
        isBulk: boolean = false,
    ): CrudMutationResultType {
        const list = data ?? [];
        const succeeded = list.length > 0
            && list.every((one) => Number(one?.affected ?? 0) > 0);

        // the entry that actually failed — one lookup, and it names why
        const failed = list.find((one) => Number(one?.affected ?? 0) === 0);

        return {
            success: succeeded,
            message: isBulk
                ? undefined
                : succeeded
                    ? list[0]?.snapshot?.success?.[0]
                        ?? list[0]?.snapshot?.message?.[0]
                    : failed?.snapshot?.error?.[0]
                        ?? failed?.snapshot?.alert?.[0],
        };
    }

    // █████ FILE FIELD HELPERS ████████████████████████████████████████████████
    /**
     * One url variant of a FILE field, read off the row.
     *
     * [fr_field] names the access-url OBJECT on the row and
     * CRUD_FIELD_FILE_SHAPE names the key each variant lives under, so the
     * sdk's layout is spelled out in one const instead of inline here. The
     * listing takes the default variant (thumb) and has no fallback by design:
     * no thumb means the monogram, never a full-size image in a 40px cell.
     */
    public getFileFieldUrl(
        row: Record<string, any>,
        finfo: CrudFieldInfoType,
        variant: keyof CrudFieldFileShapeType = 'thumb',
    ): string | null {
        const file = this.getByPath(row, finfo.fr_field);
        const url = this.getByPath(file, CRUD_FIELD_FILE_SHAPE[variant]);

        return this.isBlankValue(url) ? null : String(url);
    }
    /**
     * Initials drawn in place of a missing FILE image, from the row field
     * [file.monogram_field] names.
     *
     * ⚠ NOT a copy of ContextProfileState.user_monogram_avatar: its last-resort
     * Math.random() branch would answer differently on every change detection
     * and flicker in a table. No source = '' = the cell draws nothing.
     */
    public getFileFieldMonogram(
        row: Record<string, any>,
        finfo: CrudFieldInfoType,
    ): string {
        const source = this.toStringValue(
            this.getByPath(row, finfo.file?.monogram_field),
        ).trim();

        return this.fileUtility.getInitialsMonogram(source);
    }
    /**
     * Middle-truncated file name for a FILE download cell.
     *
     * The EXTENSION is what tells the user what the file is, so it is never
     * what gets cut - only the base name loses its middle. A name already
     * short enough comes back untouched, and the full name still reaches the
     * user through the cell's tooltip.
     */
    public truncateFileName(value: unknown): string {
        const name = this.toStringValue(value).trim();
        const { head, tail } = CRUD_FIELD_FILE_NAME_TRUNCATE;

        return this.fileUtility.truncateFileName(name, head, tail);
    }

    public requireModuleContext(context?: CrudModuleContextType): CrudModuleContextType {
        if (!context) {
            throw new Error('Crud module context is required when apply_enc is enabled.');
        }

        return context;
    }
}
