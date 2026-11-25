import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CartItemComponent } from '../cart-item/cart-item.component';
import { ButtonComponent } from '../../../shared';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CurrencyPipe, CartItemComponent, ButtonComponent],
  templateUrl: './cart-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartDrawerComponent {
  readonly cartService = inject(CartService);
  readonly authService = inject(AuthService);
  readonly router = inject(Router);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cartService.isDrawerOpen()) {
      this.cartService.closeDrawer();
    }
  }

  onUpdateQuantity(productId: number, quantity: number): void {
    void this.cartService.updateQuantity(productId, quantity);
  }

  onRemoveItem(productId: number): void {
    void this.cartService.removeItem(productId);
  }

  onCheckout(): void {
    if (!this.authService.isLoggedIn()) {
      this.cartService.closeDrawer();
      void this.router.navigate(['/login']);
      return;
    }
    void this.cartService.clearCart();
  }
}
