// file: src/app/base/crud/directive/listing.row.drag.ts
import { Directive, inject } from "@angular/core";
import { CDK_DROP_LIST, CdkDropList } from "@angular/cdk/drag-drop";

// marks the listing's ROW drop list (mat-card-content), so a row handle can find it
@Directive({
  selector: '[cdkDropList][crudListingRowDropList]',
  standalone: true,
})
export class CrudListingRowDropListDirective {
  public readonly dropList = inject(CdkDropList, { self: true });
}

// on the handle <td>: its cdkDrag joins the ROW list, skipping the table's column list
@Directive({
  selector: '[crudListingRowHandleCell]',
  standalone: true,
  providers: [{
    provide: CDK_DROP_LIST,
    useFactory: () => inject(CrudListingRowDropListDirective).dropList,
  }],
})
export class CrudListingRowHandleCellDirective {}
