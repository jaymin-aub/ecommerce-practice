import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { WritableSignal } from '@angular/core';
import { signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { NavbarComponent } from './navbar.component';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import type { UserResponseDto } from '@shared';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let router: Router;

  let mockIsLoggedIn: WritableSignal<boolean>;
  let mockCurrentUser: WritableSignal<UserResponseDto | null>;
  let mockTotalQuantity: WritableSignal<number>;
  let mockCartService: {
    totalQuantity: WritableSignal<number>;
    openDrawer: ReturnType<typeof vi.fn>;
  };
  let mockAuthService: {
    isLoggedIn: () => boolean;
    currentUser: () => UserResponseDto | null;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockIsLoggedIn = signal(false);
    mockCurrentUser = signal<UserResponseDto | null>(null);
    mockTotalQuantity = signal(0);

    mockAuthService = {
      isLoggedIn: mockIsLoggedIn,
      currentUser: mockCurrentUser,
      logout: vi.fn(),
    };

    mockCartService = {
      totalQuantity: mockTotalQuantity,
      openDrawer: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: CartService, useValue: mockCartService },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the navbar', () => {
    expect(component).toBeTruthy();
  });

  it('should render Sign In and Register links when isLoggedIn is false', () => {
    const loginLink: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('a[routerLink="/login"]');
    const registerLink: HTMLAnchorElement | null = fixture.nativeElement.querySelector(
      'a[routerLink="/register"]',
    );

    expect(loginLink).toBeTruthy();
    expect(registerLink).toBeTruthy();
    expect(loginLink?.textContent).toContain('Sign In');
    expect(registerLink?.textContent).toContain('Register');
  });

  it('should render user greeting and Sign Out button when isLoggedIn is true and call logout on click', () => {
    mockIsLoggedIn.set(true);
    mockCurrentUser.set({
      id: 1,
      email: 'alex@example.com',
      username: 'alexdev',
      firstName: 'Alex',
      lastName: 'Smith',
    });
    fixture.detectChanges();

    const greetingEl = fixture.nativeElement.querySelector('span.text-sm');
    expect(greetingEl).toBeTruthy();
    expect(greetingEl.textContent).toContain('Hi, Alex');

    const signOutBtn: HTMLElement | null = fixture.nativeElement.querySelector(
      'app-button[ariaLabel="Sign out"] button',
    );
    expect(signOutBtn).toBeTruthy();

    signOutBtn?.click();
    expect(mockAuthService.logout).toHaveBeenCalledTimes(1);
  });

  it('should navigate to /login when cart icon button is clicked and user is NOT logged in', () => {
    mockIsLoggedIn.set(false);
    fixture.detectChanges();

    const cartButton: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      'button[aria-label="View shopping cart"]',
    );
    expect(cartButton).toBeTruthy();

    cartButton?.click();

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(mockCartService.openDrawer).not.toHaveBeenCalled();
  });

  it('should call cartService.openDrawer() when cart icon button is clicked and user IS logged in', () => {
    mockIsLoggedIn.set(true);
    fixture.detectChanges();

    const cartButton: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      'button[aria-label="View shopping cart"]',
    );
    expect(cartButton).toBeTruthy();

    cartButton?.click();

    expect(mockCartService.openDrawer).toHaveBeenCalledTimes(1);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should not render cart badge when totalQuantity is 0', () => {
    mockTotalQuantity.set(0);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('button span.bg-indigo-600');
    expect(badge).toBeNull();
  });

  it('should render cart badge and update aria-label when totalQuantity > 0', () => {
    mockTotalQuantity.set(3);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('button span.bg-indigo-600');
    expect(badge).toBeTruthy();
    expect(badge?.textContent.trim()).toBe('3');

    const cartButton: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      'button[aria-label="View shopping cart, 3 items"]',
    );
    expect(cartButton).toBeTruthy();
  });
});
