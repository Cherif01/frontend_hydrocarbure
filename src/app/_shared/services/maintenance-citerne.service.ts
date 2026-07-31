import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, MaintenanceCiterne } from '../api/models';

export interface CreateMaintenanceCiternePayload {
  citerne_id: number;
  type_maintenance: string;
  nature: string;
  description?: string;
  date_prevue?: string;
  cout?: number;
  prestataire?: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class MaintenanceCiterneService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/maintenances-citerne`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<MaintenanceCiterne[]> {
    return this.unwrap(this.http.get<ApiResponse<MaintenanceCiterne[]>>(this.base));
  }

  getOne(id: number): Observable<MaintenanceCiterne> {
    return this.unwrap(this.http.get<ApiResponse<MaintenanceCiterne>>(`${this.base}/${id}`));
  }

  create(payload: CreateMaintenanceCiternePayload): Observable<MaintenanceCiterne> {
    return this.unwrap(this.http.post<ApiResponse<MaintenanceCiterne>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateMaintenanceCiternePayload>): Observable<MaintenanceCiterne> {
    return this.unwrap(this.http.patch<ApiResponse<MaintenanceCiterne>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
