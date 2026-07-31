import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Creance, CreateCreancePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class CreanceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/creances`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Creance[]> {
    return this.unwrap(this.http.get<ApiResponse<Creance[]>>(this.base));
  }

  getOne(id: number): Observable<Creance> {
    return this.unwrap(this.http.get<ApiResponse<Creance>>(`${this.base}/${id}`));
  }

  create(payload: CreateCreancePayload): Observable<Creance> {
    return this.unwrap(this.http.post<ApiResponse<Creance>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateCreancePayload>): Observable<Creance> {
    return this.unwrap(this.http.patch<ApiResponse<Creance>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
