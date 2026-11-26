import type {
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest} from '@angular/common/http';
import {
  HttpErrorResponse
} from '@angular/common/http';
import type { Observable} from 'rxjs';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const token = localStorage.getItem('token');
  const isApiRequest = req.url.startsWith(API_BASE_URL) || req.url.startsWith('/api/');

  let authReq = req;
  if (token && isApiRequest) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        (error instanceof HttpErrorResponse && error.status === 401) ||
        (typeof error === 'object' &&
          error !== null &&
          'status' in error &&
          (error as { status: unknown }).status === 401)
      ) {
        localStorage.removeItem('token');
      }
      return throwError(() => error);
    }),
  );
};
