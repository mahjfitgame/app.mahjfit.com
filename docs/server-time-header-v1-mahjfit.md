# Clock plan (Mahjfit): follow server time (`servertime` header)

> Port of the parent plan `docs/server-time-header-v1.md` (from the `bfw.*` parent codebase) to the three Mahjfit projects.
> Status: **plan only, nothing implemented yet.** Every file path, line number and quoted line below was checked against
> the Mahjfit working trees on 2026-12-24 (before any edit).

| Layer | Mahjfit project | Parent project (in the parent plan) |
|---|---|---|
| Backend | `/Users/admin/Documents/server/mahjfit.com/api.mahjfit.com` | `bfw.nestjs.microservice_api_github` |
| SDK | `/Users/admin/Documents/server/apiclient.mahjfit.com-` | `bfw.nodejs.api.sdk_embedded_github` |
| Frontend | `/Users/admin/Documents/server/mahjfit.com/app.mahjfit.com` | `bfw.angular_web_github` |

## Context
The frontend checks token expiry with the device clock (`libs/src/context-profile/state.ts:634`), and it sets cookie
expiry from token expiry (`state.ts:294, 357, 492, 576`). If the device clock is wrong, the app thinks the token has
expired (or not) while the server thinks otherwise. Goal: a project-standard server-time header on **every** response,
and the frontend judges expiry by server time.

## Why keep a "gap" instead of using the header value directly
1. **A header value is a snapshot.** It is right only at the moment the response arrived; a minute later it is a minute old.
   `server now = device now + gap` stays current between responses. Every response refreshes the gap.
2. **The browser deletes cookies by the device clock.** A cookie expiry must be written in device time,
   so a server-time expiry has to be converted (`server time - gap`) for those four cookie setters.
The expiry **check** itself compares directly in server time: `getServerTimeNow() < exp`. Nothing is subtracted there.

## Code-change rule for this task
**No `OLDCODE` / `NEWCODE` markers for this task** (user instruction, 2026-12-24; overrides `AGENTS.md` rule 2 /
`INV-002` for this task only). Replaced code is removed, not commented out. Every step below shows a **Before** and an
**After** snippet so each change can be checked line by line. Unchanged context lines are included in both snippets
to locate the edit; only the lines that differ change.

## What differs from the parent plan (verified)
The source code at every touch point is the same as the parent, line for line in most places. The differences are in
app topology, the SDK docs, and who consumes the SDK:

| # | Parent plan says | Mahjfit reality | Effect on this plan |
|---|---|---|---|
| D1 | `conf.private.ts:148` | `CONFPR_HEADER_KEY_CSRF_TOKEN` is at line **141** | B1 line number only |
| D2 | `const.ts` exposed list at lines 25-29 | Same start (25), the two entries are at lines **28-29** | B3 line numbers only |
| D3 | Middleware at `library.app.service.ts:661`; apps `app`, `shared-app`, `business-app`, `rest-app`, `ws-app`; supergraph gateway | Middleware at `library.app.service.ts:630` in `initExpressApp()` (line 542). Only **two** apps: `app` (`apps/app/src/main.ts:6`: monolithic GraphQL **and** REST, `apps/app/src/rest-app`) and `ws-app` (`apps/ws-app/src/main.ts:7`). No supergraph: GraphQL is `libs/library-app/src/gql-apollo/monolithic` | No forwarding question at all. Restart `app` and `ws-app` |
| D4 | Backend installs the SDK tgz (`package.json:14`, line 104) and reads headers in `libs/dynamic-app/src/third-party-apis/bfw-api/service.ts` | The Mahjfit backend **does not use the SDK**: no `@bfw/api-sdk` dependency, no `bfw` script, no `bfw-api/` folder (`libs/dynamic-app/src/third-party-apis/service.ts` is an empty service) | S5 backend install step **dropped** |
| D5 | SDK `manual.md` §8.10 has `getResHeaderCsrfToken()` (line 680) and `CSRF_TOKEN; //csrf_token` (line 692) | Mahjfit `manual.md` §8.10 lists only `ReqResId`, `Ctxs`, `HostAuthorization` (lines 659-662, 671-673). No csrf lines at all | S3 inserts after `HostAuthorization` and also adds the missing csrf lines |
| D6 | SDK `manual.md:274-286` has a stale `storeResponseHeaders` config example | Mahjfit `manual.md` has **no** server-store section (`storeResponseHeaders`, `storeFile`, `serverStore` do not appear) | That S4 item **dropped** |
| D7 | SDK `README.md` has examples at lines 29, 170-289 | Mahjfit SDK `README.md` is a single empty line | All README items **dropped** |
| D8 | `trial.mjs` live call at line 6526, banners at 6559-6561 | Live call at **6520**, banners at **6553-6555** | S3 line numbers only |
| D9 | `app.service.ts`: interceptors registered at :73, handshake at :80, `// update csrf token` at :397, `setStatefulToken()` at :255 | Interceptors registered at **:93** (`registerApiInterceptorsOnce()`), `appVersionInspection()` at :97, handshake at **:100**, `// update csrf token after response` at **:418**, `setStatefulToken()` at **:275** | F4 line numbers only; order still holds |
| D10 | Angular uses `serverStore` (`bfw-api/service.ts:118`) | Mahjfit Angular never references `serverStore` | Note removed; rename in S4 still applies to the SDK |

Unchanged from the parent (verified identical): `conf.service.ts` getter block (line 57), `req-res-cls/service.ts`
(`applyResponseHeaders()` at 145, `reqResId` block 179-182, `setResHeaderCsrfToken()` 216-225, imports at lines 2 and 8),
`req-res-cls/type.ts:6` `ReqResHeaderValue`, SDK `headers.ts` (20-25), `server-side/headers.ts:11`, `response.ts`
(`csrftoken` at line 10, getter at 67-69), `types.ts:246, 260`, `bfw.api.sdk.ts:20`, `bt.authorization.ts` (38-98, 306),
SDK `package.json` (`@bfw/api-sdk` `1.0.0`; `test` points at a missing `tests/` folder), and all of `state.ts`.

## Implementation order (must be followed, or a build fails)
1. **Backend** (B1-B4), then restart `app` and `ws-app`.
2. **SDK** (S1-S5), then install the new tgz in the Angular app (the backend needs nothing, D4).
3. **Frontend** (F1-F5). F4 calls `getResHeaderServerTime()`, which exists only once the new SDK is installed, so
   `npm run build.debug` fails if this step goes first.

Line numbers below are today's, before any edit. Where one step shifts lines for a later one (B1 has no effect on B2;
in `response.ts` S2 and S4 touch neighbouring lines; F1 shifts F2, F3 and F5 in `state.ts`), place the edit by the
quoted Before text, not the number.

Pre-existing uncommitted work to keep untouched:
- backend: `apps/app/src/graphql/business-app/{bot/level/enum.ts,game-engine/bot.ts,game-engine/service.ts}`, `apps/seeder/*.sql`, `schema.gql`, `todo/phase-32-…md`;
- SDK: `bfw-api-sdk-1.0.0.tgz`, `src/graphql/endpoints/business/bot/level/{addon.ts,enum.ts}`.
  (The SDK tgz is rebuilt by S5 anyway.)

---

## Backend: `api.mahjfit.com` (same pattern as `reqresid`/`csrft`)
**Naming standard used:** lowercase, no `x-` prefix, one word (`reqresid`, `csrft`, `ctxs`, `hostauthorization`).
**Header:** `servertime`. **Value:** epoch milliseconds as a string, e.g. `1766570000123`.

### B1. `libs/library-app/src/conf/conf.private.ts:141`
Add the header key after `CONFPR_HEADER_KEY_CSRF_TOKEN`.

Before (lines 138-141):
```ts
export const CONFPR_HEADER_KEY_REQ_RES_ID: string = 'reqresid';
export const CONFPR_HEADER_KEY_ACCEPT_LANGUAGE: string = "accept-language";
export const CONFPR_HEADER_KEY_CURRENT_BIDI: string = "bidi";
export const CONFPR_HEADER_KEY_CSRF_TOKEN: string = "csrft";
```
After:
```ts
export const CONFPR_HEADER_KEY_REQ_RES_ID: string = 'reqresid';
export const CONFPR_HEADER_KEY_ACCEPT_LANGUAGE: string = "accept-language";
export const CONFPR_HEADER_KEY_CURRENT_BIDI: string = "bidi";
export const CONFPR_HEADER_KEY_CSRF_TOKEN: string = "csrft";
export const CONFPR_HEADER_KEY_SERVER_TIME: string = "servertime"; // server clock (epoch ms) on every response
```

### B2. `libs/library-app/src/conf/conf.service.ts:57`
Add the getter after `headerKeyCsrfToken`, before `cookieKeyCsrfToken` (line 60).

Before (lines 57-60):
```ts
    public get headerKeyCsrfToken(): string {
        return cnfpvt.CONFPR_HEADER_KEY_CSRF_TOKEN;
    }
    public get cookieKeyCsrfToken(): string {
```
After:
```ts
    public get headerKeyCsrfToken(): string {
        return cnfpvt.CONFPR_HEADER_KEY_CSRF_TOKEN;
    }
    public get headerKeyServerTime(): string {
        return cnfpvt.CONFPR_HEADER_KEY_SERVER_TIME;
    }
    public get cookieKeyCsrfToken(): string {
```

### B3. `libs/library-app/src/req-res-cls/const.ts`

**B3a.** Line 1, import: add `CONFPR_HEADER_KEY_SERVER_TIME` at the end of the list.

Before:
```ts
import { AUTHCONF_HEADER_KEY_PREFLIGHT, AUTHCONF_HEADER_KEY_AUTHORIZATION, AUTHCONF_HEADER_KEY_HOST_AUTHORIZATION, AUTHCONF_HEADER_KEY_STATEFUL_AUTHORIZATION, AUTHCONF_HEADER_KEY_PRIVILEGE_AUTHORIZATION, CONFPR_HEADER_KEY_ACCEPT_LANGUAGE, CONFPR_HEADER_KEY_CURRENT_BIDI, CONFPR_HEADER_KEY_REQ_RES_ID, AUTHCONF_HEADER_KEY_CTXS, CONFPR_HEADER_KEY_USER_AGENT, CONFPR_HEADER_KEY_CSRF_TOKEN } from "../conf/conf.private";
```
After:
```ts
import { AUTHCONF_HEADER_KEY_PREFLIGHT, AUTHCONF_HEADER_KEY_AUTHORIZATION, AUTHCONF_HEADER_KEY_HOST_AUTHORIZATION, AUTHCONF_HEADER_KEY_STATEFUL_AUTHORIZATION, AUTHCONF_HEADER_KEY_PRIVILEGE_AUTHORIZATION, CONFPR_HEADER_KEY_ACCEPT_LANGUAGE, CONFPR_HEADER_KEY_CURRENT_BIDI, CONFPR_HEADER_KEY_REQ_RES_ID, AUTHCONF_HEADER_KEY_CTXS, CONFPR_HEADER_KEY_USER_AGENT, CONFPR_HEADER_KEY_CSRF_TOKEN, CONFPR_HEADER_KEY_SERVER_TIME } from "../conf/conf.private";
```

**B3b.** `REQRESCLS_EXPOSED_HEADERS` (lines 25-34): add the entry after `CSRF_TOKEN` (line 29).

Before:
```ts
export const REQRESCLS_EXPOSED_HEADERS: string[] = [
    // list of all headers send back to the client
    // if you do not list here those headers will not be exposed
    CONFPR_HEADER_KEY_REQ_RES_ID, // conf.headerKeyReqResId,
    CONFPR_HEADER_KEY_CSRF_TOKEN, // conf.headerKeyCsrfToken,

    AUTHCONF_HEADER_KEY_CTXS, // conf.headerKeyCtxs,
```
After:
```ts
export const REQRESCLS_EXPOSED_HEADERS: string[] = [
    // list of all headers send back to the client
    // if you do not list here those headers will not be exposed
    CONFPR_HEADER_KEY_REQ_RES_ID, // conf.headerKeyReqResId,
    CONFPR_HEADER_KEY_CSRF_TOKEN, // conf.headerKeyCsrfToken,
    CONFPR_HEADER_KEY_SERVER_TIME, // conf.headerKeyServerTime,

    AUTHCONF_HEADER_KEY_CTXS, // conf.headerKeyCtxs,
```
- Response only, so it is **not** added to `REQRESCLS_ALLOWED_HEADERS`.
- This entry is required, not optional: production calls `https://api-mahjfit-com.thatsend.dev` from a different origin
  (`env/production.env.ts`), so the browser hides any header that is not in `exposedHeaders` (`library.app.service.ts:646`).
  Dev calls go through the same-origin proxy (`proxy.conf.json`), where every header is readable, so a missing entry
  would show up only in production.

### B4. `libs/library-app/src/req-res-cls/service.ts`

**B4a.** `applyResponseHeaders()` (line 145): stamp the clock last, inside the existing `if(req && res)` block, right
after the `// apply reqResId` block (lines 179-182).

Before (lines 179-184):
```ts
            // apply reqResId
            const reqResId = req?.headers?.[this.conf.headerKeyReqResId] as string;
            if(reqResId)
                this.setResHeaderReqResId(reqResId, res, req);
        }
    }
```
After:
```ts
            // apply reqResId
            const reqResId = req?.headers?.[this.conf.headerKeyReqResId] as string;
            if(reqResId)
                this.setResHeaderReqResId(reqResId, res, req);

            // server clock on every response, set last so it is the latest moment
            this.setResHeaderServerTime(Date.now(), res, req);
        }
    }
```

**B4b.** New setter right after `setResHeaderCsrfToken()` (lines 216-225), before `// SESSION ███…` (line 227). Same
signature and body as every other `setResHeader*`, including `value: ReqResHeaderValue` (`number | string | string[]`,
`req-res-cls/type.ts:6`), so the number goes in as is. `ReqResHeaderValue`, `Request` and `Response` are already
imported (lines 8 and 2).

Before (lines 216-227):
```ts
    public setResHeaderCsrfToken(
        value: ReqResHeaderValue,
        res: Response | undefined = this.getResponse(),
        req: Request | undefined = this.getRequest(),
    ): void {
        // this method is a part of REQRESCLS_EXPOSED_HEADERS
        if (res) {
            res.setHeader(this.conf.headerKeyCsrfToken, value);
        }
    }

    // SESSION ████████████████████████████████████████
```
After:
```ts
    public setResHeaderCsrfToken(
        value: ReqResHeaderValue,
        res: Response | undefined = this.getResponse(),
        req: Request | undefined = this.getRequest(),
    ): void {
        // this method is a part of REQRESCLS_EXPOSED_HEADERS
        if (res) {
            res.setHeader(this.conf.headerKeyCsrfToken, value);
        }
    }
    public setResHeaderServerTime(
        value: ReqResHeaderValue,
        res: Response | undefined = this.getResponse(),
        req: Request | undefined = this.getRequest(),
    ): void {
        // this method is a part of REQRESCLS_EXPOSED_HEADERS
        if (res) {
            res.setHeader(this.conf.headerKeyServerTime, value);
        }
    }

    // SESSION ████████████████████████████████████████
```
- `applyResponseHeaders()` runs through `onHeaders` right before **every** response is sent (`service.ts:137-143`), including error responses.
- The middleware is registered once in `LibraryAppService.initExpressApp()` (`library.app.service.ts:630`), which both
  apps' `main.ts` use (`app`, `ws-app`). `app` serves GraphQL and REST to the browser, so it stamps its own clock. There is
  no gateway or subgraph in Mahjfit, so nothing has to be forwarded.
- Restart **both** apps (`npm run debug.app`, `npm run debug.ws`, or the `dev.*` / `start` variants). They share
  `library-app`, and only a restarted app sends the header. The browser needs at least `app`.
- Do **not** touch `libs/library-app/src/req-res-cls/service copy.ts`. It is a stale duplicate that nothing imports.

---

## SDK: `apiclient.mahjfit.com-` (hand-written; follow the SDK checklist)

### S1. `src/core/utility/headers.ts:24`
Inside `BfwApiSdkDefaultResponseHeaders` (lines 20-25). Not the request list `BfwApiSdkDefaultRequestHeaders`, which
also has a `CSRF_TOKEN: 'csrft'` line, at line 9. Nothing loops over this object: every use reads one named key
(`response.ts:56-68`, `server-side/headers.ts:12-14`), so adding a key changes no existing behaviour.

Before (lines 20-25):
```ts
export const BfwApiSdkDefaultResponseHeaders = Object.freeze({
  REQ_RES_ID: 'reqresid',
  CTXS: 'ctxs',
  HOST_AUTHORIZATION: 'hostauthorization',
  CSRF_TOKEN: 'csrft',
} as const);
```
After:
```ts
export const BfwApiSdkDefaultResponseHeaders = Object.freeze({
  REQ_RES_ID: 'reqresid',
  CTXS: 'ctxs',
  HOST_AUTHORIZATION: 'hostauthorization',
  CSRF_TOKEN: 'csrft',
  /** Server clock in epoch milliseconds, sent on every response. */
  SERVER_TIME: 'servertime',
} as const);
```
⚠ Do **not** add it to `BfwApiSdkServerStoreHeaders` (`src/core/server-side/headers.ts:11`), and add no `saveHeaderServerTime()`.
That list names the session headers the server store can keep (`csrft`, `ctxs`, `hostauthorization`, `statefulauthorization`,
`privilegeauthorization`). A stored server time would be stale the moment it was saved, the same reason `reqresid` is
left out there (its comment, lines 8-9).

### S2 + S4a. `src/core/utility/response.ts`

**Type** `BfwApiSdkResponseHeaders` (lines 6-11). Two changes in the same block:
- **S4a (fix):** `csrftoken` does not match the wire name, so `headers.csrftoken` is always `undefined`. Rename to `csrft`.
  Type-only change: nothing reads `headers.csrftoken`, neither in the SDK nor in the Mahjfit Angular app; everything uses `getResHeaderCsrfToken()`.
- **S2 (new):** add `servertime`.

Before:
```ts
export type BfwApiSdkResponseHeaders = Readonly<Record<string, string | undefined>> & {
  readonly reqresid?: string;
  readonly ctxs?: string;
  readonly hostauthorization?: string;
  readonly csrftoken?: string;
};
```
After:
```ts
export type BfwApiSdkResponseHeaders = Readonly<Record<string, string | undefined>> & {
  readonly reqresid?: string;
  readonly ctxs?: string;
  readonly hostauthorization?: string;
  readonly csrft?: string;
  /** Server clock in epoch milliseconds (string on the wire). */
  readonly servertime?: string;
};
```

**Getter** after `getResHeaderCsrfToken()` (lines 67-69), before the `getCookies()` doc comment (line 71).

Before (lines 67-71):
```ts
  public getResHeaderCsrfToken(): string | undefined {
    return this.getResponseHeader(BfwApiSdkDefaultResponseHeaders.CSRF_TOKEN);
  }

  /**
```
After:
```ts
  public getResHeaderCsrfToken(): string | undefined {
    return this.getResponseHeader(BfwApiSdkDefaultResponseHeaders.CSRF_TOKEN);
  }

  /** Server time of this response in epoch ms, or undefined when missing or invalid. */
  public getResHeaderServerTime(): number | undefined {
    const value = Number(this.getResponseHeader(BfwApiSdkDefaultResponseHeaders.SERVER_TIME));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /**
```
It is the only `getResHeader*` that returns a number, not a string. This is on purpose: the value means a number,
so parsing it once in the SDK saves every consumer from doing it. The raw string is still available through
`getHeader('servertime')`. (`Number(undefined)` is `NaN`, so a missing header returns `undefined`.)

### S3 + S4b. Docs and trial

**`manual.md` §8.10** (`### 8.10 Standard BfwApiSdkResponse<T>`, line 617). S3 adds the server-time lines; S4b adds the
csrf lines that exist in code (`response.ts:67`, `headers.ts:24`) but are missing from the manual (D5).

Getter list. Before (lines 659-662):
```ts
response.getResponseHeader(BfwApiSdkDefaultResponseHeaders.REQ_RES_ID);
response.getResHeaderReqResId();
response.getResHeaderCtxs();
response.getResHeaderHostAuthorization();
```
After:
```ts
response.getResponseHeader(BfwApiSdkDefaultResponseHeaders.REQ_RES_ID);
response.getResHeaderReqResId();
response.getResHeaderCtxs();
response.getResHeaderHostAuthorization();
response.getResHeaderCsrfToken();
response.getResHeaderServerTime(); // epoch ms (number)
```

Constant list. Before (lines 671-673):
```ts
BfwApiSdkDefaultResponseHeaders.REQ_RES_ID; // reqresid
BfwApiSdkDefaultResponseHeaders.CTXS; // ctxs
BfwApiSdkDefaultResponseHeaders.HOST_AUTHORIZATION; // hostauthorization
```
After:
```ts
BfwApiSdkDefaultResponseHeaders.REQ_RES_ID; // reqresid
BfwApiSdkDefaultResponseHeaders.CTXS; // ctxs
BfwApiSdkDefaultResponseHeaders.HOST_AUTHORIZATION; // hostauthorization
BfwApiSdkDefaultResponseHeaders.CSRF_TOKEN; // csrft
BfwApiSdkDefaultResponseHeaders.SERVER_TIME; // servertime
```

Expose-headers example *(Mahjfit addition, not in the parent plan)*, so it lists what the backend exposes after B3.
Before (line 690):
```http
Access-Control-Expose-Headers: reqresid, ctxs, hostauthorization
```
After:
```http
Access-Control-Expose-Headers: reqresid, csrft, servertime, ctxs, hostauthorization
```

**`trial.mjs`**: the live call is `const retval = await trial.appStepSigninUser();` (line 6520), and it returns the SDK
response. Print the server time after the three banner lines (6553-6555). (The `graphRefreshJWT` sample at lines 239-255
is inside a `/* */` block and never runs, so it can't be used.)

Before (lines 6553-6556):
```js
console.log("--@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@--");
console.log("--@@@@@@@@@ trial.mjs  @@@@@@@@@--");
console.log("--@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@--");
//console.dir(retval, { depth: null, colors: true })
```
After:
```js
console.log("--@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@--");
console.log("--@@@@@@@@@ trial.mjs  @@@@@@@@@--");
console.log("--@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@--");
console.log('servertime:', retval.getResHeaderServerTime());
//console.dir(retval, { depth: null, colors: true })
```

No change: `README.md` (empty, D7), `schema.graphql` (headers are not in the schema).

### S4c. `src/core/utility/types.ts:246, 260` (JSDoc text)
The store is exposed as `serverStore` (`src/core/sdk/bfw.api.sdk.ts:20`), not `server`. The **option** stays
`server: { storeFile }` (`ApiOptions.server`, `types.ts:263`); only the instance name in the comments changes.

Before (line 246):
```ts
   * `BfwApiSdk.server`. Every server-store setter automatically persists the
```
After:
```ts
   * `BfwApiSdk.serverStore`. Every server-store setter automatically persists the
```
Before (line 260):
```ts
   *   as `BfwApiSdk.server` for the app to drive manually.
```
After:
```ts
   *   as `BfwApiSdk.serverStore` for the app to drive manually.
```
The parent's `manual.md:274-286` (`storeResponseHeaders`) and `README.md` items do not apply (D6, D7).

### S5. Build and ship
In the SDK project run `npm run build`, then `npm pack` (the version stays `1.0.0`, so the file is still
`bfw-api-sdk-1.0.0.tgz`). Then:
- **Angular:** copy the tgz into the `app.mahjfit.com` root (replacing `bfw-api-sdk-1.0.0.tgz`), then run `npm run bfw`
  (`package.json:8`; dependency `"@bfw/api-sdk": "file:bfw-api-sdk-1.0.0.tgz"` at line 82). This is required for F4.
- **Backend:** nothing to do. It has no SDK dependency (D4).

Note: `npm test` points at `tests/bfw-sdk-response.test.ts`, and the `tests/` folder does not exist, so it can't serve as a check here.

---

## Frontend: `app.mahjfit.com`

### F1. `libs/src/context-profile/state.ts`: two new sections
In the file's standard section pattern (banner, `// signal` with `private _x` + `public x = asReadonly()`, then
`// methods` with setters before getters). Placed right after the `_handshaked` section (lines 148-165), before the
`_csrfToken` banner (line 167). Like it, they are runtime only and fed by `AppService`. Banner rows are padded to 73
characters, the same width as the neighbouring sections.

The two signals hold different things:
- `_serverTime`: the **last server time received** (epoch ms), from the latest response's `servertime` header.
- `_serverTimeOffset`: the **gap** "server clock minus device clock" (ms), worked out when `_serverTime` is set.

Before (lines 162-169):
```ts
    // methods ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public setHandshaked(value: boolean): void {
        this._handshaked.set(value);
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _csrfToken ██████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
```
After:
```ts
    // methods ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public setHandshaked(value: boolean): void {
        this._handshaked.set(value);
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _serverTime █████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    // signal ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * Last server time received (epoch ms), from the `servertime` header of the latest api response.
     * Runtime only, never persisted. Fed by AppService's after-response interceptor.
     */
    private readonly _serverTime = signal<number | null>(null);
    public readonly serverTime = this._serverTime.asReadonly();

    // methods ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    public setServerTime(value: number | null): void {
        this._serverTime.set(value);

        // keep the clock gap in step; a clear always resets it, otherwise ignore network jitter
        const offset = value === null ? 0 : value - Date.now();
        if (value === null || Math.abs(offset - this._serverTimeOffset()) >= 1000) {
            this.setServerTimeOffset(offset);
        }
    }
    public clearServerTime(): void {
        this.setServerTime(null);
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _serverTimeOffset ███████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    // signal ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    /**
     * Server clock minus device clock (ms). 0 until the first response.
     * Set only through setServerTime(), so it always matches the last server time.
     */
    private readonly _serverTimeOffset = signal<number>(0);
    public readonly serverTimeOffset = this._serverTimeOffset.asReadonly();

    // methods ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
    private setServerTimeOffset(value: number): void {
        this._serverTimeOffset.set(Number.isFinite(value) ? value : 0);
    }
    /** current server time (epoch ms): device now + gap, current between responses */
    public getServerTimeNow(): number {
        return Date.now() + this._serverTimeOffset();
    }
    /** device clock time at the given server-time moment (for cookie expiry, the browser uses the device clock) */
    private getDeviceTimeAsPerServerTime(serverTime: number): number {
        return serverTime - this._serverTimeOffset();
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ _csrfToken ██████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
```
- `setServerTimeOffset()` is `private`: the gap must never be set apart from the server time it came from.
- No `clearServerTimeOffset()`: `clearServerTime()` resets both, because `setServerTime(null)` brings the gap back to 0.
- `_serverTimeOffset` is declared after `setServerTime()` reads it. That is safe: class fields are initialised before any method can run.
- Getters use the `get` prefix with spelled-out names, like the existing `getSessionExpiry()`/`getSessionKeepLogged()` (`state.ts:763-773`).
- `signal` is already imported (`state.ts:3`). No new import.

### F2. `state.ts:634` `localContextAuthenticated` (lines 626-636)
The direct server-time check. `getSessionExpiry()` stays as it is: `exp * 1000` is already server time.

Before:
```ts
    public readonly localContextAuthenticated = computed<boolean>(() => {
        const token = this.statefulToken();
        const expiry = this.sessionExpiry();

        return (
            typeof token === 'string' &&
            token !== '' &&
            expiry !== 0 &&
            Date.now() < expiry
        );
    });
```
After:
```ts
    public readonly localContextAuthenticated = computed<boolean>(() => {
        const token = this.statefulToken();
        const expiry = this.sessionExpiry();

        return (
            typeof token === 'string' &&
            token !== '' &&
            expiry !== 0 &&
            this.getServerTimeNow() < expiry
        );
    });
```

### F3. The four cookie-expiry setters convert to device time
`new Date(exp` occurs exactly four times in `state.ts` (294, 357, 492, 576); after F3 none is left unconverted.

**F3a.** `setStatefulToken()` (line 282), line 294.

Before (lines 292-295):
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.STATEFUL_TOKEN,
                new Date(exp * 1000),
            );
```
After:
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.STATEFUL_TOKEN,
                new Date(this.getDeviceTimeAsPerServerTime(exp * 1000)),
            );
```

**F3b.** `setStatefulInfo()` (line 351), line 357.

Before (lines 355-358):
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.STATEFUL_INFO,
                new Date(exp),
            );
```
After:
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.STATEFUL_INFO,
                new Date(this.getDeviceTimeAsPerServerTime(exp)),
            );
```

**F3c.** `setUauthorisation()` (line 487), line 492.

Before (lines 490-493):
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.UAUTHORISATION,
                new Date(exp),
            );
```
After:
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.UAUTHORISATION,
                new Date(this.getDeviceTimeAsPerServerTime(exp)),
            );
```

**F3d.** `setPrivilegeToken()` (line 571), line 576.

Before (lines 574-577):
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.PRIVILEGE_TOKEN,
                new Date(exp),
            );
```
After:
```ts
            this.setNextCookiePersistSignalExpiry(
                ContextProfileStateFieldEnum.PRIVILEGE_TOKEN,
                new Date(this.getDeviceTimeAsPerServerTime(exp)),
            );
```

### F4. `src/app/app.service.ts`, `registerAfterApiResponseInterceptor()` (line 412)
The first block inside the interceptor, before `// update csrf token after response` (line 418).

Before (lines 415-422):
```ts
        const interceptor: BfwApiSdkResponseInterceptor = 
            async <T>(res: BfwApiSdkResponse<T>): Promise<BfwApiSdkResponse<T>>  => {

                // update csrf token after response
                const csrfToken = res.getResHeaderCsrfToken();
                if(csrfToken) {
                    this.ctxp.state.setCsrfToken(csrfToken);
                }
```
After:
```ts
        const interceptor: BfwApiSdkResponseInterceptor = 
            async <T>(res: BfwApiSdkResponse<T>): Promise<BfwApiSdkResponse<T>>  => {

                // follow the server clock, refreshed on every response
                const serverTime = res.getResHeaderServerTime();
                if (serverTime) {
                    this.ctxp.state.setServerTime(serverTime);
                }

                // update csrf token after response
                const csrfToken = res.getResHeaderCsrfToken();
                if(csrfToken) {
                    this.ctxp.state.setCsrfToken(csrfToken);
                }
```
(The trailing spaces after `BfwApiSdkResponseInterceptor =` and the double space before `=>` are in the current file; keep them as they are.)
- The interceptors are registered before the handshake (`registerApiInterceptorsOnce()` at `app.service.ts:93`,
  `clientServerHandShake()` at `:100`), and they run inside the SDK call. So the handshake response sets the server time
  before `setStatefulToken()` (line 275) and before the guard runs.
- `getServerTimeNow()` reads `_serverTimeOffset`, so `localContextAuthenticated` recomputes when the gap changes. That covers a token hydrated at boot before the first response.
- Only the success interceptor is touched. The error interceptor (line 444) says in its own comment that the success one
  also runs for errors, so nothing is duplicated there.

### F5. `state.ts:779-799` `debugState`
Add both values next to `handshaked` (line 794), the same way every other signal is listed there.

Before (lines 794-795):
```ts
        handshaked: this.handshaked(),
        localContextAuthenticated: this.localContextAuthenticated(),
```
After:
```ts
        handshaked: this.handshaked(),
        serverTime: this.serverTime(),
        serverTimeOffset: this.serverTimeOffset(),
        localContextAuthenticated: this.localContextAuthenticated(),
```

---

## Security review (clock plan)
| Question | Answer |
|---|---|
| Can a wrong `servertime` grant access? | No. It only changes the **UI's guess** of expiry. The server checks every token with its own clock. At most a screen shows until the next request answers 401 (`terminateSession`, `app.service.ts:484`). |
| Does exposing it leak anything? | No. It is the current time, which is public information. |
| Can it be spoofed? | Only by someone who already controls the HTTPS response, and then everything is lost anyway. Nothing security-relevant trusts it. |

## Checked, no change needed
- SDK `isTokenExpired()` (`src/core/auth/bt.authorization.ts:306`) also uses the device clock, but only through `scoreTokenPair()` (lines 46-47), which only `initializeTokens()` (line 81) uses, through `chooseBestTokens()` (line 98).
  That runs once at startup to pick between the saved and the startup token pair, before any request, so no server time exists yet.
  A wrong pick is already recovered by the SDK's refresh-on-401. No `servertime` use is possible or needed there.
- *(Mahjfit only)* `src/app/module/business/game/phaser/component.ts:2840-2842` (join-table popup countdown) compares
  `request.expiresAtMs` with `Date.now()`. `expiresAtMs` (`phaser/type.ts:263`, `phaser/scenes/type.ts:110`) is never
  assigned anywhere in the frontend or backend, so the countdown always uses its device-only fallback
  (`Date.now() + 15_000`) and does not depend on the server clock. If the server ever sends `expiresAtMs`, that line should
  use `getServerTimeNow()` from the context-profile state. Out of scope here.
- *(Mahjfit only)* `ws-app` Socket.IO messages carry no HTTP response headers, and the frontend reads `servertime` only
  through the SDK's GraphQL/REST interceptors, so WebSocket traffic neither feeds nor needs the gap.

## Verification (clock plan)
1. Backend: `npm run build:app` and `npm run build:ws` pass. After the restart, send one GraphQL call to `app`, with an
   `Origin` the CORS config allows, and check that the response has `servertime: <ms>` and that
   `access-control-expose-headers` includes `servertime`. Example (dev target from `proxy.conf.json`):
   ```bash
   curl -sk -D - -o /dev/null -X POST https://192.168.0.200:20178/graphql \
     -H 'content-type: application/json' -H 'apollo-require-preflight: true' \
     -H 'origin: <allowed app origin>' --data '{"query":"{__typename}"}'
   ```
   Repeat on a REST path (`/rest/...`) and on a failing call (e.g. 401): both must carry `servertime`.
2. SDK: `npm run build` passes; `npx tsx trial.mjs` (`npm run trial` is the same in watch mode) prints `servertime: <number close to now>`.
3. Frontend: `npm run build.debug` passes after `npm run bfw`.
4. Frontend: sign in **without** "keep me logged in", move the device clock ahead past `exp`, reload. You stay signed in, the dashboard opens, and no signin bounce happens. `debugState` shows a large negative `serverTimeOffset`.
5. Frontend: with the clock **behind**, sign in with "keep me logged in" and check in DevTools that the cookie expiry lands at the right device time.
6. Regression: normal signin and signout; host-token 401 reload path (`app.service.ts:502-516`) still works; `git diff` in
   all three repos matches the After snippets above and touches no other file.

## After implementation (AI_TASK_WORKFLOW step 9)
Record the verified change in `docs/ai/WORK_LOG.md` (date, root cause, files per repo, verification results, remaining
risks, and that `OLDCODE`/`NEWCODE` was waived for this task by the user), `docs/ai/DECISIONS.md` (server clock via
`servertime` header + gap, not the device clock, for session expiry), and `docs/ai/FEATURE_MAP.md` (context-profile
state: `serverTime` / `serverTimeOffset`).

## Files touched (summary)
| Project | File | Steps |
|---|---|---|
| Backend | `libs/library-app/src/conf/conf.private.ts` | B1 |
| Backend | `libs/library-app/src/conf/conf.service.ts` | B2 |
| Backend | `libs/library-app/src/req-res-cls/const.ts` | B3a, B3b |
| Backend | `libs/library-app/src/req-res-cls/service.ts` | B4a, B4b |
| SDK | `src/core/utility/headers.ts` | S1 |
| SDK | `src/core/utility/response.ts` | S2, S4a |
| SDK | `src/core/utility/types.ts` | S4c |
| SDK | `manual.md` | S3, S4b |
| SDK | `trial.mjs` | S3 |
| SDK | `bfw-api-sdk-1.0.0.tgz` (rebuilt) | S5 |
| Frontend | `bfw-api-sdk-1.0.0.tgz` (copied), `package-lock.json` (via `npm run bfw`) | S5 |
| Frontend | `libs/src/context-profile/state.ts` | F1, F2, F3a-d, F5 |
| Frontend | `src/app/app.service.ts` | F4 |
