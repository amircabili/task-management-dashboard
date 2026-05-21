import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API_BASE_URL } from '../api.config';
import { SKIP_AUTH } from '../http/auth-token.interceptor';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  const sessionKey = 'task-dashboard-session';
  const storedAliceSession = {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
    token: 'alice-token'
  };

  beforeEach(() => {
    sessionStorage.clear();
    configureService();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  function configureService(): void {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  }

  function recreateServiceWithStoredSession(session: object): void {
    TestBed.resetTestingModule();
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
    configureService();
  }

  it('stores the session after a successful login', () => {
    let receivedSession = service.getCurrentSession();

    service.login('alice@example.com', 'alice123').subscribe((session) => {
      receivedSession = session;
    });

    const request = httpMock.expectOne(`${API_BASE_URL}/users`);
    expect(request.request.params.keys().length).toBe(0);
    expect(request.request.context.get(SKIP_AUTH)).toBeTrue();
    request.flush([
      {
        id: '1',
        name: 'Alice',
        email: 'alice@example.com',
        password: 'alice123',
        token: 'alice-token'
      }
    ]);

    expect(receivedSession).toEqual(
      jasmine.objectContaining({
        id: 1,
        token: 'alice-token'
      })
    );
    expect(service.getCurrentSession()?.email).toBe('alice@example.com');
    expect(JSON.parse(sessionStorage.getItem(sessionKey) ?? '{}')).toEqual(
      jasmine.objectContaining({ id: 1, token: 'alice-token' })
    );
  });

  it('clears stale session data after a failed login', () => {
    recreateServiceWithStoredSession({
      id: 99,
      name: 'Old User',
      email: 'old@example.com',
      token: 'old-token'
    });

    service.login('wrong@example.com', 'bad').subscribe({
      error: () => undefined
    });

    const request = httpMock.expectOne(`${API_BASE_URL}/users`);
    expect(request.request.context.get(SKIP_AUTH)).toBeTrue();
    request.flush([]);

    expect(service.getCurrentSession()).toBeNull();
    expect(sessionStorage.getItem(sessionKey)).toBeNull();
  });

  it('clears the session on logout', () => {
    recreateServiceWithStoredSession(storedAliceSession);

    service.logout();

    expect(service.getCurrentSession()).toBeNull();
    expect(sessionStorage.getItem(sessionKey)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('restores the current user from sessionStorage', () => {
    recreateServiceWithStoredSession({
      id: 2,
      name: 'Bob',
      email: 'bob@example.com',
      token: 'bob-token'
    });

    expect(service.getCurrentSession()).toEqual(
      jasmine.objectContaining({
        id: 2,
        email: 'bob@example.com',
        token: 'bob-token'
      })
    );
  });
});
