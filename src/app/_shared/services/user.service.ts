import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, User, RegisterPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class UserService {

  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/users`;

  // ─── Helper unwrap ────────────────────────────────────────────
  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(
      map(res => {
        if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
        return res.data as T;
      })
    );
  }

  // ─── Méthodes publiques ───────────────────────────────────────

  list(): Observable<User[]> {
    return this.unwrap(
      this.http.get<ApiResponse<User[]>>(this.base)
    );
  }

  switchStatus(userId: number): Observable<User> {
    return this.unwrap(
      this.http.patch<ApiResponse<User>>(
        `${environment.apiUrl}/admin/switch-status/${userId}`,
        {}
      )
    );
  }

  createUser(payload: RegisterPayload): Observable<User> {
    const body = payload.avatar ? this._toFormData(payload as unknown as Record<string, unknown>) : payload;
    return this.unwrap(
      this.http.post<ApiResponse<User>>(`${environment.apiUrl}/auth/register`, body)
    );
  }

  private _toFormData(payload: Record<string, unknown>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null) fd.append(k, v as string | Blob);
    }
    return fd;
  }
}
