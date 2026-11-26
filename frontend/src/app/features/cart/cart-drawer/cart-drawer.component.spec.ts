import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { WritableSignal } from '@angular/core';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { CartDrawerComponent } from './cart-drawer.component';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import type { CartItemDto } from '@shared';

describe('CartDrawerComponent', () => {
  let fixture: ComponentFixture<CartDrawerComponent>;

  let mockIsDrawerOpen: WritableSignal<boolean>;
  let mockItems: WritableSignal<readonly CartItemDto[]>;
  let mockTotalQuantity: WritableSignal<number>;
  let mockSubtotal: WritableSignal<number>;
  let mockTax: WritableSignal<number>;
  let mockGrandTotal: WritableSignal<number>;
  let mockLoading: WritableSignal<boolean>;
  let mockError: WritableSignal<string | null>;
  let mockIsLoggedIn: WritableSignal<boolean>;

  let mockCartService: {
    isDrawerOpen: () => boolean;
    items: () => readonly CartItemDto[];
    totalQuantity: () => number;
    subtotal: () => number;
    tax: () => number;
    grandTotal: () => number;
    loading: () => boolean;
    error: () => string | null;
    closeDrawer: ReturnType<typeof vi.fn>;
    openDrawer: ReturnType<typeof vi.fn>;
    updateQuantity: ReturnType<typeof vi.fn>;
    removeItem: ReturnType<typeof vi.fn>;
    clearCart: ReturnType<typeof vi.fn>;
  };

  let mockAuthService: {
    isLoggedIn: WritableSignal<boolean>;
  };

  let mockRouter: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const sampleItems: readonly CartItemDto[] = [
    {
      productId: 1,
      title: 'Running Shoes',
      price: 120,
      thumbnail: 'https://example.com/shoes.jpg',
      quantity: 1,
      itemTotal: 120,
      taxPercentage: 12,
    },
  ];

  beforeEach(() => {
    mockIsDrawerOpen = signal(false);
    mockItems = signal<readonly CartItemDto[]>([]);
    mockTotalQuantity = signal(0);
    mockSubtotal = signal(0);
    mockTax = signal(0);
    mockGrandTotal = signal(0);
    mockLoading = signal(false);
    mockError = signal<string | null>(null);
    mockIsLoggedIn = signal(true);

    mockCartService = {
      isDrawerOpen: mockIsDrawerOpen,
      items: mockItems,
      totalQuantity: mockTotalQuantity,
      subtotal: mockSubtotal,
      tax: mockTax,
      grandTotal: mockGrandTotal,
      loading: mockLoading,
      error: mockError,
      closeDrawer: vi.fn(),
      openDrawer: vi.fn(),
      updateQuantity: vi.fn(),
      removeItem: vi.fn(),
      clearCart: vi.fn(),
    };

    mockAuthService = {
      isLoggedIn: mockIsLoggedIn,
    };

    mockRouter = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      imports: [CartDrawerComponent],
      providers: [
        { provide: CartService, useValue: mockCartService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
      ],
    });

    fixture = TestBed.createComponent(CartDrawerComponent);
    fixture.detectChanges();
  });

  it('should not render anything when isDrawerOpen is false', () => {
    const aside = fixture.nativeElement.querySelector('aside');
    expect(aside).toBeNull();
  });

  describe('When drawer is open', () => {
    beforeEach(() => {
      mockIsDrawerOpen.set(true);
      fixture.detectChanges();
    });

    it('should render drawer and backdrop when isDrawerOpen is true', () => {
      const aside = fixture.nativeElement.querySelector('aside');
      expect(aside).toBeTruthy();

      const title = fixture.nativeElement.querySelector('#cart-drawer-title');
      expect(title?.textContent).toContain('Shopping Cart');
    });

    it('should call closeDrawer when backdrop overlay is clicked', () => {
      const backdrop = fixture.nativeElement.querySelector('.fixed.inset-0');
      expect(backdrop).toBeTruthy();
      backdrop.click();

      expect(mockCartService.closeDrawer).toHaveBeenCalledTimes(1);
    });

    it('should call closeDrawer when close (✕) button is clicked', () => {
      const closeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
        'button[aria-label="Close cart drawer"]',
      );
      expect(closeBtn).toBeTruthy();
      closeBtn.click();

      expect(mockCartService.closeDrawer).toHaveBeenCalledTimes(1);
    });

    it('should call closeDrawer when Escape key is pressed', () => {
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      document.dispatchEvent(event);

      expect(mockCartService.closeDrawer).toHaveBeenCalledTimes(1);
    });

    it('should render empty state when items is empty', () => {
      const emptyHeader = fixture.nativeElement.querySelector('h3');
      expect(emptyHeader?.textContent).toContain('Your cart is empty');

      const exploreBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('app-button button');
      expect(exploreBtn).toBeTruthy();
      expect(exploreBtn?.textContent).toContain('Explore Catalog');

      // Clicking Explore Catalog closes drawer
      exploreBtn?.click();
      expect(mockCartService.closeDrawer).toHaveBeenCalled();
    });

    it('should render items list, totals, and checkout button when items exist', () => {
      mockItems.set(sampleItems);
      mockTotalQuantity.set(1);
      mockSubtotal.set(120);
      mockTax.set(14.4);
      mockGrandTotal.set(134.4);
      fixture.detectChanges();

      const cartItemEl = fixture.nativeElement.querySelector('app-cart-item');
      expect(cartItemEl).toBeTruthy();

      const footer = fixture.nativeElement.querySelector('footer');
      expect(footer).toBeTruthy();
      expect(footer?.textContent).toContain('$120.00');
      expect(footer?.textContent).toContain('$134.40');

      const checkoutBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('footer app-button button');
      expect(checkoutBtn?.textContent).toContain('Proceed to Checkout');
    });

    it('should call clearCart when Proceed to Checkout is clicked and user is logged in', () => {
      mockItems.set(sampleItems);
      mockTotalQuantity.set(1);
      mockIsLoggedIn.set(true);
      fixture.detectChanges();

      const checkoutBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('footer app-button button');
      expect(checkoutBtn).toBeTruthy();
      checkoutBtn?.click();

      expect(mockCartService.clearCart).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it('should close drawer and navigate to /login when Proceed to Checkout is clicked and user is NOT logged in', () => {
      mockItems.set(sampleItems);
      mockTotalQuantity.set(1);
      mockIsLoggedIn.set(false);
      fixture.detectChanges();

      const checkoutBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('footer app-button button');
      expect(checkoutBtn).toBeTruthy();
      checkoutBtn?.click();

      expect(mockCartService.closeDrawer).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
      expect(mockCartService.clearCart).not.toHaveBeenCalled();
    });

    it('should display error message when error signal is set', () => {
      mockError.set('Insufficient stock available');
      fixture.detectChanges();

      const alertEl = fixture.nativeElement.querySelector('.bg-rose-50');
      expect(alertEl).toBeTruthy();
      expect(alertEl?.textContent).toContain('Insufficient stock available');
    });
  });
});
