import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { CartDrawerComponent } from './features/cart/cart-drawer/cart-drawer.component';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, CartDrawerComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App implements OnInit {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      void this.cartService.fetchCart();
    }
  }
}
