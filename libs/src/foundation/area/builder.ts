// file: libs/src/foundation/area/builder.ts
import { isDevMode } from '@angular/core';
import { CanMatchFn, Route, Routes } from '@angular/router';
import { FoundationActionEnum } from '../action/enum';
import { FoundationActionRoute } from '../action/route';
import { SLUG_FOUNDATION_SUB_MODULE } from '../const';
import { FoundationAreaEnum } from '../enum';
import { FoundationNavPositionEnum } from '../nav/enum';
import { FoundationNavNodeType, FoundationNavPositionMapType } from '../nav/type';
import { FoundationModulePath } from '../module/path';
import {
    FoundationModuleRouteDataType,
    FoundationModuleRouteDefinitionType,
    FoundationModuleRouteNavType,
    FoundationModuleRouteType,
    FoundationModuleSubModuleType,
} from '../module/type';
import { FoundationRouteDefaultParamEnum } from '../route/enum';
import { FoundationAreaBuildType, FoundationAreaRegistryType } from './type';

/** state shared by every level of walk(), created once per build() */
interface WalkContext {
    area: FoundationAreaEnum;
    modules: FoundationAreaRegistryType;
    byParent: Map<string | null, FoundationModuleRouteNavType[]>;
    paths: Map<string, string>;
    nav: FoundationNavPositionMapType;
    /** isDevMode() read once, it cannot change during one synchronous build */
    devMode: boolean;
}

/**
 * @FoundationAreaBuilder
 * flat rows + a flat registry -> routes, every menu, and every path
 *
 * no DI, no Router, no signals. it runs at provideRouter() time and is callable
 * from a spec with literal rows and no TestBed
 */
export class FoundationAreaBuilder {
    // BUILD ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public static build(
        area: FoundationAreaEnum,
        modules: FoundationAreaRegistryType,
        rows: FoundationModuleRouteNavType[],
    ): FoundationAreaBuildType {
        const devMode = isDevMode();

        // PASS 1 — group by parent_key, once
        const byParent = this.groupRowsByParent(area, modules, rows, devMode);

        // PASS 2 — one recursion, emitting routes + every menu + paths together
        const routes: Routes = [];
        /** START always exists, the others appear only if a row asks for them */
        const nav: FoundationNavPositionMapType = { [FoundationNavPositionEnum.START]: [] };
        const ctx: WalkContext = { area, modules, byParent, paths: new Map<string, string>(), nav, devMode };

        const rootRows = byParent.get(null) ?? [];
        const rootPositions = [FoundationNavPositionEnum.START];

        this.walk(ctx, rootRows, '', rootPositions, routes, nav[FoundationNavPositionEnum.START]);

        return { routes, nav, paths: ctx.paths };
    }

    // GROUP ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * PASS 1 — active rows of this area, grouped by parent_key and sorted
     *
     * ⚠ performance: the obvious shape is rows.filter(r => r.parent_key === k)
     * inside the recursion, which is O(n²). one Map up front makes the whole
     * build O(n), and n grows with every module the app ever gains
     */
    private static groupRowsByParent(
        area: FoundationAreaEnum,
        modules: FoundationAreaRegistryType,
        rows: FoundationModuleRouteNavType[],
        devMode: boolean,
    ): Map<string | null, FoundationModuleRouteNavType[]> {
        const byParent = new Map<string | null, FoundationModuleRouteNavType[]>();

        for (const row of rows) {
            if (row.active === false) continue;
            if (row.area_key !== area) continue;

            const module = modules[row.registry_key];

            /**
             * VALIDATION — the dead link guarantee. the registry is COMPLETE:
             * it holds every module this area's menus name, borrowed included.
             * so a key that is not in it is a typo or a stale db row, and
             * dropping it means neither can render a link to nothing
             *
             * ⚠ this is NOT the borrowed check, that is module.area !== area
             * in walk(), and a borrowed module IS in the registry
             */
            if (!module) {
                if (devMode) {
                    console.error(`[area] row "${row.registry_key}" is not registered in area "${area}"`);
                }

                continue;
            }

            /**
             * VALIDATION — the identity guarantee. registryKey is INHERITED from
             * FoundationModuleRoute now, so a module that never declares its own
             * still satisfies FoundationModuleRouteType and the missing key is no
             * longer a compile error. this is where that error moved to.
             *
             * ⚠ dev only, and definition() is called an extra time per row to get
             * it. that is an object literal and a lazy import closure, not a load
             */
            if (devMode && module.definition().registryKey !== row.registry_key) {
                console.error(
                    `[area] row "${row.registry_key}" and its definition() disagree on registryKey`,
                );
            }

            const siblings = byParent.get(row.parent_key);

            if (siblings) {
                siblings.push(row);
            } else {
                byParent.set(row.parent_key, [row]);
            }
        }

        // sort each level once, not on every visit
        for (const siblings of byParent.values()) {
            siblings.sort((a, b) => a.sort_order - b.sort_order);
        }

        return byParent;
    }

    // WALK ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    private static walk(
        ctx: WalkContext,
        siblings: FoundationModuleRouteNavType[],
        parentPath: string,
        /** positions inherited from the parent, a row's nav_position overrides them downward */
        positions: FoundationNavPositionEnum[],
        routesOut: Routes,
        navOut: FoundationNavNodeType[],
    ): void {
        for (const row of siblings) {
            const module = ctx.modules[row.registry_key];

            /**
             * WHICH MENU(S). a row's nav_position overrides the inherited list
             * for itself AND everything below it, so a group is declared once.
             * omit it and the node stays wherever its parent is
             *
             * ⚠ it is an ARRAY: one entry can render in several menus at once,
             * [START, BOTTOM] puts it in the sidebar AND the footer bar
             */
            const rowPositions = row.nav_position?.length ? row.nav_position : positions;
            const targets = this.menuTargets(ctx, rowPositions, positions, navOut);

            /**
             * BORROWED — the registry holds every module this area's menus name
             * and `module.area` says who owns the route. a foreign one gets a
             * menu entry and nothing else, so no duplicate route can exist
             *
             * ⚠ DERIVED, never declared. nobody writes "this row is borrowed",
             * SignoutRoute.area is AUTH and that is the whole answer
             *
             * url stays null because that area may not have been built yet,
             * FoundationNavService.decorate() resolves it at mount
             */
            if (module.area !== ctx.area) {
                if (!row.hidden) {
                    const borrowed: FoundationNavNodeType = {
                        ...row, url: null, routable: true, children: [],
                    };

                    for (const target of targets) {
                        target.push(borrowed);
                    }
                }

                continue;
            }

            const definition = module.definition();
            const path = row.url_slug ? `${parentPath}/${row.url_slug}` : parentPath;

            /**
             * ⚠ paths is a Map, so a duplicate key OVERWRITES: the loser's
             * absolutePath() then answers the winner's url and navigation lands on
             * the wrong page, silently. the other half of the inherited-registryKey
             * guard above — that one catches "never declared", this one catches
             * "two the same"
             */
            if (ctx.devMode && ctx.paths.has(row.registry_key)) {
                console.error(
                    `[area] duplicate registryKey "${row.registry_key}" — absolutePath() will be wrong`,
                );
            }

            ctx.paths.set(row.registry_key, path || '/');

            const children = ctx.byParent.get(row.registry_key) ?? [];
            const childRoutes: Routes = [];
            const childNav: FoundationNavNodeType[] = [];

            // DEFAULT CHILD, = te_access_area_navigation.defaultChildId
            const redirect = this.defaultChildRedirect(row, children);
            if (redirect) {
                childRoutes.push(redirect);
            }

            // ACTION CHILDREN — static segments, before nested modules
            // kept apart: a sub-module route reuses the action children, not nested modules
            const actionRoutes = FoundationActionRoute.routesFor(
                this.effectiveActions(definition, row),
                definition.breadcrumbAlias ?? row.registry_key,
            );
            childRoutes.push(...actionRoutes);

            // NESTED MODULES
            this.walk(ctx, children, path, rowPositions, childRoutes, childNav);

            /**
             * PASS THROUGH GROUP — empty slug and no component, e.g. ONBOARDING.
             * it exists to give rows a parent_key and a nav_position, not to add
             * a url level, so its children splice into the parent's own children
             *
             * ⚠ not cosmetic. angular does not backtrack out of an empty path
             * parent it has already matched: emit `{ path: '', children }` and a
             * url that misses every child fails the navigation instead of trying
             * the next sibling. splicing sidesteps the question entirely
             */
            const isPassThroughGroup = row.url_slug === '' && !definition.component;

            if (isPassThroughGroup) {
                /**
                 * ⚠ its own route is never emitted, so a resolver declared here
                 * would never run and read() would answer null forever. the
                 * children are spliced into the PARENT, whose resolver they DO
                 * inherit — move it there, or give this row a url_slug
                 */
                if (ctx.devMode && Object.keys(definition.resolve ?? {}).length) {
                    console.error(
                        `[area] "${row.registry_key}" is a pass-through group; its resolve() cannot run`,
                    );
                }

                routesOut.push(...childRoutes);
            } else {
                this.pushModuleRoutes(routesOut, row, module, definition, path, childRoutes, actionRoutes);
            }

            /**
             * ⚠ hidden = TRANSPARENT, not absent. children rise to the level
             * above instead of sitting inside a node nobody renders — every
             * area row is hidden, so burying them would empty every menu
             */
            if (row.hidden) {
                for (const target of targets) {
                    target.push(...childNav);
                }
            } else {
                /**
                 * ONE node object, pushed into each position. sharing is safe,
                 * nav nodes are immutable plain data, so a two position entry
                 * costs one extra array push and never a second subtree
                 */
                const node: FoundationNavNodeType = {
                    ...row,
                    url: path || '/',
                    /** no component = a GROUP: a panel, not a link. derived, never declared */
                    routable: !!definition.component,
                    children: childNav,
                };

                for (const target of targets) {
                    target.push(node);
                }
            }
        }
    }

    // MENU TARGETS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * where this node's menu entry lands. inherited = the array already
     * being filled, no lookup. overridden = one array per position,
     * created on demand
     */
    private static menuTargets(
        ctx: WalkContext,
        rowPositions: FoundationNavPositionEnum[],
        positions: FoundationNavPositionEnum[],
        navOut: FoundationNavNodeType[],
    ): FoundationNavNodeType[][] {
        if (this.hasSamePositions(rowPositions, positions)) {
            return [navOut];
        }

        const targets: FoundationNavNodeType[][] = [];

        for (const position of rowPositions) {
            let list = ctx.nav[position];

            if (!list) {
                list = [];
                ctx.nav[position] = list;
            }

            targets.push(list);
        }

        return targets;
    }

    /**
     * ⚠ BY VALUE, never by reference. every module declares its own
     * nav_position: [START] literal, so `rowPositions === positions`
     * is false even when they mean the same thing — and the child then
     * gets pushed to the TOP of the position instead of nesting under
     * its parent. that flattens geo/country and geo/state out of the
     * Geo panel, which is how this was caught
     */
    private static hasSamePositions(
        rowPositions: FoundationNavPositionEnum[],
        positions: FoundationNavPositionEnum[],
    ): boolean {
        if (rowPositions === positions) return true;
        if (rowPositions.length !== positions.length) return false;

        return rowPositions.every((position) => positions.includes(position));
    }

    // DEFAULT CHILD ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** `{ path: '', redirectTo: <default child slug> }`, or null when the row names none / an unknown one */
    private static defaultChildRedirect(
        row: FoundationModuleRouteNavType,
        children: FoundationModuleRouteNavType[],
    ): Route | null {
        if (!row.default_child_key) return null;

        const target = children.find((child) => child.registry_key === row.default_child_key);
        if (!target) return null;

        return { path: '', redirectTo: target.url_slug, pathMatch: 'full' };
    }

    // MODULE ROUTE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** pushes the module's own route, and before it its sub-module route when it has one */
    private static pushModuleRoutes(
        routesOut: Routes,
        row: FoundationModuleRouteNavType,
        module: FoundationModuleRouteType,
        definition: FoundationModuleRouteDefinitionType,
        path: string,
        childRoutes: Routes,
        actionRoutes: Routes,
    ): void {
        /**
         * ⚠ everything ELSE Route allows (title, matcher, outlet,
         * loadChildren, runGuardsAndResolvers, providers) rides through
         * in `passThrough` untouched. pulled out by name rather than
         * spreading `definition` wholesale so the builder-owned fields
         * below (path/pathMatch/component→loadComponent/guards/resolve/
         * data/children) always win, never a module's
         */
        const {
            registryKey: _registryKey, component, breadcrumbAlias, actions: _actions,
            canMatch, canActivate, canActivateChild, canDeactivate, resolve, loadChildren,
            /* NEWCODE */
            isPublic, seo, pageTitle,
            /* NEWCODE */
            ...passThrough
        } = definition;

        // shared by the module route and its sub-module route
        const base: Route = {
            ...passThrough,
            canMatch: canMatch ?? [],
            canActivate: canActivate ?? [],
            canActivateChild: canActivateChild ?? [],
            canDeactivate: canDeactivate ?? [],
            /**
             * ⚠ navigation WAITS on this. the payload lands in this
             * route's snapshot.data under FoundationModuleRoute.resolvedKey,
             * and angular's default paramsInheritanceStrategy of 'always'
             * carries it down to the action children too — read it back
             * with FoundationModuleRoute.read()
             */
            resolve: resolve ?? {},
        };

        if (component) {
            base.loadComponent = component;
        }

        const data = {
            /* OLDCODE
            title: row.label,
            OLDCODE */
            /* NEWCODE: a module's pageTitle wins, the breadcrumb below keeps row.label */
            title: pageTitle ?? row.label,
            /* NEWCODE */
            /* NEWCODE */
            ...(isPublic !== undefined ? { isPublic } : {}),
            ...(seo ? { seo } : {}),
            /* NEWCODE */
            breadcrumb: {
                label: row.label,
                alias: breadcrumbAlias,
                /**
                 * ⚠ a GROUP's crumb must not be a link. geo used to
                 * say `disable: true` by hand. derive it, or the geo
                 * crumb links to /private/geo which matches a
                 * componentless route with no default child, fails,
                 * and falls through to '**' -> /404
                 */
                disable: !component,
                info: { icon: row.icon },
            },
        } satisfies FoundationModuleRouteDataType;

        // SUB-MODULE: pushed BEFORE the module route, so `…/sub/…` is matched here first
        const subModule = module.subModule();
        if (component && Object.keys(subModule).length > 0) {
            routesOut.push(this.subModuleRoute(
                row.url_slug, path, subModule, base, data, breadcrumbAlias ?? row.registry_key, actionRoutes,
            ));
        }

        const route: Route = { ...base, path: row.url_slug, data };

        /**
         * an empty slug must be exact or it prefix matches every url
         * ⚠ but ONLY on a leaf. pathMatch:'full' on a node with
         * children never matches, and the open area's slug is ''
         */
        if (row.url_slug === '' && childRoutes.length === 0) {
            route.pathMatch = 'full';
        }

        /**
         * ⚠ angular throws at runtime if both are present, even an
         * empty `children: []` — arrays are always truthy. loadChildren
         * takes over the whole sub-router, so it wins outright; a module
         * using it gets none of the nav-row children (default child
         * redirect, action routes, nested modules)
         */
        if (loadChildren) {
            route.loadChildren = loadChildren;
        } else {
            route.children = childRoutes;
        }

        routesOut.push(route);
    }

    // SUB MODULE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * <slug>/sub/:frk (crumb = module name) -> :frv (crumb = parent record, the module itself).
     * Its own route config, so opening it always creates a fresh module instance.
     */
    private static subModuleRoute(
        urlSlug: string,
        modulePath: string,
        subModule: FoundationModuleSubModuleType,
        base: Route,
        data: FoundationModuleRouteDataType,
        breadcrumbAlias: string,
        actionRoutes: Routes,
    ): Route {
        const subPath = `${SLUG_FOUNDATION_SUB_MODULE}/:${FoundationRouteDefaultParamEnum.FRK}`;

        return {
            // componentless, like an action route: it only groups, so it carries no guards / resolve
            path: urlSlug ? `${urlSlug}/${subPath}` : subPath,
            data: {
                ...data,
                // the module crumb links to the module itself, not to `…/sub/<frk>`
                breadcrumb: { ...data.breadcrumb, routeInterceptor: () => [modulePath] },
            } satisfies FoundationModuleRouteDataType,
            children: [
                // `…/sub/<frk>` alone (the module crumb's link) lands on the module's own listing.
                // no guards on it on purpose: redirectTo + canMatch/canActivate throws NG04014
                { path: '', pathMatch: 'full', redirectTo: modulePath },
                {
                    ...base,
                    path: `:${FoundationRouteDefaultParamEnum.FRV}`,
                    canMatch: [this.subModuleCanMatch(subModule), ...(base.canMatch ?? [])],
                    data: {
                        title: data.title,
                        // same shape as an action crumb: an i18n label + `${alias}${suffix}`.
                        // CrudService renames it to the parent's label once it has loaded
                        breadcrumb: { label: 'GL.COMMON.LOADING', alias: `${breadcrumbAlias}SubModule` },
                    } satisfies FoundationModuleRouteDataType,
                    children: actionRoutes,
                },
            ],
        };
    }

    /** matches only a declared :frk with a valid :frv token - anything else falls through to /404 */
    private static subModuleCanMatch(subModule: FoundationModuleSubModuleType): CanMatchFn {
        return (_route, _segments, snapshot) => {
            const frk = snapshot.paramMap.get(FoundationRouteDefaultParamEnum.FRK) ?? '';
            const token = snapshot.paramMap.get(FoundationRouteDefaultParamEnum.FRV);

            // hasOwn, not `in`: 'constructor' must not match through the prototype
            if (!Object.hasOwn(subModule, frk)) {
                return false;
            }

            return FoundationModulePath.decSubModuleFrv(frk, token) !== null;
        };
    }

    // ACTIONS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * Rule 6. definition = what EXISTS, row = what is ALLOWED, intersection wins
     *
     * ⚠ BOTH LISTS, never the module's actionPrivilege(). that method is only
     * the SOURCE a *Route class declares; either half may derive from it, and a
     * row reaching here may not have come from a class at all — a borrowed
     * module's row, or later an api payload.
     *
     * ⚠ CrudActionState.permittedActions computes the same intersection, on
     * purpose: this runs once at provideRouter() time with no DI and no
     * signals, that one is a reactive gate on buttons. they must agree —
     * change both together, or a button appears for an action whose route was
     * never generated.
     */
    public static effectiveActions(
        definition: FoundationModuleRouteDefinitionType,
        row: FoundationModuleRouteNavType,
    ): FoundationActionEnum[] {
        return definition.actions.filter((action) => row.actions.includes(action));
    }
}
