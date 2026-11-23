import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/services/auth.service';
import type { UserResponseDto } from '@shared';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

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
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    });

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

  it('should call authService.signup and emit success on successful registration', async () => {
    let successEmitted = false;
    component.success.subscribe(() => {
      successEmitted = true;
    });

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
    expect(successEmitted).toBe(true);
  });

  it('should NOT emit success if authService signup returns an error', async () => {
    let successEmitted = false;
    component.success.subscribe(() => {
      successEmitted = true;
    });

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
    expect(successEmitted).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Email already registered');
  });

  it('should emit switchToLogin when sign in switch button is clicked', () => {
    let switchEmitted = false;
    component.switchToLogin.subscribe(() => {
      switchEmitted = true;
    });

    const switchBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="button"]');
    expect(switchBtn).toBeTruthy();
    switchBtn.click();

    expect(switchEmitted).toBe(true);
  });
});
