import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import type { CartItemDto } from '@shared';

@Component({
  selector: 'app-cart-item',
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './cart-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
  readonly item = input.required<CartItemDto>();

  readonly updateQuantity = output<number>();
  readonly remove = output<void>();

  onIncrement(): void {
    this.updateQuantity.emit(this.item().quantity + 1);
  }

  onDecrement(): void {
    if (this.item().quantity > 1) {
      this.updateQuantity.emit(this.item().quantity - 1);
    }
  }

  onRemove(): void {
    this.remove.emit();
  }
}
