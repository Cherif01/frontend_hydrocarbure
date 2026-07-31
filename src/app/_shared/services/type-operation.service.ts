import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, TypeOperation } from '../api/models';

@Injectable({ providedIn: 'root' })
export class TypeOperationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/type-operations`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<TypeOperation[]> {
    return this.unwrap(this.http.get<ApiResponse<TypeOperation[]>>(this.base));
  }

  getOne(id: number): Observable<TypeOperation> {
    return this.unwrap(this.http.get<ApiResponse<TypeOperation>>(`${this.base}/${id}`));
  }

  create(payload: { libelle: string; description?: string; nature: boolean; is_active?: boolean }): Observable<TypeOperation> {
    return this.unwrap(this.http.post<ApiResponse<TypeOperation>>(this.base, payload));
  }

  update(id: number, payload: { libelle?: string; description?: string; nature?: boolean; is_active?: boolean }): Observable<TypeOperation> {
    return this.unwrap(this.http.patch<ApiResponse<TypeOperation>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
