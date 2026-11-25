import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import type { ApiResponse, PaginationMeta, ProductDto } from '@shared';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  readonly #http = inject(HttpClient);

  readonly #products = signal<readonly ProductDto[]>([]);
  readonly #pagination = signal<PaginationMeta | null>(null);
  readonly #loading = signal<boolean>(false);
  readonly #error = signal<string | null>(null);

  readonly products = this.#products.asReadonly();
  readonly pagination = this.#pagination.asReadonly();
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();

  async fetchProducts(page: number = 1, limit: number = 10): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      // Why HttpParams is better:
      // 1. Automatic URL Encoding: If a search query has spaces, ampersands, or special characters (e.g., brand = "Dolce & Gabbana"), manual
      // strings break the URL. HttpParams automatically encodes & into %26.
      // 2. Conditional Parameters: You can easily chain or append optional filters (like categories or search keywords).
      // 3. Immutability Nuance: In Angular, HttpParams is immutable. Calling .set() returns a new instance rather than modifying the old one.
      const params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

      // firstValueFrom() converts an RxJS Observable into a standard JavaScript Promise:
      //  With Observable (Older Callback Style):
      // this.http.get(url).subscribe({
      //   next: (data) => this.#products.set(data),
      //   error: (err) => this.#error.set(err.message),
      // });
      const response = await firstValueFrom(
        this.#http.get<ApiResponse<readonly ProductDto[]>>(`${API_BASE_URL}/products`, { params }),
      );

      this.#products.set(response.data);
      this.#pagination.set(response.pagination ?? null);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
          ? err.error.message
          : err instanceof Error
            ? err.message
            : 'Failed to fetch products';

      this.#error.set(errorMessage);
    } finally {
      this.#loading.set(false);
    }
  }

  decrementStock(productId: number, amount: number = 1): void {
    this.#products.update((products) =>
      products.map((p) =>
        p.id === productId ? { ...p, stock: Math.max(0, p.stock - amount) } : p,
      ),
    );
  }

  restoreStock(productId: number, amount: number = 1): void {
    this.#products.update((products) =>
      products.map((p) =>
        p.id === productId ? { ...p, stock: p.stock + amount } : p,
      ),
    );
  }
}
