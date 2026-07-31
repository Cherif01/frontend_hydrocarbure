import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TOKEN_KEY } from '../api/interceptor';
import {
  ApiResponse,
  User,
  UserRole,
  UserModuleRecord,
  RegisterPayload,
  UpdateProfilePayload,
  UpdatePasswordPayload,
} from '../api/models';

// ─── Clés localStorage ──────────────────────────────────────────
const USER_KEY = environment.storage.userKey; // 'hc_user'
const BASE     = environment.apiUrl;           // 'http://localhost:3000/api/v1'

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http   = inject(HttpClient);
  private readonly router = inject(Router);

  // ─── État interne ─────────────────────────────────────────────
  private readonly _user  = signal<User | null>(this._loadUser());
  private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  // ─── Signals publics (lecture seule) ──────────────────────────
  readonly user           = this._user.asReadonly();
  readonly token          = this._token.asReadonly();

  /** Alias pour compatibilité : les layouts utilisent authService.currentUser */
  readonly currentUser    = this._user.asReadonly();

  readonly loggedIn = computed(() => this._token() !== null);

  /** true pour les rôles admin ET super_admin — accès total à toutes les apps */
  readonly isAdmin = computed(() => {
    const role = this._user()?.role;
    return role === 'admin' || role === 'super_admin';
  });

  readonly activeStation = computed(
    () => this._user()?.affectations?.find(a => a.is_active)?.station ?? null
  );

  /** ID de la station active — directement depuis station_id de l'affectation (station.id absent du payload /me) */
  readonly activeStationId = computed(
    () => this._user()?.affectations?.find(a => a.is_active)?.station_id ?? null
  );

  // ─── Chargement initial depuis localStorage ───────────────────
  private _loadUser(): User | null {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? (JSON.parse(stored) as User) : null;
    } catch {
      return null;
    }
  }

  // ─── Persistance privée ───────────────────────────────────────
  private _saveSession(user: User, token: string): void {
    localStorage.setItem(USER_KEY,   JSON.stringify(user));
    localStorage.setItem(TOKEN_KEY,  token);
    this._user.set(user);
    this._token.set(token);
  }

  private _clearSession(): void {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    this._user.set(null);
    this._token.set(null);
  }

  // ─── Helper unwrap ────────────────────────────────────────────
  private _unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(
      map(res => {
        if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
        return res.data as T;
      })
    );
  }

  // ─── Helper FormData ─────────────────────────────────────────
  private _toFormData(payload: Record<string, unknown>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null) {
        fd.append(k, v as string | Blob);
      }
    }
    return fd;
  }

  // ─── API publique ─────────────────────────────────────────────

  login(telephone: string, password: string): Observable<User> {
    return this.http
      .post<ApiResponse<User> & { token?: string }>(`${BASE}/auth/login`, { telephone, password })
      .pipe(
        map(res => {
          if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
          const user  = res.data as User;
          const token = res.token ?? '';
          this._saveSession(user, token);
          return user;
        })
      );
  }

  register(payload: RegisterPayload): Observable<User> {
    const body = payload.avatar
      ? this._toFormData(payload as unknown as Record<string, unknown>)
      : payload;
    return this.http
      .post<ApiResponse<User> & { token?: string }>(`${BASE}/auth/register`, body)
      .pipe(
        map(res => {
          if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
          const user  = res.data as User;
          const token = res.token ?? '';
          this._saveSession(user, token);
          return user;
        })
      );
  }

  logout(): void {
    // Best-effort : on ne bloque pas sur la réponse
    this.http.post(`${BASE}/auth/logout`, {}).subscribe({ error: () => undefined });
    this._clearSession();
    this.router.navigate(['/login']);
  }

  me(): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${BASE}/auth/me`).pipe(
      map(res => {
        if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
        const user = res.data as User;
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this._user.set(user);
        return user;
      })
    );
  }

  updateProfile(payload: UpdateProfilePayload): Observable<User> {
    const body = payload.avatar
      ? this._toFormData(payload as unknown as Record<string, unknown>)
      : payload;
    return this._unwrap(
      this.http.put<ApiResponse<User>>(`${BASE}/auth/me`, body)
    );
  }

  updatePassword(payload: UpdatePasswordPayload): Observable<User> {
    return this._unwrap(
      this.http.put<ApiResponse<User>>(`${BASE}/auth/password`, payload)
    );
  }

  verifyAccessCode(code: string): Observable<UserModuleRecord> {
    return this._unwrap(
      this.http.post<ApiResponse<UserModuleRecord>>(
        `${BASE}/admin/verify-access-code`,
        { code_acces: code }
      )
    );
  }

  // ─── Compatibilité guards ─────────────────────────────────────

  /** Méthode gardée pour compatibilité avec les guards existants. */
  isLoggedIn(): boolean {
    return this._token() !== null;
  }

  hasRole(role: UserRole): boolean {
    return this._user()?.role === role;
  }

  canAccessApp(requiredRoles: string[]): boolean {
    const user = this._user();
    if (!user) return false;
    // admin et super_admin ont accès à tout sans restriction
    if (user.role === 'admin' || user.role === 'super_admin') return true;
    return requiredRoles.includes(user.role);
  }
}
