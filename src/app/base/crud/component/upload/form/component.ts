// file: src/app/base/crud/component/upload/form/component.ts
import { Component, inject } from '@angular/core';
import { CrudService } from 'src/app/base/crud/service/entry';
import { UiInputFormComponent } from '@base/ui-input/form/component';

@Component({
  selector: 'crud-upload-form-component',
  standalone: true,
  templateUrl: './template.html',
  styleUrl: './style.scss',
  imports: [UiInputFormComponent],
  providers: [],
})
export class CrudUploadFormComponent {
  public readonly service = inject(CrudService);
}
