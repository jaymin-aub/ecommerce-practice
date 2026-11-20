import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { PaginationMeta } from '@shared';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './pagination.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly pagination = input<PaginationMeta | null>(null);
  readonly pageChange = output<number>();

  readonly isFirstPage = computed(() => {
    const meta = this.pagination();
    return !meta || meta.page <= 1;
  });

  readonly isLastPage = computed(() => {
    const meta = this.pagination();
    return !meta || meta.page >= meta.totalPages;
  });

  onPrevious(): void {
    const meta = this.pagination();
    if (meta && meta.page > 1) {
      this.pageChange.emit(meta.page - 1);
    }
  }

  onNext(): void {
    const meta = this.pagination();
    if (meta && meta.page < meta.totalPages) {
      this.pageChange.emit(meta.page + 1);
    }
  }
}
