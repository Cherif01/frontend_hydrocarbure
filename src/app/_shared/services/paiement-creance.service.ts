import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaiementCreance } from '../api/models';

@Injectable({ providedIn: 'root' })
export class PaiementCreanceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/paiement-creances`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<PaiementCreance[]> {
    return this.unwrap(this.http.get<ApiResponse<PaiementCreance[]>>(this.base));
  }

  getOne(id: number): Observable<PaiementCreance> {
    return this.unwrap(this.http.get<ApiResponse<PaiementCreance>>(`${this.base}/${id}`));
  }

  create(payload: { client_id: number; creance_id: number; montant: number; mode_paiement?: string; date_paiement?: string; commentaire?: string }): Observable<PaiementCreance> {
    return this.unwrap(this.http.post<ApiResponse<PaiementCreance>>(this.base, payload));
  }

  update(id: number, payload: Partial<{ client_id: number; creance_id: number; montant: number; mode_paiement: string; date_paiement: string; commentaire: string }>): Observable<PaiementCreance> {
    return this.unwrap(this.http.patch<ApiResponse<PaiementCreance>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
