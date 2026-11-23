import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

export type AlertVariant = 'error' | 'warning' | 'info' | 'danger';

@Component({
  selector: 'app-alert',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './alert.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertComponent {
  readonly message = input.required<string>();
  readonly variant = input<AlertVariant>('error');
  readonly retryable = input<boolean>(false);

  readonly retry = output<void>();

  readonly containerClasses = computed(() => {
    const base = 'flex items-center justify-between p-4 rounded-xl border text-sm';
    const variantMap: Record<AlertVariant, string> = {
      error:
        'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300',
      danger:
        'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300',
      warning:
        'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300',
      info: 'bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950/40 dark:border-sky-900 dark:text-sky-300',
    };
    return `${base} ${variantMap[this.variant()]}`;
  });

  readonly iconClasses = computed(() => {
    const variantMap: Record<AlertVariant, string> = {
      error: 'text-rose-500 dark:text-rose-400',
      danger: 'text-rose-500 dark:text-rose-400',
      warning: 'text-amber-500 dark:text-amber-400',
      info: 'text-sky-500 dark:text-sky-400',
    };
    return `w-5 h-5 flex-shrink-0 mr-3 ${variantMap[this.variant()]}`;
  });

  onRetry(): void {
    this.retry.emit();
  }
}
