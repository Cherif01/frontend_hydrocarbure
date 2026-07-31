import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, CuveJaugeage } from '../api/models';

export interface CreateCuveJaugeagePayload {
  cuve_id: number;
  date_jauge: string;
  valeur_jauge?: number;
  volume_reel: number;
  volume_theorique: number;
  commentaire?: string;
}

@Injectable({ providedIn: 'root' })
export class CuveJaugeageService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/cuve-jaugeages`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<CuveJaugeage[]> {
    return this.unwrap(this.http.get<ApiResponse<CuveJaugeage[]>>(this.base));
  }

  getOne(id: number): Observable<CuveJaugeage> {
    return this.unwrap(this.http.get<ApiResponse<CuveJaugeage>>(`${this.base}/${id}`));
  }

  create(payload: CreateCuveJaugeagePayload): Observable<CuveJaugeage> {
    return this.unwrap(this.http.post<ApiResponse<CuveJaugeage>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateCuveJaugeagePayload>): Observable<CuveJaugeage> {
    return this.unwrap(this.http.patch<ApiResponse<CuveJaugeage>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
