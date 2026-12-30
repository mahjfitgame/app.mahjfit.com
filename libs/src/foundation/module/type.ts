// file: libs/src/foundation/module/type.ts
import { Signal, Type } from "@angular/core";
import {
    ActivatedRouteSnapshot,
    CanActivateChildFn,
    CanActivateFn,
    CanDeactivateFn,
    CanMatchFn,
    Data,
    ResolveData,
    Route,
    RouterStateSnapshot,
} from "@angular/router";
import { FoundationAreaEnum } from "../enum";
import { FoundationActionEnum } from "../action/enum";
import { FoundationNavPositionEnum } from "../nav/enum";
import { SignalStateService } from "@libs/signal-state/service";
import { ConfService } from "@libs/conf/service";
import { ContextProfileService } from "@libs/context-profile/service";
import { LogService } from "@libs/log/service";
import { BfwApiService } from "@libs/third-party-apis/bfw-api/service";
import { GlobalProgressBarService } from "src/app/base/global-progress-bar/service";
/* NEWCODE */
import { OnPageSeoType } from "@libs/web-page/on-page-seo/type";
/* NEWCODE */

/**
 * █████████████████████████████████████████████████████████████
 * █ ROUTE █████████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████
**/
/**
 * @FoundationModuleRouteType
 * the STATIC side of a *Route class, what a registry consumes
 *
 * ⚠ there is no routes() any more. a module does not know its own path, the
 * builder assembles it from rows
 *
 * ⚠ NEVER write `class GeoRoute implements FoundationModuleRouteType`.
 * typescript's `implements` checks the INSTANCE side and every member here is
 * static, so the class would be reported as missing all of them (TS2420). the
 * static shape is checked where it is used instead: assigning the class value
 * into FoundationAreaRegistryType in the area registry, which is what raises
 * TS2418 the moment a *Route class drifts from this shape
 *
 * ⚠ the INSTANCE side has no interface, on purpose. it used to, and every leaf
 * module carried `implements FoundationModuleRouteInstanceType` — dropped
 * because the two cannot be one type and the instance half was enforcing DI
 * that most modules never read:
 *
 *   - the two describe DIFFERENT OBJECTS, the constructor and the instance, so
 *     no single interface serves both call sites. statics folded into an
 *     implemented interface break every `implements` (TS2420), instance members
 *     folded in here break every registry entry (TS2418)
 *   - a `new (): { url, router }` construct signature does not rescue it: the
 *     registry is a SUPERSET of the instantiated modules. group and area routes
 *     (GeoRoute, OnboardingRoute, AuthAreaRoute, ...) are pure static holders
 *     that DI never constructs, so any instance requirement fails them
 *
 * a *Route class now injects only the DI it actually consumes, the way CrudRoute
 * always has: `url` where param getters read the URL back, `router` where a
 * sibling service reaches through it to navigate
 */
export interface FoundationModuleRouteType {
    /**
     * = mod_regisyry_index
     *
     * ⚠ A PUBLISHED CONTRACT. it becomes a row value, so renaming it is a
     * migration. SCREAMING_SNAKE, unique within its area
     */
    registryKey: string;

    /** = mod_ararea_id. also decides route ownership: a foreign area's module is nav only */
    area: FoundationAreaEnum;

    /**
     * THE ONE action list this module declares — the SOURCE definition() and
     * nav() read, which either may derive from rather than pass through.
     *
     * ⚠ NOT the effective answer. that is always
     * definition().actions ∩ nav().actions — never this method.
     *
     * ⚠ part of the static shape, so a registry entry that drops it fails to
     * compile (TS2418). the base supplies `[]`, so every subclass satisfies it.
     */
    actionPrivilege(): FoundationActionEnum[];

    /** :frk -> FK field this module can be scoped by. the base supplies `{}` */
    subModule(): FoundationModuleSubModuleType;

    /** CODE OWNED, camelCase */
    definition(): FoundationModuleRouteDefinitionType;

    /**
     * DATA OWNED, snake_case. ⚠ THE SEAM, later an api returns this shape
     *
     * ⚠ named nav() but it is NOT menu-only. url_slug, parent_key,
     * default_child_key and active drive ROUTE GENERATION in
     * FoundationAreaBuilder — a hidden module renders in no menu and still
     * needs this. never skip it because "this module is not in a menu"
     */
    nav(): FoundationModuleRouteNavType;

    /** Rule 6 snapshot, delegates to FoundationAreaBuilder.effectiveActions() */
    hasPermittedAction(action: FoundationActionEnum): boolean;

    /** resolved from FoundationModulePath after the build */
    absolutePath(): string;
    absolutePathArr(): string[];

    /** shared implementation used by a child route's explicit named action paths */
    absolutePathAction(
        action: FoundationActionEnum,
        params?: Record<string, string | number>,
    ): string;
    absolutePathActionArr(
        action: FoundationActionEnum,
        params?: Record<string, string | number>,
    ): string[];

    /** …/<action>/:index - fills :index, so no caller writes the placeholder object */
    absolutePathActionIndex(action: FoundationActionEnum, index: string | number): string;
    absolutePathActionIndexArr(action: FoundationActionEnum, index: string | number): string[];

    /** …/sub/:frk/:frv - frv passed raw, encoded by FoundationModulePath */
    absolutePathSubModule(frk: string, frv: string | number): string;
    absolutePathSubModuleArr(frk: string, frv: string | number): string[];
}

/**
 * @FoundationModuleSubModuleType
 * :frk -> the FK field it scopes, e.g. { apiauth: 'apiau_id' }. {} = not a sub-module
 */
export type FoundationModuleSubModuleType = Record<string, string>;

// ████ ROUTE NAV TYPE ██████████████████████████████████████████████
// ⚠ moved here from libs/src/foundation/module/nav.ts and renamed from
// FoundationModuleNavRowType, so every type a *Route class returns lives in one
// file. its accessor went from row() to nav() in the same change.
//
// ⚠ the "row" it describes has NOT changed meaning: this is still one record of
// te_access_area_navigation, and FoundationNavNodeType still extends it.

/**
 * @FoundationModuleRouteNavType
 * ONE row of te_access_area_navigation, joined to its te_authorisation_module
 *
 * deliberately shaped so the array a *Route class returns today and the array
 * an api returns later are the same type, with no mapping layer between them
 *
 * ⚠ snake_case (Rule 8), because this is an api payload shape. everything the
 * code owns stays camelCase
 *
 * ⚠ no `url` field, here or from an api. a url is RESOLVED from the row tree,
 * never declared, which is what stops a stale row rendering a dead link
 */
export interface FoundationModuleRouteNavType {
    /** = mod_regisyry_index, the code ⟷ db join key */
    registry_key: string;

    /** = acar_id */
    area_key: FoundationAreaEnum;

    /**
     * = parent_id, expressed as the parent's registry_key because code has no
     * row ids. null = top level, which only an area's own route should be
     *
     * ⚠ the ONLY source of hierarchy. a module never declares its own children:
     * re-parenting must be a data change, not a code change
     */
    parent_key: string | null;

    /** = url_slug, the route's `path` segment. '' = adds no url level */
    url_slug: string;

    /** = label. a GL.* key (Rule 4) or a literal */
    label: string;

    /** = icon */
    icon: string;

    /** = sort_order, within its own level only. spaced by 10 */
    sort_order: number;

    /**
     * = hidden. routed, but kept out of every menu
     *
     * ⚠ TRANSPARENT, not absent: the children rise to the level above. every
     * area row is hidden, so burying them would empty every menu
     */
    hidden?: boolean;

    /** = no_header_footer. page renders edge to edge, no area header/footer */
    no_header_footer?: boolean;

    /** = active. a false row is dropped entirely, no route and no menu entry */
    active?: boolean;

    /**
     * = defaultChildId. the child this node redirects to when hit bare,
     * /private -> /private/dashboard
     *
     * ⚠ parent_key CANNOT do this. they answer different questions:
     *   parent_key        "who is above me"
     *   default_child_key "which of my children is my landing page"
     * every child of an area names it as parent, so nothing in parent_key says
     * which one /private should show
     */
    default_child_key?: string | null;

    /**
     * = nav_position. WHICH menu(s) this node renders in. absent = START
     *
     * ⚠ INHERITED. declared once on a grouping row and every descendant
     * follows, because the builder carries the list down the walk
     *
     * ⚠ AN ARRAY. one entry can render in several menus at once, e.g.
     * [START, BOTTOM] puts it in the sidebar AND the footer bar from one row
     */
    nav_position?: FoundationNavPositionEnum[];

    /**
     * = te_user_authorisation_policy ⋈ te_authorisation_module_action
     * what this USER may do. Required and always intersected with
     * definition().actions; an empty array denies every action.
     *
     * ⚠ never a literal list. it comes from this.actionPrivilege() — either
     * passed straight through, or DERIVED from it via a local const:
     *
     *     const actions = this.actionPrivilege().filter(...);
     *
     * ⚠ which is why no consumer may read actionPrivilege() in place of this
     * field. this is the slot an api will fill once nav rows come from the
     * server, at which point it stops relating to actionPrivilege() at all.
     */
    actions: FoundationActionEnum[];

    // PRESENTATION ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    // no column yet, add one if it ever matters
    hint?: string;
    divider?: boolean;
    css_class?: string;
}

// ████ ROUTE DEFINITION TYPE ███████████████████████████████████████
// ⚠ moved here from libs/src/foundation/module/definition.ts and renamed from
// FoundationModuleDefinitionType: it is the return type of one member of
// FoundationModuleRouteType and has no other consumer, so a file of its own was
// a hop with nothing in it. the Route prefix now matches every sibling type
// declared here.

/**
 * @FoundationModuleRouteDefinitionType
 * the CODE OWNED half of a module (Rule 6)
 *
 * the component it lazy loads, the guards that gate it, the actions it actually
 * implements. nothing here can ever come from an api, and nothing an api sends
 * can add to it
 *
 * ⚠ camelCase, unlike FoundationModuleRouteNavType which is snake_case (Rule 8)
 * the casing is the tell: camel means we own it, snake means it arrived as data
 */
export interface FoundationModuleRouteDefinitionType {
    /** = mod_regisyry_index, repeated here so the definition is self describing */
    registryKey: string;

    /**
     * absent = a GROUP: it renders as a menu panel and a componentless route,
     * never as a link. derived into `routable`, never declared
     */
    component?: () => Promise<Type<unknown>>;

    canMatch?: CanMatchFn[];
    canActivate?: CanActivateFn[];
    canActivateChild?: CanActivateChildFn[];
    canDeactivate?: CanDeactivateFn<unknown>[];

    /**
     * what this module cannot compose the page without — see
     * FoundationModuleRouteResolveType below
     *
     * ⚠ navigation WAITS on it, so it is not the place for a lookup bag. that is
     * a resource() in state.ts, which lets the page paint and fills in after
     *
     * ⚠ never hand written. always `resolve: this.resolve()` so the payload keeps
     * landing under FoundationModuleRoute.resolvedKey and read() can find it
     *
     * ⚠ a PASS THROUGH GROUP (url_slug '' + no component) cannot carry one: the
     * builder splices its children into the parent and the group's own route is
     * never emitted, so the resolver would never run. FoundationAreaBuilder
     * dev-errors on it
     */
    resolve?: FoundationModuleRouteResolveType;

    /** breadcrumb alias, kept out of the row because xng-breadcrumb is a code concern */
    breadcrumbAlias?: string;

    /* NEWCODE: i18n key for the browser tab / search result title, when it should differ from the menu label */
    pageTitle?: string;
    /* NEWCODE */

    /* NEWCODE: Optional SEO metadata for public pages */
    isPublic?: boolean;
    seo?: OnPageSeoType;
    /* NEWCODE */

    /**
     * what this module CAN do
     *
     * ⚠ AUTHORITATIVE (Rule 6). an api's action list is filtered against this,
     * so a policy row can never expose a capability that has no implementation
     * see FoundationAreaBuilder.effectiveActions()
     *
     * ⚠ never a literal list. it comes from this.actionPrivilege() — either
     * passed straight through, or DERIVED from it via a local const. that
     * method is the module's single declaration; this field and nav().actions
     * are two independently readable lists that may differ, which is why no
     * consumer may read actionPrivilege() in place of either.
     */
    actions: FoundationActionEnum[];

    // ANGULAR PASS THROUGH ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    // typed straight off Route[...] rather than copied, so this stays exact
    // even if angular's own Route shape changes
    //
    // ⚠ `path`, `pathMatch`, `children` and `data` are NOT here, on purpose:
    // FoundationAreaBuilder derives path/children from the nav row tree and
    // data.title/data.breadcrumb from row.label — a module fighting the
    // builder for those breaks url generation or the breadcrumb silently.
    //
    // ⚠ `redirectTo` is ALSO deliberately not here. angular rejects a route
    // that carries both redirectTo and canMatch/canActivate (NG04014,
    // "redirects happen before guards are executed") — and the builder
    // ALWAYS attaches canMatch/canActivate (defaulted to `[]`, still truthy)
    // to every route it emits, so a definition-level redirectTo would throw
    // at bootstrap 100% of the time, not just sometimes. a module-level
    // redirect already has a real mechanism: nav().default_child_key. use
    // that instead
    //
    // everything else Route allows is free for a module to set

    /** = Route.title. this app resolves the tab title via data.title + WebPageTitleStrategy, not this — set it only for angular internals that read Route.title directly */
    title?: Route['title'];
    /** = Route.matcher. mutually exclusive with path at the angular level, and path is builder owned — use only on a module the builder never gives a url_slug */
    matcher?: Route['matcher'];
    /** = Route.outlet */
    outlet?: Route['outlet'];
    /** = Route.loadChildren, for a leaf mounting an externally owned sub router instead of nav-row children */
    loadChildren?: Route['loadChildren'];
    /** = Route.runGuardsAndResolvers */
    runGuardsAndResolvers?: Route['runGuardsAndResolvers'];
    /** = Route.providers, route scoped DI */
    providers?: Route['providers'];
}

// ████ ROUTE RESOLVE TYPES █████████████████████████████████████████
// What definition().resolve carries, and what fills it. The implementation is
// FoundationModuleRoute (module/route.ts) — these are only its shapes, kept here
// so every type a *Route class touches lives in one file.

/**
 * @FoundationModuleRouteResolveType
 * key => ResolveFn, exactly angular's ResolveData
 *
 * ⚠ aliased rather than used raw so definition() reads like the rest of the
 * contract, and so there is ONE name to narrow if the shape ever needs to forbid
 * angular's deprecated class-resolver form
 *
 * ⚠ in practice this holds exactly ONE key, FoundationModuleRoute.resolvedKey.
 * a module resolves ONE object and names its shape once in its own type.ts,
 * which is what keeps read() a single typed accessor instead of a lookup per
 * field
 */
export type FoundationModuleRouteResolveType = ResolveData;

/**
 * @FoundationModuleRouteLoaderType
 * a module's resolve payload loader, what required() and optional() wrap
 *
 * ⚠ runs in the ROUTE injector, NOT the routed component's. anything in that
 * component's `providers` — every *_PROVIDER, so every module State and Service
 * — is out of scope here. load through root services (BfwApiService,
 * ContextProfileService) and read the answer back with routeResolvedSignal()
 *
 * ⚠ async is fine, the router awaits it. but a promise gets NO cancellation:
 * navigating away abandons the navigation and leaves the request running
 */
export type FoundationModuleRouteLoaderType<T> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
) => Promise<T> | T;

// ████ ROUTE DATA TYPES ████████████████████████████████████████████
// The shape a route's `data` is expected to carry. `Data` in @angular/router is
// a type alias, not an interface, so declaration merging is unavailable and a
// route's `data` stays loosely typed at the definition site — consumers cast to
// FoundationModuleRouteDataType when reading it (UrlState.routeData,
// WebPageTitleStrategy).
//
// ⚠ moved here from libs/src/url/type.ts: route data is a module concern, and
// the builder is the only thing that writes it now.

export interface FoundationModuleRouteBreadcrumbType {
    label?: string;
    alias?: string;
    /** ⚠ derived by the builder as !definition.component — a group is not a link */
    disable?: boolean;
    skip?: boolean;
    info?: { icon?: string; iconOnly?: boolean };
    routeInterceptor?: (
        routeLink: unknown[] | null,
        breadcrumb: FoundationModuleRouteBreadcrumbType,
    ) => unknown[] | null;
}

/** declared and unconsumed, the attachment point for te_user_authorisation_policy (Rule 3) */
export interface FoundationModuleRouteAccessType {
    roles: string[];
}

export interface FoundationModuleRouteDataType extends Data {
    breadcrumb?: FoundationModuleRouteBreadcrumbType;
    access?: FoundationModuleRouteAccessType;
    /* NEWCODE */
    isPublic?: boolean;
    seo?: OnPageSeoType;
    /* NEWCODE */

    /**
     * Browser tab title for this route, resolved by WebPageTitleStrategy.
     *
     * Takes EITHER a GL.* key or a plain literal. The service runs it through
     * transloco, which returns anything it cannot resolve unchanged.
     *
     * Prefer a GL.* key, and it must be a GL.* key never a module key: the
     * title is set BEFORE the routed component's ngOnInit calls initI18n(), so
     * the module bundle is not loaded yet.
     *
     * ⚠ written by FoundationAreaBuilder from row.label — not by hand.
     */
    title?: string;
}

/**
 * █████████████████████████████████████████████████████████████
 * █ SERVICE ███████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████
**/

export interface FoundationModuleServiceType {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** Module-owned state */
    state: SignalStateService;

    // METHODS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** 
     * Initialize the module's internationalization resources. 
     * Rule of thumb: 
     * - autoProvided: false => use service constructor to load
     * - autoProvided: true => use component ngOnInit to load
     */
    initI18n(): void;

    /** Set module information in the layout. */
    setModuleInfo(): void;

    /** Alter the module breadcrumbs. */
    alterBreadcrumb(): void;
}

/**
 * █████████████████████████████████████████████████████████████
 * █ STATE █████████████████████████████████████████████████████
 * █████████████████████████████████████████████████████████████
**/

export interface FoundationModuleStateType {
    // DEPENDENCIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    conf: ConfService;
    log: LogService;
    gpbs: GlobalProgressBarService;
    ctxp: ContextProfileService;
    api: BfwApiService;

    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** Persistent state storage key for module */
    storeKey: string;

    /**
     * Debug helper (template-friendly): shows the state info as set.
     * Comment this property in production mode to reduce memory usage and browser load.
     */
    debugState?: Signal<unknown>;

    // LISTENERS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** Lifecycle hook invoked once after this state is initialized */
    onActivate(): void;
    /** Lifecycle hook invoked once when Angular destroys this state */
    onDeactivate(): void;
}
