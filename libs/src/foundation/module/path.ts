// file: libs/src/foundation/module/path.ts
import { isDevMode } from '@angular/core';
import { SignatureService } from '@libs/signature/service';
import { FoundationActionEnum } from '../action/enum';
import { FoundationActionRoute } from '../action/route';
import { SLUG_FOUNDATION_SUB_MODULE } from '../const';

/**
 * @FoundationModulePath
 * registry_key -> absolute path, resolved once at provideRouter() time
 *
 * replaces the per class `moduleLevel` array. every absolutePath() is now an
 * O(1) Map.get instead of a join + filter on every call
 *
 * ⚠ RULE 7: never call any of this at module scope. AreaRoute.routes() fills
 * the map while app.routes.ts is being evaluated, so a top level
 * `const url = SomeRoute.absolutePath()` earlier in the import graph gets ''.
 * method bodies, class fields and templates are all safe
 */
export class FoundationModulePath {
    // CLASS PROPERTIES ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    private static readonly paths = new Map<string, string>();

    // MERGE ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** called once per area by AreaRoute.routes(), before the '**' is appended */
    public static merge(area: ReadonlyMap<string, string>): void {
        area.forEach((path, key) => this.paths.set(key, path));
    }

    /** every resolved path, for specs and debugging */
    public static all(): ReadonlyMap<string, string> {
        return this.paths;
    }

    // MODULE PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * the module's own url
     *
     * `params` is carried over from UrlService.getRelativePathArr: substitute
     * what was supplied, then DROP any :placeholder left unfilled. so
     * of('PREBOARDING_RECOVER_PASSWORD') gives /auth/recover-password exactly
     * as the old absolutePath() did
     */
    public static of(registryKey: string, params: Record<string, string | number> = {}): string {
        return '/' + this.segments(registryKey, params).join('/');
    }

    public static arrOf(registryKey: string, params: Record<string, string | number> = {}): string[] {
        return ['/', ...this.segments(registryKey, params)];
    }

    /** the same string with no leading '/', for [href] full page reloads */
    public static relativeOf(registryKey: string, params: Record<string, string | number> = {}): string {
        return this.segments(registryKey, params).join('/');
    }

    public static relativeArrOf(registryKey: string, params: Record<string, string | number> = {}): string[] {
        return this.segments(registryKey, params);
    }

    // ACTION PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * a module's url for ONE of its actions, /private/geo/country/view/42
     *
     * ⚠ the action must be in that module's actionPrivilege() or the route was
     * never generated — that ONE method feeds definition().actions and
     * nav().actions both, which is the point
     *
     * ⚠ never hand build `${absolutePath()}/view/${id}` — that survives until
     * someone re-parents the module or renames the action slug
     */
    public static ofAction(
        registryKey: string,
        action: FoundationActionEnum,
        params: Record<string, string | number> = {},
    ): string {
        const slug = FoundationActionRoute.slugOf(action);

        if (!slug) {
            if (isDevMode()) {
                console.error(`[path] action "${action}" has no route, it is matrix param state`);
            }

            return this.of(registryKey, params);
        }

        return '/' + this.segments(registryKey, params, slug).join('/');
    }

    public static arrOfAction(
        registryKey: string,
        action: FoundationActionEnum,
        params: Record<string, string | number> = {},
    ): string[] {
        const slug = FoundationActionRoute.slugOf(action);

        return ['/', ...this.segments(registryKey, params, slug)];
    }

    // SUB-MODULE PATHS ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /** /private/api/auth-file/sub/apiauth/<token> - frv is ALWAYS encoded here, callers pass the raw value */
    public static ofSubModule(registryKey: string, frk: string, frv: string | number): string {
        return `${this.of(registryKey)}/${SLUG_FOUNDATION_SUB_MODULE}/${frk}/${this.encSubModuleFrv(frk, frv)}`;
    }

    public static arrOfSubModule(registryKey: string, frk: string, frv: string | number): string[] {
        return [...this.arrOf(registryKey), SLUG_FOUNDATION_SUB_MODULE, frk, this.encSubModuleFrv(frk, frv)];
    }

    // SUB-MODULE FRV TOKEN ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * raw frv -> url-safe token, bound to frk so a token can't be reused under another key.
     * ⚠ hides the id, does not secure it: the key ships in the bundle, the api still checks access
     */
    public static encSubModuleFrv(frk: string, frv: string | number): string {
        const plain = `${frk}~${frv}`;
        return SignatureService.sme(`${plain}~${this.subModuleChecksum(plain)}`);
    }

    /** url token -> raw frv, or null when it isn't a valid token for this frk */
    public static decSubModuleFrv(frk: string, token: string | null | undefined): string | null {
        if (!token) {
            return null;
        }

        let plain: string;
        try {
            plain = SignatureService.smd(token);
        } catch {
            return null; // not base64url at all
        }

        const prefix = `${frk}~`;
        if (!plain.startsWith(prefix)) {
            return null; // tampered, or made for another frk
        }

        // "<frv>~<checksum>" - a hand-edited token fails the checksum instead of naming another id
        const body = plain.slice(prefix.length);
        const cut = body.lastIndexOf('~');
        const frv = body.slice(0, cut);

        return cut > 0 && body.slice(cut + 1) === this.subModuleChecksum(`${frk}~${frv}`) ? frv : null;
    }

    /** short base36 hash, catches edits only - not security */
    private static subModuleChecksum(text: string): string {
        let sum = 0;
        for (const char of text) {
            sum = (sum * 31 + char.charCodeAt(0)) % 1679616; // 36^4: at most 4 chars
        }
        return sum.toString(36);
    }

    // INTERNAL ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    private static segments(
        registryKey: string,
        params: Record<string, string | number>,
        suffix = '',
    ): string[] {
        let path = this.paths.get(registryKey) ?? '';

        if (suffix) {
            path = `${path}/${suffix}`;
        }

        // 1. substitute what was given
        Object.entries(params).forEach(([key, value]) => {
            const next = path.replace(key, value.toString());

            /**
             * ⚠ a supplied param that matched NOTHING is a slug/builder name
             * mismatch, and step 2 below hides it: the unfilled placeholder is
             * dropped, so the url comes back one segment SHORT instead of
             * failing. /country/update/:index with a ':keyid' param supplied
             * becomes /country/update, with no error anywhere.
             *
             * test the SUPPLIED key, not the leftover placeholders - an
             * unfilled placeholder is often legitimate (of() with no params is
             * how absolutePath() drops an optional token), but a key that WAS
             * supplied and matched nothing never is.
             */
            if (isDevMode() && next === path) {
                console.error(
                    `[path] "${registryKey}" has no "${key}" placeholder - url will be short a segment`,
                );
            }

            path = next;
        });

        // 2. drop empties and any :placeholder still unfilled
        //    same rule as UrlService.getRelativePathArr, so absolutePath() keeps
        //    returning exactly what it returned before this phase
        return path.split('/').filter((seg) => seg && !seg.startsWith(':'));
    }
}
