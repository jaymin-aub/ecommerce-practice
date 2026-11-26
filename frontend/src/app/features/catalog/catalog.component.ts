import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ProductCardComponent } from './product-card/product-card.component';
import { AlertComponent, PaginationComponent, SkeletonCardComponent } from '../../shared';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ProductCardComponent, PaginationComponent, SkeletonCardComponent, AlertComponent],
  templateUrl: './catalog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogComponent implements OnInit {
  readonly productService = inject(ProductService);
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  readonly router = inject(Router);

  readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  ngOnInit(): void {
    void this.productService.fetchProducts(1, 10);
  }

  onPageChange(page: number): void {
    void this.productService.fetchProducts(page, 10);
  }

  async onAddToCart(productId: number): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      void this.router.navigate(['/login']);
      return;
    }

    const added = await this.cartService.addToCart(productId);
    if (added) {
      this.productService.decrementStock(productId);
    } else {
      const currentPage = this.productService.pagination()?.page ?? 1;
      void this.productService.fetchProducts(currentPage, 10);
    }
  }
}
