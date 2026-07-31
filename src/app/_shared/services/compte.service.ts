import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Compte } from '../api/models';

export interface CreateComptePayload {
  numero_compte: string;
  libelle: string;
  solde_initial?: number;
  devise?: string;
  is_active?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CompteService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/comptabilite/comptes`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Compte[]> {
    return this.unwrap(this.http.get<ApiResponse<Compte[]>>(this.base));
  }

  getOne(id: number): Observable<Compte> {
    return this.unwrap(this.http.get<ApiResponse<Compte>>(`${this.base}/${id}`));
  }

  create(payload: CreateComptePayload): Observable<Compte> {
    return this.unwrap(this.http.post<ApiResponse<Compte>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateComptePayload>): Observable<Compte> {
    return this.unwrap(this.http.patch<ApiResponse<Compte>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
