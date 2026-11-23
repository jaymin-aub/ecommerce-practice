import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import type { ApiResponse, LoginDto, SignupDto, UserResponseDto } from '@shared';

type AuthApiResponse = ApiResponse<UserResponseDto> & { readonly token: string };

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  readonly #http = inject(HttpClient);

  readonly #currentUser = signal<UserResponseDto | null>(null);
  readonly #token = signal<string | null>(null);
  readonly #loading = signal<boolean>(false);
  readonly #error = signal<string | null>(null);

  readonly currentUser = this.#currentUser.asReadonly();
  readonly token = this.#token.asReadonly();
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();
  readonly isLoggedIn = computed<boolean>(() => !!this.#currentUser());

  async login(credentials: LoginDto): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.post<AuthApiResponse>(`${API_BASE_URL}/auth/login`, credentials),
      );

      localStorage.setItem('token', response.token);
      this.#token.set(response.token);
      this.#currentUser.set(response.data);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
          ? err.error.message
          : err instanceof Error
            ? err.message
            : 'Login failed';

      this.#error.set(errorMessage);
    } finally {
      this.#loading.set(false);
    }
  }

  async signup(payload: SignupDto): Promise<void> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.post<AuthApiResponse>(`${API_BASE_URL}/auth/signup`, payload),
      );

      localStorage.setItem('token', response.token);
      this.#token.set(response.token);
      this.#currentUser.set(response.data);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
          ? err.error.message
          : err instanceof Error
            ? err.message
            : 'Signup failed';

      this.#error.set(errorMessage);
    } finally {
      this.#loading.set(false);
    }
  }

  logout(): void {
    localStorage.removeItem('token');
    this.#token.set(null);
    this.#currentUser.set(null);
    this.#error.set(null);
  }

  async restoreSession(): Promise<void> {
    const token = localStorage.getItem('token');
    if (!token) {
      this.#currentUser.set(null);
      this.#token.set(null);
      return;
    }

    this.#loading.set(true);
    this.#error.set(null);

    try {
      const response = await firstValueFrom(
        this.#http.get<ApiResponse<UserResponseDto>>(`${API_BASE_URL}/auth/me`),
      );

      this.#currentUser.set(response.data);
      this.#token.set(token);
    } catch (err: unknown) {
      localStorage.removeItem('token');
      this.#currentUser.set(null);
      this.#token.set(null);

      const errorMessage =
        err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
          ? err.error.message
          : err instanceof Error
            ? err.message
            : 'Session restoration failed';

      this.#error.set(errorMessage);
    } finally {
      this.#loading.set(false);
    }
  }
}
