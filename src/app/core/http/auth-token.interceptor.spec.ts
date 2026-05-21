import { HttpContext, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { authTokenInterceptor, SKIP_AUTH } from './auth-token.interceptor';

describe('authTokenInterceptor', () => {
  let authService: { session: jasmine.Spy };
  let next: jasmine.Spy<HttpHandlerFn>;

  beforeEach(() => {
    authService = {
      session: jasmine.createSpy('session')
    };
    next = jasmine.createSpy('next').and.returnValue(of({}));

    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authService }]
    });
  });

  it('adds an Authorization header when a token exists', () => {
    authService.session.and.returnValue({ token: 'test-token' });
    const request = new HttpRequest('GET', '/tasks');

    TestBed.runInInjectionContext(() => authTokenInterceptor(request, next));

    const forwardedRequest = next.calls.mostRecent().args[0];
    expect(forwardedRequest.headers.get('Authorization')).toBe('Bearer test-token');
  });

  it('does not add an Authorization header when no token exists', () => {
    authService.session.and.returnValue(null);
    const request = new HttpRequest('GET', '/tasks');

    TestBed.runInInjectionContext(() => authTokenInterceptor(request, next));

    const forwardedRequest = next.calls.mostRecent().args[0];
    expect(forwardedRequest).toBe(request);
    expect(forwardedRequest.headers.has('Authorization')).toBeFalse();
  });

  it('does not add an Authorization header when auth is explicitly skipped', () => {
    authService.session.and.returnValue({ token: 'test-token' });
    const request = new HttpRequest('GET', '/users', {
      context: new HttpContext().set(SKIP_AUTH, true)
    });

    TestBed.runInInjectionContext(() => authTokenInterceptor(request, next));

    const forwardedRequest = next.calls.mostRecent().args[0];
    expect(forwardedRequest.headers.has('Authorization')).toBeFalse();
  });
});
