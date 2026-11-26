import { TestBed } from '@angular/core/testing';
import type {
  HttpErrorResponse} from '@angular/common/http';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { API_BASE_URL } from '../config/api.config';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should attach Bearer token to API requests when token exists in localStorage', () => {
    localStorage.setItem('token', 'sample-jwt-token');

    httpClient.get(`${API_BASE_URL}/products`).subscribe();

    const req = httpMock.expectOne(`${API_BASE_URL}/products`);
    expect(req.request.headers.has('Authorization')).toBe(true);
    expect(req.request.headers.get('Authorization')).toBe('Bearer sample-jwt-token');
    req.flush({});
  });

  it('should NOT attach Authorization header when localStorage has no token', () => {
    httpClient.get(`${API_BASE_URL}/products`).subscribe();

    const req = httpMock.expectOne(`${API_BASE_URL}/products`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should NOT attach Authorization header to external non-API URLs even if token exists', () => {
    localStorage.setItem('token', 'sample-jwt-token');

    const externalUrl = 'https://api.external-service.com/data';
    httpClient.get(externalUrl).subscribe();

    const req = httpMock.expectOne(externalUrl);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should remove token from localStorage when receiving an HTTP 401 Unauthorized response', () => {
    localStorage.setItem('token', 'expired-token');

    let errorResponse: HttpErrorResponse | undefined;
    httpClient.get(`${API_BASE_URL}/auth/me`).subscribe({
      next: () => {
        throw new Error('Expected 401 error, but request succeeded');
      },
      error: (err: HttpErrorResponse) => {
        errorResponse = err;
      },
    });

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/me`);
    req.flush({ message: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorResponse).toBeDefined();
    expect(errorResponse?.status).toBe(401);
    expect(localStorage.getItem('token')).toBeNull();
  });
});
