// file: src/app/module/business/profile/overview/type.ts

/** one row of Overview's completion checklist */
export interface BMProfileOverviewCheckType {
    key: string;
    label: string;
    done: boolean;
    url: string | null;
}
