import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Operation } from '../api/models';

@Injectable({ providedIn: 'root' })
export class OperationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/operations`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Operation[]> {
    return this.unwrap(this.http.get<ApiResponse<Operation[]>>(this.base));
  }

  getOne(id: number): Observable<Operation> {
    return this.unwrap(this.http.get<ApiResponse<Operation>>(`${this.base}/${id}`));
  }

  create(payload: { type_operation_id: number; station_id?: number; caisse_id?: number; montant: number; commentaire?: string; date_operation: string }): Observable<Operation> {
    return this.unwrap(this.http.post<ApiResponse<Operation>>(this.base, payload));
  }

  update(id: number, payload: Partial<{ type_operation_id: number; station_id: number; caisse_id: number; montant: number; commentaire: string; date_operation: string }>): Observable<Operation> {
    return this.unwrap(this.http.patch<ApiResponse<Operation>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
