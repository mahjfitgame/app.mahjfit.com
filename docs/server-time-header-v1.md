# Clock plan: follow server time (`servertime` header)

> Separate from the signin Fix A plan. Implemented 2026-12-24 (backend, SDK, frontend); runtime verification steps below still to run.

## Context
The frontend checks token expiry with the device clock (`state.ts:634`), and it sets cookie expiry from token expiry
(`state.ts:292, 355, 490, 574`). If the device clock is wrong, the app thinks the token has expired (or not)
while the server thinks otherwise. Goal: a project-standard server-time header on **every** response, and the frontend
judges expiry by server time.

## Why keep a "gap" instead of using the header value directly
1. **A header value is a snapshot.** It is right only at the moment the response arrived; a minute later it is a minute old.
   `server now = device now + gap` stays current between responses. Every response refreshes the gap.
2. **The browser deletes cookies by the device clock.** A cookie expiry must be written in device time,
   so a server-time expiry has to be converted (`server time - gap`) for those four cookie setters.
The expiry **check** itself compares directly in server time: `getServerTimeNow() < exp`. Nothing is subtracted there.

## Implementation order (must be followed, or a build fails)
1. **Backend** (B1-B4), then restart every app.
2. **SDK** (S1-S5), then install the new tgz in the Angular app and the backend.
3. **Frontend** (F1-F5). F4 calls `getResHeaderServerTime()`, which exists only once the new SDK is installed, so `ng build` fails if this step goes first.

Line numbers below are today's, before any edit. Where one step shifts lines for a later one (`manual.md` in S3 and S4), place the edit by the quoted text, not the number.

## Backend: `bfw.nestjs.microservice_api_github` (same pattern as `reqresid`/`csrft`)
**Naming standard used:** lowercase, no `x-` prefix, one word (`reqresid`, `csrft`, `ctxs`, `hostauthorization`).
**Header:** `servertime`. **Value:** epoch milliseconds as a string, e.g. `1766570000123`.

**B1.** `libs/library-app/src/conf/conf.private.ts:148`, after `CONFPR_HEADER_KEY_CSRF_TOKEN`
```ts
export const CONFPR_HEADER_KEY_SERVER_TIME: string = "servertime"; // server clock (epoch ms) on every response
```

**B2.** `libs/library-app/src/conf/conf.service.ts`, after `headerKeyCsrfToken` (line 57)
```ts
    public get headerKeyServerTime(): string {
        return cnfpvt.CONFPR_HEADER_KEY_SERVER_TIME;
    }
```

**B3.** `libs/library-app/src/req-res-cls/const.ts:25`, `REQRESCLS_EXPOSED_HEADERS` (and add the constant to the import on line 1)
```ts
    CONFPR_HEADER_KEY_REQ_RES_ID, // conf.headerKeyReqResId,
    CONFPR_HEADER_KEY_CSRF_TOKEN, // conf.headerKeyCsrfToken,
    CONFPR_HEADER_KEY_SERVER_TIME, // conf.headerKeyServerTime,
```
(Response only, so it is **not** added to `REQRESCLS_ALLOWED_HEADERS`.)

**B4.** `libs/library-app/src/req-res-cls/service.ts`

In `applyResponseHeaders()` (line 145), after the `reqResId` block:
```ts
            // server clock on every response, set last so it is the latest moment
            this.setResHeaderServerTime(Date.now(), res, req);
```
(inside the existing `if(req && res)` block, right after the `// apply reqResId` block, lines 179-182. `ReqResHeaderValue`, `Request` and `Response` are already imported, at lines 2 and 8.)

New setter, next to `setResHeaderCsrfToken()`. It has the same signature and body as every other `setResHeader*`,
including `value: ReqResHeaderValue` (`number | string | string[]`, `req-res-cls/type.ts:6`), so the number goes in as is:
```ts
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
```
- `applyResponseHeaders()` runs through `onHeaders` right before **every** response is sent (`service.ts:137-140`), including error responses.
- The middleware is registered once in `LibraryAppService.initExpressApp()` (`library.app.service.ts:661`), which every app's `main.ts` uses (`app`, `shared-app`, `business-app`, `rest-app`, `ws-app`). So the gateway (`app`), the client-facing server, stamps its own clock, and no subgraph forwarding is needed in `supergraph/config/config.ts`. It only forwards the headers it names, so a subgraph's `servertime` never leaks through.
- Restart **every** running app: they all share `library-app`, and only a restarted app sends the header. The browser needs at least `app` (gateway, GraphQL) and `rest-app`, because the Angular SDK interceptor covers both GraphQL and REST.

## SDK: `bfw.nodejs.api.sdk_embedded_github` (hand-written; follow the SDK checklist)

**S1.** `src/core/utility/headers.ts:24`, inside `BfwApiSdkDefaultResponseHeaders` (lines 20-25). Not the request list `BfwApiSdkDefaultRequestHeaders`, which also has a `CSRF_TOKEN: 'csrft'` line, at line 9.
Nothing loops over this object: every use reads one named key (`response.ts:56-68`, `server-side/headers.ts:12-14`), so adding a key changes no existing behaviour.
```ts
  CSRF_TOKEN: 'csrft',
  /** Server clock in epoch milliseconds, sent on every response. */
  SERVER_TIME: 'servertime',
```
⚠ Do **not** add it to `BfwApiSdkServerStoreHeaders` (`src/core/server-side/headers.ts:11`), and add no `saveHeaderServerTime()`.
That list names the session headers the server store can keep (`csrft`, `ctxs`, `hostauthorization`, `statefulauthorization`,
`privilegeauthorization`). A stored server time would be stale the moment it was saved, the same reason `reqresid` is left out there.
The SDK never stores or resends any header on its own (`README.md:211-212`), so leaving it out is enough.

**S2.** `src/core/utility/response.ts`

Add to the `BfwApiSdkResponseHeaders` type:
```ts
  /** Server clock in epoch milliseconds (string on the wire). */
  readonly servertime?: string;
```
New getter, after `getResHeaderCsrfToken()`:
```ts
  /** Server time of this response in epoch ms, or undefined when missing or invalid. */
  public getResHeaderServerTime(): number | undefined {
    const value = Number(this.getResponseHeader(BfwApiSdkDefaultResponseHeaders.SERVER_TIME));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
```
It is the only `getResHeader*` that returns a number, not a string. This is on purpose: the value means a number,
so parsing it once in the SDK saves every consumer from doing it. The raw string is still available through `getHeader('servertime')`.

**S3. Docs and trial**
- `manual.md` §8.10: add `response.getResHeaderServerTime(); // epoch ms (number)` after `getResHeaderCsrfToken()` (line 680),
  and `BfwApiSdkDefaultResponseHeaders.SERVER_TIME; // servertime` after the `CSRF_TOKEN` constant (line 692).
- `README.md:29`: add `console.log(response.getResHeaderServerTime());` after the `getResHeaderCsrfToken()` line.
- `trial.mjs`: the live call is `const retval = await trial.appStepSigninUser();` (line 6526), and it returns the SDK response.
  After the three `console.log("--@@@...")` banner lines (6559-6561), add `console.log('servertime:', retval.getResHeaderServerTime());`.
  (The `graphRefreshJWT` sample at lines 245-261 is inside a `/* */` block and never runs, so it can't be used.)
- `schema.graphql`: no change (headers are not in the schema).

**S4. Align the existing docs with the code** (they are wrong today, and this change touches the same sections)

`manual.md:274-286`, server config example. `ServerOptions` has only `storeFile` (`src/core/utility/types.ts:240-253`),
there is no `storeResponseHeaders`, nothing is replayed automatically, and there is no header-setter allowlist.

Confirmed, not a guess. `storeResponseHeaders` existed, and SDK commit `600e4f22` ("updated server store functionality",
27 Aug 2026) removed it. That commit deleted `storeResponseHeaders?: string[]` from `types.ts`, deleted the old
`utility/server.store.ts` with its automatic capture, cut it from `http.client.ts`, and updated `README.md`, but not `manual.md`.
Today the option appears only in `manual.md` (also in the copies installed in the backend and Angular `node_modules`), never in code.
The one server-side user, the backend's `libs/dynamic-app/src/third-party-apis/bfw-api/service.ts`, matches this:
- it passes only `server: { storeFile }` (line 356);
- it saves each header with the named `serverStore.saveHeader*()` methods (lines 69-151);
- it restores them itself on start (`restoreFromServerStore()`, line 256: "the store injects nothing by itself").

Before:
```ts
  // Optional. Defining `server` switches the SDK to server-side mode and makes
  // this file the single source of truth for the bearer token pair of each domain, the
  // shared cookie jar and the stored response headers. Leave it undefined for
  // client/browser mode.
  server: {
    storeFile: "bfw.store.json",
    // Response headers captured into storeFile and replayed as request headers
    // on later calls, shared by both domains. Also the allowlist for header
    // setters such as setHeaderCsrfToken. Never include reqresid: it is a
    // per-request correlation id.
    // Defaults to ["csrft", "ctxs", "hostauthorization"].
    storeResponseHeaders: ["csrft", "ctxs", "hostauthorization"],
  },
```
After:
```ts
  // Optional. Defining `server` switches the SDK to server-side mode and makes
  // this file the single source of truth for the bearer token pair of each domain, the
  // shared cookie jar and the stored response headers. Leave it undefined for
  // client/browser mode.
  server: {
    // the only option. Headers are stored only when the app calls the named savers on
    // sdk.serverStore (saveHeaderCsrfToken, saveHeaderCtxs, saveHeaderHostAuthorization,
    // saveHeaderStatefulAuthorization, saveHeaderPrivilegeAuthorization), never automatically.
    // reqresid and servertime are never stored: one is per request, the other is a live clock.
    storeFile: "bfw.store.json",
  },
```

`manual.md:692`, wrong value in the comment:
```ts
BfwApiSdkDefaultResponseHeaders.CSRF_TOKEN; //csrf_token
```
becomes:
```ts
BfwApiSdkDefaultResponseHeaders.CSRF_TOKEN; // csrft
```

`src/core/utility/response.ts:10`, the `BfwApiSdkResponseHeaders` key does not match the wire name, so `headers.csrftoken` is always `undefined`:
```ts
  readonly csrftoken?: string;
```
becomes:
```ts
  readonly csrft?: string;
```
Type-only change. Nothing reads `headers.csrftoken`, neither in the SDK nor in the Angular app. Everything uses `getResHeaderCsrfToken()`.

`README.md` (lines 170, 181, 185, 228, 229, 264, 265, 276-282, 289) and `src/core/utility/types.ts:246, 260`:
the store is exposed as `serverStore` (`src/core/sdk/bfw.api.sdk.ts:20`), not `server`. Rename the instance uses only.

| Before | After |
|---|---|
| `api.server?.saveHeaderCsrfToken(...)` (and every other `api.server`) | `api.serverStore?.saveHeaderCsrfToken(...)` |
| `` expose it as `api.server` `` / `` `BfwApiSdk.server` `` | `` expose it as `api.serverStore` `` / `` `BfwApiSdk.serverStore` `` |

The **option** stays `server: { storeFile }` (`ApiOptions.server`), and the Angular app already uses `serverStore` (`libs/src/third-party-apis/bfw-api/service.ts:118`).

**S5. Build and ship:** `npm run build`, then `npm pack` (the version stays `1.0.0`, so the file is still `bfw-api-sdk-1.0.0.tgz`). Then:
- **Angular:** copy the tgz into the root, then run `npm run bfw` (`package.json:8`). This is required for F4.
- **Backend:** copy the same tgz into the root, then run `npm run bfw` (`package.json:14`, dependency at line 104). It keeps one SDK version across projects.
  The backend's SDK client reads headers only through named getters (`libs/dynamic-app/src/third-party-apis/bfw-api/service.ts:664-685`), so it needs no code change.
Note: `npm test` points at `tests/bfw-sdk-response.test.ts` and `tests/ws-client-auth.test.ts`, which do not exist, so it can't serve as a check here.

## Frontend: `bfw.angular_web_github`

**F1.** `libs/src/context-profile/state.ts`: two sections in the file's standard section pattern
(banner, `// signal` with `private _x` + `public x = asReadonly()`, then `// methods` with setters before getters).
Place them right after the `_handshaked` section (`state.ts:149-166`). Like it, they are runtime only and fed by `AppService`.
Pad the banner rows to the same width as the neighbouring sections.

The two signals hold different things:
- `_serverTime`: the **last server time received** (epoch ms), from the latest response's `servertime` header.
- `_serverTimeOffset`: the **gap** "server clock minus device clock" (ms), worked out when `_serverTime` is set.

```ts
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
```
- `setServerTimeOffset()` is `private`: the gap must never be set apart from the server time it came from.
- No `clearServerTimeOffset()`: `clearServerTime()` resets both, because `setServerTime(null)` brings the gap back to 0.
- Getters use the `get` prefix with spelled-out names, like the existing `getSessionExpiry()`/`getSessionKeepLogged()` (`state.ts:763-773`) and the naming rule in `.agents/coding-rules.md`.

**F2.** `state.ts:634` `localContextAuthenticated`. This is the direct server-time check.

Before:
```ts
            Date.now() < expiry
```
After:
```ts
            this.getServerTimeNow() < expiry
```
`getSessionExpiry()` stays as it is: `exp * 1000` is already server time.

**F3.** The cookie expiry setters convert to device time.

`state.ts:294` (`setStatefulToken`):
```ts
                new Date(exp * 1000),
```
becomes:
```ts
                new Date(this.getDeviceTimeAsPerServerTime(exp * 1000)),
```
`state.ts:357, 492, 576` (`setStatefulInfo`, `setUauthorisation`, `setPrivilegeToken`):
```ts
                new Date(exp),
```
becomes:
```ts
                new Date(this.getDeviceTimeAsPerServerTime(exp)),
```

**F4.** `src/app/app.service.ts`, `registerAfterApiResponseInterceptor()`: the first block inside the interceptor, before `// update csrf token` (line 397)
```ts
                // follow the server clock, refreshed on every response
                const serverTime = res.getResHeaderServerTime();
                if (serverTime) {
                    this.ctxp.state.setServerTime(serverTime);
                }
```
- The interceptors are registered before the handshake (`app.service.ts:73` before `:80`), and they run inside the SDK call.
  So the handshake response sets the server time before `setStatefulToken()` (line 255) and before the guard runs.
- `getServerTimeNow()` reads `_serverTimeOffset`, so `localContextAuthenticated` recomputes when the gap changes. That covers a token hydrated at boot before the first response.

**F5.** `state.ts:779-799` `debugState`: add both values next to `handshaked`, the same way every other signal is listed there
```ts
        handshaked: this.handshaked(),
        serverTime: this.serverTime(),
        serverTimeOffset: this.serverTimeOffset(),
```

## Security review (clock plan)
| Question | Answer |
|---|---|
| Can a wrong `servertime` grant access? | No. It only changes the **UI's guess** of expiry. The server checks every token with its own clock. At most a screen shows until the next request answers 401 (`terminateSession`). |
| Does exposing it leak anything? | No. It is the current time, which is public information. |
| Can it be spoofed? | Only by someone who already controls the HTTPS response, and then everything is lost anyway. Nothing security-relevant trusts it. |

## Checked, no change needed
- SDK `isTokenExpired()` (`src/core/auth/bt.authorization.ts:306`) also uses the device clock, but only through `scoreTokenPair()` (lines 46-47), which only `initializeTokens()` (line 81) uses, through `chooseBestTokens()` (line 98).
  That runs once at startup to pick between the saved and the startup token pair, before any request, so no server time exists yet.
  A wrong pick is already recovered by the SDK's refresh-on-401. No `servertime` use is possible or needed there.

## Verification (clock plan)
1. Backend: send one GraphQL call to the gateway and check that the response has `servertime: <ms>`, and that `access-control-expose-headers` includes `servertime`.
2. SDK: in `trial.mjs`, `getResHeaderServerTime()` prints a number close to now.
3. Frontend: sign in **without** "keep me logged in", move the device clock ahead past `exp`, reload. You stay signed in, the dashboard opens, and no signin bounce happens.
4. Frontend: with the clock **behind**, sign in with "keep me logged in" and check in DevTools that the cookie expiry lands at the right device time.
5. Regression: normal signin and signout; `ng build`; SDK `npm run build`.
