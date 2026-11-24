import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { NavbarComponent } from './navbar.component';
import { AuthService } from '../../core/services/auth.service';
import type { UserResponseDto } from '@shared';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  let mockIsLoggedIn: WritableSignal<boolean>;
  let mockCurrentUser: WritableSignal<UserResponseDto | null>;
  let mockAuthService: {
    isLoggedIn: () => boolean;
    currentUser: () => UserResponseDto | null;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockIsLoggedIn = signal(false);
    mockCurrentUser = signal<UserResponseDto | null>(null);

    mockAuthService = {
      isLoggedIn: mockIsLoggedIn,
      currentUser: mockCurrentUser,
      logout: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: mockAuthService }],
    });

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
});
