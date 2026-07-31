import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Cuve } from '../api/models';

export interface CreateCuvePayload {
  station_id: number;
  hydrocarbure_id: number;
  reference: string;
  libelle: string;
  capacite: number;
  is_active?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CuveService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/cuves`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Cuve[]> {
    return this.unwrap(this.http.get<ApiResponse<Cuve[]>>(this.base));
  }

  getOne(id: number): Observable<Cuve> {
    return this.unwrap(this.http.get<ApiResponse<Cuve>>(`${this.base}/${id}`));
  }

  create(payload: CreateCuvePayload): Observable<Cuve> {
    return this.unwrap(this.http.post<ApiResponse<Cuve>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateCuvePayload>): Observable<Cuve> {
    return this.unwrap(this.http.patch<ApiResponse<Cuve>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
