import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  standalone: true,
  templateUrl: './form-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldComponent {
  readonly label = input<string>('');
  readonly id = input<string>('');
  readonly error = input<string | null | undefined>(null);
  readonly isTouchedOrDirty = input<boolean>(false);
  readonly required = input<boolean>(false);

  readonly showError = computed<boolean>(() => !!this.error() && this.isTouchedOrDirty());
}
