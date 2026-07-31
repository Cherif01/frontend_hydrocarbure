import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Versement } from '../api/models';

export interface CreateVersementPayload {
  compte_id: number;
  caisse_id: number;
  type: string;
  montant: number;
  date_versement: string;
  commentaire?: string;
}

@Injectable({ providedIn: 'root' })
export class VersementService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/versements`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Versement[]> {
    return this.unwrap(this.http.get<ApiResponse<Versement[]>>(this.base));
  }

  getOne(id: number): Observable<Versement> {
    return this.unwrap(this.http.get<ApiResponse<Versement>>(`${this.base}/${id}`));
  }

  create(payload: CreateVersementPayload): Observable<Versement> {
    return this.unwrap(this.http.post<ApiResponse<Versement>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateVersementPayload>): Observable<Versement> {
    return this.unwrap(this.http.patch<ApiResponse<Versement>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }

  switchStatus(id: number, status: string): Observable<Versement> {
    return this.unwrap(this.http.patch<ApiResponse<Versement>>(`${this.base}/${id}/switch-status`, { status }));
  }
}
