// file: libs/src/foundation/action/const.ts
import { FoundationRouteDefaultParamEnum } from '../route/enum';
import { FoundationActionEnum } from './enum';
import { FoundationActionRouteConfigType } from './type';

/**
 * @FOUNDATION_ACTION_ROUTE_CONFIG
 * the SINGLE source of truth for "is this action routable, and if so what does
 * its route look like" — replaces what used to be three hand synced places
 * (FoundationActionRoute.routable[], .slugOf()'s if-chain, .routesFor()'s
 * if-chain + one xRoutes() method per action) plus the separate
 * FoundationActionSlugEnum.
 *
 * ⚠ absent from this record = not routable = LISTING STATE carried in matrix
 * params on the module's own route (listing, quick-search, column-position, ...)
 * or a record mutation with no url surface of its own (soft-delete, delete, ...)
 *
 * ⚠ `slug` is DERIVED from FoundationActionEnum + FoundationRouteDefaultParamEnum,
 * never a hand typed literal. that is what FoundationActionSlugEnum used to
 * guarantee — rename FoundationActionEnum.UPDATE and every consumer here moves
 * with it, no literal string left behind to drift
 *
 * ⚠ the record-scoped slugs declare :index, a PARAM name, not a column name.
 * what travels in it is whatever the module passed to setSecondaryKey() (or
 * setPrimaryKey(), where the module opts into pk addressing) — CrudState
 * decides which by shape. see libs/src/foundation/route/enum.ts
 */
/**
 * @FOUNDATION_MODULE_ACTION / @FOUNDATION_RECORD_ACTION / @FOUNDATION_LISTING_ACTION
 *
 * Single source of truth for "which category does this action belong to",
 * mirroring the MODULE ACTION / RECORD ACTION / LISTING groupings already
 * declared as section comments on FoundationActionEnum. Consumers that need
 * "does this permission set include ANY action from this category" (e.g.
 * CrudActionState's aggregate hasModuleAction/hasRecordAction gates) should
 * derive from these lists instead of hand-maintaining their own OR-chain,
 * so a new action added to the enum is automatically picked up everywhere
 * it belongs without a second file to remember to update.
 */
export const FOUNDATION_MODULE_ACTION: FoundationActionEnum[] = [
    FoundationActionEnum.CREATE,
    FoundationActionEnum.IMPORT,
    FoundationActionEnum.EXPORT,
    FoundationActionEnum.INSIGHT,
    FoundationActionEnum.MULTI_UPLOAD,
];

export const FOUNDATION_RECORD_ACTION: FoundationActionEnum[] = [
    FoundationActionEnum.RECORD_POSITION,
    FoundationActionEnum.UPDATE,
    FoundationActionEnum.QUICK_UPDATE,
    FoundationActionEnum.VIEW,
    FoundationActionEnum.PRINT,
    FoundationActionEnum.SHARE,
    FoundationActionEnum.DUPLICATE,
    FoundationActionEnum.ACTIVE,
    FoundationActionEnum.INACTIVE,
    FoundationActionEnum.SOFT_DELETE,
    FoundationActionEnum.DELETE,
    FoundationActionEnum.RESTORE,
    FoundationActionEnum.MARK_AS_MAIN,
    FoundationActionEnum.UPLOAD,
    FoundationActionEnum.UPLOAD_DELETE,
    FoundationActionEnum.FILE_RELOCATION,
    FoundationActionEnum.SOFT_REMOVE,
    FoundationActionEnum.REMOVE,
    FoundationActionEnum.RECOVER,
    FoundationActionEnum.SUB_MODULE,
];

export const FOUNDATION_LISTING_ACTION: FoundationActionEnum[] = [
    FoundationActionEnum.LISTING,
    FoundationActionEnum.COLUMN_POSITION,
    FoundationActionEnum.QUICK_SEARCH,
    FoundationActionEnum.DISPLAY_FIELDS,
    FoundationActionEnum.SORT_FIELDS,
    FoundationActionEnum.ALPHA_SORT,
    FoundationActionEnum.ADVANCE_SEARCH,
    FoundationActionEnum.BULK_ACTION,
];

export const FOUNDATION_ACTION_ROUTE_CONFIG: Partial<Record<FoundationActionEnum, FoundationActionRouteConfigType>> = {
    [FoundationActionEnum.CREATE]:          { slug: FoundationActionEnum.CREATE,                                                          labelKey: 'GL.ACTION.CREATE',          aliasSuffix: 'Create' },
    [FoundationActionEnum.MULTI_UPLOAD]:    { slug: FoundationActionEnum.MULTI_UPLOAD,                                                    labelKey: 'GL.ACTION.MULTI_UPLOAD',    aliasSuffix: 'MultiUpload' },
    [FoundationActionEnum.UPDATE]:          { slug: `${FoundationActionEnum.UPDATE}/:${FoundationRouteDefaultParamEnum.INDEX}`,             labelKey: 'GL.ACTION.UPDATE',          aliasSuffix: 'Update' },
    [FoundationActionEnum.VIEW]:            { slug: `${FoundationActionEnum.VIEW}/:${FoundationRouteDefaultParamEnum.INDEX}`,               labelKey: 'GL.ACTION.VIEW',            aliasSuffix: 'View' },
    [FoundationActionEnum.UPLOAD]:          { slug: `${FoundationActionEnum.UPLOAD}/:${FoundationRouteDefaultParamEnum.INDEX}`,             labelKey: 'GL.ACTION.UPLOAD',          aliasSuffix: 'Upload' },
    /**
     * ⚠ UPLOAD_DELETE IS DELIBERATELY ABSENT, which is exactly what this
     * record's own header means by "absent = not routable = a record mutation
     * with no url surface of its own". It is driven by a button inside the open
     * upload dialog, never by a url, so a slug here only generated a route that
     * matched, set crudAction(), opened nothing, and froze the listing
     * (shouldSkipListingLoadForActiveCrudAction() answers true for ANY non-null
     * action). Every module's actionPrivilege() already said so in a comment -
     * `// record mutation, no route` - and this record was the half that
     * disagreed.
     *
     * ⚠ It STAYS in actionPrivilege(), because that is the PERMISSION, not the
     * route: hasUploadDelete() gates the dialog's delete button
     * ([canDeleteExisting]), CrudUploadService.uploadDelete()'s own check, AND
     * the hard-delete file cascade in CrudActionService.deleteRecordUploads(),
     * which answers "nothing to clear" when it is false. Removing it there
     * would silently strand every file blob and thumb on disk - and the api
     * throws on an upload-delete once the row is gone, so that is not
     * recoverable through the app.
     */
    [FoundationActionEnum.FILE_RELOCATION]: { slug: `${FoundationActionEnum.FILE_RELOCATION}/:${FoundationRouteDefaultParamEnum.INDEX}`,    labelKey: 'GL.ACTION.FILE_RELOCATION', aliasSuffix: 'FileRelocation' },
    [FoundationActionEnum.IMPORT]:          { slug: FoundationActionEnum.IMPORT,                                                          labelKey: 'GL.ACTION.IMPORT',          aliasSuffix: 'Import' },
    [FoundationActionEnum.EXPORT]:          { slug: FoundationActionEnum.EXPORT,                                                          labelKey: 'GL.ACTION.EXPORT',          aliasSuffix: 'Export' },
    [FoundationActionEnum.INSIGHT]:         { slug: FoundationActionEnum.INSIGHT,                                                         labelKey: 'GL.ACTION.INSIGHT',         aliasSuffix: 'Insight' },
    [FoundationActionEnum.PRINT]:           { slug: `${FoundationActionEnum.PRINT}/:${FoundationRouteDefaultParamEnum.INDEX}`,              labelKey: 'GL.ACTION.PRINT',           aliasSuffix: 'Print' },
    [FoundationActionEnum.SHARE]:           { slug: `${FoundationActionEnum.SHARE}/:${FoundationRouteDefaultParamEnum.INDEX}`,              labelKey: 'GL.ACTION.SHARE',           aliasSuffix: 'Share' },
    [FoundationActionEnum.DUPLICATE]:       { slug: `${FoundationActionEnum.DUPLICATE}/:${FoundationRouteDefaultParamEnum.INDEX}`,          labelKey: 'GL.ACTION.DUPLICATE',       aliasSuffix: 'Duplicate' },
};
