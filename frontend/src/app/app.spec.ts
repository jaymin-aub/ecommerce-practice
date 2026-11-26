import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { WritableSignal } from '@angular/core';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';
import type { UserResponseDto } from '@shared';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let app: App;
  let mockIsLoggedIn: WritableSignal<boolean>;
  let mockCartService: {
    fetchCart: ReturnType<typeof vi.fn>;
    isDrawerOpen: WritableSignal<boolean>;
    totalQuantity: WritableSignal<number>;
    items: WritableSignal<readonly unknown[]>;
    subtotal: WritableSignal<number>;
    tax: WritableSignal<number>;
    grandTotal: WritableSignal<number>;
    loading: WritableSignal<boolean>;
    error: WritableSignal<string | null>;
  };

  const createComponent = async (isLoggedIn = false) => {
    mockIsLoggedIn = signal(isLoggedIn);
    mockCartService = {
      fetchCart: vi.fn().mockResolvedValue(undefined),
      isDrawerOpen: signal(false),
      totalQuantity: signal(0),
      items: signal([]),
      subtotal: signal(0),
      tax: signal(0),
      grandTotal: signal(0),
      loading: signal(false),
      error: signal(null),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: mockIsLoggedIn,
            currentUser: signal<UserResponseDto | null>(null),
            logout: vi.fn(),
          },
        },
        {
          provide: CartService,
          useValue: mockCartService,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    app = fixture.componentInstance;
    fixture.detectChanges();
  };

  it('should create the app', async () => {
    await createComponent(false);
    expect(app).toBeTruthy();
  });

  it('should render app-navbar, router-outlet, and app-cart-drawer', async () => {
    await createComponent(false);
    const navbar = fixture.nativeElement.querySelector('app-navbar');
    const routerOutlet = fixture.nativeElement.querySelector('router-outlet');
    const cartDrawer = fixture.nativeElement.querySelector('app-cart-drawer');

    expect(navbar).toBeTruthy();
    expect(routerOutlet).toBeTruthy();
    expect(cartDrawer).toBeTruthy();
  });

  it('should NOT render any active modal dialog when cart drawer is closed', async () => {
    await createComponent(false);
    const modal = fixture.nativeElement.querySelector('app-modal');
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');

    expect(modal).toBeNull();
    expect(dialog).toBeNull();
  });

  it('should call cartService.fetchCart() on init if user is logged in', async () => {
    await createComponent(true);
    expect(mockCartService.fetchCart).toHaveBeenCalledTimes(1);
  });

  it('should NOT call cartService.fetchCart() on init if user is not logged in', async () => {
    await createComponent(false);
    expect(mockCartService.fetchCart).not.toHaveBeenCalled();
  });
});
