import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, AffectationCiterne } from '../api/models';

export interface CreateAffectationCiternePayload {
  station_id: number;
  employee_id: number;
  citerne_id: number;
  date_affectation: string;
  ville_depart?: string;
  ville_destination?: string;
  date_retour_prevu?: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class AffectationCiterneService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/affectation-citernes`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<AffectationCiterne[]> {
    return this.unwrap(this.http.get<ApiResponse<AffectationCiterne[]>>(this.base));
  }

  getOne(id: number): Observable<AffectationCiterne> {
    return this.unwrap(this.http.get<ApiResponse<AffectationCiterne>>(`${this.base}/${id}`));
  }

  create(payload: CreateAffectationCiternePayload): Observable<AffectationCiterne> {
    return this.unwrap(this.http.post<ApiResponse<AffectationCiterne>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateAffectationCiternePayload>): Observable<AffectationCiterne> {
    return this.unwrap(this.http.patch<ApiResponse<AffectationCiterne>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
