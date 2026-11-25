import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CartService } from './cart.service';
import { API_BASE_URL } from '../config/api.config';
import type { CartSummaryDto } from '@shared';

describe('CartService', () => {
  let service: CartService;
  let httpMock: HttpTestingController;

  const mockCart: CartSummaryDto = {
    userId: 1,
    items: [
      {
        productId: 101,
        title: 'Test Smartphone',
        price: 500,
        thumbnail: 'https://example.com/phone.jpg',
        quantity: 2,
        itemTotal: 1000,
        taxPercentage: 18,
      },
    ],
    totalQuantity: 2,
    subtotal: 1000,
    tax: 180,
    grandTotal: 1180,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CartService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should initialize with default states and empty computed totals', () => {
    expect(service.cart()).toBeNull();
    expect(service.items()).toEqual([]);
    expect(service.totalQuantity()).toBe(0);
    expect(service.subtotal()).toBe(0);
    expect(service.tax()).toBe(0);
    expect(service.grandTotal()).toBe(0);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
    expect(service.isDrawerOpen()).toBe(false);
  });

  describe('Drawer Controls', () => {
    it('openDrawer should set isDrawerOpen to true', () => {
      service.openDrawer();
      expect(service.isDrawerOpen()).toBe(true);
    });

    it('closeDrawer should set isDrawerOpen to false', () => {
      service.openDrawer();
      expect(service.isDrawerOpen()).toBe(true);
      service.closeDrawer();
      expect(service.isDrawerOpen()).toBe(false);
    });

    it('toggleDrawer should toggle isDrawerOpen state', () => {
      expect(service.isDrawerOpen()).toBe(false);
      service.toggleDrawer();
      expect(service.isDrawerOpen()).toBe(true);
      service.toggleDrawer();
      expect(service.isDrawerOpen()).toBe(false);
    });
  });

  describe('fetchCart', () => {
    it('should fetch cart, update loading, and populate cart & computed signals', async () => {
      const fetchPromise = service.fetchCart();

      expect(service.loading()).toBe(true);
      expect(service.error()).toBeNull();

      const req = httpMock.expectOne(`${API_BASE_URL}/cart`);
      expect(req.request.method).toBe('GET');

      req.flush({
        success: true,
        message: 'Cart fetched successfully',
        data: mockCart,
      });

      await fetchPromise;

      expect(service.loading()).toBe(false);
      expect(service.cart()).toEqual(mockCart);
      expect(service.items()).toEqual(mockCart.items);
      expect(service.totalQuantity()).toBe(2);
      expect(service.subtotal()).toBe(1000);
      expect(service.tax()).toBe(180);
      expect(service.grandTotal()).toBe(1180);
      expect(service.error()).toBeNull();
    });

    it('should capture error when fetchCart fails', async () => {
      const fetchPromise = service.fetchCart();

      const req = httpMock.expectOne(`${API_BASE_URL}/cart`);
      req.flush(
        { success: false, message: 'Unauthorized access' },
        { status: 401, statusText: 'Unauthorized' },
      );

      await fetchPromise;

      expect(service.loading()).toBe(false);
      expect(service.error()).toBe('Unauthorized access');
      expect(service.cart()).toBeNull();
    });
  });

  describe('addToCart', () => {
    it('should post item to cart, update cart signal, automatically open drawer, and return true', async () => {
      expect(service.isDrawerOpen()).toBe(false);

      const addPromise = service.addToCart(101, 2);

      expect(service.loading()).toBe(true);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ productId: 101, quantity: 2 });

      req.flush({
        success: true,
        message: 'Item added to cart',
        data: mockCart,
      });

      const result = await addPromise;

      expect(result).toBe(true);
      expect(service.loading()).toBe(false);
      expect(service.cart()).toEqual(mockCart);
      expect(service.totalQuantity()).toBe(2);
      expect(service.isDrawerOpen()).toBe(true);
    });

    it('should capture backend error on addToCart failure and return false', async () => {
      const addPromise = service.addToCart(101, 50);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items`);
      req.flush(
        { success: false, message: 'Insufficient stock available' },
        { status: 400, statusText: 'Bad Request' },
      );

      const result = await addPromise;

      expect(result).toBe(false);
      expect(service.loading()).toBe(false);
      expect(service.error()).toBe('Insufficient stock available');
    });
  });

  describe('updateQuantity', () => {
    it('should patch item quantity and update cart signals', async () => {
      const updatedCart: CartSummaryDto = {
        ...mockCart,
        items: [{ ...mockCart.items[0], quantity: 3, itemTotal: 1500 }],
        totalQuantity: 3,
        subtotal: 1500,
        tax: 270,
        grandTotal: 1770,
      };

      const updatePromise = service.updateQuantity(101, 3);

      expect(service.loading()).toBe(true);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items/101`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ quantity: 3 });

      req.flush({
        success: true,
        message: 'Cart item updated successfully',
        data: updatedCart,
      });

      await updatePromise;

      expect(service.loading()).toBe(false);
      expect(service.cart()).toEqual(updatedCart);
      expect(service.totalQuantity()).toBe(3);
      expect(service.subtotal()).toBe(1500);
      expect(service.tax()).toBe(270);
      expect(service.grandTotal()).toBe(1770);
    });

    it('should handle error when updateQuantity fails', async () => {
      const updatePromise = service.updateQuantity(101, 100);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items/101`);
      req.flush(
        { success: false, message: 'Insufficient stock available' },
        { status: 400, statusText: 'Bad Request' },
      );

      await updatePromise;

      expect(service.loading()).toBe(false);
      expect(service.error()).toBe('Insufficient stock available');
    });
  });

  describe('removeItem', () => {
    it('should delete item from cart and update cart signals', async () => {
      const emptyCart: CartSummaryDto = {
        userId: 1,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      };

      const removePromise = service.removeItem(101);

      expect(service.loading()).toBe(true);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items/101`);
      expect(req.request.method).toBe('DELETE');

      req.flush({
        success: true,
        message: 'Item removed from cart',
        data: emptyCart,
      });

      await removePromise;

      expect(service.loading()).toBe(false);
      expect(service.cart()).toEqual(emptyCart);
      expect(service.items()).toEqual([]);
      expect(service.totalQuantity()).toBe(0);
    });

    it('should handle error when removeItem fails', async () => {
      const removePromise = service.removeItem(999);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart/items/999`);
      req.flush(
        { success: false, message: 'Item not found in cart' },
        { status: 404, statusText: 'Not Found' },
      );

      await removePromise;

      expect(service.loading()).toBe(false);
      expect(service.error()).toBe('Item not found in cart');
    });
  });

  describe('clearCart', () => {
    it('should delete cart and reset signals to empty cart', async () => {
      const emptyCart: CartSummaryDto = {
        userId: 1,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      };

      const clearPromise = service.clearCart();

      expect(service.loading()).toBe(true);

      const req = httpMock.expectOne(`${API_BASE_URL}/cart`);
      expect(req.request.method).toBe('DELETE');

      req.flush({
        success: true,
        message: 'Cart cleared successfully',
        data: emptyCart,
      });

      await clearPromise;

      expect(service.loading()).toBe(false);
      expect(service.cart()).toEqual(emptyCart);
      expect(service.items()).toEqual([]);
      expect(service.totalQuantity()).toBe(0);
      expect(service.grandTotal()).toBe(0);
    });

    it('should handle error when clearCart fails', async () => {
      const clearPromise = service.clearCart();

      const req = httpMock.expectOne(`${API_BASE_URL}/cart`);
      req.flush(
        { success: false, message: 'Database connection failed' },
        { status: 500, statusText: 'Internal Server Error' },
      );

      await clearPromise;

      expect(service.loading()).toBe(false);
      expect(service.error()).toBe('Database connection failed');
    });
  });
});
