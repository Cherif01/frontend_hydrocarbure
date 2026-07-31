import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, Station, CreateStationPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class StationService {

  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/stations`;

  // ─── Helper unwrap ────────────────────────────────────────────
  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(
      map(res => {
        if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } });
        return res.data as T;
      })
    );
  }

  // ─── Helper FormData ─────────────────────────────────────────
  private toFormData(payload: Record<string, unknown>): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null) {
        fd.append(k, v as string | Blob);
      }
    }
    return fd;
  }

  // ─── Méthodes publiques ───────────────────────────────────────

  list(): Observable<Station[]> {
    return this.unwrap(
      this.http.get<ApiResponse<Station[]>>(this.base)
    );
  }

  getOne(id: number): Observable<Station> {
    return this.unwrap(
      this.http.get<ApiResponse<Station>>(`${this.base}/${id}`)
    );
  }

  create(payload: CreateStationPayload): Observable<Station> {
    const body = payload.image
      ? this.toFormData(payload as unknown as Record<string, unknown>)
      : payload;
    return this.unwrap(
      this.http.post<ApiResponse<Station>>(this.base, body)
    );
  }

  update(id: number, payload: Partial<CreateStationPayload>): Observable<Station> {
    const body = payload.image
      ? this.toFormData(payload as unknown as Record<string, unknown>)
      : payload;
    return this.unwrap(
      this.http.put<ApiResponse<Station>>(`${this.base}/${id}`, body)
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

  switchStatus(id: number): Observable<Station> {
    return this.unwrap(
      this.http.patch<ApiResponse<Station>>(`${this.base}/${id}/switch`, {})
    );
  }
}
