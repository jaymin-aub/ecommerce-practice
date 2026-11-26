import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { WritableSignal } from '@angular/core';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/services/auth.service';
import type { UserResponseDto } from '@shared';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let router: Router;

  let mockLoading: WritableSignal<boolean>;
  let mockError: WritableSignal<string | null>;
  let mockCurrentUser: WritableSignal<UserResponseDto | null>;
  let mockAuthService: {
    loading: () => boolean;
    error: () => string | null;
    currentUser: () => UserResponseDto | null;
    isLoggedIn: () => boolean;
    signup: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockLoading = signal(false);
    mockError = signal<string | null>(null);
    mockCurrentUser = signal<UserResponseDto | null>(null);

    mockAuthService = {
      loading: mockLoading,
      error: mockError,
      currentUser: mockCurrentUser,
      isLoggedIn: signal(false),
      signup: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        provideLocationMocks(),
        { provide: AuthService, useValue: mockAuthService },
      ],
    });

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize form controls with required validators', () => {
    expect(component.registerForm.value).toEqual({
      email: '',
      username: '',
      password: '',
      firstName: '',
      lastName: '',
    });
    expect(component.registerForm.valid).toBe(false);
  });

  it('should reject submission and mark controls touched if fields are empty', async () => {
    let successEmitted = false;
    component.success.subscribe(() => {
      successEmitted = true;
    });

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.registerForm.touched).toBe(true);
    expect(mockAuthService.signup).not.toHaveBeenCalled();
    expect(successEmitted).toBe(false);

    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBeGreaterThan(0);
  });

  it('should call authService.signup with form values and navigate to "/" on successful registration', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    const formData = {
      email: 'john@example.com',
      username: 'johndoe',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    };

    component.registerForm.setValue(formData);
    mockAuthService.signup.mockResolvedValue(undefined);
    mockError.set(null);

    await component.onSubmit();

    expect(mockAuthService.signup).toHaveBeenCalledWith(formData);
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  });

  it('should NOT navigate if authService signup returns an error', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.registerForm.setValue({
      email: 'existing@example.com',
      username: 'johndoe',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    });

    mockAuthService.signup.mockImplementation(async () => {
      mockError.set('Email already registered');
    });

    await component.onSubmit();
    fixture.detectChanges();

    expect(mockAuthService.signup).toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Email already registered');
  });

  it('should have a router link to "/login" that navigates on click', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    const loginLink: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a[routerLink="/login"]');

    expect(loginLink).toBeTruthy();
    expect(loginLink?.textContent).toContain('Sign in');

    loginLink?.click();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
