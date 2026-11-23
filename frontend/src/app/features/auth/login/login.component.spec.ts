import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';
import type { UserResponseDto } from '@shared';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  let mockLoading: WritableSignal<boolean>;
  let mockError: WritableSignal<string | null>;
  let mockCurrentUser: WritableSignal<UserResponseDto | null>;
  let mockAuthService: {
    loading: () => boolean;
    error: () => string | null;
    currentUser: () => UserResponseDto | null;
    isLoggedIn: () => boolean;
    login: ReturnType<typeof vi.fn>;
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
      login: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    });

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize form with empty controls and invalid state', () => {
    expect(component.loginForm.value).toEqual({ email: '', password: '' });
    expect(component.loginForm.valid).toBe(false);
  });

  it('should NOT show validation errors when pristine/untouched', () => {
    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(0);
  });

  it('should show validation errors when touched and invalid', () => {
    component.loginForm.controls.email.markAsTouched();
    component.loginForm.controls.password.markAsTouched();
    fixture.detectChanges();

    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Email is required');
    expect(fixture.nativeElement.textContent).toContain('Password is required');
  });

  it('should disable submit button or show loading state when authService.loading() is true', () => {
    mockLoading.set(true);
    fixture.detectChanges();

    const submitBtn: HTMLButtonElement = fixture.nativeElement.querySelector('app-button button');
    expect(submitBtn).toBeTruthy();
    expect(submitBtn.disabled).toBe(true);
  });

  it('should call authService.login with form values and emit success on successful login', async () => {
    let successEmitted = false;
    component.success.subscribe(() => {
      successEmitted = true;
    });

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'password123',
    });

    mockAuthService.login.mockResolvedValue(undefined);
    mockError.set(null);

    await component.onSubmit();

    expect(mockAuthService.login).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'password123',
    });
    expect(successEmitted).toBe(true);
  });

  it('should NOT emit success if authService returns an error', async () => {
    let successEmitted = false;
    component.success.subscribe(() => {
      successEmitted = true;
    });

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'wrongpassword',
    });

    mockAuthService.login.mockImplementation(async () => {
      mockError.set('Invalid email or password');
    });

    await component.onSubmit();
    fixture.detectChanges();

    expect(mockAuthService.login).toHaveBeenCalled();
    expect(successEmitted).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Invalid email or password');
  });

  it('should emit switchToRegister when sign up switch button is clicked', () => {
    let switchEmitted = false;
    component.switchToRegister.subscribe(() => {
      switchEmitted = true;
    });

    const switchBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="button"]');
    expect(switchBtn).toBeTruthy();
    switchBtn.click();

    expect(switchEmitted).toBe(true);
  });
});
