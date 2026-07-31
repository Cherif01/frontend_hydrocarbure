import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Pistolet, CreatePistoletPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class PistoletService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/pistolets`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Pistolet[]> {
    return this.unwrap(this.http.get<ApiResponse<Pistolet[]>>(this.base));
  }

  getOne(id: number): Observable<Pistolet> {
    return this.unwrap(this.http.get<ApiResponse<Pistolet>>(`${this.base}/${id}`));
  }

  create(payload: CreatePistoletPayload): Observable<Pistolet> {
    return this.unwrap(this.http.post<ApiResponse<Pistolet>>(this.base, payload));
  }

  update(id: number, payload: CreatePistoletPayload): Observable<Pistolet> {
    return this.unwrap(this.http.put<ApiResponse<Pistolet>>(`${this.base}/${id}`, payload));
  }

  patch(id: number, payload: Partial<CreatePistoletPayload>): Observable<Pistolet> {
    return this.unwrap(this.http.patch<ApiResponse<Pistolet>>(`${this.base}/${id}`, payload));
  }
}
