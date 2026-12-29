// file: src/app/area/protected/component.ts
/*
The protected area already has its own layout slot. Right now it just borrows the open layout, so switching is one line plus building the new layout.

Where it's decided: src/app/area/protected/route.ts:40-45


component: () => import('@area/open/component').then((c) => c.OpenAreaLayoutComponent),
Each area's definition().component is its layout shell. Every page under /account renders inside that shell's <router-outlet>.

To give the protected area its own layout:

Build the layout component. src/app/area/protected/component.ts, template.html and style.scss already exist but are empty. Write ProtectedAreaLayoutComponent there, using src/app/area/open/component.ts as your pattern:
selector, templateUrl, imports
your header, sidebar and footer
a <router-outlet> where the pages go
Point the route at it. In protected/route.ts, switch the component back to the commented OLDCODE line:

component: () => import('@area/protected/component').then((c) => c.ProtectedAreaLayoutComponent),
Navigation (optional). If the new shell needs its own menu, use src/app/area/protected/nav/ instead of the open area's nav.
What stays the same:

Guard: canMatch: [AreaGuard.CanMatchAuthenticatedOrRedirect] stays on the area, so signed-out users still never load the protected layout.
Child pages and URLs: they render inside whichever layout the area points to, so nothing changes in them.
Routing: src/app/area/route.ts already builds each area separately, so it needs no changes.
Rule to remember: layout belongs to the area, not the page. Changing one area's component line changes the shell for every page in that area. The private and auth areas already work this way, with their own layouts.
*/