import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Pompe, CreatePompePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class PompeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/pompes`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Pompe[]> {
    return this.unwrap(this.http.get<ApiResponse<Pompe[]>>(this.base));
  }

  getOne(id: number): Observable<Pompe> {
    return this.unwrap(this.http.get<ApiResponse<Pompe>>(`${this.base}/${id}`));
  }

  create(payload: CreatePompePayload): Observable<Pompe> {
    return this.unwrap(this.http.post<ApiResponse<Pompe>>(this.base, payload));
  }

  update(id: number, payload: CreatePompePayload): Observable<Pompe> {
    return this.unwrap(this.http.put<ApiResponse<Pompe>>(`${this.base}/${id}`, payload));
  }

  patch(id: number, payload: Partial<CreatePompePayload>): Observable<Pompe> {
    return this.unwrap(this.http.patch<ApiResponse<Pompe>>(`${this.base}/${id}`, payload));
  }
}
