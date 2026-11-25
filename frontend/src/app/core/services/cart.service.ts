import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import type {
  AddToCartDto,
  ApiResponse,
  CartItemDto,
  CartSummaryDto,
  UpdateCartItemDto,
} from '@shared';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  readonly #http = inject(HttpClient);

  readonly #cart = signal<CartSummaryDto | null>(null);
  readonly #loading = signal<boolean>(false);
  readonly #error = signal<string | null>(null);
  readonly #isDrawerOpen = signal<boolean>(false);

  // Public Readonly & Computed Views
  readonly cart = this.#cart.asReadonly();
  readonly items = computed<readonly CartItemDto[]>(() => this.#cart()?.items ?? []);
  readonly totalQuantity = computed<number>(() => this.#cart()?.totalQuantity ?? 0);
  readonly subtotal = computed<number>(() => this.#cart()?.subtotal ?? 0);
  readonly tax = computed<number>(() => this.#cart()?.tax ?? 0);
  readonly grandTotal = computed<number>(() => this.#cart()?.grandTotal ?? 0);
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();
  readonly isDrawerOpen = this.#isDrawerOpen.asReadonly();

  // Drawer Controls
  openDrawer(): void {
    this.#isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.#isDrawerOpen.set(false);
  }

  toggleDrawer(): void {
    this.#isDrawerOpen.update((open) => !open);
  }

  async fetchCart(): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.get<ApiResponse<CartSummaryDto>>(`${API_BASE_URL}/cart`),
      );
      this.#cart.set(response.data);
    } catch (err: unknown) {
      this.handleError(err, 'Failed to fetch cart');
    } finally {
      this.#loading.set(false);
    }
  }

  async addToCart(productId: number, quantity: number = 1): Promise<boolean> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const payload: AddToCartDto = { productId, quantity };
      const response = await firstValueFrom(
        this.#http.post<ApiResponse<CartSummaryDto>>(`${API_BASE_URL}/cart/items`, payload),
      );
      this.#cart.set(response.data);
      this.openDrawer();
      return true;
    } catch (err: unknown) {
      this.handleError(err, 'Failed to add item to cart');
      return false;
    } finally {
      this.#loading.set(false);
    }
  }

  async updateQuantity(productId: number, quantity: number): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const payload: UpdateCartItemDto = { quantity };
      const response = await firstValueFrom(
        this.#http.patch<ApiResponse<CartSummaryDto>>(
          `${API_BASE_URL}/cart/items/${productId}`,
          payload,
        ),
      );
      this.#cart.set(response.data);
    } catch (err: unknown) {
      this.handleError(err, 'Failed to update item quantity');
    } finally {
      this.#loading.set(false);
    }
  }

  async removeItem(productId: number): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.delete<ApiResponse<CartSummaryDto>>(
          `${API_BASE_URL}/cart/items/${productId}`,
        ),
      );
      this.#cart.set(response.data);
    } catch (err: unknown) {
      this.handleError(err, 'Failed to remove item from cart');
    } finally {
      this.#loading.set(false);
    }
  }

  async clearCart(): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.delete<ApiResponse<CartSummaryDto>>(`${API_BASE_URL}/cart`),
      );
      this.#cart.set(response.data);
    } catch (err: unknown) {
      this.handleError(err, 'Failed to clear cart');
    } finally {
      this.#loading.set(false);
    }
  }

  private handleError(err: unknown, defaultMessage: string): void {
    const errorMessage =
      err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
        ? err.error.message
        : err instanceof Error
          ? err.message
          : defaultMessage;

    this.#error.set(errorMessage);
  }
}
