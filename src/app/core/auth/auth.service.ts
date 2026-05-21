import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '../api.config';
import { SKIP_AUTH } from '../http/auth-token.interceptor';
import { AuthSession, UserModel } from '../../shared/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private static readonly SESSION_KEY = 'task-dashboard-session';
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly currentSession = signal<AuthSession | null>(this.readSessionFromStorage());

  readonly session = this.currentSession.asReadonly();
  readonly isAuthenticated = computed(() => !!this.session()?.token);

  login(email: string, password: string): Observable<AuthSession> {
    const normalizedEmail = email.trim().toLowerCase();

    return this.http
      .get<UserModel[]>(`${API_BASE_URL}/users`, {
        context: new HttpContext().set(SKIP_AUTH, true)
      })
      .pipe(
        map((users) => {
          const matchingUser = users.find(
            (user) =>
              user.email.trim().toLowerCase() === normalizedEmail && user.password === password
          );

          if (!matchingUser) {
            throw new Error('פרטי ההתחברות אינם תקינים.');
          }
          return this.mapSession(matchingUser);
        }),
        tap((session) => this.persistSession(session)),
        catchError((error: unknown) => {
          this.clearSession();
          return throwError(() => error);
        })
      );
  }

  logout(): void {
    this.clearSession();
    this.router.navigate(['/login']);
  }

  getCurrentSession(): AuthSession | null {
    return this.session();
  }

  private mapSession(user: UserModel): AuthSession {
    return {
      id: this.normalizeUserId(user.id),
      name: user.name,
      email: user.email,
      token: user.token ?? `user-${user.id}-token`
    };
  }

  private persistSession(session: AuthSession): void {
    sessionStorage.setItem(AuthService.SESSION_KEY, JSON.stringify(session));
    this.currentSession.set(session);
  }

  private clearSession(): void {
    sessionStorage.removeItem(AuthService.SESSION_KEY);
    this.currentSession.set(null);
  }

  private readSessionFromStorage(): AuthSession | null {
    try {
      const rawSession = sessionStorage.getItem(AuthService.SESSION_KEY);
      if (!rawSession) {
        return null;
      }

      const session = JSON.parse(rawSession) as AuthSession;
      return {
        ...session,
        id: this.normalizeUserId(session.id)
      };
    } catch {
      return null;
    }
  }

  private normalizeUserId(id: number | string): number {
    const normalizedId = Number(id);
    if (!Number.isFinite(normalizedId)) {
      throw new Error('מזהה המשתמש אינו תקין.');
    }
    return normalizedId;
  }
}
