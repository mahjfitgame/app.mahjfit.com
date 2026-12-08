// file: src/app/base/crud/provider.ts
import { Provider } from "@angular/core";
import { CrudUtility } from "@base/crud/utility";
import { CrudValidation } from "@base/crud/validation";
import { CrudUrl } from "@base/crud/url";
import { CrudRoute } from "@base/crud/route";
import { CrudService } from "src/app/base/crud/service/entry";
import { CrudComponentService } from "src/app/base/crud/component/service";
import { CrudState } from "./state/entry";
import { UI_INPUT_FORM_HELPER_PROVIDER } from "@base/ui-input/form/provider";

export const CRUD_HELPER_PROVIDER: Provider[] = [
    ...UI_INPUT_FORM_HELPER_PROVIDER,
    CrudComponentService,
    CrudRoute,
    CrudState,
    CrudUtility,
    CrudValidation,
    CrudUrl,
];
export const CRUD_PROVIDER: Provider[] = [
    ...CRUD_HELPER_PROVIDER,
    CrudService,
];
