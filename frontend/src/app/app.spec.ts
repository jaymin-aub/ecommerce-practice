import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let app: App;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    app = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the app', () => {
    expect(app).toBeTruthy();
  });

  it('should render app-navbar and router-outlet', () => {
    const navbar = fixture.nativeElement.querySelector('app-navbar');
    const routerOutlet = fixture.nativeElement.querySelector('router-outlet');

    expect(navbar).toBeTruthy();
    expect(routerOutlet).toBeTruthy();
  });

  it('should NOT render any modal dialog in the DOM', () => {
    const modal = fixture.nativeElement.querySelector('app-modal');
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');

    expect(modal).toBeNull();
    expect(dialog).toBeNull();
  });
});
