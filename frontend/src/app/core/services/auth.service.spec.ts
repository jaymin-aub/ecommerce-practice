import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config/api.config';
import type { ApiResponse, LoginDto, SignupDto, UserResponseDto } from '@shared';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockUser: UserResponseDto = {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    firstName: 'Test',
    lastName: 'User',
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should initialize with default states', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('should login, transition loading state, store token in localStorage, set currentUser, and flip isLoggedIn to true', async () => {
    const credentials: LoginDto = { email: 'test@example.com', password: 'password123' };
    const loginPromise = service.login(credentials);

    expect(service.loading()).toBe(true);
    expect(service.error()).toBeNull();

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);

    req.flush({
      success: true,
      message: 'Login Successful',
      token: 'jwt-login-token',
      data: mockUser,
    });

    await loginPromise;

    expect(service.loading()).toBe(false);
    expect(service.currentUser()).toEqual(mockUser);
    expect(service.token()).toBe('jwt-login-token');
    expect(service.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('token')).toBe('jwt-login-token');
  });

  it('should handle login error, set #error, leave #currentUser null, and set isLoggedIn to false', async () => {
    const credentials: LoginDto = { email: 'wrong@example.com', password: 'wrongpassword' };
    const loginPromise = service.login(credentials);

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
    req.flush(
      { success: false, message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await loginPromise;

    expect(service.loading()).toBe(false);
    expect(service.error()).toBe('Invalid credentials');
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('should signup, store token, and set #currentUser on success', async () => {
    const signupPayload: SignupDto = {
      email: 'new@example.com',
      password: 'password123',
      firstName: 'New',
      lastName: 'User',
    };
    const signupPromise = service.signup(signupPayload);

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/signup`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(signupPayload);

    req.flush({
      success: true,
      message: 'Signup Successful',
      token: 'jwt-signup-token',
      data: mockUser,
    });

    await signupPromise;

    expect(service.loading()).toBe(false);
    expect(service.currentUser()).toEqual(mockUser);
    expect(service.token()).toBe('jwt-signup-token');
    expect(service.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('token')).toBe('jwt-signup-token');
  });

  it('should handle signup error, set #error, and leave #currentUser null', async () => {
    const signupPayload: SignupDto = {
      email: 'existing@example.com',
      password: 'password123',
    };
    const signupPromise = service.signup(signupPayload);

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/signup`);
    req.flush(
      { success: false, message: 'Email already registered' },
      { status: 409, statusText: 'Conflict' },
    );

    await signupPromise;

    expect(service.loading()).toBe(false);
    expect(service.error()).toBe('Email already registered');
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('should logout, clear localStorage token, and reset #currentUser to null', async () => {
    localStorage.setItem('token', 'some-token');

    // First simulate logged in state
    const loginPromise = service.login({ email: 'test@example.com', password: '123' });
    const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
    req.flush({
      success: true,
      message: 'Login Successful',
      token: 'jwt-token',
      data: mockUser,
    });
    await loginPromise;
    expect(service.isLoggedIn()).toBe(true);

    service.logout();

    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(service.error()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('should not make HTTP request if no token is stored in localStorage during restoreSession', async () => {
    expect(localStorage.getItem('token')).toBeNull();

    await service.restoreSession();

    httpMock.expectNone(`${API_BASE_URL}/auth/me`);
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(service.loading()).toBe(false);
  });

  it('should call GET /api/auth/me, set #currentUser, and flip isLoggedIn to true with valid stored token', async () => {
    localStorage.setItem('token', 'valid-stored-token');

    const restorePromise = service.restoreSession();

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/me`);
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Session verified successfully',
      data: mockUser,
    });

    await restorePromise;

    expect(service.loading()).toBe(false);
    expect(service.currentUser()).toEqual(mockUser);
    expect(service.token()).toBe('valid-stored-token');
    expect(service.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('token')).toBe('valid-stored-token');
  });

  it('should clear localStorage and set #currentUser to null without throw on 401 response during restoreSession', async () => {
    localStorage.setItem('token', 'expired-stored-token');

    const restorePromise = service.restoreSession();

    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/me`);
    req.flush(
      { success: false, message: 'Invalid or expired token' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(restorePromise).resolves.not.toThrow();

    expect(service.loading()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });
});
