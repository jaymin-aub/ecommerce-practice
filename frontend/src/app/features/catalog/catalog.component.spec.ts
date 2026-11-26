import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { WritableSignal } from '@angular/core';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { CatalogComponent } from './catalog.component';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import type { PaginationMeta, ProductDto } from '@shared';

describe('CatalogComponent', () => {
  let component: CatalogComponent;
  let fixture: ComponentFixture<CatalogComponent>;

  let mockProducts: WritableSignal<readonly ProductDto[]>;
  let mockPagination: WritableSignal<PaginationMeta | null>;
  let mockLoading: WritableSignal<boolean>;
  let mockError: WritableSignal<string | null>;
  let mockIsLoggedIn: WritableSignal<boolean>;

  let mockProductService: {
    products: WritableSignal<readonly ProductDto[]>;
    pagination: WritableSignal<PaginationMeta | null>;
    loading: WritableSignal<boolean>;
    error: WritableSignal<string | null>;
    fetchProducts: ReturnType<typeof vi.fn>;
    decrementStock: ReturnType<typeof vi.fn>;
  };

  let mockAuthService: {
    isLoggedIn: WritableSignal<boolean>;
  };

  let mockCartError: WritableSignal<string | null>;

  let mockCartService: {
    addToCart: ReturnType<typeof vi.fn>;
    error: WritableSignal<string | null>;
  };

  let mockRouter: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const sampleProduct: ProductDto = {
    id: 101,
    title: 'Wireless Headphones',
    description: 'High-fidelity audio with noise cancellation',
    price: 199.99,
    rating: 4.7,
    stock: 5,
    brand: 'AudioTech',
    category: 'electronics',
    thumbnail: 'https://example.com/headphones.jpg',
    images: ['https://example.com/headphones.jpg'],
  };

  beforeEach(() => {
    mockProducts = signal<readonly ProductDto[]>([]);
    mockPagination = signal<PaginationMeta | null>(null);
    mockLoading = signal<boolean>(false);
    mockError = signal<string | null>(null);
    mockIsLoggedIn = signal<boolean>(false);
    mockCartError = signal<string | null>(null);

    mockProductService = {
      products: mockProducts,
      pagination: mockPagination,
      loading: mockLoading,
      error: mockError,
      fetchProducts: vi.fn().mockResolvedValue(undefined),
      decrementStock: vi.fn(),
    };

    mockAuthService = {
      isLoggedIn: mockIsLoggedIn,
    };

    mockCartService = {
      addToCart: vi.fn().mockResolvedValue(true),
      error: mockCartError,
    };

    mockRouter = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      imports: [CatalogComponent],
      providers: [
        { provide: ProductService, useValue: mockProductService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: CartService, useValue: mockCartService },
        { provide: Router, useValue: mockRouter },
      ],
    });

    fixture = TestBed.createComponent(CatalogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the catalog component and fetch initial products on init', () => {
    expect(component).toBeTruthy();
    expect(mockProductService.fetchProducts).toHaveBeenCalledWith(1, 10);
  });

  it('should fetch products for requested page on onPageChange', () => {
    component.onPageChange(3);
    expect(mockProductService.fetchProducts).toHaveBeenCalledWith(3, 10);
  });

  it('should redirect unauthenticated guest to /login when onAddToCart is invoked', async () => {
    mockIsLoggedIn.set(false);

    await component.onAddToCart(101);

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
    expect(mockCartService.addToCart).not.toHaveBeenCalled();
    expect(mockProductService.decrementStock).not.toHaveBeenCalled();
  });

  it('should call cartService.addToCart and decrementStock when authenticated user adds to cart successfully', async () => {
    mockIsLoggedIn.set(true);
    mockCartService.addToCart.mockResolvedValue(true);

    await component.onAddToCart(101);

    expect(mockCartService.addToCart).toHaveBeenCalledWith(101);
    expect(mockProductService.decrementStock).toHaveBeenCalledWith(101);
    expect(mockProductService.fetchProducts).toHaveBeenCalledTimes(1); // from ngOnInit
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  it('should re-sync catalog and NOT decrement stock when addToCart returns false', async () => {
    mockIsLoggedIn.set(true);
    mockCartService.addToCart.mockResolvedValue(false);
    mockPagination.set({ page: 2, limit: 10, total: 30, totalPages: 3 });

    await component.onAddToCart(101);

    expect(mockCartService.addToCart).toHaveBeenCalledWith(101);
    expect(mockProductService.decrementStock).not.toHaveBeenCalled();
    expect(mockProductService.fetchProducts).toHaveBeenCalledWith(2, 10);
  });

  it('should render skeleton cards when loading signal is true', () => {
    mockLoading.set(true);
    fixture.detectChanges();

    const skeletons = fixture.nativeElement.querySelectorAll('app-skeleton-card');
    expect(skeletons.length).toBe(8);
  });

  it('should render product cards when products are available', () => {
    mockProducts.set([sampleProduct]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('app-product-card');
    expect(cards.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Wireless Headphones');
  });

  it('should render empty state when products array is empty and loading is false', () => {
    mockProducts.set([]);
    mockLoading.set(false);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No products found');
  });

  it('should render error alert banner when error signal is non-null', () => {
    mockError.set('Failed to connect to catalog API');
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('app-alert');
    expect(alert).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Failed to connect to catalog API');
  });

  it('should render cart error alert banner when cartService error signal is non-null', () => {
    mockCartError.set('Sorry, "Wireless Headphones" is out of stock.');
    fixture.detectChanges();

    const alerts = fixture.nativeElement.querySelectorAll('app-alert');
    expect(alerts.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Sorry, "Wireless Headphones" is out of stock.');
  });
});
