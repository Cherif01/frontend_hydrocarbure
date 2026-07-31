import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Hydrocarbure, CreateHydrocarburePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class HydrocarbureService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/hydrocarbures`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Hydrocarbure[]> {
    return this.unwrap(this.http.get<ApiResponse<Hydrocarbure[]>>(this.base));
  }

  getOne(id: number): Observable<Hydrocarbure> {
    return this.unwrap(this.http.get<ApiResponse<Hydrocarbure>>(`${this.base}/${id}`));
  }

  create(payload: CreateHydrocarburePayload): Observable<Hydrocarbure> {
    return this.unwrap(this.http.post<ApiResponse<Hydrocarbure>>(this.base, payload));
  }

  update(id: number, payload: CreateHydrocarburePayload): Observable<Hydrocarbure> {
    return this.unwrap(this.http.put<ApiResponse<Hydrocarbure>>(`${this.base}/${id}`, payload));
  }

  patch(id: number, payload: Partial<CreateHydrocarburePayload>): Observable<Hydrocarbure> {
    return this.unwrap(this.http.patch<ApiResponse<Hydrocarbure>>(`${this.base}/${id}`, payload));
  }
}
