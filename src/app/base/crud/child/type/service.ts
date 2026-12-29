// file: src/app/base/crud/child/type/service.ts
import { PrivateAreaLayoutSlotEnum } from "@area/private/enum";
import { CrudService } from "src/app/base/crud/service/entry";
import { CrudChildType } from "./crud";

/** A module service that hosts a CRUD child, next to FoundationModuleServiceType. */
export interface CrudChildServiceType {
    /** layout slot keys for the module template */
    PrivateAreaLayoutSlotEnum: typeof PrivateAreaLayoutSlotEnum;

    /** the shared CRUD engine - a handle for templates and sub-components (service.crud.*) */
    crud: CrudService;

    /** this module's CRUD class - the constructor calls crudChild.init() once */
    crudChild: CrudChildType;
}
