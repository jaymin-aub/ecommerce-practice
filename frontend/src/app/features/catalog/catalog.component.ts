import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ProductService } from '../../core/services/product.service';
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

  readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  ngOnInit(): void {
    void this.productService.fetchProducts(1, 10);
  }

  onPageChange(page: number): void {
    void this.productService.fetchProducts(page, 10);
  }

  onAddToCart(productId: number): void {
    console.log('Added to cart:', productId);
  }
}
