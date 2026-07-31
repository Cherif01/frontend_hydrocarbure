import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse, AffectationStation, CreateAffectationPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class AffectationStationService {

  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/affectation-stations`;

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

  list(): Observable<AffectationStation[]> {
    return this.unwrap(
      this.http.get<ApiResponse<AffectationStation[]>>(this.base)
    );
  }

  getOne(id: number): Observable<AffectationStation> {
    return this.unwrap(
      this.http.get<ApiResponse<AffectationStation>>(`${this.base}/${id}`)
    );
  }

  create(payload: CreateAffectationPayload): Observable<AffectationStation> {
    return this.unwrap(
      this.http.post<ApiResponse<AffectationStation>>(this.base, payload)
    );
  }

  update(id: number, payload: CreateAffectationPayload): Observable<AffectationStation> {
    return this.unwrap(
      this.http.put<ApiResponse<AffectationStation>>(`${this.base}/${id}`, payload)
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

  switchStatus(id: number): Observable<AffectationStation> {
    return this.unwrap(
      this.http.patch<ApiResponse<AffectationStation>>(
        `${this.base}/${id}/switch-status`,
        {}
      )
    );
  }
}
