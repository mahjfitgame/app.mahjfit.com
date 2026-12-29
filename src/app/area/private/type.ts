// file: src/app/area/private/type.ts
import { Portal } from "@angular/cdk/portal";

export interface PrivateAreaModuleInfoType {
    icon: string | null,
    url: string | null,
    title: string | null, 
    hint: string | null,
    i18n: null | {
        title: string | null,
        hint: string | null
    },
    /** plain text after the title, e.g. a sub-module's parent record. optional: modules leave it out */
    subTitle?: string | null,
}

export type SlotEndSideBarTabLabelType = Portal<any>;
export type SlotEndSideBarTabBodyType = Portal<any>;
export type EndSideBarOnCloseCallbackType = Record<string, (() => void) | null> | null;