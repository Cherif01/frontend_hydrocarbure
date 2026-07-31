import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Caisse } from '../api/models';

@Injectable({ providedIn: 'root' })
export class CaisseService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/caisses`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Caisse[]> {
    return this.unwrap(this.http.get<ApiResponse<Caisse[]>>(this.base));
  }

  getOne(id: number): Observable<Caisse> {
    return this.unwrap(this.http.get<ApiResponse<Caisse>>(`${this.base}/${id}`));
  }

  create(payload: { station_id?: number; reference: string; libelle: string; solde_initial?: number; is_active?: boolean }): Observable<Caisse> {
    return this.unwrap(this.http.post<ApiResponse<Caisse>>(this.base, payload));
  }

  update(id: number, payload: { station_id?: number; reference?: string; libelle?: string; solde_initial?: number; is_active?: boolean }): Observable<Caisse> {
    return this.unwrap(this.http.patch<ApiResponse<Caisse>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
