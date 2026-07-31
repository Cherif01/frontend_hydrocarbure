import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, Module, CreateModulePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class ModuleService {

  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/modules`;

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

  list(): Observable<Module[]> {
    return this.unwrap(
      this.http.get<ApiResponse<Module[]>>(this.base)
    );
  }

  getOne(id: number): Observable<Module> {
    return this.unwrap(
      this.http.get<ApiResponse<Module>>(`${this.base}/${id}`)
    );
  }

  create(payload: CreateModulePayload): Observable<Module> {
    return this.unwrap(
      this.http.post<ApiResponse<Module>>(this.base, payload)
    );
  }

  update(id: number, payload: Partial<CreateModulePayload>): Observable<Module> {
    return this.unwrap(
      this.http.put<ApiResponse<Module>>(`${this.base}/${id}`, payload)
    );
  }

  delete(id: number): Observable<Module> {
    return this.unwrap(
      this.http.delete<ApiResponse<Module>>(`${this.base}/${id}`)
    );
  }
}
