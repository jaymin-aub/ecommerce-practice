import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import type { ProductDto } from '@shared';
import { ButtonComponent } from '../../../shared';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, ButtonComponent],
  templateUrl: './product-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  readonly product = input.required<ProductDto>();
  readonly addToCart = output<number>();

  readonly isOutOfStock = computed(() => this.product().stock === 0);

  onAddToCart(): void {
    if (!this.isOutOfStock()) {
      this.addToCart.emit(this.product().id);
    }
  }
}
