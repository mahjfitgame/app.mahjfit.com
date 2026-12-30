# Phase 26 — Before / After Plan: Seat Avatar Header Color & Shared Monogram

## Goal
1. Match the exposure-panel avatar circle background and text color with the app header (`tw:bg-primary tw:text-on-primary` instead of hardcoded `#264089`).
2. Reuse the existing shared `UiInputFileUtility.getInitialsMonogram()` helper (`src/app/base/ui-input/file/utility.ts`) so there is zero duplicate monogram logic:
   - **Priority 1:** First letter of `fname` + first letter of `lname` (e.g. `"John Doe"` -> `JD`).
   - **Priority 2:** If first & last name are null/empty, first 2 letters of `username` (e.g. `"spencer"` -> `SP`).
   - **Bottom seat:** Fall back to `ctxp.state.user_file_profile_photo_url_thumb` if seat photo URL is missing.

---

## File 1: `src/app/module/business/game/phaser/template.html`

### Before
```html
@for (avatar of seatAvatarOverlays(); track avatar.key) {
@if (avatar.visible) {
<div
  class="tw:pointer-events-none tw:absolute tw:z-[25] tw:flex tw:items-center tw:justify-center tw:rounded-full tw:overflow-hidden tw:border tw:border-white/75 tw:bg-[#264089] tw:text-white tw:font-bold tw:shadow-sm tw:select-none"
  [style.left.px]="avatar.x" [style.top.px]="avatar.y" [style.width.px]="avatar.size" [style.height.px]="avatar.size"
  [style.fontSize.px]="avatar.size * 0.4" [style.transform]="'translate(-50%, -50%)'" aria-hidden="true">
  @if (avatar.photoUrl && !failedAvatarKeys()[avatar.key]) {
  <img [src]="avatar.photoUrl" alt="" class="tw:w-full tw:h-full tw:object-cover"
    (error)="onAvatarImgError(avatar.key)" />
  } @else {
  <span>{{ avatar.initial }}</span>
  }
</div>
}
}
```

### After
```html
@for (avatar of seatAvatarOverlays(); track avatar.key) {
@if (avatar.visible) {
<div
  class="tw:pointer-events-none tw:absolute tw:z-[25] tw:flex tw:items-center tw:justify-center tw:rounded-full tw:overflow-hidden tw:border tw:border-white/75 tw:bg-primary tw:text-on-primary tw:font-bold tw:shadow-sm tw:select-none"
  [style.left.px]="avatar.x" [style.top.px]="avatar.y" [style.width.px]="avatar.size" [style.height.px]="avatar.size"
  [style.fontSize.px]="avatar.size * 0.4" [style.transform]="'translate(-50%, -50%)'" aria-hidden="true">
  @if (avatar.photoUrl && !failedAvatarKeys()[avatar.key]) {
  <img [src]="avatar.photoUrl" alt="" class="tw:w-full tw:h-full tw:object-cover"
    (error)="onAvatarImgError(avatar.key)" />
  } @else {
  <span>{{ avatar.initial }}</span>
  }
</div>
}
}
```

---

## File 2: `src/app/module/business/game/phaser/component.ts`

### 2A. Import & inject `UiInputFileUtility`

#### Before
```ts
import { BMNewGameRoute } from "@module/business/new-game/route";
```

#### After
```ts
import { BMNewGameRoute } from "@module/business/new-game/route";
import { UiInputFileUtility } from "@base/ui-input/file/utility";
```

And inside `GamePhaserComponent`:
```ts
private readonly fileUtility = inject(UiInputFileUtility);
```

### 2B. `getPlayerAvatar(seat: TableSeat)`

#### Before
```ts
  public getPlayerAvatar(seat: TableSeat): { readonly photoUrl?: string; readonly initial: string } {
    const seatsObj = this.gameState.play_seats();
    const seatUsers = this.gameState.seat_users_by_seat_id();
    let photoUrl: string | undefined;
    let nameSource = "";

    if (seatsObj) {
      for (const [id, s] of Object.entries(seatsObj)) {
        if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
          const seatUserEntry = seatUsers[Number(id)];
          const userObj = s?.user || s?.fr_user || seatUserEntry?.user;
          const rawUrl = userObj?.file_profile_photo_url;
          if (typeof rawUrl === "string" && rawUrl.trim().length > 0) {
            photoUrl = rawUrl.trim();
          } else if (rawUrl && typeof rawUrl === "object") {
            const candidateUrl = rawUrl.thumb || rawUrl.direct || rawUrl.secure;
            if (typeof candidateUrl === "string" && candidateUrl.trim().length > 0) {
              photoUrl = candidateUrl.trim();
            }
          }
          break;
        }
      }
    }

    nameSource = this.getPlayerName(seat);
    const clean = nameSource
      .replace(/\s*\((Offline|Dead)\)/gi, "")
      .replace(/^\(?(Bot|Offline)\)?\s*/i, "")
      .replace(/\s+/g, "")
      .trim();
    const initial = (clean.slice(0, 2) || "PL").toUpperCase();

    return { photoUrl, initial };
  }
```

#### After
```ts
  public getPlayerAvatar(seat: TableSeat): { readonly photoUrl?: string; readonly initial: string } {
    const seatsObj = this.gameState.play_seats();
    const seatUsers = this.gameState.seat_users_by_seat_id();
    let photoUrl: string | undefined;
    let nameSource = "";

    if (seatsObj) {
      for (const [id, s] of Object.entries(seatsObj)) {
        if (this.gameState.seat_position_by_gseat_id()(Number(id)) === seat) {
          const seatUserEntry = seatUsers[Number(id)];
          const userObj = s?.user || s?.fr_user || seatUserEntry?.user;
          const rawUrl = userObj?.file_profile_photo_url;
          if (typeof rawUrl === "string" && rawUrl.trim().length > 0) {
            photoUrl = rawUrl.trim();
          } else if (rawUrl && typeof rawUrl === "object") {
            const candidateUrl = rawUrl.thumb || rawUrl.direct || rawUrl.secure;
            if (typeof candidateUrl === "string" && candidateUrl.trim().length > 0) {
              photoUrl = candidateUrl.trim();
            }
          }

          // Priority 1: first + last name; Priority 2: username
          const firstLast = `${userObj?.fname ?? ""} ${userObj?.lname ?? ""}`.trim();
          nameSource =
            firstLast ||
            s?.user_fullname ||
            s?.fullname ||
            userObj?.username ||
            s?.user_username ||
            s?.username ||
            "";
          break;
        }
      }
    }

    if (seat === "bottom") {
      if (!photoUrl) {
        photoUrl = this.gameState.ctxp.state.user_file_profile_photo_url_thumb || undefined;
      }
      if (!nameSource) {
        nameSource =
          this.gameState.ctxp.state.user_fullname ||
          this.gameState.ctxp.state.user_username ||
          "";
      }
    }

    if (!nameSource) {
      nameSource = this.getPlayerName(seat);
    }

    const cleanName = nameSource
      .replace(/\s*\((Offline|Dead)\)/gi, "")
      .replace(/^\(?(Bot|Offline)\)?\s*/i, "")
      .trim();

    const initial = this.fileUtility.getInitialsMonogram(cleanName) || "PL";
    return { photoUrl, initial };
  }
```

---

## Verification Plan
1. Run `ngc -p tsconfig.app.json --noEmit` to confirm TypeScript and Angular template compilation pass with 0 errors.
2. Verify in UI:
   - Avatar circle uses theme `bg-primary` / `text-on-primary` (matching the header).
   - User with `fname` + `lname` shows `FL` (1st letter of first name + 1st letter of last name).
   - User with null `fname`/`lname` shows first 2 letters of `username`.
