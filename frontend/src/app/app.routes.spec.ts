import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { routes } from './app.routes';
import { CatalogComponent } from './features/catalog/catalog.component';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';

describe('App Routes', () => {
  let router: Router;
  let location: Location;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
  });

  it('should map "" to CatalogComponent and navigate cleanly', async () => {
    const route = routes.find((r) => r.path === '');
    expect(route?.component).toBe(CatalogComponent);

    await router.navigate(['']);
    expect(location.path()).toBe('/');
  });

  it('should map "/login" to LoginComponent and navigate cleanly', async () => {
    const route = routes.find((r) => r.path === 'login');
    expect(route?.component).toBe(LoginComponent);

    await router.navigate(['/login']);
    expect(location.path()).toBe('/login');
  });

  it('should map "/register" to RegisterComponent and navigate cleanly', async () => {
    const route = routes.find((r) => r.path === 'register');
    expect(route?.component).toBe(RegisterComponent);

    await router.navigate(['/register']);
    expect(location.path()).toBe('/register');
  });

  it('should redirect unknown route "/unknown-path" to ""', async () => {
    const wildcardRoute = routes.find((r) => r.path === '**');
    expect(wildcardRoute?.redirectTo).toBe('');

    await router.navigate(['/unknown-path']);
    expect(location.path()).toBe('/');
  });
});
