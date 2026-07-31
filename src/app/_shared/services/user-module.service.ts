import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, UserModuleRecord, CreateUserModulePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class UserModuleService {

  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/user-modules`;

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

  list(): Observable<UserModuleRecord[]> {
    return this.unwrap(
      this.http.get<ApiResponse<UserModuleRecord[]>>(this.base)
    );
  }

  getOne(id: number): Observable<UserModuleRecord> {
    return this.unwrap(
      this.http.get<ApiResponse<UserModuleRecord>>(`${this.base}/${id}`)
    );
  }

  create(payload: CreateUserModulePayload): Observable<UserModuleRecord> {
    return this.unwrap(
      this.http.post<ApiResponse<UserModuleRecord>>(this.base, payload)
    );
  }

  update(id: number, payload: CreateUserModulePayload): Observable<UserModuleRecord> {
    return this.unwrap(
      this.http.put<ApiResponse<UserModuleRecord>>(`${this.base}/${id}`, payload)
    );
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.base}/${id}`)
      .pipe(
        map(res => {
          if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
        })
      );
  }

  switchStatus(id: number): Observable<UserModuleRecord> {
    return this.unwrap(
      this.http.patch<ApiResponse<UserModuleRecord>>(
        `${environment.apiUrl}/admin/switch-status/${id}`,
        {}
      )
    );
  }

  sendAccessCode(id: number): Observable<UserModuleRecord> {
    return this.unwrap(
      this.http.post<ApiResponse<UserModuleRecord>>(
        `${environment.apiUrl}/admin/send-access-code/${id}`,
        {}
      )
    );
  }
}
